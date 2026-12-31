'use strict';
// All choreography is in seconds. Logical coordinates keep the lettering
// at the same scale on portrait phones and wide desktop windows.
const screenCanvas = document.querySelector('canvas');
const replay = document.querySelector('button');
const sky = document.createElement('canvas');
const c = screenCanvas.getContext('2d',{alpha:false});
const b = sky.getContext('2d');
const {sin,cos,PI,pow,min,max,exp} = Math;
const tau=2*PI;
let W,H,S,base,seed,stars,bursts,extras=[],start=0,frame;
const clamp=x=>max(0,min(1,x));
const mix=(a,b,t)=>a+(b-a)*t;
function ease(x,a,b){
  const u=clamp((x-a)/(b-a));
  return u*u*(3-2*u);
}
function random(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296 }
function gradient(g,...colors){
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}
function halo(ctx,x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
}
function dot(ctx,x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
}
function glint(ctx,x,y,r){
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle='#fff5d6';ctx.beginPath();ctx.moveTo(0,-r);
  for(let i=0;i<4;i++){
    ctx.quadraticCurveTo(0,0,r*.78,0);ctx.rotate(PI/2);
  }
  ctx.fill();ctx.restore();
}

// Keep the original violet stage uncluttered, with a pool of light beneath the cast.
function resize(){
  const w=screenCanvas.clientWidth,h=screenCanvas.clientHeight;
  const scale=min(w/680,h/610);
  W=w/scale;H=h/scale;S=scale*min(devicePixelRatio||1,3,Math.sqrt(3300000/(w*h)));
  base=H/2+90;
  for(const surface of [sky,screenCanvas]){
    surface.width=Math.round(W*S);surface.height=Math.round(H*S);
    surface.getContext('2d').setTransform(S,0,0,S,0,0);
  }
  seed=2027;
  b.fillStyle=gradient(b.createLinearGradient(0,0,0,H),'#0c0b23','#1c163c','#291e4d','#100e26');
  b.fillRect(0,0,W,H);
  halo(b,W*.5,base-60,390,'#8173e040');
  halo(b,W*.5,base+42,295,'#fe91c51a');
  stars=Array.from({length:Math.round(W*H/4200)},()=>[random()*W,random()*H,random()*tau,random()**4*4+.6]);
  schedule();extras=[];
}
const pulse=(t,a,b)=>sin(PI*clamp((t-a)/(b-a)));
const hold=(t,a,b,d,e)=>ease(t,a,b)*(1-ease(t,d,e));

// The pupils move inside circular whites. Angled lids make the inner
// corners higher for sadness. Happy lids rise from below, then squeeze shut.
function eyes(n,t,id,lookX,lookY,sad,joy,squeeze){
  const bx=n==='7'?3:n==='6'?-2:0;
  const by=({2:-92,0:-87,6:-72,7:-109})[n];
  const blink=pow(pulse((t+id*.71)%4.6,1.1,1.34),2);
  c.save();c.translate(bx,by);
  for(const side of [-1,1]){
    c.save();c.translate(16*side,0);
    const lid=max(blink,squeeze);
    const px=lookX*5.8-side*.9,py=lookY*5.7;
    if(lid<.97){
      c.save();c.scale(1,1-lid);
      c.beginPath();c.arc(0,0,15,0,tau);c.clip();
      c.beginPath();
      c.moveTo(-18,-18-12*side*sad+9*sad);
      c.lineTo(18,-18+12*side*sad+9*sad);
      c.lineTo(18,20-6*joy);
      c.quadraticCurveTo(0,20-15*joy,-18,20-6*joy);c.closePath();
      c.clip();
      c.fillStyle=gradient(c.createLinearGradient(0,-15,0,15),'#fff','#fff','#c7cef5');
      c.fillRect(-16,-16,32,32);
      dot(c,px,py,9.9+sad*1.1,'#171334');
      dot(c,px-3.1,py-3.6,3.1+sad,'#fff');
      dot(c,px+4,py+2,1.55,'#bcc7ff');
      if(sad>.1){
        c.globalAlpha*=sad;
        c.fillStyle='#8adeffcd';c.beginPath();c.moveTo(-15,8);
        c.quadraticCurveTo(0,12,15,8);c.lineTo(15,16);c.lineTo(-15,16);c.fill();
        dot(c,-4,11,1.7,'white');
      }
      c.restore();
    }
    if(lid>.45){
      c.globalAlpha*=ease(lid,.45,.95);
      c.strokeStyle='#201945';c.lineWidth=5;c.lineCap='round';
      c.beginPath();c.moveTo(-10,4*joy);c.quadraticCurveTo(0,-14*joy+3,10,4*joy);c.stroke();
    }
    c.restore();
  }
  c.restore();
}
function actor(n,x,y,angle,k,emotion){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k);
  c.font='187px Year';c.textAlign='center';c.lineJoin='round';
  const warm=n==='7';
  c.shadowBlur=15*S;c.shadowColor='#160a4544';
  c.fillStyle=warm?'#be5a53':'#4f46a6';c.fillText(n,0,7);c.shadowBlur=0;
  c.fillStyle=gradient(c.createLinearGradient(0,-130,0,0),
    ...(warm?['#fff0a1','#ffc564','#ff9064']:['#cecaff','#a39dff','#7a81ec']));
  c.fillText(n,0,0);
  c.lineWidth=1;c.strokeStyle=warm?'#fff2ac':'#cfdaff';c.strokeText(n,0,0);
  eyes(n,...emotion);c.restore();
}
function shadow(x,k){
  c.save();c.translate(x,base+16);c.scale(1,.15);
  c.globalAlpha=k;halo(c,0,0,79,'#100b36ba');c.restore();
}
function story(t){
  c.save();c.translate(W/2,0);
  const lift=clamp((t-2.45)/3.75),up=lift**1.65;
  const arrival=ease(t,6.42,8.33),enter=1-arrival;
  const x6=175+18*sin(lift*tau)-105*up;
  const y6=base-(base+200)*up-8*pulse(t,1.96,2.46);
  const x7=175+(W/2-95)*enter;
  const hop=Math.abs(sin(arrival*PI*3))*(42-25*arrival)+18*pulse(t,8.34,8.8);
  const y7=base-hop;
  const focus=ease(t,.42,1.26),turn=ease(t,6.03,6.59);
  if(t<6.2){
    const drop=ease(t,0,1.89);
    const bx=x6+9+sin(t*2.8)*12,by=mix(-75,y6-230+sin(t*4)*4,drop);
    shadow(x6,1-ease(lift,0,.55));
    balloon(bx,by,bx-4+(x6+10-bx+4)*drop,by+107, t,1.2);
    actor('6',x6,y6,-.11*sin(lift*tau),1,
      [t,3,-ease(t,1.1,2.1),-pulse(t,0,1.6)+.88*ease(lift,0,.7),
       hold(t,1.2,2.4,4.2,4.9),ease(t,4,4.8),hold(t,4.55,4.8,5.3,5.5)]);
  }
  for(let i=0;i<3;i++){
    const x=(i-1.5)*117;
    const local=t-(2-i)*.135;
    const sad=hold(local,1.52,2.94,6.86,7.92);
    const joy=ease(local,7.35,8.34);
    const lookUp=Math.atan2(base-y6,max(44,x6-x));
    const gaze=focus*(1-ease(local,8.8,9.76));
    const dx=mix(cos(lookUp),1,turn)*gaze;
    const dy=mix(-sin(lookUp),-.24*hop/40,turn)*gaze;
    const jump=27*pulse(local,8.04,8.63)+10*pulse(local,8.63,9.05);
    const squeeze=hold(local,8,8.21,8.58,8.82)+hold(local%6,4.2,4.45,4.78,5.03)*joy;
    shadow(x,1-jump*.021);
    actor('202'[i],x,base+5*sad-jump-1.6*sin(t*3+i),.04*sad-.065*jump/27,1,
      [t,i,dx,dy,sad,joy,squeeze]);
  }
  if(t>6.42){
    shadow(x7,1-hop*.017);
    actor('7',x7,y7,-.11*sin(arrival*PI*6)-.06*pulse(t,8.3,8.8),1,
      [t,4,-1+ease(t,8.86,9.63),0,0,1,hold(t,8.2,8.39,8.71,8.87)+hold(t%6,4.1,4.35,4.6,4.8)]);
  }
  c.restore();
}
function schedule(){
  const colors=['#ffbc64','#ff74ab','#7ff4ff','#bd98ff','#ffe295'];
  bursts=[];
  for(let i=0;i<14;i++){
    const side=i%2?1:-1;
    const distance=min(W*.425,311);
    const offset=[-189,-28,156,-208,70,-135,175][Math.floor(i/2)];
    bursts.push(burst(9.23+Math.floor(i/2)*1.87+(i%2)*.29,
      W/2+side*(distance-(offset>100?62:0)),H*.5+offset,45+random()*min(26,(W-610)*.14),colors[i%5],i===6||i===7));
  }
}
function draw(t){
  c.drawImage(sky,0,0,W,H);
  c.save();
  for(const [x,y,phase,r] of stars){
    if(Math.abs(x-W/2)<226&&Math.abs(y-H*.5)<138)continue;
    c.globalAlpha=.42+.31*sin(t*1.7+phase);
    glint(c,x,y,r);
  }
  c.restore();
  for(const f of bursts){
    const age=t-f.at;
    firework(f,age<0?age:((age+.94)%13.09)-.94);
  }
  extras=extras.filter(f=>t-f.at<2.7);
  for(const f of extras)firework(f,t-f.at);
  story(t);greeting(t);
  replay.classList.toggle('live',t>=11.7);
}
const roundBalloon=new Path2D();
roundBalloon.arc(0,-3,34,0,tau);
function balloon(x,y,ax,ay,t,k){
  c.save();c.lineWidth=1.4*k;c.strokeStyle='#ffe8ba';
  c.beginPath();c.moveTo(ax,ay);
  c.bezierCurveTo(ax+sin(t*4)*13*k,ay-35*k,x-11*k,y+65*k,x,y+30*k);c.stroke();
  c.translate(x,y);c.scale(k,k);
  halo(c,0,0,86,'#ff426e55');
  c.fillStyle=gradient(c.createRadialGradient(-13,-19,1,0,0,43),
    '#ffafa1','#ff535e','#cd123f','#740d39');
  c.fill(roundBalloon);c.strokeStyle='#ffb798';c.lineWidth=1;c.stroke(roundBalloon);
  c.fillStyle='#ff7370';c.fill(new Path2D('M0 29L-4 36H4Z'));
  c.strokeStyle='#fff4dfcc';c.lineWidth=4;c.lineCap='round';
  c.stroke(new Path2D('M-29 -14 Q-27 -25 -17 -26'));c.restore();
}
// Heart bursts follow a parametric curve. Round bursts expand on a sphere,
// with drag, falling embers and staggered burn-out times.
function burst(at,x,y,r,color,isHeart=false){
  const count=isHeart?160:92;
  const points=Array.from({length:count},(_,i)=>{
    const a=tau*i/count;
    let d=isHeart?(.96+random()*.08):Math.sqrt(1-random()**2);
    if(i%6===0)d*=random();
    let dx=isHeart?sin(a)**3:cos(a);
    let dy=isHeart?-(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/16:sin(a);
    return [dx*d*r,dy*d*r,1.18+random()*.77,.5+random(),random()*tau];
  });
  return {at,x,y,r,color,isHeart,points};
}
function firework(f,u){
  if(u<-.94||u>2.7)return;
  const {x,y,color,r,isHeart,points}=f;
  c.save();c.globalCompositeOperation='lighter';
  if(u<0){
    if(!isHeart){
      const v=1-(u/.94)**2,py=mix(H*.5+168,y,v),px=x+(1-v)*(W/2-x)*.18;
      const tail=gradient(c.createLinearGradient(px,py,px,py+52),'#ffedbd','#ff922200');
      c.fillStyle=tail;c.fillRect(px,py,1.3,52);halo(c,px,py,9,'#ffbb55');
    }
    c.restore();return;
  }
  c.translate(x,y);
  c.globalAlpha=.56*exp(-u*3);halo(c,0,0,r*1.7,color);
  const expand=a=>1-exp(-a*3.2);
  const gravity=isHeart?5:10;
  const d=expand(u),prev=max(0,u-(isHeart?.054:.125)),p=expand(prev);
  c.lineCap='round';
  for(const [vx,vy,life,size,phase] of points){
    if(u>life)continue;
    const px=vx*d,py=vy*d+gravity*u*u;
    c.globalAlpha=(1-ease(u,life*.38,life))*(.77+.23*sin(phase+u*19));
    c.strokeStyle=color;c.lineWidth=1.95*size;
    c.beginPath();c.moveTo(vx*p,vy*p+gravity*prev*prev);c.lineTo(px,py);c.stroke();
    dot(c,px,py,size*1.22,'#ffdf9d');
  }
  c.restore();
}
function greeting(t){
  const v=ease(t,9.27,11.68);
  if(!v)return;
  c.save();c.translate(W/2,base-175+12*(1-v));
  c.font='74px Wish';c.textAlign='center';
  const w=c.measureText('Happy New Year').width+58;
  const edge=w*(v-.5);
  c.beginPath();c.rect(-w/2,-110,w*v,155);c.clip();
  c.shadowColor='#ffac62';c.shadowBlur=10*S;c.fillStyle='#fff3d0';
  c.fillText('Happy New Year',0,0);c.restore();
  if(v<1){
    const x=W/2+edge,y=base-194+12*sin(v*PI*8);
    halo(c,x,y,24,'#ffc369aa');glint(c,x,y,10);
  }
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let paused=false,hiddenAt=0;
function loop(now){
  draw(max(0,(now-start)/1000));
  frame=requestAnimationFrame(loop);
}
function play(){
  cancelAnimationFrame(frame);extras=[];paused=false;
  start=performance.now();loop(start);
}
async function init(){
  await Promise.all([document.fonts.load('187px Year'),document.fonts.load('74px Wish')]);
  resize();
  if(reduced.matches){paused=true;draw(11.9)}else play();
  replay.addEventListener('click',play);
  window.addEventListener('resize',()=>{resize();if(paused)draw(11.9)});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)hiddenAt=performance.now();
    else if(hiddenAt){start+=performance.now()-hiddenAt;hiddenAt=0}
  });
  screenCanvas.addEventListener('pointerdown',e=>{
    let t=(performance.now()-start)/1000;
    if(paused||t<9)return;
    if(extras.length>=5)extras.shift();
    extras.push(burst(t,e.clientX*W/screenCanvas.clientWidth,
      min(e.clientY*H/screenCanvas.clientHeight,H-60),81,'#ff947a',true));
  });
}
init();
