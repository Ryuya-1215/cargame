function atlas(mode){
 let C=document.createElement('canvas'),s=256;C.width=C.height=s*8;
 let g=C.getContext('2d'),rng=seed(16),night=mode>=2;
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function txt(t,x,y,size,c='#271712',edge=false){g.font='900 '+size+'px "Yu Mincho",serif';g.textAlign='center';g.textBaseline='middle';if(edge){g.lineWidth=7;g.strokeStyle='#fff0c8';g.strokeText(t,x,y)}g.fillStyle=c;g.fillText(t,x,y)}
 const labels=['浅草堂','花見茶屋','雷おこし','江戸扇子','桜もち','そば処','金魚屋','あんみつ','珈琲','たこ焼','寿司','手ぬぐい','甘味処','大衆食堂','わらび餅','天ぷら'];
 for(let i=0;i<64;i++){
 g.setTransform(1,0,0,1,(i%8)*s,(i>>3)*s);g.save();g.beginPath();g.rect(0,0,s,s);g.clip();
 rect(0,0,s,s,'white');
 if(i===1){
 rect(0,0,s,s,'#db2319');for(let j=0;j<256;j+=8){rect(0,j,s,2,'#98131d');rect(0,j+2,s,1,'#ff8159')}
 g.save();g.translate(128,0);g.scale(.44,1);txt('雷',0,86,86,'#180f0c',true);txt('門',0,170,86,'#180f0c',true);g.restore()
 }
 if(i===2){let im=g.getImageData(512,0,s,s);for(let j=0;j<im.data.length;j+=4){let a=142+rng()*70+rng()*29;im.data.set([a,a,a,255],j)}g.putImageData(im,512,0)}
 if(i>=3&&i<=18){
 rect(0,0,s,s,i%4===0?'#142d49':i%4===1?'#ba2718':'#ffe6b4');
 for(let y=0;y<256;y++)rect(0,y,rng()*340,1,'rgba(70,23,6,.1)');
 g.save();g.scale(1,2.7);txt(labels[i-3],128,51,54,i%4<2?'#fff5ce':'#28130b');g.restore();
 for(let j of [6,246])rect(j,0,4,s,'#8e5e30')
 }
 if(i==19||i==20){rect(0,0,s,s,'#102339');txt(i===19?'❯❯❯':'❮❮❮',128,128,77,'#39fff5')}
 if(i>=21&&i<29){
 rect(0,0,s,s,['#ceae93','#d1c5ae','#a79c8c','#9e9da2'][i%4]);for(let j=0;j<300;j++)rect(rng()*s,rng()*s,2,rng()*100,'#472d1810');
 for(let y=10;y<250;y+=61){rect(0,y-3,256,4,'#61594f');for(let x=6;x<245;x+=51){
 rect(x,y,43,46,'#34303a');rect(x+3,y+3,37,39,night?(rng()<.35?'#ffd17f':'#263457'):(rng()<.6?'#506478':'#7b9ba8'));rect(x+19,y,3,44,'#303548');rect(x+3,y+3,37,7,'#13182559');rect(x-2,y+44,46,3,'#eee0d5')}}
 }
 if(i==29){rect(0,0,s,s,'#07142b');for(let y=0;y<4;y++)for(let x=0;x<8;x++){rect(6+x*31,y*63+8,20,45,['#ffc355','#ec3a20','#efdab4','#5ba8b5'][rng()*4|0]);rect(2+x*31,y*63+26,26,12,'white')}}
 if(i==30){rect(0,0,s,s,'#19ccd5');txt('?',128,137,198,'#fcfff8',true)}
 if(i==31){rect(0,0,s,s,'#ff7708');txt('∧',128,88,149,'#ffff88');txt('∧',128,181,149,'#fff')}
 if(i>=32&&i<48){rect(0,0,s,s,i%2?'#ee4322':'#fff4cf');let a=labels[i-32];g.save();g.scale(3,1);[...a].forEach((v,j)=>txt(v,42,128+(j-(a.length-1)/2)*60,55,i%2?'white':'#251612'));g.restore()}
 if(i>=48&&i<56){rect(0,0,s,s,'#40291e');for(let y=24;y<256;y+=56){for(let x=6;x<250;x+=20){rect(x,y,17,40,['#fa8654','#ffe5ae','#40918a','#dc3232','#ffc148'][rng()*5|0]);rect(x,y+12,17,15,'#fff6dd')}rect(0,y-6,256,5,'#ffcb73')}}
 if(i===56){rect(0,0,s,s,'#302f30');for(let i=0;i<10;i++){g.strokeStyle='#999';g.beginPath();g.arc(128,128,10+i*12,0,TAU);g.stroke()}}
 if(i===57){rect(0,0,s,s,'#35314a');for(let y=0;y<s;y+=6)rect(0,y,s,2,'#e48f41');for(let x=0;x<s;x+=14)rect(x,0,3,s,'#493326')}
 g.restore()
 }return C
}
