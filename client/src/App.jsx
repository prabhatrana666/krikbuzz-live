import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Activity,ArrowUpRight,BrainCircuit,ChevronDown, CircleHelp, Flame, LockKeyhole, MessageCircle, Radio, Send, ShieldCheck, Sparkles, Trophy, UserRound, Wifi, WifiOff} from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'https://krikbuzz-live-ogcy.onrender.com';
const WS = import.meta.env.VITE_WS_URL || 'wss://krikbuzz-live-ogcy.onrender.com/ws';
const buckets=['0-5','6-10','11+'];
async function request(path,{token,...options}={}) {
  const res=await fetch(API+path,{...options,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{}) ,...(options.headers||{})}});
  const data=await res.json().catch(()=>({}));
  if(!res.ok)throw new Error(data.error||'Request failed');
  return data;
}
export default function App(){
 const [user,setUser]=useState(()=>{try{return JSON.parse(localStorage.getItem('kb_user')||'null')}catch{return null}});
 const [token,setToken]=useState(()=>localStorage.getItem('kb_token')||'');
 const [authOpen,setAuthOpen]=useState(false),[authMode,setAuthMode]=useState('login');
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[name,setName]=useState('');
 const [match,setMatch]=useState(null),[balls,setBalls]=useState([]),[connected,setConnected]=useState(false),[error,setError]=useState('');
 const [tab,setTab]=useState('live'),[messages,setMessages]=useState([]),[chatText,setChatText]=useState('');
 const [question,setQuestion]=useState('Who is the top scorer?'),[answer,setAnswer]=useState(''),[asking,setAsking]=useState(false);
 const [leaderboard,setLeaderboard]=useState([]),[prediction,setPrediction]=useState('6-10'),[notice,setNotice]=useState('');
 const socket=useRef(null),lastSeq=useRef(0),chatEnd=useRef(null);
 const score=useMemo(()=>{let runs=0,wickets=0,legal=0;for(const b of balls){runs+=b.total||0;if(b.wicket)wickets++;if(b.legal)legal++}return{runs,wickets,legal,overs:`${Math.floor(legal/6)}.${legal%6}`,rr:legal?(runs/(legal/6)).toFixed(2):'0.00'}},[balls]);
 const currentOver=Math.floor(score.legal/6);
 const recent=useMemo(()=>[...balls].reverse().slice(0,18),[balls]);
 useEffect(()=>{request('/api/matches').then(d=>setMatch(d[0])).catch(e=>setError(e.message));request('/api/matches/demo/chat').then(d=>setMessages(d.messages||[])).catch(()=>{});},[]);
 useEffect(()=>{
   let alive=true;
   const connect=()=>{const ws=new WebSocket(`${WS}?matchId=demo&since=${lastSeq.current}`);socket.current=ws;
    ws.onopen=()=>alive&&setConnected(true);
    ws.onclose=()=>{if(alive){setConnected(false);setTimeout(connect,1400)}};
    ws.onerror=()=>setConnected(false);
    ws.onmessage=(event)=>{try{const msg=JSON.parse(event.data);
      if(msg.type==='ball'){if(msg.seq>lastSeq.current){lastSeq.current=msg.seq;setBalls(prev=>{if(prev.some(b=>b.seq===msg.seq))return prev;return [...prev,msg].slice(-600)});}}
      if(msg.type==='commentary')setBalls(prev=>prev.map(b=>b.seq===msg.seq?{...b,commentary:msg.commentary}:b));
      if(msg.type==='chat')setMessages(prev=>[...prev,msg.message].slice(-100));
    }catch{}};
   };connect();return()=>{alive=false;socket.current?.close()};
 },[]);
 useEffect(()=>{if(user)request('/api/matches/demo/leaderboard').then(d=>setLeaderboard(d.leaderboard||[])).catch(()=>{})},[user,balls.length]);
 useEffect(()=>{chatEnd.current?.scrollIntoView({behavior:'smooth'})},[messages]);
 async function submitAuth(e){e.preventDefault();setError('');try{const d=await request(`/api/auth/${authMode}`,{method:'POST',body:JSON.stringify(authMode==='signup'?{email,password,name}:{email,password})});setToken(d.token);setUser(d.user);localStorage.setItem('kb_token',d.token);localStorage.setItem('kb_user',JSON.stringify(d.user));setAuthOpen(false);setPassword('')}catch(e){setError(e.message)}}
 function logout(){setToken('');setUser(null);localStorage.removeItem('kb_token');localStorage.removeItem('kb_user')}
 async function sendChat(e){e.preventDefault();if(!chatText.trim())return;if(!token){setAuthOpen(true);return}try{await request('/api/matches/demo/chat',{method:'POST',token,body:JSON.stringify({text:chatText})});setChatText('')}catch(e){setNotice(e.message);setTimeout(()=>setNotice(''),3000)}}
 async function sendPrediction(){if(!token){setAuthOpen(true);return}try{await request('/api/matches/demo/predictions',{method:'POST',token,body:JSON.stringify({innings:1,over:currentOver,bucket:prediction})});setNotice('Prediction locked in');setTimeout(()=>setNotice(''),2500)}catch(e){setNotice(e.message);setTimeout(()=>setNotice(''),3000)}}
 async function ask(e){e.preventDefault();setAsking(true);setAnswer('');try{const d=await request('/api/matches/demo/ask',{method:'POST',body:JSON.stringify({question})});setAnswer(d.answer)}catch(e){setAnswer(e.message)}finally{setAsking(false)}}
 return <div className="app">
  <header className="topbar"><a className="brand" href="#"><span className="brand-mark"><Activity size={21}/></span><span>KRIK<span className="brand-accent">BUZZ</span><small>LIVE MATCH CENTRE</small></span></a>
   <div className="top-actions"><span className={`connection ${connected?'online':''}`}><i/>{connected?'LIVE CONNECTION':'RECONNECTING'}</span>{user?<button className="user-chip" onClick={logout}><UserRound size={15}/>{user.name}<ChevronDown size={14}/></button>:<button className="signin" onClick={()=>setAuthOpen(true)}>Sign in <ArrowUpRight size={15}/></button>}</div>
  </header>
  <main>
   <section className="hero">
    <div className="hero-top"><span className="live-pill"><span/> LIVE NOW</span><span className="match-id">INTERNATIONAL FRIENDLY · DEMO MATCH</span></div>
    <div className="teams"><div className="team"><div className="flag india">IND</div><div><h2>INDIA</h2><span>THE MEN IN BLUE</span></div></div><div className="score-block"><div className="score">{score.runs}<span>/{score.wickets}</span></div><div className="overs">({score.overs} OV) <b>·</b> CRR {score.rr}</div><div className="match-status">1ST INNINGS</div></div><div className="team away"><div><h2>AUSTRALIA</h2><span>THE BAGGY GREENS</span></div><div className="flag aus">AUS</div></div></div>
    <div className="hero-footer"><span><Radio size={14}/> BALL-BY-BALL UPDATES</span><span>DEMO SIMULATOR · AUTO REFRESH</span></div>
   </section>
   <div className="ticker"><span className="ticker-label">MATCH PULSE</span><span>{balls.length?`Latest: ${balls.at(-1)?.commentary||`${balls.at(-1)?.batter} — ${balls.at(-1)?.total} run(s)`}`:'Waiting for the first delivery...'}</span><Sparkles size={15}/></div>
   <nav className="tabs" aria-label="Match sections">{[['live','Live feed'],['predict','Predict'],['leaderboard','Leaderboard'],['chat','Fan chat'],['ask','Ask AI']].map(([id,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}>{label}</button>)}</nav>
   <div className="content-grid"><section className="primary">
    {tab==='live'&&<><div className="section-head"><div><span className="eyebrow">THE ACTION</span><h3>Ball-by-ball commentary</h3></div><span className="live-small"><i/> LIVE</span></div>
      <div className="over-strip"><div className="over-label">THIS OVER</div>{balls.filter(b=>b.innings===1&&b.over===currentOver).slice(-6).map(b=><span key={b.seq} className={`ball-chip ${b.wicket?'wicket':b.total===4||b.total===6?'boundary':''}`}>{b.wicket?'W':b.total}</span>)}{!balls.length&&<span className="muted">First over is about to begin</span>}</div>
      <div className="feed">{recent.map(b=><article className="delivery" key={b.seq}><div className={`delivery-result ${b.wicket?'wicket':b.total===4||b.total===6?'boundary':''}`}>{b.wicket?'W':b.total}</div><div className="delivery-copy"><div className="delivery-meta"><b>{b.over}.{b.ball}</b><span>{b.batter} · {b.bowler}</span></div><p>{b.commentary||`${b.batter} scores ${b.total} run(s).`}</p></div><span className="seq">#{b.seq}</span></article>)}{!balls.length&&<div className="empty"><Activity/><b>Waiting for live action</b><span>The simulator will send the first ball shortly.</span></div>}</div>
     </>}
    {tab==='predict'&&<><div className="section-head"><div><span className="eyebrow">CALL THE OVER</span><h3>Predict the next over</h3></div><span className="tag">10 PTS EXACT</span></div><div className="panel prediction-panel"><div className="prediction-icon"><BrainCircuit/></div><h2>How many runs in over {currentOver+1}?</h2><p>Lock in your prediction before the first ball. Get 10 points for the exact bucket or 3 for an adjacent bucket.</p><div className="bucket-grid">{buckets.map(b=><button key={b} className={prediction===b?'chosen':''} onClick={()=>setPrediction(b)}><strong>{b}</strong><small>{b==='0-5'?'Tight over':b==='6-10'?'Steady scoring':'Big over'}</small></button>)}</div><button className="primary-btn" onClick={sendPrediction}>Lock my prediction <ArrowUpRight size={16}/></button><div className="fine-print"><LockKeyhole size={13}/> One prediction per fan, per over</div></div></>}
    {tab==='leaderboard'&&<><div className="section-head"><div><span className="eyebrow">FAN RANKINGS</span><h3>Prediction leaderboard</h3></div><Trophy className="gold"/></div><div className="panel"><div className="leader-row leader-head"><span>RANK / FAN</span><span>POINTS</span></div>{leaderboard.map((p,i)=><div className="leader-row" key={p.name+i}><span><b className="rank">{String(i+1).padStart(2,'0')}</b>{p.name}</span><strong>{p.points} <small>PTS</small></strong></div>)}{!leaderboard.length&&<div className="empty"><Trophy/><b>No rankings yet</b><span>Make predictions to appear on the leaderboard.</span></div>}</div></>}
    {tab==='chat'&&<><div className="section-head"><div><span className="eyebrow">THE FAN STAND</span><h3>Fan chat</h3></div><span className="tag"><ShieldCheck size={13}/> MODERATED</span></div><div className="panel chat-panel"><div className="chat-messages">{messages.map((m,i)=><div className="chat-message" key={m.id||i}><div className="avatar">{(m.name||'F')[0].toUpperCase()}</div><div><b>{m.name||'Fan'}</b><p>{m.text}</p></div></div>)}{!messages.length&&<div className="empty"><MessageCircle/><b>Start the conversation</b><span>Share your match thoughts with other fans.</span></div>}<div ref={chatEnd}/></div><form className="chat-form" onSubmit={sendChat}><input aria-label="Write a chat message" value={chatText} onChange={e=>setChatText(e.target.value)} placeholder="Say something about the match..." maxLength={400}/><button aria-label="Send message"><Send size={17}/></button></form><div className="fine-print">Be respectful · 5 messages per 10 seconds</div></div></>}
    {tab==='ask'&&<><div className="section-head"><div><span className="eyebrow">MATCH INTELLIGENCE</span><h3>Ask the match</h3></div><span className="tag"><Sparkles size={13}/> AI POWERED</span></div><div className="panel ask-panel"><div className="ai-orb"><BrainCircuit size={28}/></div><h2>Curious about the game?</h2><p>Ask questions about this match. Answers are grounded in the live score data.</p><form onSubmit={ask}><input value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Ask anything about this match..." maxLength={300}/><button disabled={asking||!question.trim()}>{asking?'Thinking...':'Ask Krik AI'} <ArrowUpRight size={16}/></button></form>{answer&&<div className="answer"><span>KRik AI ANSWER</span><p>{answer}</p></div>}<div className="suggestions"><button onClick={()=>setQuestion('Who is the top scorer?')}>Who is the top scorer?</button><button onClick={()=>setQuestion('What is the current score?')}>Current score?</button></div></div></>}
   </section>
   <aside className="sidebar"><div className="side-card"><div className="side-title"><span><Activity size={16}/> MATCH SNAPSHOT</span><span className="live-dot"/></div><div className="snapshot-score">{score.runs}<small>/{score.wickets}</small></div><div className="snapshot-meta">INDIA · {score.overs} OVERS</div><div className="stat-grid"><div><span>RUN RATE</span><b>{score.rr}</b></div><div><span>LEGAL BALLS</span><b>{score.legal}</b></div></div></div>
    <div className="side-card"><div className="side-title"><span><Flame size={16}/> TOP BATTERS</span></div>{Object.entries(balls.reduce((a,b)=>{a[b.batter]=(a[b.batter]||0)+b.runs;return a},{})).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([n,r],i)=><div className="batter-row" key={n}><span><b>{i+1}</b>{n}</span><strong>{r}</strong></div>)}{!balls.length&&<p className="muted">Player stats appear after deliveries.</p>}</div>
    <div className="side-card ai-card"><div className="ai-icon"><Sparkles size={17}/></div><b>Cricket meets intelligence.</b><p>Follow every ball, predict the next over and challenge your cricket knowledge.</p><button onClick={()=>setTab('ask')}>Explore Ask AI <ArrowUpRight size={14}/></button></div>
    <div className="side-card status-card"><div className="side-title"><span><Wifi size={15}/> SYSTEM STATUS</span></div><p><i className={connected?'green':''}/>{connected?'WebSocket connected':'Reconnecting...'}</p><p><i className="green"/>Live demo simulator</p><p><i className="green"/>Persistent delivery feed</p></div>
   </aside></div>
   <footer><a className="brand mini" href="#"><span className="brand-mark"><Activity size={16}/></span>KRIK<span className="brand-accent">BUZZ</span></a><span>BUILT FOR THE LOVE OF CRICKET.</span><span>DEMO MATCH · {lastSeq.current} DELIVERIES</span></footer>
  </main>
  {notice&&<div className="toast" role="status">{notice}</div>}
  {authOpen&&<div className="modal-backdrop" onClick={()=>setAuthOpen(false)}><form className="auth-modal" onSubmit={submitAuth} onClick={e=>e.stopPropagation()}><button type="button" className="modal-close" onClick={()=>setAuthOpen(false)}>×</button><div className="brand-mark"><UserRound/></div><h2>{authMode==='login'?'Welcome back':'Join the fan stand'}</h2><p>{authMode==='login'?'Sign in to predict, chat and climb the leaderboard.':'Create your Krikbuzz fan account.'}</p>{authMode==='signup'&&<input required value={name} onChange={e=>setName(e.target.value)} placeholder="Your name"/>}<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email address"/><input required minLength={8} type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password (8+ characters)"/>{error&&<div className="form-error">{error}</div>}<button className="primary-btn">{authMode==='login'?'Sign in':'Create account'}</button><button type="button" className="switch-auth" onClick={()=>{setAuthMode(authMode==='login'?'signup':'login');setError('')}}>{authMode==='login'?"New here? Create an account":"Already a member? Sign in"}</button></form></div>}
 </div>
}
