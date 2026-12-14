const machines=['AKANE 01','HAYATE 02','GAKU 03','RAIJIN 04'];
const steel=0xc4d1e2,jet=0x1d2332,gold=0xffb534,ivory=0xfff4da,red=0xe71829;
function vehicle(id,lod=0){
 let b=new Batch(),bike=id===1,dirt=id===2,gt=id===3,n=(bike?[56,26,12]:[44,20,10])[lod],r=n/2,X=bike?.34:gt?1.08:.95,Y=dirt?.58:.45;
 const ball=(x,y,z,w,h,d,c,m)=>b.orb(x,y,z,w,h,d,c,m,n,r),
 pipe=(a,e,r,c=steel,m=2)=>b.rod(a,e,r,c,m,n);
 b.box(0,Y,-.05,X*1.65,.18,2.38,jet,6);
 ball(0,Y+.26,-.64,X*.99,.47,1.14,red,1);
 ball(0,Y+.28,.84,X*.88,.558,bike?.64:.84,red,1);
 ball(0,Y+.29,.84,X*.24,.56,bike?.65:.85,ivory,3);
 ball(0,Y+.22,0,.49,.5,.5,jet,6);
 b.box(0,Y+.55,.39,.87,.61,.17,jet,6);
 b.box(0,Y+.78,-.59,.48,.22,.11,jet);
 for(let i=-1;i<=1;i++)b.orb(i*.145,Y+.81,-.52,.05,.05,.02,0x65ffe1,4,10,5);
 for(let s of [-1,1]){
 let x=s*X;
 if(!bike){
 for(let i=0;i<23;i++){let p=j=>[x*.86+.063*cos(j),.26+j*.027,1.26+.066*sin(j)];b.rod(p(i),p(i+1),.023,gold,2,7)}
 pipe([x*.34,.25,1.26],[x*1.12,.33,1.03],.06);
 for(let i=0;i<5;i++){let t=i*.061;b.orb(s*(.29+t*.2),1.213-t*.66,1.043+t,.16,.026,.057,0x151527,0,14,6)}
 }
 if(!bike){
 ball(x*.85,Y+.09,-.12,.34,.31,1.15,red,1);
 b.box(x*.98,Y-.06,0,.38,.15,1.48,jet,6);
 pipe([x*.34,Y-.04,.82],[x,Y+.03,.92],.08);
 if(dirt){pipe([x*.74,Y+.25,1.1],[x*.69,2.28,.6],.065,jet);pipe([x*.69,2.28,.6],[x*.72,Y+.19,-1],.065,jet)}
 }
 let z=gt?1.86:1.94;
 if(!bike){
 b.box(0,Y+.18,1.687,.46,.117,.037,0x65132a);
 b.box(0,Y+.18,1.716,.414,.082,.043,0xff391e,4);
 for(let i=0;i<5;i++){
 let u=i*.052;
 b.orb(s*.334,1.207-.56*u,1.022+u,.13,.022,.041,0x171323,0,14,6)}
 }
 pipe([x*.36,Y-.1,.85],[x*.56,Y-.04,z],.17);
 pipe([x*.56,Y-.04,z],[x*.56,Y-.04,z+.04],.17,steel,2);
 pipe([x*.56,Y-.04,z+.04],[x*.56,Y-.04,z+.041],.148,steel,2);
 ball(x*.56,Y-.04,z+.022,.145,.145,.025,0x131221,0);
 ball(x*.61,Y+.27,1.441,.155,.145,.105,steel,2);
 ball(x*.61,Y+.27,1.498,.125,.115,.09,0xff1524,4);
 ball(x*.61,Y+.27,1.58,.071,.061,.018,0xffba57,4);
 if(lod<2){
 for(let j=0;j<6;j++)b.box(s*X*.282,Y+.816-.036*j,1.03+j*.071,X*.24,.025,.039,jet);
 for(let j=0;j<6;j++)b.orb(s*.178,Y+.2+j*.075,1.64-j*j*.005,.024,.024,.021,steel,2,8,4);
 for(let j=0;j<10;j++)b.box(x*.72,Y-.095+j*.038,.54,.28,.02,.36,steel,2);
 for(let j=0;j<28;j++){let p=j=>[x*.8+.09*cos(j),Y+.04+j*.018,1.05+.09*sin(j)];b.rod(p(j),p(j+1),.023,gold,2,6)}
 }
 }
 if(gt||dirt){for(let s of [-1,1])b.box(s*.66,Y+.72,1.13,.08,.6,.18,jet);b.box(0,Y+1.04,1.17,2.62,.105,.48,red,1);for(let s of [-1,1])b.box(s*1.3,Y+1,1.17,.063,.31,.59,jet)}
 for(let x of bike?[0]:[-X*1.17,X*1.17])for(let z of [1,-1]){
 let Z=z*(bike?1.36:1.02),R=Y*(z>0?1:.91),w=bike?.26:z>0?.32:.27;
 b.grid(n*2,r,(u,v)=>{let a=u*TAU,h=(v-.5)*PI,q=R*(.78+.22*cos(h))-(lod<2&&Math.abs(sin(v*PI*5))<.13?.017:0);
 return [[x+w*sin(h),R+q*sin(a),Z+q*cos(a)],[sin(h),cos(h)*sin(a),cos(h)*cos(a)]]},0x222334,5);
 for(let s of [-1,1]){
 let A=x+s*w;
 pipe([x,R,Z],[A,R,Z],R*.78,jet,5);
 b.orb(A,R,Z,.024,R*.77,R*.77,jet,2,n,r);
 b.orb(A+s*.023,R,Z,.028,R*.51,R*.51,steel,2,n,r);
 for(let i=0;i<6;i++){let t=i*PI/3;b.rod([A+s*.062,R,Z],[A+s*.04,R+.67*R*cos(t),Z+.67*R*sin(t)],.043,gold,2,lod?5:12)}
 b.orb(A+s*.07,R,Z,.047,.1,.1,jet,2,10,6)
 }
 if(dirt)for(let i=0;i<24;i++)b.box(x,R+R*sin(i*PI/12),Z+R*cos(i*PI/12),w*1.65,.085,.085,jet,5);
 }
 return b.finish()
}
function rider(lod=0,turn=0){
 let b=new Batch(),n=[36,18,10][lod],o=(x,y,z,w,h,d,c,m)=>b.orb(x,y,z,w,h,d,c,m,n,n/2);
 o(0,1.26,0,.49,.55,.365,0x162749,6);
 for(let s of [-1,1]){
 o(.346*s,1.36,.017,.127,.234,.316,ivory,3);
 // Equal-length two-link arm IK with a lateral elbow pole.
 let shoulder=[.39*s,1.42,0],hand=[s*.36*cos(turn),1.32+s*.36*sin(turn),-.66],
 axis=hand.map((x,i)=>x-shoulder[i]),D=Math.hypot(...axis),u=axis.map(x=>x/D),pole=[s,-1,0],
 dot=pole.reduce((v,x,i)=>v+x*u[i],0),side=pole.map((x,i)=>x-dot*u[i]),
 height=Math.sqrt(Math.max(0,.41**2-D**2/4)),elbow=axis.map((x,i)=>shoulder[i]+.5*x+height*side[i]/Math.hypot(...side));
 b.rod(shoulder,elbow,.128,0x15244a,0,n);
 b.rod(elbow,hand,.11,red,1,n);o(...elbow,.129,.129,.129,0x142448,0);
 o(...hand,.145,.14,.12,ivory,3);b.rod([0,1.32,-.66],hand,.037,steel,2,6);
 b.rod([s*.31,2.19,0],[s*.52,2.66,-.02],.22,ivory,3,n,.035);
 }
 for(let j=0;j<20;j++){let p=i=>[.36*cos(i*TAU/20),1.32+.36*sin(i*TAU/20),-.66];b.rod(p(j),p(j+1),.044,jet,5,6)}
 o(.055*turn,1.99,0,.64,.59,.63,ivory,3);
 o(.055*turn,1.99,0,.225,.602,.64,red,1);
 o(0,1.709,0,.607,.118,.612,jet,2);
 o(0,2.016,-.318,.648,.32,.412,0x26374a,2);
 for(let s of [-1,1]){o(.59*s,1.94,0,.097,.171,.171,jet,2);o(.65*s,1.94,0,.054,.113,.113,gold,2)}
 for(let i=-3;i<=3;i++)b.orb(.13*i,1.7,.61*Math.sqrt(1-(i*.21)**2),.023,.022,.023,steel,2,8,4);
 return b.finish()
}
