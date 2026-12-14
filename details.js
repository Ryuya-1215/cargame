function special(){
 let g=new Batch();for(let s of [-1,1]){
 g.rod([s*.47,1.2,0],[s*1.88,3.19,0],.042,steel,2);
 g.quad([0,3.45,-1.31],[s*3.55,3,.16],[s*2.85,3,1.03],[0,3.45,.42],red,1);
 g.quad([0,3.46,-1.32],[s*3.53,3.01,.16],[s*3.64,3,.3],[0,3.46,-1.07],ivory,3)
 }
 let glider=g.finish();g=new Batch();
 for(let i=0;i<32;i++){let p=j=>[1.87*cos(j*PI/16),.84+.34*sin(j*PI/4),1.87*sin(j*PI/16)];g.rod(p(i),p(i+1),.038,0x33ffee,4,5)}
 let field=g.finish();g=new Batch();
 for(let i=0;i<12;i++){
 let s=i%2?1:-1;g.orb(s*(.35+.061*i),.37,1.5+.097*i,.053,.063,.17,i%3?0xff8024:0xfff195,4,5,4)
 }
 let sparks=g.finish();g=new Batch();
 for(let i=0;i<220;i++){let u=i/220;g.orb((i%2?1:-1)*(1.18+u*.73+rngLocal(i*14)*.39),.08+rngLocal(i)*u*.65,1.18+1.86*u,.008,.015,.05,0x87aacf,4,5,3)}
 function rngLocal(i){return .5+.5*sin(i*25.8)}
 let spray=g.finish();
 return function(arr,v,t,models,mode){
 let p=point(v.s,-v.d,v.h),a=yaw(v.s)+v.psi;
 if(v.glide)arr.push({p,a,b:glider,color:rgb(parseInt(v.color.slice(1),16))});
 if(v.shieldT>0||v.invT>0)arr.push({p,a:t*4,b:field});
 if(v.drift||v.boostT>0)arr.push({p,a,b:sparks,size:[1,1,1+sin(t*57)*.18]});
 if(mode===3&&v.v>7&&!v.air)arr.push({p,a,b:spray,size:[1,.8+.32*sin(t*37),1]});
 let slot=v.items[0];
 if(slot&&models[slot.type]){
 if(v.trailing)arr.push({p:point(v.s-2.5,-v.d,.8),a,b:models[slot.type]});
 if(slot.tri&&PROTECT3[slot.type])for(let i=0;i<slot.n;i++){
 let f=t*3+i*TAU/slot.n;
 arr.push({p:point(v.s+2.25*sin(f),-v.d+2.25*cos(f),1.02),a:f,b:models[slot.type]})}
 }
 }
}
