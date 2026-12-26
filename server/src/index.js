import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {WebSocketServer} from 'ws';
import mongoose from 'mongoose';
import {User,Match,Ball,Prediction,Chat} from './models.js';
import {scorecard,startSimulator,nextDelivery} from './engine.js';
import {moderateMessage,answerFromFacts} from './ai.js';

const app=express(), server=http.createServer(app);
const PORT=process.env.PORT||4000, SECRET=process.env.JWT_SECRET;
if(!SECRET) throw new Error('JWT_SECRET is required');
app.use(helmet());app.use(cors({origin:process.env.CLIENT_ORIGIN||'http://localhost:5173'}));app.use(express.json({limit:'20kb'}));

const sockets=new Map();
const keyFor=(matchId)=>matchId;
function send(ws,obj){if(ws.readyState===1)ws.send(JSON.stringify(obj));}
function broadcast(matchId,obj){for(const ws of sockets.get(keyFor(matchId))||[]){if(ws.proxy)ws.send(obj);else send(ws,obj);}}
function addSocket(matchId,ws){if(!sockets.has(matchId))sockets.set(matchId,new Set());sockets.get(matchId).add(ws);}
function removeSocket(matchId,ws){sockets.get(matchId)?.delete(ws);}

const auth=(req,res,next)=>{
  const token=(req.headers.authorization||'').replace(/^Bearer\s+/i,'');
  try{req.user=jwt.verify(token,SECRET);next();}catch{return res.status(401).json({error:'Authentication required'});}
};
const admin=(req,res,next)=>req.user?.role==='admin'?next():res.status(403).json({error:'Admin role required'});
const chatWindows=new Map();
function rateChat(userId){
  const now=Date.now(),arr=(chatWindows.get(userId)||[]).filter(t=>now-t<10000);
  if(arr.length>=5)return false;arr.push(now);chatWindows.set(userId,arr);return true;
}

app.get('/api/health',(_,res)=>res.json({status:'ok'}));
app.post('/api/auth/signup',async(req,res)=>{
  try{
    const {email,password,name}=req.body||{};
    if(!email||!password||!name||password.length<8)return res.status(400).json({error:'Name, valid email and password (8+ characters) required'});
    const normalized=email.toLowerCase().trim();
    if(await User.exists({email:normalized}))return res.status(409).json({error:'Email already registered'});
    const user=await User.create({email:normalized,name,passwordHash:await bcrypt.hash(password,12),role:'fan'});
    const token=jwt.sign({id:user.id,email:user.email,role:user.role},SECRET,{expiresIn:'7d'});
    res.status(201).json({token,user:{id:user.id,name:user.name,email:user.email,role:user.role}});
  }catch(e){res.status(500).json({error:'Could not create account'});}
});
app.post('/api/auth/login',async(req,res)=>{
  const {email,password}=req.body||{},user=await User.findOne({email:String(email||'').toLowerCase().trim()});
  if(!user||!await bcrypt.compare(password||'',user.passwordHash))return res.status(401).json({error:'Invalid email or password'});
  const token=jwt.sign({id:user.id,email:user.email,role:user.role},SECRET,{expiresIn:'7d'});
  res.json({token,user:{id:user.id,name:user.name,email:user.email,role:user.role}});
});
app.get('/api/matches',async(_,res)=>{
  const match=await Match.findById('demo').lean();
  const balls=await Ball.find({matchId:'demo'}).sort({seq:1}).lean();
  res.json([{...(match||{_id:'demo',title:'India vs Australia',status:'live',teams:['India','Australia']}),id:'demo',...scorecard(balls),lastSeq:balls.at(-1)?.seq||0}]);
});
app.get('/api/matches/:id/balls',async(req,res)=>{
  const since=Math.max(0,Number(req.query.since)||0);
  const balls=await Ball.find({matchId:req.params.id,seq:{$gt:since}}).sort({seq:1}).limit(1000).lean();
  res.json({balls});
});
app.post('/api/matches/:id/predictions',auth,async(req,res)=>{
  const {innings,over,bucket}=req.body||{};
  if(!Number.isInteger(innings)||!Number.isInteger(over)||!['0-5','6-10','11+'].includes(bucket))return res.status(400).json({error:'Invalid prediction'});
  const legal=await Ball.countDocuments({matchId:req.params.id,innings,legal:true});
  const currentOver=Math.floor(legal/6);
  if(over!==currentOver)return res.status(409).json({error:'Predictions are locked once the over starts'});
  try{const prediction=await Prediction.create({matchId:req.params.id,userId:req.user.id,innings,over,bucket});res.status(201).json({prediction});}
  catch{return res.status(409).json({error:'You have already predicted for this over'});}
});
app.get('/api/matches/:id/leaderboard',async(req,res)=>{
  const rows=await Prediction.aggregate([{$match:{matchId:req.params.id}},{$group:{_id:'$userId',points:{$sum:'$points'}}},{$sort:{points:-1}},{$limit:50},{$lookup:{from:'users',localField:'_id',foreignField:'_id',as:'user'}},{$unwind:'$user'},{$project:{_id:0,name:'$user.name',points:1}}]);
  res.json({leaderboard:rows});
});
app.post('/api/matches/:id/chat',auth,async(req,res)=>{
  const text=String(req.body?.text||'').trim();
  if(!text||text.length>400)return res.status(400).json({error:'Message must be 1–400 characters'});
  if(!rateChat(req.user.id))return res.status(429).json({error:'Chat limit: 5 messages per 10 seconds'});
  if(!await moderateMessage(text))return res.status(422).json({error:'Message blocked by community moderation'});
  const user=await User.findById(req.user.id);
  const message=await Chat.create({matchId:req.params.id,userId:user.id,name:user.name,text});
  broadcast(req.params.id,{type:'chat',message:{id:message.id,name:message.name,text:message.text,createdAt:message.createdAt}});
  res.status(201).json({message});
});
app.get('/api/matches/:id/chat',async(req,res)=>{
  const messages=await Chat.find({matchId:req.params.id}).sort({createdAt:-1}).limit(50).lean();
  res.json({messages:messages.reverse()});
});
app.post('/api/matches/:id/ask',async(req,res)=>{
  const question=String(req.body?.question||'').trim();
  if(!question||question.length>300)return res.status(400).json({error:'Question must be 1–300 characters'});
  const balls=await Ball.find({matchId:req.params.id}).sort({seq:1}).lean();
  if(!balls.length)return res.json({answer:"I can't answer that from the match data currently available."});
  const score=scorecard(balls);
  const batterRuns={};
  for(const b of balls)batterRuns[b.batter]=(batterRuns[b.batter]||0)+b.runs;
  const top=Object.entries(batterRuns).sort((a,b)=>b[1]-a[1])[0];
  const facts=`Score: ${score.runs}/${score.wickets} in ${score.overs} overs. Top scorer: ${top?`${top[0]} with ${top[1]} runs`: 'not available'}. Innings: 1.`;
  res.json({answer:await answerFromFacts(question,facts)});
});
app.post('/api/matches/:id/simulate',auth,admin,async(req,res)=>{
  const ball=await nextDelivery(req.params.id);const {commentaryPromise,...payload}=ball;
  broadcast(req.params.id,{type:'ball',...payload});
  commentaryPromise.then(line=>line&&broadcast(req.params.id,{type:'commentary',seq:payload.seq,commentary:line}));
  res.status(201).json({ball:payload});
});

// Native WebSocket contract at /ws. Subscribe before replay; buffer live events to avoid a replay/live gap.
const wss=new WebSocketServer({noServer:true});
server.on('upgrade',(request,socket,head)=>{
  const url=new URL(request.url,'http://localhost');
  if(url.pathname!=='/ws'){socket.destroy();return;}
  wss.handleUpgrade(request,socket,head,ws=>wss.emit('connection',ws,request));
});
wss.on('connection',async(ws,request)=>{
  const url=new URL(request.url,'http://localhost'),matchId=url.searchParams.get('matchId')||'demo';
  const since=Math.max(0,Number(url.searchParams.get('since'))||0);
  addSocket(matchId,ws);let replaying=true;const buffer=[];
  const live=(obj)=>{if(obj.type==='ball'){if(replaying)buffer.push(obj);else send(ws,obj);}else send(ws,obj);};
  const set=sockets.get(matchId);set.delete(ws);set.add({proxy:true,send:live,readyState:1});
  try{
    const missed=await Ball.find({matchId,seq:{$gt:since}}).sort({seq:1}).limit(5000).lean();
    for(const ball of missed)send(ws,{type:'ball',...ball});
    replaying=false;
    buffer.sort((a,b)=>a.seq-b.seq);
    const last=missed.at(-1)?.seq||since;
    for(const item of buffer)if(item.seq>last)send(ws,item);
  }catch(e){send(ws,{type:'error',message:'Replay failed'});replaying=false;}
  ws.on('close',()=>{removeSocket(matchId,ws);set.delete(setProxy);});
  ws.on('error',()=>{removeSocket(matchId,ws);set.delete(setProxy);});
  const setProxy=[...set].find(x=>x?.proxy&&x.send===live);
});

// Broadcast supports proxy subscribers and ordinary sockets.
const originalBroadcast=broadcast;
function fanout(matchId,obj){for(const ws of sockets.get(matchId)||[])if(ws.proxy)ws.send(obj);else send(ws,obj);}
// Rebind simulator/API broadcasts through proxy-aware function.
startSimulator(fanout);

await mongoose.connect(process.env.MONGO_URI||'mongodb://127.0.0.1:27017/krikbuzz');
await Match.findByIdAndUpdate('demo',{$setOnInsert:{title:'India vs Australia',status:'live',teams:['India','Australia']}},{upsert:true});
if(process.env.ADMIN_EMAIL&&process.env.ADMIN_PASSWORD){
  const email=process.env.ADMIN_EMAIL.toLowerCase();
  if(!await User.exists({email}))await User.create({name:'Krikbuzz Admin',email,passwordHash:await bcrypt.hash(process.env.ADMIN_PASSWORD,12),role:'admin'});
}
startSimulator(broadcast);
server.listen(PORT,()=>console.log(`Krikbuzz API + WS listening on ${PORT}`));
