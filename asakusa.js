const art={}, sources=['shops','upper','temple','blossom','sky'];
function fetchArt(){return Promise.all(sources.map(async n=>{let img=art[n];if(img.complete&&img.naturalWidth)return;await new Promise((ok,no)=>{img.onload=ok;img.onerror=no})}))}
const verm=0xe03c1b,wood=0x613621,roof=0x263953,cream=0xffe6ba;
function face(b,A,B,C,D,id,u=0,v=0,w=1,h=1,color=0xffffff){
 const k=b.a.length/12; b.quad(A,B,C,D,color,id);
 for(let j=0;j<4;j++){b.a[(k+j)*12+9]=u+(j===1||j===2?w:0);b.a[(k+j)*12+10]=v+(j<2?h:0)}
}
function shrine(b,y,w,count){
 for(let f=0;f<count;f++){
 let d=w*(1-.07*f)/2,H=y+6.6*f;
 for(let a=0;a<4;a++){
 let t=PI*a/2,P=(x,h,z)=>[x*cos(t)+z*sin(t),H+h,z*cos(t)-x*sin(t)];
 face(b,P(-d*.7,-6,d*.7),P(d*.7,-6,d*.7),P(d*.7,0,d*.7),P(-d*.7,0,d*.7),21,0,.51,.5,.49);
 face(b,P(-d,-.4,d),P(d,-.4,d),P(d*.66,3,d*.66),P(-d*.66,3,d*.66),22,0,0,1,.29)
 }}
 if(count>1)b.rod([0,y,0],[0,y+count*6.6+7,0],.68,gold,2,12,.04)
}
function entrance(){
 let b=new Batch(),H=23.8;
 // Roof, relief beam, recessed bays, sculpted lantern and passage ceiling use independent depth.
 const xs=[-29,-12.1,-8.6,8.6,12.1,29],us=[.001,.358,.4,.6,.642,.999];
 for(let side of [-1,1]){
 let z=side*2.7;
 function panel(i,top,bottom,d,e=d){
 let l=xs[i],r=xs[i+1],y=H*(1-bottom),Y=H*(1-top);
 face(b,[l,y,d],[r,y,d],[r,Y,e],[l,Y,e],22,us[i],top,us[i+1]-us[i],bottom-top)
 }
 for(let i=0;i<5;i++){
 panel(i,.001,.235,z+side*2.45,0);
 panel(i,.235,.425,z+side*.36,z+side*2.45);
 if(i!==2)panel(i,.425,.999,z)
 }
 for(let s of [-1,1]){
 for(let x of [12.35,22.9]){
 b.rod([s*x,0,z],[s*x,14,z],.59,verm,0,24);
 for(let h of [.45,2,13])b.rod([s*x,h-.25,z],[s*x,h+.24,z],.63,h===2?gold:jet,2,24)}
 face(b,[s*12.2,0,-2.7],[s*12.2,0,2.7],[s*12.2,13,2.7],[s*12.2,13,-2.7],22,.31,.454,.042,.53);
 face(b,[s*23,0,-2.7],[s*23,0,2.7],[s*23,13,2.7],[s*23,13,-2.7],22,.31,.454,.042,.53);
 }
 }
 for(let i=0;i<20;i++){
 let z=i*.52-5;
 b.rod([-24,13.55,z],[24,13.55,z],.28,i%2?wood:verm,0,8)
 }
 let start=b.a.length/12;
 b.grid(60,32,(u,v)=>{let a=(u-.5)*TAU,t=v*2-1,r=4.49*Math.pow(Math.max(.01,1-t*t),.25)*(1+.008*sin(v*104));return [[r*sin(a),9.78+3.26*t,r*cos(a)],[sin(a),t*.72,cos(a)]]},0xffffff,22);
 for(let i=start;i<b.a.length/12;i++){let k=i*12;b.a[k+9]=.5+.09*b.a[k+3];b.a[k+10]=.592-.116*b.a[k+4]/.72}
 for(let h of [6.4,13.08]){b.rod([0,h-.3,0],[0,h+.3,0],1.94,gold,2,32);b.orb(0,h-.3,0,1.96,.14,1.96,jet,2,32)}
 return b.finish()
}
function avenues(){
 let list=[],rng=seed(523),N=Math.ceil(Track.L/40),L=Track.L/N;
 function add(b,s,range=162,kind='',p=[0,0,0],a=0){list.push({b:b.finish(),p,s,range,kind,a})}
 let gateS=53;
 list.push({b:entrance(),s:gateS,p:point(gateS),a:yaw(gateS),range:230});
 let sak=new Batch();face(sak,[-7.8,0,0],[7.8,0,0],[7.8,15.6,0],[-7.8,15.6,0],23);sak.finish();
 for(let i=0;i<N;i++){
 let S=i*L,b=new Batch(),rail=new Batch(),road=new Batch();
 for(let side of [-1,1]){
 const edge=s=>side>0?Track.wr(s):Track.wl(s),at=(s,d,y)=>point(s,side*(edge(s)+d),y);
 for(let j=0;j<24;j++){
 let a=S+j*L/24,e=a+L/24;
 if(Track.inGap(a))continue;
 if(side>0)road.quad(point(a,-Track.wl(a),0),point(a,Track.wr(a),0),point(e,Track.wr(e),0),point(e,-Track.wl(e),0),0xffffff,8);
 function strip(x,y,X,Y,c,m){road.quad(at(a,x,y),at(e,x,y),at(e,X,Y),at(a,X,Y),c,m)}
 strip(-1.22,.016,-1.09,.016,ivory,25);
 strip(-1,.03,-.12,.16,j%2?0xd42218:ivory,25);
 strip(-.12,.16,8,.16,0x646478,25);
 for(let y of [.42,.88,1.33])rail.rod(at(a,.31,y),at(e,.31,y),y>1?.079:.049,0x444555,2,7);
 if(!(j%2)){
 rail.rod(at(a,.31,.1),at(a,.31,1.51),.112,0x323340,2,10);
 rail.orb(...at(a,.31,1.52),.16,.16,.16,gold,2,10,6)
 }
 if(j%8===3){
 let v=a+3.6;
 face(rail,at(a,.15,.22),at(v,.15,.22),at(v,.15,1.37),at(a,.15,1.37),26,0,0,1,1,0xffffff)
 }
 }
 for(let j=0;j<4;j++){
 let a=S+j*L/4,e=a+L/4,s=(a+e)/2,[x,y,z]=point(s);
 if((x>174&&x<228)||(x>240&&side===1)||Math.abs(Track.ds(s,gateS))<8||Math.abs(Track.ds(s,253))<21)continue;
 let top=6.4+rng()*1.5,base=.1,which=(j+i+(side>0?1:0))%2?.5:0,U=rng()>.5?.5:0,V=rng()>.5?.5:0;
 function front(t1,t2,h1,h2,d1,d2,id,u,v,w,h){
 let p=a+(e-a)*t1,q=a+(e-a)*t2;
 face(b,at(p,d1,h1),at(q,d1,h1),at(q,d2,h2),at(p,d2,h2),id,u,v,w,h)
 }
 // Shop interiors recede between the end posts. Wrap side returns around the recessed counter.
 front(-.02,1.02,-.27,top,3.8,3.8,20,which+.002,.005,.496,.994);
 for(let t of [a,e]){
 let k=at(t,3.7,0);
 b.rod(k,at(t,3.7,top+4),.23,wood,0,10);
 face(b,at(t,2.58,0),at(t,6,0),at(t,6,top+3),at(t,2.58,top+3),21,U+.01,V+.05,.051,.435)
 }
 front(.005,.995,top*.593,top,2.48,2.48,20,which+.002,.004,.496,.405);
 front(0,1,top*.58,top*.596,3.85,2.47,20,which,.39,.5,.02);
 front(-.02,1.02,top-.12,top+.73,1.87,4.7,21,U,V,.5,.083);
 front(-.02,1.02,top+.65,top+4.57,4.56,4.56,21,U,V+.09,.5,.408);
 front(-.02,1.02,top+4.48,top+6.2,3.42,7.88,21,U,V,.5,.088);
 for(let t of [.1,.91]){
 let p=a+(e-a)*t;
 b.rod(at(p,1.96,top-.22),at(p,1.96,top-1.42),.037,gold,2,6);
 b.orb(...at(p,1.96,top-1.72),.4,.62,.4,0xff6532,27,14,12);
 for(let h of [-2.32,-1.12])b.orb(...at(p,1.96,top+h),.21,.087,.21,jet,2,10,5);
 }
 if((j+4*i+(side>0?2:0))%5===1)list.push({b:sak,p:at(s,2.2,-.18),s,range:175,kind:'sakura',a:yaw(s)+.45*side});
 }
 }
 add(rail,S+L/2,120);add(road,S+L/2,252,'road');add(b,S+L/2,208)
 }
 return list
}
