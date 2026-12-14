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
