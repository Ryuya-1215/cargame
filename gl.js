const climates=[
 [0x499cef,0xffedde,0xffefd7,0xaec8f4],
 [0x865aa8,0xffbf84,0xffad6b,0xcd92a4],
 [0x0d113b,0x535598,0x6773ac,0x5c678d],
 [0x25365b,0x94a9c5,0xa7bedb,0x7289ac]];
function nativeGL(canvas,mode){
 const g=canvas.getContext('webgl2',{antialias:true,preserveDrawingBuffer:true,alpha:false});if(!g)throw Error('WebGL2 が必要です');
 const prog=g.createProgram();
 function shader(k,s){let a=g.createShader(k);g.shaderSource(a,'#version 300 es\nprecision highp float;\n'+s);g.compileShader(a);if(!g.getShaderParameter(a,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(a));g.attachShader(prog,a)}
 shader(g.VERTEX_SHADER,`
 layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in vec3 uv;
 uniform vec3 cam,org,scale,paint;uniform vec4 eye,rot;uniform float aspect,flip,F;
 out vec3 N,C,P,U,local;
 vec3 turn(vec3 a){float x=a.x*rot.z-a.y*rot.w;return vec3(x*rot.x+a.z*rot.y,a.y*rot.z+a.x*rot.w,-x*rot.y+a.z*rot.x);}
 void main(){local=p;P=turn(p*scale)+org;P.y*=flip;N=turn(n);C=uv.z==1.?paint:c;U=uv;
 vec3 a=P-cam;float d=-a.x*eye.y-a.z*eye.x;
 float z=d*eye.z-a.y*eye.w;gl_Position=vec4((a.x*eye.x-a.z*eye.y)*F/aspect,(a.y*eye.z+d*eye.w)*F,z*1.00045-.35,z);}`);
 shader(g.FRAGMENT_SHADER,`
uniform sampler2D tex,shops,upper,temple,blossom,skyMap,reflection;
uniform vec3 cam,org,fog,sun,ambient;uniform float flip,rain,time,night,sceneMode;
uniform vec2 viewport;uniform vec3 kart;
in vec3 N,C,P,U,local;
out vec4 outC;
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
vec3 climate(vec3 c){
 if(sceneMode==0.)return pow(c,vec3(.69))*vec3(1.,1.02,1.05)+vec3(.032,.036,.055);
 if(sceneMode==1.)return pow(c,vec3(.86))*vec3(1.11,1.,.96)+vec3(.03,.01,.03);
 if(sceneMode==2.)return c*vec3(.9,.92,1.)*.84;
 return c;
}
vec3 skybox(vec3 r){
 vec2 uv=vec2(.60+atan(r.x,-r.z)/2.12,.845-asin(clamp(r.y,-1.,1.))*1.72);
 float ax=uv.x;
 if(ax>.995)ax=.792+abs(mod(ax-.995,.406)-.203);
 if(ax<.005)ax=.204-abs(mod(.005-ax,.398)-.199);
 vec3 c=texture(skyMap,vec2(ax,clamp(uv.y,.002,.998))).rgb;
 if(sceneMode==0.)c=mix(c,vec3(.32,.68,1.)+c*.55,smoothstep(.04,.31,r.y));
 if(sceneMode==1.)c=mix(c,vec3(.65,.24,.14)+c*.6,smoothstep(.07,.34,r.y));
 return climate(c);
}
vec3 env(vec3 r){
 vec2 uv=vec2(fract(atan(r.x,r.z)*.81),clamp(.65-r.y*.88,.04,.94));
 vec3 house=textureLod(shops,uv,2.4).rgb;
 return mix(mix(vec3(.07,.08,.113),house,smoothstep(-.4,.15,r.y)),skybox(r),smoothstep(.41,.72,r.y));
}
void main(){
 vec3 n=normalize(N),v=normalize(cam-P),l=normalize(vec3(.56,.82,.39)),r=reflect(-v,n);
 float mat=floor(U.z+.5),dist=distance(cam,P);
 if(mat==12.){outC=vec4(skybox(vec3(-v.x,-v.y*flip,-v.z)),1.);return;}
 vec3 c=C*texture(tex,U.xy).rgb;
 float spec=pow(max(0.,dot(normalize(l+v),n)),76.);
 float f=pow(clamp(1.-abs(dot(v,n)),0.,1.),3.);
 vec3 sky=mix(vec3(.08,.09,.16),vec3(.69,.86,1.),smoothstep(-.15,.22,r.y))*ambient;
 vec3 light=ambient*(.5+.24*n.y)+sun*.76*max(0.,dot(n,l));
 float alpha=1.;
 vec3 o=c*light;
 if(mat==20.)o=texture(shops,U.xy).rgb;
 if(mat==21.)o=texture(upper,U.xy).rgb;
 if(mat==22.||mat==23.){
 o=mat==22.?texture(temple,U.xy).rgb:texture(blossom,U.xy).rgb;
 if(o.g>max(o.r,o.b)*1.13)discard;
 o.g=min(o.g,max(o.r,o.b));
 if(mat==23.)o*=vec3(.83,.71,.87);
 }
 if(mat>=20.&&mat<=23.)o=climate(o*1.02);
 if(mat==26.){
 vec2 t=U.xy;
 float d=abs(fract(t.x*3.1+abs(t.y-.5)*.57*sign(N.x+.01))-.5);
 o=mix(vec3(.035,.06,.12),vec3(.18,1.,1.),(1.-smoothstep(.07,.135,d))*(1.-smoothstep(.33,.41,abs(t.y-.5))));
 }
 if(mat==27.){o=vec3(1.2,.11,.015)+vec3(.2,.33,.09)*max(0.,dot(v,n));o*=.93+.07*sin(P.y*80.);}
 if(mat==25.){o=C*(.52+.42*noise(P.xz*84.))+vec3(.08,.1,.18);if(rain>.5)o+=texture(reflection,gl_FragCoord.xy/viewport).rgb*.25;}
 if(mat==8.){
 vec2 p=P.xz,t=gl_FragCoord.xy/viewport;
 float grit=hash(floor(p*320.)),base=noise(p*.71)*.55+.27*noise(p*2.7)+.18*noise(p*11.);
 float wet=smoothstep(.31,.67,base);
 float ripple=0.;
 if(rain>.5){
 vec2 tile=p*2.5;
 float phase=fract(time*1.83+hash(floor(tile)));
 float radius=length(fract(tile)-.5);
 ripple=sin((radius-phase*.43)*77.)*exp(-abs(radius-phase*.43)*24.)*(1.-phase);
 }
 float blur=1.-wet*.9;
 vec2 offset=vec2((noise(p*31.)-.5)*.014,(noise(p*vec2(14.,42.))-.5)*.065)*blur+vec2(.002,.016)*ripple+vec2(.0007,.003)*(grit-.5);
 vec3 refl=vec3(0.);
 if(rain>.5){
 for(int i=-2;i<=2;i++){vec2 s=clamp(t+offset+vec2(.0008,.0036)*float(i)*blur,vec2(.002),vec2(.998));refl+=texture(reflection,s).rgb*.2;}
 }
 vec3 dry=vec3(.151,.167,.218)*(.5+base*.9+grit*.5)+vec3(.025,.027,.039)*sin(p.x*.62+noise(p));
 o=dry*(1.55-night*.52);
 if(rain>.5)o=dry*.66+refl*(.31+.39*wet+.10*grit)+vec3(.16,.18,.23)*(abs(ripple)+.07*grit);
 }
 if(mat==8.){float a=distance(P.xz,kart.xz);o*=.14+.86*smoothstep(.57,2.4,a+abs(kart.y-P.y)*.3);}
 if(mat>=1.&&mat<=3.||mat==5.||mat==6.){
 vec3 h=env(r);
 float fleck=hash(floor(local.xy*830.));
 float edge=pow(1.-max(0.,dot(v,n)),4.);
 if(mat==1.)o=c*vec3(.78,.57,.45)*(vec3(.23,.18,.16)+vec3(.82,.58,.48)*max(0.,n.y)+.055*fleck)+h*(.15+.49*f);
 if(mat==3.)o=c*(vec3(.38,.31,.26)+vec3(.45,.46,.54)*max(0.,n.y))+h*.17;
 if(mat==2.)o=C*(.067+h*1.36)+sky*.18;
 if(mat==5.){float groove=smoothstep(.79,.98,cos(local.x*68.));o=(vec3(.044,.045,.069)+h*.19+vec3(.033,.039,.08)*n.y+.037*fleck)*(1.-.56*groove);}
 if(mat==6.)o=c*.89+vec3(.023)*step(.5,fract((local.x+local.y)*120.))+h*.09;
 o+=vec3(.62,.75,1.)*(.25*edge+spec*.6);
 o+=vec3(1.,.68,.37)*pow(max(0.,dot(r,normalize(vec3(-1.,.6,.05)))),38.)*.82;
 o+=vec3(.31,.43,.65)*pow(max(0.,dot(r,normalize(vec3(.65,.65,-.2)))),48.)*.93;
 if(rain>.5){
 vec2 u=(local.xy+local.z*vec2(.33,.19))*42.;float d=length(fract(u)-.5);
 if(hash(floor(u))>.69)o+=vec3(.7,.82,.96)*(1.-smoothstep(.035,.19,d))*.55;
 }
 }
 if(mat==4.)o=c*1.25+vec3(.12,.03,.01);
 if(mat==7.)o=c*1.24;
 if(mat==11.){float a=length(fract(U.xy*8.)-.5);alpha=(1.-smoothstep(.02,.5,a))*.98;o=vec3(.019,.016,.034);}
 float mist=1.-exp(-dist*dist*(.000009+rain*.000008)-dist*.0017);
 o=mix(o,vec3(.39,.46,.66)+.22*(1.-night),mist);
 outC=vec4(o,alpha);
}

`);
 g.linkProgram(prog);if(!g.getProgramParameter(prog,g.LINK_STATUS))throw Error(g.getProgramInfoLog(prog));g.useProgram(prog);
 let loc={},U=k=>loc[k]??=g.getUniformLocation(prog,k),one=(k,x)=>g.uniform1f(U(k),x),vec=(k,p)=>g.uniform3fv(U(k),p);
 let texture=g.createTexture();g.bindTexture(g.TEXTURE_2D,texture);
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,atlas(mode));g.generateMipmap(g.TEXTURE_2D);
 let [sky,fog,sun,amb]=climates[mode].map(rgb);
 vec('fog',fog);vec('sun',sun);vec('ambient',amb);one('rain',+(mode===3));one('night',+(mode>=2));
 g.enable(g.SCISSOR_TEST);g.enable(g.DEPTH_TEST);g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
 let vaos=new WeakMap(),stats={calls:0,tris:0},white=[1,1,1];
 function draw(o){
 let {b,p,a=0,roll=0,size=white,color=white}=o;
 if(!b.i.length)return;
 let v=vaos.get(b);
 if(!v){v=g.createVertexArray();vaos.set(b,v);g.bindVertexArray(v);
 for(let [t,d] of [[g.ARRAY_BUFFER,b.a],[g.ELEMENT_ARRAY_BUFFER,b.i]]){g.bindBuffer(t,g.createBuffer());g.bufferData(t,d,g.STATIC_DRAW)}
 for(let j=0;j<4;j++){g.enableVertexAttribArray(j);g.vertexAttribPointer(j,3,g.FLOAT,false,48,j*12)}}
 g.bindVertexArray(v);vec('org',p);vec('paint',color);vec('scale',size);g.uniform4f(U('rot'),cos(a),sin(a),cos(roll),sin(roll));
 g.drawElements(g.TRIANGLES,b.i.length,g.UNSIGNED_INT,0);stats.calls++;stats.tris+=b.i.length/3
 }
 const aniso=g.getExtension('EXT_texture_filter_anisotropic');
 for(let [i,name] of sources.entries()){
 let t=g.createTexture();g.activeTexture(g.TEXTURE0+i+1);g.bindTexture(g.TEXTURE_2D,t);
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,art[name]);g.generateMipmap(g.TEXTURE_2D);
 if(aniso)g.texParameterf(g.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,4);
 g.uniform1i(U(name==='sky'?'skyMap':name),i+1)
 }
 g.activeTexture(g.TEXTURE7);
 let sizeKey='',mirror,beauty;
 function target(w,h){
 let t=g.createTexture(),f=g.createFramebuffer(),d=g.createRenderbuffer();g.bindTexture(g.TEXTURE_2D,t);
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
 for(let k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);
 g.bindRenderbuffer(g.RENDERBUFFER,d);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT24,w,h);
 g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,d);
 return {t,f,d}
 }
 function free(t){if(t){g.deleteFramebuffer(t.f);g.deleteTexture(t.t);g.deleteRenderbuffer(t.d)}}
 const final=g.createProgram();
 function attach(type,src){let s=g.createShader(type);g.shaderSource(s,'#version 300 es\nprecision highp float;\n'+src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));g.attachShader(final,s)}
 attach(g.VERTEX_SHADER,`out vec2 uv;void main(){uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(uv*2.-1.,0.,1.);}`);
 attach(g.FRAGMENT_SHADER,`uniform sampler2D frame;uniform float clockT,wet;in vec2 uv;out vec4 outC;
 float rnd(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(54.7,22.3)))*24336.);}
 void main(){
 vec3 c=texture(frame,uv).rgb;
 vec3 a=textureLod(frame,uv,2.).rgb,b=textureLod(frame,uv,4.).rgb,d=textureLod(frame,uv,5.7).rgb;
 c+=max(vec3(0.),a-.53)*.39+max(vec3(0.),b-.34)*.33+max(vec3(0.),d-.25)*.21;
 if(wet>.5){
 for(int i=0;i<3;i++){float k=float(i);
 vec2 p=vec2(uv.x-uv.y*.14,uv.y)*vec2(229.+k*107.,15.+k*19.)+vec2(k*113.,clockT*(17.+k*9.));
 float z=rnd(floor(p));
 c+=vec3(.39,.58,.82)*step(.89,z)*(1.-smoothstep(.0,.24,abs(fract(p.x)-.5)))*max(0.,1.-abs(fract(p.y)-.5)*2.)*.26;}
 }
 c=mix(vec3(dot(c,vec3(.22,.68,.1))),c,1.08);c=clamp((c-.35)*1.065+.36,0.,1.);
 c*=1.-.24*dot(uv-.5,uv-.5);
 outC=vec4(c,1.);
 }`);
 g.linkProgram(final);if(!g.getProgramParameter(final,g.LINK_STATUS))throw Error(g.getProgramInfoLog(final));
 function view({x,y,w,h,cam,a,tilt,F,objects,quality}){
 y=canvas.height-y-h;
 g.useProgram(prog);g.enable(g.DEPTH_TEST);g.enable(g.BLEND);g.activeTexture(g.TEXTURE7);
 if(sizeKey!==w+'x'+h){free(mirror);free(beauty);mirror=target(w,h);beauty=target(w,h);sizeKey=w+'x'+h}
 g.viewport(0,0,w,h);g.scissor(0,0,w,h);g.clearColor(.18,.24,.42,1);
 vec('kart',objects.find(o=>o.kind==='hero')?.p||[0,-100,0]);one('F',F);one('aspect',w/h);one('sceneMode',mode);one('time',G.raceT);vec('cam',cam);g.uniform2f(U('viewport'),w,h);g.uniform4f(U('eye'),cos(a),sin(a),cos(tilt),sin(tilt));
 g.uniform1i(U('reflection'),6);g.activeTexture(g.TEXTURE6);g.bindTexture(g.TEXTURE_2D,texture);
 if(mode===3){
 g.bindFramebuffer(g.FRAMEBUFFER,mirror.f);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
 one('flip',-1);for(let o of objects)if(o.kind!=='road'&&o.kind!=='ground'&&!o.fx)draw(o)}
 g.bindFramebuffer(g.FRAMEBUFFER,beauty.f);g.bindTexture(g.TEXTURE_2D,mirror.t);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
 one('flip',1);for(let o of objects)draw(o);
 g.bindFramebuffer(g.FRAMEBUFFER,null);g.activeTexture(g.TEXTURE7);g.bindTexture(g.TEXTURE_2D,beauty.t);
 g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
 g.viewport(x,y,w,h);g.scissor(x,y,w,h);g.disable(g.DEPTH_TEST);g.disable(g.BLEND);g.bindVertexArray(null);g.useProgram(final);
 g.uniform1i(g.getUniformLocation(final,'frame'),7);g.uniform1f(g.getUniformLocation(final,'clockT'),G.raceT);
 g.uniform1f(g.getUniformLocation(final,'wet'),+(mode===3));g.drawArrays(g.TRIANGLES,0,3);stats.calls++;stats.tris++
 }
 return {view,stats,label:'Asakusa WebGL2'}
}
