function rects(w,h,n){
 let W=n>2?w/2:w,H=n>1?h/2:h;
 return Array.from({length:n},(_,i)=>({x:n>2?i%2*W:0,y:n>2?(i>>1)*H:i*H,w:W,h:H}))
}
function clock(t){return Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0')}
function hud(g,{x,y,w,h},k,mode,i){
 let t=G.raceT,W=w*540/h;
 g.save();g.translate(x,y);g.scale(h/540,h/540);g.beginPath();g.rect(0,0,W,540);g.clip();
 let gradient=g.createRadialGradient(W/2,245,140,W/2,245,W*.61);gradient.addColorStop(0,'#00000000');gradient.addColorStop(1,'#0c0c2b64');g.fillStyle=gradient;g.fillRect(0,0,W,540);
 function text(s,x,y,size,c='#fff',align='left'){
 g.font='italic 1000 '+size+'px Arial,"Yu Gothic",sans-serif';g.textAlign=align;g.fillStyle=c;g.shadowColor='#080c22';g.shadowBlur=5;g.shadowOffsetY=2;g.fillText(s,x,y);g.shadowBlur=g.shadowOffsetY=0}
 function plate(x,y,w,h,c='#10152ee5'){g.fillStyle=c;g.beginPath();g.moveTo(x+8,y);g.lineTo(x+w,y);g.lineTo(x+w-8,y+h);g.lineTo(x,y+h);g.fill()}
 if(mode===3||k.boostT>0||k.drift){
 let rain=mode===3;
 g.lineWidth=1.5;g.strokeStyle=rain?'#b4eaff43':k.drift?'#ffa12b':'#9dffff88';g.beginPath();
 for(let j=0;j<125;j++){
 let a=j*7.7,r=170+((j*351+t*581)%434),u=rain?j*58.9%W:W/2+r*cos(a)*1.44,v=rain?(j*69+t*855)%540:240+r*sin(a);
 g.moveTo(u,v);g.lineTo(u+(rain?-3:32*cos(a)),v+(rain?17:32*sin(a)))
 }g.stroke();
 if(rain){g.strokeStyle='#e3f7ff36';g.lineWidth=5;g.beginPath();g.arc(W/2,606,505,-2.61,-2.6+2.1*(.5+.5*sin(t*4)));g.stroke()}
 }
 if(mode===3&&k.v>9&&!k.h){
  g.fillStyle='#ceeaff65'
  for(let side of [-1,1])for(let n=0;n<94;n++){
   const j=(n*.37853+t*2.35)%1,d=sin(n*41)*j*37
   g.globalAlpha=(1-j)*Math.min(1,k.v/32)
   g.beginPath();g.arc(W/2+side*((k.car===1?10:98)+j*68+d),454+j*95-j*(1-j)*(150+sin(n*72)*173),.53+j*1.35,0,TAU);g.fill()
  }g.globalAlpha=1
 }
 if(k.inkT>0){g.fillStyle='#070927ef';for(let j=0;j<11;j++){g.beginPath();g.arc(W/2+sin(j*3.4)*W*.25,210+cos(j*7)*112,42+j*4,0,TAU);g.fill()}}
 if(G.flash>t){g.fillStyle='#ffffffaa';g.fillRect(0,0,W,540)}
 plate(25,24,147,36);plate(25,24,46,36,'#e63031');text('P'+(i+1),35,48,18);text('LAP',77,47,14,'#a4bacd');text(Math.max(1,Math.min(3,k.lap))+' / 3',112,50,21);
 plate(25,65,84,29);text('●',37,86,20,'#ffcb32');text(('0'+k.coins).slice(-2),66,86,19);
 for(let j=0;j<2;j++){let v=k.items[j];plate(W-97-j*58,24,66,55,j?'#172339b0':'#10152ee5');text(v?ITEMS[v.type]?.icon||'✦':k.roul>0?'?':'–',W-65-j*58,61,28,'#fff','center');if(v?.n>1)text('×'+v.n,W-54-j*58,75,13)}
 text(clock(t),W/2,43,21,'#fff','center');
 let l=W-153;
 g.beginPath();for(let j=0;j<Track.L;j+=7){let [X,,Z]=point(j);g.lineTo(W-126+X*.19,194+Z*.19)}
 g.closePath();g.strokeStyle='#10142a99';g.lineWidth=8;g.stroke();g.strokeStyle='#fffef1e3';g.lineWidth=3;g.stroke();
 for(let p of [...G.karts,k]){let [X,,Z]=point(p.s);g.fillStyle=p===k?'#ffcd32':p.color;g.beginPath();g.arc(W-126+X*.19,194+Z*.19,p===k?6:3,0,TAU);g.fill();g.lineWidth=1.4;g.stroke()}
 plate(24,480,118,32);text(k.place,39,500,78,'#ffd43b');text('/ 12',k.place<10?92:115,503,18);
 plate(l,470,128,42);text(Math.round(k.v*3.6),W-81,502,31,k.boostT>0?'#62ffff':'#fff','right');text('km/h',W-73,499,14);
 plate(l,515,Math.max(9,124*Math.min(1,k.v/42)),4,'#47ffdf');
 let s=G.paused?'PAUSE':G.phase==='countdown'?String(3-Math.floor(G.cdT)):t<.84?'GO!':k.finished?'FINISH':k.until>t?k.msg:'';
 if(s)text(s,W/2,191,s.length>6?25:66,'#ffdf45','center');
 if(G.players.length>1){g.strokeStyle='#070e20';g.lineWidth=5;g.strokeRect(0,0,W,540)}
 g.restore()
}
