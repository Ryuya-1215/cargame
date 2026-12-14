const machines=['AKANE','HAYATE','GAKU','RAIJIN'];
const VEHICLES=machines,controllers=[],modules={};
let renderer,draw,mode=0,quality=2,autoQ=true,active=false,busy=false,previous=0,acc=0,elapsed=0,frames=0,rate=0,performanceAge=0,fast=0;
G.players=[];
function showScreen(id){
 for(let f of ['title','padjoin','pause','results'])$(f).classList.toggle('on',id===f);
 $('photo').hidden=id!=='title';$('home').hidden=!!id||!active
}
function moduleURL(url){return modules[url]??=new Promise((resolve,reject)=>{let s=document.createElement('script');s.src=url;s.onload=resolve;s.onerror=reject;document.head.appendChild(s)})}
function peerReady(){return moduleURL('https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js')}
function setStatus(t){$('status').textContent=t}
function players(){
 let a=controllers.slice();
 if($('keyboard').selectedIndex===0)a.unshift(newPlayer({name:'PLAYER',src:'kbd',car:$('vehicle').selectedIndex}));
 return a
}
function refresh(){
 let a=players();$('slots').textContent=a.map((p,i)=>'P'+(i+1)+'　'+p.name+' / '+machines[p.car]).join('\n');
 if(a.length>1)$('room').hidden=false;
 $('go').textContent='レーススタート　 '+a.length+'P　›'
}
function padStatus(P){
 if(!P.conn?.open)return;
 let i=active?G.players.indexOf(P):players().indexOf(P),k=P.k;
 P.conn.send({t:'pst',ph:!active?'lobby':G.paused?'paused':G.phase,idx:i,p1:i===0,car:P.car,color:KART_COLORS[i],place:k?.place,lap:Math.max(1,k?.lap||1),laps:LAPS,item:ITEMS[k?.items[0]?.type]?.name||'',assist:P.assist,mine:pausedBy===P,by:'P'+(G.players.indexOf(pausedBy)+1)})
}
function attach(conn){
 let P;
 conn.on('data',d=>{
 if(!d||typeof d!=='object')return;
 if(!P&&d.t==='phello'){
 let name=String(d.name||'ゲスト').slice(0,10);
 P=controllers.find(p=>p.src==='cpu'&&p.name===name&&p.wasPad);
 if(!P&&(active||players().length>=4)){conn.send({t:'pdeny',why:active?'レース中です':'満員です。PCでキーボードの参加を解除できます'});return}
 if(!P){P=newPlayer({name,car:clamp(d.car|0,0,3),assist:true});controllers.push(P)}
 Object.assign(P,{src:'pad',conn,wasPad:true,pad:EMPTY_PAD(),prev:{}});
 let idx=players().indexOf(P);conn.send({t:'pok',idx,color:KART_COLORS[idx],name});
 machines.forEach((n,i)=>conn.send({t:'icon',n,i,k:4,img:''}));padStatus(P);refresh();return
 }
 if(!P||P.conn!==conn)return;
 if(d.t==='pin'){
 let a=d.a&&!P.pad.a,p=d.p&&!P.pad.p;
 padPacket(P,d);
 if(p&&active)pause(P);
 if(a&&players()[0]===P&&(!active||G.phase==='over'))start()
 }else if(d.t==='car'&&!active){P.car=clamp(d.v|0,0,3);refresh();padStatus(P)}
 else if(d.t==='pmenu'&&G.paused&&pausedBy===P)action(d.act)
 });
 function drop(){if(!P||P.conn!==conn)return;P.conn=null;if(active){P.src='cpu';if(pausedBy===P)pause(P)}else controllers.splice(controllers.indexOf(P),1);refresh()}
 conn.on('close',drop);conn.on('error',drop)
}
async function host(){
 if(Net.peer)return;
 $('room').hidden=false;$('digits').textContent='••••';setStatus('接続中…');
 try{
 await Promise.all([peerReady(),moduleURL('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js')]);
 let code=String(1000+Math.floor(Math.random()*9000)),peer=Net.peer=new Peer(PEER_PREFIX+code,Net.opts());
 peer.on('open',()=>{let q=qrcode(0,'M');q.addData(location.origin+location.pathname+'?pad='+code);q.make();$('qr').innerHTML=q.createImgTag(5,14);$('digits').textContent=code;setStatus('スマホでQRコードを読み取ってください');refresh()});
 peer.on('connection',attach);peer.on('disconnected',()=>{if(!peer.destroyed)peer.reconnect()});peer.on('error',e=>{setStatus(peerErrText(e.type,false));if(!peer.open)Net.close()});
 }catch{setStatus('スマホ接続にはインターネットが必要です')}
}
function pause(P){
 if(!active||G.phase==='over')return;
 G.paused=!G.paused;pausedBy=G.paused?P:null;showScreen(G.paused?'pause':null);
 $('assist').textContent='アシスト '+(P?.k?.assist?'ON':'OFF')
}
function action(act){
 if(act==='quit'){active=false;G.paused=false;G.phase='idle';for(let i=controllers.length-1;i>=0;i--)if(controllers[i].src==='cpu')controllers.splice(i,1);showScreen('title');refresh();$('fps').textContent='';return}
 if(act==='restart')return start();
 if(act==='resume')return pause(pausedBy);
 if(act==='assist'&&pausedBy){let P=pausedBy;P.assist=P.k.assist=!P.k.assist;$('assist').textContent='アシスト '+(P.assist?'ON':'OFF')}
}
function results(){
 showScreen('results');$('score').replaceChildren();
 for(let k of G.karts.slice().sort((a,b)=>a.place-b.place)){
 let d=document.createElement('div');d.textContent=k.place+'　'+k.name+'　'+(k.ft?clock(k.ft):'—');if(k.local)d.style.color='#ffd73d';$('score').append(d)}
}
function size(){
 let m=Math.min(devicePixelRatio,[.55,.76,1,1.5][quality],2160/innerHeight);
 const c=$('overlay');c.width=Math.round(innerWidth*m/2)*2;c.height=Math.round(innerHeight*m/2)*2;renderer?.size(c.width,c.height)
}
async function loadRaceView(){
 if(!window.SumidaView){
  for(let i=0;i<2&&!window.SumidaView;i++){
   try{await moduleURL('./sumida-view-2604.js'+(i?'?retry='+Date.now():''))}catch{}
  }
 }
 if(!window.SumidaView)throw Error('描画ファイルを取得できません。ネット接続を確認して再度スタートしてください。')
 const init=window.SumidaView.init
 try{return await init($('world'))}catch(e){
  if(Q.has('gl')||String(e).includes('.glb'))throw e
  const fresh=$('world').cloneNode(false);$('world').replaceWith(fresh)
  return await init(fresh,true)
 }
}
async function start(){
 if(busy)return;let a=players();
 if(!a.length||a.length>4)return setStatus('1〜4人で参加してください。');
 busy=true;active=false;setStatus('コースを準備中…');
 if(!IN.auto)try{audio??=new AudioContext();audio.resume()}catch{}
 let m=$('weather').selectedIndex;
 autoQ=!$('quality').selectedIndex;quality=autoQ?(a.length>1?1:2):$('quality').selectedIndex-1;
 try{
 mode=m;renderer??=await loadRaceView();renderer.weather(mode);
 reset(a);size();active=true;previous=performance.now();acc=elapsed=frames=fast=performanceAge=0;
 showScreen(null);setStatus('')
 }catch(e){setStatus(String(e));console.error(e.stack)}finally{busy=false}
}
function frame(now){
 requestAnimationFrame(frame);
 if(!active||G.paused||G.phase==='over')return;
 let delta=Math.max(0,(now-previous)/1000);previous=now;acc+=Math.min(.2,delta);
 for(let P of G.players)if(P.src==='pad'&&now-P.last>750)P.pad=EMPTY_PAD();
 while(acc>=DT){step();acc-=DT}
 if(G.phase==='over'){results();return}
 let c=$('overlay');
 try{renderer.draw(c,quality,mode)}catch(e){console.error(e.stack);action('quit');setStatus(String(e));return}
 elapsed+=delta;frames++;
 if(elapsed>=1){
 rate=frames/elapsed;performanceAge++;let st=renderer.stats;
 if(Q.has('fps'))$('fps').textContent=renderer.label+'　'+rate.toFixed(1)+' fps　'+st.calls+' draws　'+st.tris.toLocaleString()+' △　'+c.width+'×'+c.height;
 let prevQ=quality;if(autoQ&&performanceAge>2){fast=rate>57?fast+1:0;if(rate<46&&quality)quality--;if(fast>5&&quality<(G.players.length>1?2:3)){quality++;fast=0}if(prevQ!==quality)size()}
 elapsed=frames=0
 }
}
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;KB[e.code]=1;
 if(e.repeat)return;if(e.code==='Escape'||e.code==='KeyP')pause(G.players[0]);if(e.code==='Enter'&&(!active||G.phase==='over')&&$('padjoin').className!=='screen on')start()});
addEventListener('keyup',e=>KB[e.code]=0);
addEventListener('blur',()=>Object.keys(KB).forEach(k=>KB[k]=0));
addEventListener('resize',()=>{if(active)size()});
setInterval(()=>{
 if(Q.has('pad')||G.role==='pad')return;
 for(let p of controllers){
 if(p.src==='pad')padStatus(p);
 if(p.src==='gp'){let g=navigator.getGamepads()[p.gpIndex],bt=!!g?.buttons[9]?.pressed;if(bt&&!p.menuPressed)active?pause(p):start();p.menuPressed=bt}
 }
 if(!active){
 let pads=navigator.getGamepads?.()||[];
 for(let i=controllers.length-1;i>=0;i--)if(controllers[i].src==='gp'&&!pads[controllers[i].gpIndex]){controllers.splice(i,1);refresh()}
 for(let g of pads)if(g&&g.buttons.some(b=>b.pressed)&&players().length<4&&!controllers.some(p=>p.gpIndex===g.index)){controllers.push(newPlayer({src:'gp',gpIndex:g.index,name:'PAD '+(g.index+1),car:players().length%4}));refresh()}
 }
},120);
$('host').onclick=host;$('phone').onclick=()=>location.search='?pad=';
$('pjBack').onclick=()=>location.href=location.pathname;
$('pjGo').onclick=async()=>{try{await peerReady();padJoin($('pjCode').value,$('pjName').value||'ゲスト',0)}catch{$('pjErr').textContent='通信ライブラリを読み込めません'}};
$('go').onclick=$('again').onclick=start;$('leave').onclick=()=>action('quit');$('home').onclick=()=>pause(G.players[0]);
for(let a of ['resume','assist','restart','quit'])$(a).onclick=()=>action(a);
$('keyboard').onchange=$('vehicle').onchange=refresh;
if(Q.has('pad')){
 showScreen('padjoin');$('pjCode').value=Q.get('pad');$('pjName').value=store('cbk_name')||'';
 if($('pjCode').value.length===4)$('pjGo').click()
}else{
 $('weather').selectedIndex=3;refresh();requestAnimationFrame(frame);
 if(IN.auto){$('weather').selectedIndex=clamp(Number(Q.get('mode')??3),0,3);for(let i=1;i<Math.min(4,+Q.get('players')||1);i++)controllers.push(newPlayer({src:'cpu',name:'AUTO '+i,car:i}));start()}
}
