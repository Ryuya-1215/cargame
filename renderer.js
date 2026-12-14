import * as T from './three.webgpu.js'
import * as N from './three.tsl.js'
import {GLTFLoader} from './GLTFLoader.js'

export async function init(canvas,forceWebGL=Q.has('gl')){
 const r=new T.WebGPURenderer({canvas,forceWebGL,antialias:false})
 await r.init()
 const label='Three r'+T.REVISION+' '+(r.backend.isWebGPUBackend?'WebGPU':'WebGL2')
 console.log(label)
 const assets={},loader=new GLTFLoader()
 await Promise.all(['gate','market','sakura','fleet0','fleet1','fleet2','landmarks','ribbon'].map(async name=>{
  let g
  try{g=await loader.loadAsync('./'+name+'.glb')}
  catch{try{g=await loader.loadAsync('./'+name+'.glb?retry='+Date.now())}catch{throw Error(name+'.glb の読み込みに失敗しました。再度スタートしてください。')}}
  g.scene.traverse(o=>{if(o.isMesh)assets[o.name]=o.geometry})
 }))
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(57,1,.14,930),mirror=new T.PerspectiveCamera()
 const stats={calls:0,tris:0},rand=seed(831),night=N.uniform(1),wet=N.uniform(1)
 const hemi=new T.HemisphereLight(0xb7d3ff,0xffa177,1),sun=new T.DirectionalLight(0xffedcd,2),rim=new T.DirectionalLight(0x9bcbff,2)
 sun.position.set(6,10,5);rim.position.set(-5,5,-10);scene.add(hemi,sun,rim)
 const lights=Array.from({length:5},(_,i)=>new T.PointLight(i===4?0xffab7a:0xff863b,85,19,1.8));scene.add(...lights)
 const V=new T.Vector3(),high=N.uniform(new T.Color()),low=N.uniform(new T.Color())
 const grain=new T.DataTexture(Uint8Array.from({length:256*256*4},()=>rand()*255),256,256)
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.magFilter=T.LinearFilter;grain.generateMipmaps=true;grain.minFilter=T.LinearMipMapLinearFilter;grain.needsUpdate=true
 const noise=u=>N.texture(grain,u).r
 const skyMat=new T.MeshBasicNodeMaterial({side:T.BackSide,depthWrite:false,fog:false})
 const D=N.positionWorld.sub(N.cameraPosition).normalize(),u=D.xz.div(D.y.max(0).add(.13)).mul(.013)
 const clouds=noise(u).mul(.56).add(noise(u.mul(2.4)).mul(.25)).add(noise(u.mul(6)).mul(.14)).add(noise(u.mul(15)).mul(.05))
 skyMat.colorNode=N.mix(low,high,D.y.mul(2.15).add(clouds.sub(.5).mul(1.35)).clamp()).mul(clouds.mul(.85).add(.56))
 const sky=new T.Mesh(new T.SphereGeometry(805,40,28),skyMat);sky.renderOrder=-5;scene.add(sky)
 function pigment(paint){
  const m=paint?new T.MeshPhysicalNodeMaterial():new T.MeshStandardNodeMaterial()
  m.side=T.DoubleSide
  const tag=N.uv().x,c=N.attribute('color','vec4').rgb,metal=tag.add(2).abs().lessThan(.1),coat=tag.add(1).abs().lessThan(.1)
  const grainY=noise(N.positionWorld.xz.mul(.038).add(N.positionWorld.yy.mul(N.vec2(.16,.11))))
  m.colorNode=paint?N.select(coat,N.uniform(paint),c):c.mul(grainY.mul(.36).add(.77))
  m.emissiveNode=c.mul(tag.max(0)).mul(night)
  m.metalnessNode=N.select(metal,.72,.07)
  m.roughnessNode=N.select(metal,.22,N.select(coat,.23,.69))
  if(paint){m.clearcoatNode=N.select(coat,.94,.18);m.clearcoatRoughness=.19}
  return m
 }
 const common=pigment()
 const simple=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
 const c0=N.attribute('color','vec4').rgb
 simple.colorNode=N.vertexStage(c0.mul(N.normalWorld.y.mul(.26).add(.53).add(N.uv().x.max(0).mul(night))))
 const buffer=new T.RenderTarget(4,4,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const screen=new T.MeshBasicNodeMaterial({depthTest:false,depthWrite:false})
 const uv=N.screenUV,src=N.texture(buffer.texture,uv),base=src.rgb
 const halo=src.level(3).rgb.sub(.62).max(0).mul(.19).add(src.level(5).rgb.sub(.34).max(0).mul(.145))
 const rgb=base.add(halo).mul(.94)
 screen.colorNode=rgb.mul(rgb.add(.092)).div(rgb.mul(rgb.add(.52)).add(.109))
 const quad=new T.QuadMesh(screen)
 function place(name,p=[0,0,0],a=0,w=1,h=1,d=1,material=common){
  if(typeof name==='string'&&!assets[name])throw Error('Missing '+name)
  const o=new T.Mesh(assets[name]||name,material);o.position.set(...p);o.rotation.y=a;o.scale.set(w,h,d);scene.add(o);return o
 }
 const rt=new T.RenderTarget(640,360),asphalt=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
 const xy=N.positionWorld.xz, grit=noise(xy.mul(.53)),pool=noise(xy.mul(.0035)),wave=noise(xy.mul(N.vec2(.036,.105)))
 const st=N.vec2(N.viewportUV.x,N.viewportUV.y.oneMinus()).add(N.vec2(grit.sub(.5).mul(.009),wave.sub(.5).mul(.081).add(grit.sub(.5).mul(.031))))
 const refl=N.texture(rt.texture,st).rgb
 const tar=N.vec3(.038,.044,.069).mul(grit.add(.34)).mul(pool.add(.53))
 asphalt.colorNode=tar.add(refl.mul(pool.mul(.44).add(.28)).mul(wet))
 const road=place('Ribbon',undefined,0,1,1,1,asphalt)
 const floor=place(new T.PlaneGeometry(1600,1600),[0,-3,0],0,1,1,1,new T.MeshStandardMaterial({color:0x202c42}));floor.rotation.x=-PI/2
 const river=place(new T.PlaneGeometry(135,1480),[299,-1,0],0,1,1,1,new T.MeshStandardMaterial({color:0x276589,roughness:.27}));river.rotation.x=-PI/2
 const boats=[250,290,334].map(x=>place('Boat',[x,0,0]))
 const skyline=[]
 for(let id=0;id<4;id++)for(let sector=0;sector<6;sector++){
  const block=new T.InstancedMesh(assets['City'+id],simple,8)
  const tmp=new T.Object3D()
  for(let n=0;n<8;n++){
   const a=TAU*(n+sector*8+rand())/48,rad=412+id*57
   tmp.position.set(145+rad*sin(a),-5,rad*cos(a)-71)
   tmp.rotation.y=a;tmp.scale.set(4.5,.84+rand()*2.13,2.1);tmp.updateMatrix()
   block.setMatrixAt(n,tmp.matrix)
  }
  scene.add(block);skyline.push(block)
 }
 const fans=[],fixed=[],shops=[],trees=[],edges=[]
 for(let name in assets)if(name.startsWith('Edge'))edges.push([place(name),Number(name.slice(4))*52+26])
 function along(name,s,x,h=0,a=0,w=1,y=1,z=1){return place(name,point(s,x,h),yaw(s)+a,w,y,z)}
 for(let s=418;s<=534;s+=14)fixed.push(along('Torii',s,0))
 const gate=along('ThunderGate',53,0);along('Arch',892,0)
 place('Tower',[-38,-3,-367]);fixed.push(place('Pagoda',[-33,0,-169]),along('Hall',303,28,0,-PI/2),along('Pagoda',341,-26))
 for(let i=0;i<230;i++){
  const s=i*Track.L/230,a=yaw(s),k=Track.k(s)
  for(const j of [-1,1]){
   const x=j*13.2,bridge=s>834&&s<985||s>1402&&s<1550,bank=s>983&&s<1403&&j===1
   if(!bridge&&i%5===1)fans.push(along('Fans',s,j*10.56,.16,-j*PI/2))
   if(i%6===4&&!bridge&&!bank)fixed.push(along('Vend',s+3,j*11.26,.16,-j*PI/2))
   if((s>389&&s<551||s>655&&s<733)&&i%2===0)fixed.push(along('Grove',s,j*13.8,0,PI/2,1.3,1.52,1.3))
   if(bank&&i%6===0)fixed.push(along('Grove',s,14,0,PI/2))
   if(j===1&&s>1570&&s<2160&&i%3===0)fixed.push(along('Festival',s,0))
   if(!(s>389&&s<551||s>655&&s<733)&&!bridge&&!bank&&Math.abs(s-53)>9&&!(j===1&&s>280&&s<327)){
    const id=(i*17+(j===1?2:0))%4,w=Math.max(.56,1.037+x*k),h=.89+rand()*.28
    const front=along('Shop'+id,s,x,.13,-j*PI/2,w,h),far=along('Far'+id%3,s,x,.13,-j*PI/2,w,h)
    shops.push([front,far])
    if(i%3===(j===1?2:0))trees.push(along('Sakura',s,j*10.86,.11,rand()*6,.85,1,.89))
   }
   if(!bridge&&i%2===1)fixed.push(along('StreetLamp',s,j*10.17,.1,PI/2))
   if(Math.abs(k)>.006&&j*k>0||i===2&&j<0)fixed.push(along('Arrows',s,j*9.39,.38,-j*PI/2+(j>0?PI:0)))
  }
 }
 for(let x=-250;x<630;x+=22)for(let z=-510;z<361;z+=23){
  if(x>221&&x<365)continue
  let ok=true;for(let s=0;s<Track.L;s+=10){let [a,,b]=point(s);if((a-x)**2+(b-z)**2<32**2){ok=false;break}}
  if(ok)fixed.push(place('City'+Math.floor(rand()*4),[x,-4,z],rand()<.52?PI/2:0,1.65,.6+rand()*1.14,1.78))
 }
 const flat=c=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide})
 const pads=[...FEAT.dash,...FEAT.jump,{s:1433,d:0}].map(p=>{
  const o=along('Dash',p.s,-p.d,.08,0,p.s===1433?3:1)
  o.rotation.set((trackY(p.s+3)-trackY(p.s-3))/6,yaw(p.s),0,'YXZ');return o
 })
 const cars=KART_COLORS.map((c,i)=>{
  const m=pigment(new T.Color(i?c:'#f21324')),body=place('Racer0L0',undefined,0,1,1,1,m),head=place('Neko0',undefined,0,1,1,1,m);body.add(head)
  const shade=place(new T.CircleGeometry(1,27),[0,.032,0],0,1.51,2,1,new T.MeshBasicMaterial({color:0x030312,transparent:true,opacity:.73,depthWrite:false,side:T.DoubleSide}));shade.rotation.x=-PI/2;body.add(shade)
  const shield=place(new T.IcosahedronGeometry(2,2),[0,1,0],0,1,1,1,new T.MeshBasicMaterial({wireframe:true,color:0x55ffee,transparent:true,opacity:.3}));body.add(shield)
  const wing=new T.Mesh(assets.Wing,common);body.add(wing)
  return {body,head,shield,wing}
 })
 const cache=[],coin=assets.Medal,gem=assets.Mystery,ball=new T.SphereGeometry(.55,14,9)
 const gold=new T.MeshStandardMaterial({color:0xffbe28,emissive:0xd48208,metalness:.45,roughness:.24}),cyan=new T.MeshStandardMaterial({color:0x33eeff,emissive:0x106894,flatShading:true}),hot=flat(0xff3255)
 const gear={oil:[new T.CylinderGeometry(1.2,1.3,.07,18),flat(0x1d1232)],drone:[new T.OctahedronGeometry(.78),cyan],bomb:[new T.IcosahedronGeometry(.69,1),new T.MeshStandardMaterial({color:0x252745})],laser:[new T.CylinderGeometry(.15,.43,19),flat(0xff1468)],fire:[new T.IcosahedronGeometry(.51,0),flat(0xff7515)],frisbee:[new T.TorusGeometry(.61,.15,9,24).rotateX(PI/2),gold]}
 const ring=new T.TorusGeometry(1,.035,6,36).rotateX(PI/2)
 function move(k,q,t,back){
  const a=yaw(k.s)+k.psi*.22+(back?PI:0),p=point(k.s,-k.d,k.h),tilt=(trackY(k.s+10)-trackY(k.s-10))/20
  cam.position.set(p[0]+sin(a)*8.62,p[1]+4.33-tilt*8.62*cos(back?PI:0),p[2]+cos(a)*8.62)
  cam.rotation.set(-.14+tilt*(back?-1:1),a,0,'YXZ');cam.updateProjectionMatrix()
  sky.position.copy(cam.position)
  for(let o of skyline)o.visible=q>0||k.s>740&&k.s<1610
  const near=o=>cam.position.distanceToSquared(o.position)
  gate.visible=near(gate)<210**2
  for(let [o,f] of shops){let l=near(o);o.visible=l<[28,38,61,78][q]**2;f.visible=!o.visible&&l<(105+q*19)**2}
  for(let o of trees){o.visible=near(o)<(32+q*15)**2;if(o.visible)o.rotation.z=sin(t*1.6+o.position.z)*.011}
  for(let o of fans){o.visible=near(o)<58**2;o.userData.base??=o.position.y;if(o.visible)o.position.y=o.userData.base+.12*Math.abs(sin(t*5+o.position.x))}
  for(let o of fixed)o.visible=near(o)<(116+q*32)**2
  for(let [o,s] of edges)o.visible=Math.abs(Track.ds(k.s,s))<192
  for(let [i,b] of boats.entries())b.position.z=((t*5+260*i)%800)-400
  for(let i=0;i<4;i++){let s=Math.floor(k.s/20)*20+10+20*(i>>1);lights[i].position.set(...point(s,i%2?10:-10,4))}
  lights[4].position.set(p[0]+3,p[1]+4,p[2]+2)
  for(let v of G.karts){
   let {body,head,shield,wing}=cars[v.i];wing.visible=v.glide;body.position.set(...point(v.s,-v.d,v.h+.05))
   let l=near(body),lod=v===k&&q>0?0:l<35**2?1:2
   body.visible=l<115**2&&(v===k||l>24&&Math.abs(v.d-k.d)>1.65||l>85)&&(!v.stealthT||v===k)
   body.geometry=assets['Racer'+v.car+'L'+lod];head.geometry=assets['Neko'+lod]
   body.rotation.set((trackY(v.s+2)-trackY(v.s-2))*.25,yaw(v.s)+v.psi+v.spinT*12,v.trickAnim*10,'YXZ')
   head.rotation.z=(v.steerVis||0)*.17;head.rotation.y=(v.steerVis||0)*.25
   shield.visible=v.shieldT>0||v.rocketT>0;const scale=.62*(v.shrinkT?.55:1)
   body.scale.setScalar(scale);if(v.squashT)body.scale.y*=.35
   head.scale.setScalar(1.13);head.position.y=-.12
  }
  let n=0
  for(let arr of [G.coins,G.boxes,G.projs])for(let b of arr){
   if(b.on===false||Math.abs(Track.ds(b.s,k.s))>116)continue
   const c=arr===G.coins,m=arr===G.boxes,geo=c?coin:m?gem:gear[b.type]?.[0]||ball,mat=c||m?common:gear[b.type]?.[1]||hot
   const o=cache[n]??=place(geo,undefined,0,1,1,1,mat);n++
   o.scale.setScalar(c||m?.8:1);o.visible=true;o.geometry=geo;o.material=mat;o.position.set(...point(b.s,-b.d,b.type==="oil"?.08:(c||m?.98:b.h||.59)+.14*sin(t*4+b.s)));o.rotation.y=t*3+b.d
  }
  for(let e of fx){
   const o=cache[n]??=place(ring,undefined,0,1,1,1,hot);n++
   o.visible=true;o.geometry=ring;o.material=['emp','sonic','ink'].includes(e.k)?cyan:hot;o.scale.setScalar(.42+(t-e.t)*(e.r||6));o.position.set(...point(e.s,-e.d,.23+(t-e.t)*1.6))
  }
  for(;n<cache.length;n++)cache[n].visible=false
 }
 function weather(i){
  high.value.set([0x288aea,0x483789,0x080923,0x102856][i]);low.value.set([0xc3ebff,0xff9865,0x493b6c,0x998dcc][i])
  night.value=[.36,1.34,2,1.84][i];wet.value=i===3?1:.055
  hemi.intensity=[1.93,1.23,.46,.99][i];sun.intensity=[3,1.9,.45,1.22][i];rim.intensity=[1,1,1.25,1.84][i]
  scene.fog=new T.FogExp2([0xc1def6,0xffad81,0x262047,0x646997][i],.0037)
 }
 function render(camera){
  r.info.reset();r.render(scene,camera);stats.calls+=r.info.render.drawCalls;stats.tris+=r.info.render.triangles
 }
 function draw(c,q,mode){
  const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);stats.calls=stats.tris=0
  rects(c.width,c.height,G.players.length).forEach((rect,i)=>{
   let {x,y,w,h}=rect,P=G.players[i],k=P.k
   cam.aspect=w/h;move(k,q,G.raceT,P.lookBack)
   if(mode===3){
    rt.setSize(Math.ceil(w*.43),Math.ceil(h*.43))
    const trimmed=[]
    for(let o of skyline)o.visible=false
    for(let o of scene.children)if(o.visible&&o.material===common){
     if(o.geometry===assets.Pagoda||o.geometry===assets.Hall||o.geometry===assets.Tower||cam.position.distanceToSquared(o.position)>(q?103:60)**2&&!o.geometry.name.startsWith('Edge')){o.visible=false;trimmed.push(o)}
     else o.material=simple
    }
    for(let v of cars){v.body.visible=false}
    mirror.copy(cam);mirror.position.y=2*trackY(k.s)-cam.position.y;mirror.rotation.x=-cam.rotation.x
    road.visible=floor.visible=river.visible=false;r.setScissorTest(false);r.setRenderTarget(rt);render(mirror);r.setRenderTarget(null)
    road.visible=floor.visible=river.visible=true
    for(let o of trimmed)o.visible=true
    for(let o of scene.children)if(!o.isInstancedMesh&&o.material===simple)o.material=common
    move(k,q,G.raceT,P.lookBack)
   }
   if(q>=1&&G.players.length===1){
    buffer.setSize(w,h);r.setScissorTest(false);r.setRenderTarget(buffer);render(cam);r.setRenderTarget(null);r.setViewport(0,0,w,h);quad.render(r);stats.calls++;stats.tris++
   }else{
    r.setViewport(x,y,w,h);r.setScissor(x,y,w,h);r.setScissorTest(true);render(cam)
   }
   hud(ctx,rect,k,mode,i)
  })
 }
 return {label,stats,draw,weather,size:(w,h)=>r.setSize(w,h,false)}
}
