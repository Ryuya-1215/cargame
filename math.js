class Vec{
 constructor(x=0,y=0,z=0){this.set(x,y,z)}
 set(x,y,z){Object.assign(this,{x,y,z});return this}
 copy(v){return this.set(v.x,v.y,v.z)}
 subVectors(a,b){return this.set(a.x-b.x,a.y-b.y,a.z-b.z)}
 multiplyScalar(f){return this.set(this.x*f,this.y*f,this.z*f)}
 addScaledVector(b,f){return this.set(this.x+b.x*f,this.y+b.y*f,this.z+b.z*f)}
 fromArray(a,i){return this.set(a[i],a[i+1],a[i+2])}
 normalize(){return this.multiplyScalar(1/(Math.hypot(this.x,this.y,this.z)||1))}
 crossVectors(a,b){return this.set(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x)}
}
class Spline{
 constructor(p){
 let n=p.length,a=this.points=[],d=this.dist=[],L=0,last;
 for(let i=0;i<n;i++){
 let [w,x,y,z]=[-1,0,1,2].map(j=>p[(i+j+n)%n]),len=(v,u)=>Math.sqrt(Math.hypot(v.x-u.x,v.y-u.y,v.z-u.z))||1,
 l=len(w,x),m=len(x,y),r=len(y,z);
 for(let j=0;j<20;j++){
 let t=j/20,f=k=>{let A=x[k],B=y[k],u=m*((A-w[k])/l-(B-w[k])/(l+m)+(B-A)/m),v=m*((B-A)/m-(z[k]-A)/(m+r)+(z[k]-B)/r);return A+t*(u+t*(3*(B-A)-2*u-v+t*(2*(A-B)+u+v)))};
 let q=new Vec(f('x'),f('y'),f('z'));if(last)L+=len(last,q)**2;d.push(L);a.push(last=q)
 }}
 a.push(p[0]);d.push(this.L=L+Math.hypot(last.x-p[0].x,last.y-p[0].y,last.z-p[0].z))
 }
 getLength(){return this.L}
 getSpacedPoints(n){let j=1,d=this.dist,a=this.points;return Array.from({length:n+1},(_,i)=>{let l=i*this.L/n;while(j<d.length-1&&d[j]<l)j++;return new Vec().subVectors(a[j],a[j-1]).multiplyScalar((l-d[j-1])/(d[j]-d[j-1]||1)).addScaledVector(a[j-1],1)})}
}
const sin=Math.sin,cos=Math.cos,PI=Math.PI,TAU=PI*2;
function point(s,x=0,y=0){let a=Track.world(s,-x,y,new Vec());return [a.x,a.y,a.z]}
function yaw(s){let [x,,z]=point(s),[X,,Z]=point(s+0.5);return Math.atan2(x-X,z-Z)}
function seed(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
function rgb(c){return [(c>>16)/255,(c>>8&255)/255,(c&255)/255]}
class Batch{
 constructor(){this.a=[];this.i=[];this.at()}
 at(x=0,y=0,z=0,t=0){this.x=x;this.y=y;this.z=z;this.c=cos(t);this.s=sin(t);return this}
 vertex([x,y,z],[a,b,d],c,m,u=0,v=0,t=0){
 this.a.push(this.x+x*this.c+z*this.s,this.y+y,this.z-x*this.s+z*this.c,a*this.c+d*this.s,b,-a*this.s+d*this.c,...rgb(c),((t%8)+.012+.976*u)/8,((t>>3)+.012+.976*v)/8,m)}
 quad(A,B,C,D,col,m=0,t=0){
 let k=this.a.length/12,n=new Vec().crossVectors(new Vec(...B).subVectors(new Vec(...B),new Vec(...A)),new Vec().subVectors(new Vec(...D),new Vec(...A))).normalize(),N=[n.x,n.y,n.z];
 for(let [j,v] of [A,B,C,D].entries())this.vertex(v,N,col,m,+(j==1||j==2),+(j<2),t);
 this.i.push(k,k+1,k+2,k,k+2,k+3)}
 box(x,y,z,w,h,d,c,m=0,t=0){
 let a=x-w/2,b=x+w/2,l=y-h/2,u=y+h/2,f=z+d/2,r=z-d/2;
 this.quad([a,l,f],[b,l,f],[b,u,f],[a,u,f],c,m,t);
 this.quad([b,l,r],[a,l,r],[a,u,r],[b,u,r],c,m,t);
 this.quad([b,l,f],[b,l,r],[b,u,r],[b,u,f],c,m,t);
 this.quad([a,l,r],[a,l,f],[a,u,f],[a,u,r],c,m,t);
 this.quad([a,u,f],[b,u,f],[b,u,r],[a,u,r],c,m);
 this.quad([a,l,r],[b,l,r],[b,l,f],[a,l,f],c,m)}
 grid(n,r,fn,c,m,t=0){
 let k=this.a.length/12;for(let j=0;j<=r;j++)for(let i=0;i<=n;i++){
 let [p,N]=fn(i/n,j/r);this.vertex(p,N,c,m,i/n,1-j/r,t);
 if(i<n&&j<r){let a=k+j*(n+1)+i;this.i.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1)}}}
 orb(x,y,z,w,h,d,c,m=0,n=12,r=8,t=0){
 this.grid(n,r,(u,v)=>{let a=(u-.5)*TAU,b=(v-.5)*PI,X=sin(a)*cos(b),Y=sin(b),Z=cos(a)*cos(b),N=new Vec(X/w,Y/h,Z/d).normalize();return [[x+X*w,y+Y*h,z+Z*d],[N.x,N.y,N.z]]},c,m,t)}
 rod(A,B,r,c,m=0,n=8,r2=r){
 let V=new Vec().subVectors(new Vec(...B),new Vec(...A)).normalize(),U=new Vec().crossVectors(V,Math.abs(V.y)<.9?new Vec(0,1,0):new Vec(0,0,1)).normalize(),W=new Vec().crossVectors(U,V);
 this.grid(n,1,(u,v)=>{let a=u*TAU,N=['x','y','z'].map(k=>cos(a)*W[k]+sin(a)*U[k]);return [N.map((e,i)=>(v?B:A)[i]+e*(v?r2:r)),N]},c,m)}
 finish(){this.a=new Float32Array(this.a);this.i=new Uint32Array(this.i);return this}
}
