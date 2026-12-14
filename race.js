const KB={},IN={auto:Q.has('auto')},Net={opts:()=>({secure:true}),close(){this.peer?.destroy();this.peer=null}},$=id=>document.getElementById(id);
let netT=0,fx=[],audio,pausedBy=null;
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{}}
function sfx(key){
 if(!audio)return;
 let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
 o.type=['bump','hit','emp'].includes(key)?'sawtooth':'sine';
 let hz=key==='coin'?980:key==='hit'?83:155+Array.from(key).reduce((a,c)=>a+c.charCodeAt(0),0)%540;
 o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*(o.type==='sine'?1.7:.34),t+.16);
 g.gain.setValueAtTime(.055,t);g.gain.exponentialRampToValueAtTime(.0001,t+.22);
 o.connect(g).connect(audio.destination);o.start();o.stop(t+.23)
}
function toast(msg,k=G.me){if(k){k.msg=msg;k.until=G.raceT+1.6}}
function vibrate(ms,k){let c=playerOf(k)?.conn;if(c?.open)c.send({t:'vib',ms})}
function onMyFinish(k){toast('FINISH',k)}
function fxAll(e){fx.push({...e,t:G.raceT})}
function showInk(k){toast('INK',k)}
function flash(){G.flash=G.raceT+.2}
function setCenter(){}
function endRace(){G.phase='over'}
function reset(players){
 fx=[];netT=0;Object.assign(G,{players,role:'tv',phase:'countdown',paused:false,cdT:0,cdShown:-1,raceT:0,flash:0,projs:[],firstFinishT:null,endTimer:null,lastEmp:-99});
 G.karts=Array.from({length:12},(_,i)=>{
 let P=players[i],s=Track.L-5-Math.floor(i/2)*6.5-(i%2)*2.6,k=makeKart(i,{s,prog:s,d:(i%2?-1:1)*4.3,yAbs:trackY(s),human:!!P,cpu:!P,local:!!P,car:P?P.car:i%4,name:P?P.name:CPU_NAMES[i-players.length],assist:true});
 if(P)Object.assign(P,{k,prev:{},steer:0,lookBack:false});
 return k});
 G.me=G.karts[0];setupCourseObjects()
}
function step(){
 if(G.phase==='over')return;
 tick(DT);for(let P of G.players)P.latch=null;
 fx=fx.filter(e=>G.raceT-e.t<.75)
}
function padPacket(P,d){
 let v=P.pad,l=P.latch??={};
 for(let k of ['a','b','zl','zr','p']){if(d[k]&&!v[k])l[k]=1;v[k]=+!!d[k]}
 for(let k of ['x','y'])v[k]=clamp(Number(d[k])||0,-1,1);
 P.last=performance.now()
}
