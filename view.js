function camera(k,back=false){
 let a=yaw(k.s)+(back?PI:0)+k.psi*.24,p=point(k.s,-k.d,k.h);
 let cam=[p[0]+sin(a)*7.52,p[1]+3.05,p[2]+cos(a)*7.52];
 return {cam,a,tilt:.042-Math.atan((trackY(k.s+(back?-9:9))-trackY(k.s))/9),F:1.88-(k.boostT>0?.16:0)}
}
function decal(){
 let b=new Batch();b.quad([-2,0,2],[2,0,2],[2,0,-2],[-2,0,-2],0x111111,11);return b.finish()
}
function fleet(){
 let cars=machines.map((_,i)=>[0,1,2].map(l=>vehicle(i,l))),drivers=[0,1,2].map(l=>Array.from({length:7},(_,i)=>rider(l,(i-3)*.18))),shadow=decal();
 return function(k,cam,quality){
 let p=point(k.s,-k.d,k.h),a=yaw(k.s)+k.psi+(k.spinT>0?k.spinT*10:0),d=Math.hypot(p[0]-cam[0],p[2]-cam[2]);
 if(d>145)return [];
 let l=d<15&&quality>=2?0:d<36&&quality>0?1:2;
 let s=k.shrinkT>0?.57:1,size=[s,k.squashT>0?.4:s,s],color=rgb(parseInt(k.color.slice(1),16));
 return [{b:shadow,p:point(k.s,-k.d,.065),a,size,fx:true},{kind:k.local?"hero":"rival",b:cars[k.car][l],p,a,size,color},
 {b:drivers[l][clamp(3+Math.round(k.psi*6+k.drift*2),0,6)],p,a:a+k.psi*.22,roll:clamp(k.psi*.24+k.drift*.1,-.28,.28),size,color}]
 }
}
