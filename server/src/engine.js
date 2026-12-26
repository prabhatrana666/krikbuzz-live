import {Ball,Match,Prediction} from './models.js';
import {makeCommentary} from './ai.js';

const batters=['Rohit Sharma','Shubman Gill','Virat Kohli','Suryakumar Yadav','KL Rahul'];
const bowlers=['Pat Cummins','Mitchell Starc','Josh Hazlewood','Adam Zampa'];
let running=false, timer=null, listeners=null;

export function scorecard(balls) {
  let runs=0,wickets=0,legal=0;
  for(const b of balls){runs+=b.total;if(b.wicket)wickets++;if(b.legal)legal++;}
  const overs=`${Math.floor(legal/6)}.${legal%6}`;
  return {runs,wickets,legalBalls:legal,overs,runRate:legal?(runs/(legal/6)).toFixed(2):'0.00'};
}

export async function nextDelivery(matchId='demo') {
  const last=await Ball.findOne({matchId}).sort({seq:-1}).lean();
  const seq=(last?.seq||0)+1;
  const innings=1;
  const inningsBalls=await Ball.countDocuments({matchId,innings});
  const legalCount=await Ball.countDocuments({matchId,innings,legal:true});
  const over=Math.floor(legalCount/6), ball=(legalCount%6)+1;
  const outcomes=[0,1,1,2,2,3,4,4,6,0,0,1,0,5];
  const roll=Math.floor(Math.random()*outcomes.length);
  const wicket=roll===12;
  const wide=roll===13;
  const runs=outcomes[roll];
  const total=wide?1:runs;
  const doc=await Ball.create({
    matchId,seq,innings,over,ball,batter:batters[Math.floor(Math.random()*batters.length)],
    bowler:bowlers[Math.floor(Math.random()*bowlers.length)],runs:wide?0:runs,extras:wide?1:0,
    extraType:wide?'wide':null,total,wicket, wicketType:wicket?'caught':null,legal:!wide
  });
  // Score predictions once the over has six legal balls.
  if (!wide && ball===6) await scoreOver(matchId,innings,over);
  const commentaryPromise=makeCommentary(doc.toObject()).then(async line=>{
    await Ball.updateOne({_id:doc._id},{$set:{commentary:line}});
    return line;
  }).catch(()=> '');
  return { ...doc.toObject(), commentaryPromise };
}

async function scoreOver(matchId,innings,over) {
  const balls=await Ball.find({matchId,innings,over}).lean();
  const total=balls.reduce((n,b)=>n+b.total,0);
  const actual=total<=5?'0-5':total<=10?'6-10':'11+';
  const order=['0-5','6-10','11+'];
  const predictions=await Prediction.find({matchId,innings,over,scored:false});
  for(const p of predictions){
    const distance=Math.abs(order.indexOf(p.bucket)-order.indexOf(actual));
    p.points=distance===0?10:distance===1?3:0;p.scored=true;await p.save();
  }
}

export function startSimulator(broadcast) {
  if(running)return;
  running=true;
  const tick=async()=>{
    try {
      const ball=await nextDelivery('demo');
      const {commentaryPromise,...payload}=ball;
      broadcast({type:'ball',...payload});
      commentaryPromise.then(line=>{if(line)broadcast({type:'commentary',seq:payload.seq,commentary:line});});
    } catch(err){console.error('Simulator tick failed:',err.message);}
  };
  tick();
  timer=setInterval(tick,Math.max(1000,Number(process.env.SIMULATOR_INTERVAL_MS)||2500));
}
