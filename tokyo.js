function landmarks(mode){
 let list=[],b=new Batch(),rng=seed(1215);
 function add(p=[0,0,0],kind='',s=null,range=390){list.push({b:b.finish(),p,kind,s,range});b=new Batch()}
 b.box(-170,-1.69,-60,682,2.4,810,0x806f60);
 b.box(461,-1.69,-60,462,2.4,810,0x8c8275);
 b.box(148,-.47,-60,46,.42,650,0x766e61);
 b.box(156,-.47,-293,125,.42,75,0x928375);
 add([0,0,0],'ground');
 b.orb(0,0,0,590,590,590,climates[mode][0],12,32,16);add([0,0,0],'sky');
 b.box(0,7.5,0,48,15,28,verm,0,57);shrine(b,16,61,1);
 for(let i=-4;i<=4;i++)b.rod([i*5,0,15],[i*5,16,15],.81,verm,0,12);
 for(let y of [2,12,14])b.box(0,y,16,48,1,1,cream);
 for(let j=0;j<7;j++)b.box(0,.27*j,20-j,46,.37,4,0x9b9795);
 add([0,0,-347]);shrine(b,6,20,5);b.box(0,3,0,14,6,12,verm);
 add([-32,0,-265]);
 b.box(202,-5,-56,78,2,643,0x409cc1,2);
 for(let i=0;i<520;i++)b.box(172+rng()*63,-3.96,-352+rng()*592,1+rng()*4,.08,.23,0x99deec);
 add();
 for(let side of [-1,1])for(let i=0;i<27;i++){
 let p=i=>[163+i*3.4,6.3+sin(i*PI/27)*10,-130+12*side];
 b.rod(p(i),p(i+1),.6,verm);b.rod(p(i),[163+i*3.4,5,-130+12*side],.16,verm);
 }
 b.box(209,16.3,-130,2,.81,26,verm);
 for(let i=0;i<27;i++){let x=163+i*3.4,y=trackY(Track.sAt(x,-130));b.box(x,y-.88,-130,3.55,1.24,25,verm);
 for(let t of [-1,1])b.box(x,y-.37,-130+t*12,.29,1,1,cream)}
 add();
 b.box(0,0,0,6,1.9,19,ivory);b.box(0,1.61,0,5,1.91,15,roof,0,21);b.box(0,2.7,0,5.7,.3,16,ivory);add([196,-3,0],'boat');
 for(let i=0;i<24;i++)for(let j=0;j<2;j++)b.at(...point(j*.86,i*.91-10.4,.039),yaw(0)).box(0,0,0,.92,.035,.87,(i+j)%2?ivory:jet);
 for(let q of FEAT.dash)b.at(...point(q.s+3,-q.d,.063),yaw(q.s)).quad([-3,0,3],[3,0,3],[3,0,-3],[-3,0,-3],0xffffff,7,31);
 for(let q of [...FEAT.jump,{s:FEAT.glide.top}])b.at(...point(q.s,0,.115),yaw(q.s)).quad([-10,0,2],[10,0,2],[10,.36,-1],[-10,.36,-1],0x57ffef,7,19);
 add();
 for(let i=0;i<Track.L;i+=18){
 let x=Track.wr(i)+.7;
 b.at(...point(i,x),yaw(i));
 b.box(0,3,0,.15,6,.17,jet);b.box(-.61,5.95,0,1.35,.17,.22,jet);
 b.orb(-1.11,5.72,0,.27,.39,.27,0xffd183,27,12,8);
 for(let y of [5.34,6.1])b.orb(-1.11,y,0,.31,.095,.31,jet,2);
 for(let j=0;j<4;j++){let x=-1.11+.22*sin(j*PI/2),z=.22*cos(j*PI/2);b.rod([x,5.37,z],[x,6.11,z],.024,wood)}
 if(i%36===0)b.at(...point(i,-7,.038),yaw(i)).quad([-.51,0,.51],[.51,0,.51],[.51,0,-.51],[-.51,0,-.51],0xeeeeee,0,56)
 }add();
 return list
}
function pickupModels(){
 let entries={},b=new Batch();b.box(0,0,0,1.66,1.66,1.66,0xffffff,7,30);entries.box=b.finish();
 for(let [i,key] of Object.keys(ITEMS).entries()){
 b=new Batch();let c=[gold,verm,0xff9928,0x60efbf,0x9b65ff,0xff5895][i%6];
 if(key==='coin'){b.orb(0,0,0,.57,.57,.128,gold,2,20,10);b.box(0,0,0,.16,.76,.29,0xfff593,4)}
 else if(['nitro','gold','nitro3'].includes(key)){
 let color=key==='gold'?gold:0x168ef2;
 b.rod([0,-.55,0],[0,.52,0],.37,color,2,16);
 for(let y of [-.5,.51])b.orb(0,y,0,.39,.09,.39,steel,2);
 b.box(0,.64,0,.21,.23,.21,verm);b.box(0,0,.36,.25,.43,.075,ivory,4)
 }
 else if(['frisbee','sonic','ring','emp','shield'].includes(key)){
 for(let i=0;i<18;i++){let p=j=>[cos(j*TAU/18)*.7,sin(j*TAU/18)*.7,0];b.rod(p(i),p(i+1),.115,c,4,8)}
 if(key==='frisbee'||key==='shield')b.orb(0,0,0,.73,.73,.19,steel,2);
 if(key==='emp')b.box(0,0,0,.14,1.22,.13,gold,4);
 if(key==='sonic')b.rod([0,0,0],[0,0,.6],.69,verm,0,18,.24)
 }
 else if(key==='rocket'||key==='laser'||key==='fire'){
 b.orb(0,0,0,.42,.42,.92,key==='fire'?gold:ivory,3);
 b.orb(0,0,-.54,.35,.35,.51,verm,1);
 for(let s of [-1,1])b.box(s*.46,0,.43,.37,.11,.5,c,4);
 b.orb(0,0,.94,.24,.24,.53,0xff8822,4)
 }
 else if(key==='oil')b.orb(0,-.73,0,1.3,.12,1.3,jet,2);
 else {b.orb(0,0,0,.58,.58,.58,key==='bomb'?jet:c,2);
 for(let j=0;j<3+i%6;j++){let a=j*TAU/(3+i%6);b.orb(.59*cos(a),.59*sin(a),0,.12,.12,.14,c,4,6,4)}
 if(key==='drone')for(let s of [-1,1])b.orb(s*.71,.32,0,.5,.08,.5,jet);
 if(key==='bomb')b.rod([0,.31,0],[.25,.84,0],.07,gold,4)}
 entries[key]=b.finish()
 }
 b=new Batch();b.orb(0,0,0,.175,.175,.175,0xffb137,4,6,4);entries.spark=b.finish();return entries
}
function world(mode){
 const extras=special(),city=avenues().concat(landmarks(mode)),fleetDraw=fleet(),models=pickupModels();
 return function(k,cam,q,time){
 let a=yaw(k.s)+k.psi*.24,back=(cam[0]-point(k.s,-k.d)[0])*sin(a)+(cam[2]-point(k.s,-k.d)[2])*cos(a)<0;if(back)a+=PI;
 let arr=[],near=(s,d)=>Math.abs(Track.ds(k.s,s))<d;
 for(let o of city){
 if(o.s!=null&&(!near(o.s,o.range*(.65+.117*q))||Track.ds(k.s,o.s)*(back?-1:1)<-42))continue;
 
 if(o.kind==='sky')arr.push({...o,p:cam});
 else if(o.kind==='flag'||o.kind==='lantern')arr.push({...o,roll:.13*sin(time*3+o.s)});
 else if(o.kind==='bird')arr.push({...o,p:[o.p[0]+sin(time+o.s)*5,o.p[1]+sin(time*2),o.p[2]+cos(time+o.s)*5],roll:.37*sin(time*9)});
 else if(o.kind==='boat')arr.push({...o,p:[194,-3,90-time*4%189]});
 else if(o.kind==='sakura')arr.push({...o,a:a,roll:.006*sin(time*2+o.s)});
 else arr.push(o)
 }
 for(let v of G.karts){
 let d=Track.ds(k.s,v.s)*(back?-1:1);
 if(v!==k&&(v.stealthT>0||d< -1.6||d>120))continue;
 extras(arr,v,time,models,mode);let group=fleetDraw(v,cam,v===k?q:q===3?2:d<18&&q>=2?1:0);for(let part of group)if(part.kind)part.kind=v===k?"hero":"rival";arr.push(...group)
 }
 for(let e of [...G.boxes,...G.coins,...G.projs]){
 if(e.on===false||!near(e.s,105))continue;
 let t=e.type||(G.boxes.includes(e)?'box':'coin');
 if(e.type&&t!=='oil')for(let j=1;j<=4;j++)arr.push({b:models.spark,p:point(e.s-j*.49,-e.d,.89+.1*sin(time*19+j)),size:[.8,.8,1.2]});
 arr.push({b:models[t]||models.ball,p:point(e.s,-e.d,t==='box'?1.39+.22*sin(time*3+e.d):.92),a:time*2.7,roll:t==='box'?.24:0})
 }
 for(let e of fx){let dt=time-e.t;for(let i=0;i<12;i++)arr.push({b:models.spark,p:point(e.s+dt*7*cos(i*2.4),-e.d+dt*7*sin(i*2.4),.35+sin(dt*4)*i*.25),fx:true})}
 return arr
 }
}
