// M = (Q, Σ, δ, q0, F)
const Q={q0:"Start",P0:"Password",P1:"1 fail",P2:"2 fails",OT:"OTP",AU:"Logged in",LK:"Locked"};
const SIGMA=["u+","u-","p+","p-","o+","o-","logout","reset"];
const q0="q0", F=["AU"];
// Only state-changing moves are listed; every other (state, symbol) pair is a self-loop.
const MOVES={
 q0:{"u+":"P0"},
 P0:{"p+":"OT","p-":"P1"},
 P1:{"p+":"OT","p-":"P2"},
 P2:{"p+":"OT","p-":"LK"},
 OT:{"o+":"AU","o-":"LK"},
 AU:{logout:"q0"},
 LK:{reset:"q0"}
};
const delta=(q,s)=>MOVES[q][s]||q;
function run(symbols){
  let q=q0; const path=[q];
  for(const s of symbols){
    if(!SIGMA.includes(s)) return null;
    q=delta(q,s); path.push(q);
  }
  return {path,end:q,accept:F.includes(q)};
}
// Second DFA, for the regular expression [a-z][a-z0-9_]{2,11}
// U0 = start, Un = n valid characters read, UD = dead state
function nameDelta(q,c){
  const letter=c>="a"&&c<="z", other=(c>="0"&&c<="9")||c==="_";
  if(q==="UD") return "UD";
  const n=Number(q.slice(1));
  if(n===0) return letter?"U1":"UD";
  return (letter||other)&&n<12?"U"+(n+1):"UD";
}
function nameDFA(w){
  let q="U0"; const path=[q];
  for(const c of w){q=nameDelta(q,c); path.push(q);}
  return {path,accept:q!=="UD"&&Number(q.slice(1))>=3};
}
// Table-filling algorithm: a pair is marked when the two states are distinguishable
function minimise(){
  const S=Object.keys(Q), key=(a,b)=>[a,b].sort().join(), marked=new Map(), pairs=[];
  S.forEach((a,i)=>S.slice(i+1).forEach(b=>pairs.push([a,b])));
  for(const [a,b] of pairs) if(F.includes(a)!==F.includes(b)) marked.set(key(a,b),"ε");
  let changed=true;
  while(changed){
    changed=false;
    for(const [a,b] of pairs){
      if(marked.has(key(a,b))) continue;
      for(const x of SIGMA){
        const w=marked.get(key(delta(a,x),delta(b,x)));
        if(w){marked.set(key(a,b),w==="ε"?x:x+" "+w); changed=true; break;}
      }
    }
  }
  return {pairs,marked,key};
}
// Input layer: turns what the user types into a symbol of Σ
let users={};
try{users=JSON.parse(localStorage.getItem("loginlab_users"))||{};}catch(e){}
async function hash(t){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(t));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");}
let state=q0, user="";
const $=id=>document.getElementById(id);
let hist=[],timer=null,otp="";
const ROWS=[["q0","u+","username is registered","Ask for password"],["P0","p+","password matches","Send OTP"],["P0","p-","password is wrong","1st failed attempt"],["P1","p+","password matches","Send OTP"],["P1","p-","password is wrong","2nd failed attempt"],["P2","p+","password matches","Send OTP"],["P2","p-","password is wrong","Lock account"],["OT","o+","OTP matches","Grant access"],["OT","o-","OTP is wrong","Lock account"],["AU","logout","user logs out","End session"],["LK","reset","admin unlocks","Return to start"]];
const VIEW={q0:["👤","Sign in","Enter your username",0],P0:["🔑","Welcome back","Enter your password",1],P1:["⚠️","Wrong password","2 attempts left",1],P2:["🚨","Wrong password","Last attempt",1],OT:["📱","Verify it is you","Enter the OTP sent to your phone",2],AU:["🎓","You are signed in","Welcome to your dashboard",4],LK:["🔒","Account locked","Too many failed attempts",0]};
function screen(){
  const [icon,title,hint,done]=VIEW[state], end=state==="AU"||state==="LK";
  $("icon").textContent=icon; $("icon").dataset.tone=state==="AU"?"good":state==="LK"?"bad":state==="P1"||state==="P2"?"warn":""; $("title").textContent=title; $("hint").textContent=hint;
  [...$("steps").children].forEach((e,i)=>e.className=i<done?"done":"");
  $("form").hidden=end; $("out").hidden=state!=="AU"; $("unlock").hidden=state!=="LK";
  $("sms").textContent=state==="OT"&&otp&&user?"💬 SMS (simulated): your OTP is "+otp:"";
  const last=hist[hist.length-1];
  $("tt").innerHTML=ROWS.map(([q,a,g,act])=>`<tr class="${last&&last.from===q&&last.sym===a?"live":""}"><td>${q}<td>${a}<td>${g}<td>${delta(q,a)}<td>${act}`).join("");
}
const OUT={q0:"Ask for username",P0:"Ask for password",P1:"Wrong password, 2 tries left",P2:"Wrong password, last try",OT:"Ask for OTP",AU:"Access granted",LK:"Account locked"};
function step(sym){
  const from=state; state=delta(state,sym);
  hist.push({from,sym,to:state,time:new Date().toLocaleTimeString()});
  $("msg").textContent=OUT[state]; render();
}
function render(){
  draw();
  screen();
  $("trace").innerHTML=hist.map((h,i)=>`<tr><td>${i+1}<td>${h.from}<td>${h.sym}<td>${h.to}<td>${OUT[h.to]}<td>${h.time}`).join("");
  const last=hist[hist.length-1], e=last&&$(`e-${last.from}-${last.to}`); if(e) e.classList.add("hot");
  $("badge").textContent=`${state} · ${Q[state]}`;
  $("info").innerHTML=`<p><b>Current state:</b> ${state} (${Q[state]})</p><p><b>Output:</b> ${OUT[state]}</p><p><b>Moves that leave this state:</b><br>${Object.entries(MOVES[state]).map(([a,t])=>`δ(${state}, ${a}) = ${t}`).join("<br>")}</p><p><small>Every other symbol is a self-loop.</small></p>`;
}
function stop(){clearInterval(timer);timer=null;$("play").textContent="▶ Play";}
function restart(){stop();state=q0;user="";otp="";hist=[];pos=0;word="";$("msg").textContent="";$("res").textContent="";$("res").className="result";render();}
function prev(){stop();const h=hist.pop();if(!h)return;state=h.from;if(pos)pos--;render();}
function play(){
  if(timer) return stop();
  if(word&&pos>=word.split(" ").length) restart();
  $("play").textContent="⏸ Pause";
  timer=setInterval(()=>{nextSym();if(!word||pos>=word.split(" ").length)stop();},Number($("speed").value));
}
function csv(){
  const t="step,from,input,to,time\n"+hist.map((h,i)=>[i+1,h.from,h.sym,h.to,h.time].join(",")).join("\n");
  const l=document.createElement("a");l.href=URL.createObjectURL(new Blob([t],{type:"text/csv"}));l.download="history.csv";l.click();
}
async function submit(){
  const v=$("a").value; $("a").value="";
  if(state!=="q0"&&!Object.hasOwn(users,user)){$("msg").textContent="This state came from a simulation. Press Reset to sign in yourself.";return;}
  if(state==="q0"){
    const ok=nameDFA(v).accept&&Object.hasOwn(users,v);
    if(ok) user=v;
    step(ok?"u+":"u-");
  } else if(["P0","P1","P2"].includes(state)) { const ok=await hash(users[user].salt+v)===users[user].hash;
    if(ok) otp=String(100000+Math.floor(Math.random()*900000));
    step(ok?"p+":"p-"); }
  else if(state==="OT") step(v===otp?"o+":"o-");
}
$("go").onclick=submit;
$("reg").onclick=async()=>{
  const u=$("ru").value,p=$("rp").value, say=t=>$("rres").textContent=t;
  if(!nameDFA(u).accept) return say("Invalid username: 3-12 characters, starting with a lowercase letter.");
  if(Object.hasOwn(users,u)) return say("Username already exists.");
  if(p.length<6) return say("Password needs 6 or more characters.");
  const salt=String(Math.random()); users[u]={salt,hash:await hash(salt+p)}; $("rp").value="";
  try{localStorage.setItem("loginlab_users",JSON.stringify(users)); say("Registered "+u+". You can log in now.");}
  catch(e){say("Registered for this visit only: the browser blocked storage.");}
};
$("a").onkeydown=e=>{if(e.key==="Enter")submit()};
// State positions, then path and label position for every state-changing arrow
const POS={q0:[80,300],P0:[250,300],P1:[420,300],P2:[590,300],OT:[420,130],AU:[760,130],LK:[760,470]};
const ARROW={
 "q0 P0":["M110 300H220",165,292],"P0 P1":["M280 300H390",335,292],"P1 P2":["M450 300H560",505,292],
 "P0 OT":["M271 279L399 151",318,220],"P1 OT":["M420 270V160",436,230],"P2 OT":["M569 279L441 151",525,220],
 "P2 LK":["M611 321L739 449",655,395],"OT AU":["M450 130H730",590,122],
 "OT LK":["M448 141Q800 200 767 441",700,235],
 "AU q0":["M740 108Q80 -200 80 270",250,22],"LK q0":["M739 491C400 680 -40 660 54 316",238,592]};
// Self-loop: which side of the state it sits on
const SIDE={q0:"down",P0:"down",P1:"down",P2:"down",OT:"up",AU:"right",LK:"right"};
let EDGES=[];
function diagram(){
  const g={}; for(const [f,a,t] of EDGES)(g[f+" "+t]=g[f+" "+t]||[]).push(a);
  let h='<defs><marker id="m" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="9" markerHeight="9" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:#64748B"/></marker></defs><path d="M10 300H50" marker-end="url(#m)"/>';
  const arrow=d=>`<path d="${d}" marker-end="url(#m)"/>`;
  const txt=(x,y,s,c="")=>`<text class="${c}" x="${x}" y="${y}">${s}</text>`;
  let labels="";
  for(const k in g){
    const [f,t]=k.split(" "),[x,y]=POS[f];
    if(f!==t){const [d,lx,ly]=ARROW[k]; h+=`<path id="e-${f}-${t}" d="${d}" marker-end="url(#m)"/>`; labels+=txt(lx,ly,g[k].join(", ")); continue;}
    const s=g[k],lines=[s.slice(0,4).join(", "),s.slice(4).join(", ")];
    if(SIDE[f]==="down"){h+=arrow(`M${x-14} ${y+27}C${x-45} ${y+85} ${x+45} ${y+85} ${x+14} ${y+27}`);lines.forEach((l,i)=>labels+=txt(x,y+86+i*13,l,"loop"));}
    if(SIDE[f]==="up"){h+=arrow(`M${x-14} ${y-27}C${x-45} ${y-85} ${x+45} ${y-85} ${x+14} ${y-27}`);lines.forEach((l,i)=>labels+=txt(x,y-90+i*13,l,"loop"));}
    if(SIDE[f]==="right"){h+=arrow(`M${x+27} ${y-14}C${x+85} ${y-45} ${x+85} ${y+45} ${x+27} ${y+14}`);[0,1,2,3].forEach(i=>labels+=txt(x+102,y-18+i*13,s.slice(i*2,i*2+2).join(", "),"loop"));}
  }
  for(const q in POS){const [x,y]=POS[q];
    h+=`<g class="${q===state?"on":""}"><circle cx="${x}" cy="${y}" r="30"/>${q==="AU"?`<circle cx="${x}" cy="${y}" r="25"/>`:""}</g>`+txt(x,y+4,q);}
  $("dia").innerHTML=h+labels;
}

for(const q in Q)for(const x of SIGMA)EDGES.push([q,x,delta(q,x)]);
function draw(){
  diagram();
  $("status").textContent=`Current state: ${state} (${Q[state]})`;
  $("a").type=state==="q0"?"text":"password";
  $("a").placeholder=state==="q0"?"Username":state==="OT"?"OTP":"Password";
  $("a").disabled=$("go").disabled=state==="AU"||state==="LK";
}
function test(){
  const r=run($("str").value.trim().split(/\s+/).filter(Boolean));
  $("res").className="result "+(r&&r.accept?"good":"bad");
  $("res").textContent=r?`${r.path.join(" → ")} : ${r.accept?"ACCEPTED":"REJECTED"}`:"Invalid symbol. Use: "+SIGMA.join(", ");
}
const CASES=[["u+ p+ o+","AU"],["u+ p- p- p+ o+","AU"],["u+ p- p- p-","LK"],["u+ p+ o-","LK"],
 ["u- p+ o+","q0"],["","q0"],["p+ o+","q0"],["u+ o+","P0"],["u+ p- p+","OT"],["u+ p- p- p- p+ o+","LK"],["u+ p+ o+ logout","q0"],["u+ p- p- p- reset","q0"]];
const NAMES=[["rohan",true],["ab",false],["abc",true],["a23456789012",true],["a234567890123",false],["1rohan",false],["Rohan",false],["ro han",false]];
function checkName(){
  const r=nameDFA($("nm").value);
  $("nmres").textContent=r.path.join(" → ")+" : "+(r.accept?"ACCEPTED":"REJECTED");
  $("nmres").className="result "+(r.accept?"good":"bad");
}
let pos=0, word="";
function nextSym(){
  const w=$("str").value.trim().split(/\s+/);
  if(!run(w)){test();return;}
  if(word!==w.join(" ")||pos>=w.length){word=w.join(" ");pos=0;state=q0;user="";hist=[];}
  $("res").className="result";
  step(w[pos++]);
  $("res").textContent=`Read ${pos} of ${w.length}: ${w.slice(0,pos).join(" ")}`;
}
function showMin(){
  const {pairs,marked,key}=minimise();
  const same=pairs.filter(([a,b])=>!marked.has(key(a,b)));
  $("min").innerHTML=`<p>${same.length?"Equivalent pairs: "+same.join("; "):"All "+pairs.length+" pairs are distinguishable, and all states are reachable, so the DFA is minimal."}</p><table><tr><th>Pair<th>Distinguishing string</tr>`+pairs.map(([a,b])=>`<tr><td>${a}, ${b}<td>${marked.get(key(a,b))||"none"}`).join("")+"</table>";
}
function runTests(){
  $("tests").innerHTML="<table><tr><th>Input<th>Expected<th>Got<th>Result</tr>"+CASES.map(([w,x])=>{
    const g=run(w.split(" ").filter(Boolean)).end; return `<tr><td>${w||"ε"}<td>${x}<td>${g}<td class="${g===x?"good":"bad"}">${g===x?"Pass":"Fail"}`;}).join("")+"</table><table><tr><th>Username<th>Expected<th>Got<th>Result</tr>"+NAMES.map(([w,x])=>{
    const g=nameDFA(w).accept; return `<tr><td>${w}<td>${x?"Accept":"Reject"}<td>${g?"Accept":"Reject"}<td class="${g===x?"good":"bad"}">${g===x?"Pass":"Fail"}`;}).join("")+"</table>";
}
render();
render();
