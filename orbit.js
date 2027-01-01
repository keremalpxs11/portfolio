"use strict";
// Efektler ve mini oyun tek bir çizim döngüsü kullanır.
const tau = Math.PI*2;
const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
function surface(selector){
  const canvas=$(selector);
  const ctx=canvas.getContext("2d");
  const item={canvas,ctx,w:0,h:0};
  item.resize=()=>{
    const dpr=Math.min(2,devicePixelRatio||1);
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if(!w || !h)return;
    canvas.width=Math.round(w*dpr);
    canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    item.w=w;
    item.h=h;
  };
  item.resize();
  return item;
}
function dot(ctx,x,y,r,fill){
  ctx.fillStyle=fill;
  ctx.beginPath();
  ctx.arc(x,y,r,0,tau);
  ctx.fill();
}
const sky=surface("#stars");
const globe=surface("#globe");
const field=surface("#flight");
const hero=$("#home"), pilot=$(".suit"), earth=$(".planet");
const space=Array.from({length:290},()=>({
  x:Math.random(),y:Math.random(),z:.13+Math.random()*.87,f:Math.random()*tau
}));
const aim={x:0,y:0,active:false};
let mx=0,my=0;
hero.addEventListener("pointermove",event=>{
  if(event.pointerType==="touch")return;
  const box=hero.getBoundingClientRect();
  aim.x=event.clientX/box.width-.5;
  aim.y=(event.clientY-box.top)/box.height-.5;
  aim.active=true;
});
hero.onpointerleave=()=>{aim.x=aim.y=0;aim.active=false;};
function drawSky(time,dt){
  const {w,h,ctx}=sky;
  const k=1-Math.exp(-dt*5);
  mx=still?0:mx+(aim.x-mx)*k;
  my=still?0:my+(aim.y-my)*k;
  const scroll=still?0:Math.max(0,scrollY);
  earth.style.transform="translate3d("+(-mx*20)+"px,"+(-my*22+scroll*.2)+"px,0)";
  pilot.style.translate=(mx*44)+"px "+(my*45+scroll*.09)+"px";
  ctx.clearRect(0,0,w,h);
  const near=[];
  for(const s of space){
    const x=((s.x*w+time*s.z*1.8+mx*44*s.z)+w)%w;
    const y=s.y*h+my*42*s.z;
    const glow=.38+.26*Math.cos(time*1.25+s.f);
    dot(ctx,x,y,s.z*1.35,"rgba(172,222,255,"+(glow*s.z+.12)+")");
    if(aim.active && Math.hypot(x-(aim.x+.5)*w,y-(aim.y+.5)*h)<143)near.push({x,y});
  }
  ctx.lineWidth=.72;
  for(let i=0;i<near.length;i++){
    const p=near[i];
    for(let j=i+1;j<near.length;j++){
      const q=near[j],dist=Math.hypot(p.x-q.x,p.y-q.y);
      if(dist>=103)continue;
      ctx.strokeStyle="rgba(85,202,255,"+(.46*(1-dist/103))+")";
      ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
    }
  }
  // Aralıklarla görünen kayan yıldız.
  const age=(time+3)%14;
  if(age<1.15 && !still){
    const x=w*(.54-age*.16),y=h*(.03+age*.31);
    const trail=ctx.createLinearGradient(x,y,x+89,y-72);
    trail.addColorStop(0,"rgba(200,237,255,"+Math.sin(age*Math.PI/1.15)*.78+")");
    trail.addColorStop(1,"#7ecbff00");
    ctx.strokeStyle=trail;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+89,y-72);ctx.stroke();
  }
}

// Kıtaların sadeleştirilmiş silüetlerinden 3 boyutlu nokta bulutu üret.
const continents = [
  [[-17,15],[-10,30],[0,36],[10,37],[16,31],[29,32],[35,25],[43,12],[51,12],[43,1],[41,-12],[33,-25],[23,-35],[16,-34],[12,-18],[9,-5],[10,4],[-4,5],[-13,10]],
  [[-10,36],[-9,44],[-1,44],[-6,49],[8,54],[16,55],[26,60],[24,67],[16,58],[5,58],[15,68],[30,71],[40,65],[66,69],[73,74],[104,77],[115,72],[140,73],[160,69],[179,67],[170,58],[158,51],[140,54],[138,44],[128,37],[119,40],[122,31],[110,21],[106,20],[109,9],[101,5],[99,15],[91,22],[86,21],[79,8],[72,18],[66,25],[55,26],[50,31],[54,23],[44,13],[35,27],[35,36],[27,36],[21,39],[13,45],[16,38],[10,43],[1,43],[-3,36]],
  [[-168,66],[-153,71],[-122,69],[-100,73],[-78,69],[-90,63],[-82,53],[-74,62],[-56,52],[-66,44],[-75,40],[-81,31],[-81,25],[-88,30],[-97,27],[-93,18],[-86,20],[-82,9],[-77,8],[-84,7],[-92,15],[-106,22],[-117,31],[-125,46],[-129,53],[-142,60],[-165,54],[-158,60]],
  [[-81,8],[-73,12],[-63,10],[-51,4],[-48,-1],[-35,-7],[-40,-20],[-49,-29],[-57,-38],[-65,-48],[-67,-55],[-74,-51],[-73,-34],[-70,-22],[-79,-8]],
  [[112,-22],[122,-17],[130,-12],[136,-15],[142,-10],[148,-19],[154,-28],[149,-37],[139,-36],[132,-31],[118,-35]],
  [[-52,59],[-43,61],[-21,71],[-18,81],[-45,84],[-71,79],[-60,71]],
  [[-9,51],[-3,58],[1,51]],[[45,-24],[50,-13],[43,-19]],[[130,31],[141,44],[144,43],[137,33]],
  [[97,5],[119,-8],[107,-8]],[[109,6],[119,4],[116,-6],[109,-4]],[[132,-2],[151,-5],[148,-10],[136,-5]],
  [[166,-47],[178,-37],[174,-43]],[[-24,63],[-19,67],[-13,64]]
];
function contains(ring,x,y){
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [ax,ay]=ring[i],[bx,by]=ring[j];
    if((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
  }
  return inside;
}
const rad=Math.PI/180;
const land=[];
for(let lat=-78;lat<=82;lat+=1.85){
  const b=lat*rad;
  for(let lon=-180;lon<180;lon+=1.85/Math.cos(b)){
    if(continents.some(r=>contains(r,lon,lat))||lat< -70+Math.sin(lon*.1)*3){
      land.push([Math.sin(lon*rad)*Math.cos(b),Math.sin(b),Math.cos(lon*rad)*Math.cos(b)]);
    }
  }
}
let longitude=-.56, dragging=false, lastX=0, globeFrame=0;
const world=globe.canvas;
world.onpointerdown=e=>{dragging=true;lastX=e.clientX;world.setPointerCapture(e.pointerId);};
world.onpointermove=e=>{
  if(dragging){longitude+=(e.clientX-lastX)*.012;lastX=e.clientX;globeFrame=0;}
};
world.onlostpointercapture=()=>dragging=false;
world.onkeydown=e=>{
  if(e.key==="ArrowRight"||e.key==="ArrowLeft"){
    e.preventDefault();longitude+=e.key==="ArrowRight"?.24:-.24;globeFrame=0;
  }
};
// Katmanlar temsili görselleştirmelerdir. Gerçek radar verisi kullanılmaz.
let layer = "orbit";
function setLayer(value) {
  layer = value;
  globeFrame = 0;
  $$("[data-layer]").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.layer === value));
  });
}
$$("[data-layer]").forEach(button => {
  button.onclick = () => setLayer(button.dataset.layer);
});

function drawRadar(ctx,r,time,dark) {
  ctx.save();
  ctx.strokeStyle = dark ? "#68ffda80" : "#00688799";
  for (const scale of [.25,.5,.75,1]) {
    ctx.beginPath();
    ctx.arc(0,0,r*scale,0,tau);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-r,0); ctx.lineTo(r,0);
  ctx.moveTo(0,-r); ctx.lineTo(0,r);
  ctx.stroke();
  const heading = time*.95;
  ctx.rotate(heading);
  for(let i=0;i<50;i++) {
    ctx.fillStyle = dark ? "#39ffd9" : "#008998";
    ctx.globalAlpha = .38*(1-i/50);
    ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.arc(0,0,r,-(i+1)*.021,-i*.021);
    ctx.fill();
  }
  ctx.globalAlpha=1;
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(r,0);ctx.stroke();
  ctx.rotate(-heading);
  for(const [x,y] of [[.51,-.42],[-.36,.18],[.31,.67],[-.2,-.81],[.66,.22]]) {
    const age = (heading-Math.atan2(y,x)+tau)%tau;
    ctx.globalAlpha = .35 + .65*Math.exp(-age);
    dot(ctx,x*r,y*r,4,dark?"#afffe8":"#004a65");
    ctx.beginPath();ctx.arc(x*r,y*r,8+age,0,tau);ctx.stroke();
  }
  ctx.restore();
}

function drawNetwork(ctx,r,time,dark) {
  const columns=[3,6,7,6,3];
  let previous=[];
  const color=dark?"#b7a6ff":"#5231be";
  ctx.save();
  columns.forEach((count,i)=>{
    const column=[];
    for(let j=0;j<count;j++) {
      const x=(i-2)*r*.37, y=(j-(count-1)/2)*r*.247;
      column.push({x,y});
      previous.forEach((node,k)=>{
        ctx.strokeStyle=color+"54";
        ctx.beginPath();ctx.moveTo(node.x,node.y);ctx.lineTo(x,y);ctx.stroke();
        if((j+k)%3===0) {
          const u=(time*.77+k*.23+j*.31)%1;
          dot(ctx,node.x+(x-node.x)*u,node.y+(y-node.y)*u,2.3,color);
        }
      });
      dot(ctx,x,y,r*.041,color);
      dot(ctx,x,y,r*.025,dark?"#eff9ff":"#f8faff");
    }
    previous=column;
  });
  ctx.restore();
}

function drawGlobe(time){
  const {w,h,ctx}=globe;
  const r=.391*h, dark=root.dataset.theme==="dark";
  const c=dark?"88,213,255":"0,101,162";
  const cs=Math.cos(longitude),sn=Math.sin(longitude),tilt=.43;
  ctx.clearRect(0,0,w,h);
  ctx.save();ctx.translate(w*.5,h*.5);
  const halo=ctx.createRadialGradient(0,0,r*.6,0,0,r*1.27);
  halo.addColorStop(0,"rgba("+c+",.02)");halo.addColorStop(.63,"rgba("+c+",.16)");halo.addColorStop(1,"rgba("+c+",0)");
  dot(ctx,0,0,r*1.27,halo);
  ctx.strokeStyle="rgba("+c+",.4)";
  ctx.lineWidth=1;
  for(const size of [1,1.065,1.18]){
    ctx.setLineDash(size===1?[]:[1,6]);
    ctx.beginPath();ctx.arc(0,0,r*size,0,tau);ctx.stroke();
  }
  ctx.setLineDash([]);
  const st=Math.sin(tilt),ct=Math.cos(tilt);
  function point(x,y,z,city){
    const u=cs*x+sn*z, back=cs*z-sn*x, v=y*ct-back*st, depth=back*ct+y*st;
    if(depth<0)return;
    if(city){
      dot(ctx,u*r,-v*r,10,"#ffb85838");
      dot(ctx,u*r,-v*r,4,dark?"#ffcc73":"#f36b26");
    }else{
      ctx.globalAlpha=(.25+.75*depth)*(layer==="orbit"?1:.24);
      ctx.beginPath();ctx.arc(u*r,-v*r,r*.0078,0,tau);ctx.fill();
    }
  }
  ctx.fillStyle="rgb("+c+")";
  for(const p of land)point(p[0],p[1],p[2],false);
  ctx.globalAlpha=1;
  if(layer!=="orbit") {
    if(layer==="radar") drawRadar(ctx,r,time,dark);
    else drawNetwork(ctx,r,time,dark);
    ctx.restore();
    return;
  }
  const cityLat=39.93*rad,cityLon=32.86*rad;
  point(Math.sin(cityLon)*Math.cos(cityLat),Math.sin(cityLat),Math.cos(cityLon)*Math.cos(cityLat),true);
  ctx.rotate(-.38);
  ctx.beginPath();ctx.ellipse(0,0,r*1.48,r*.39,0,0,tau);ctx.stroke();
  const a=time*.44+2.5;
  ctx.shadowBlur=10;ctx.shadowColor="#37bcff";
  dot(ctx,r*1.48*Math.cos(a),r*.39*Math.sin(a),3.8,dark?"white":"#046496");
  ctx.restore();
}

const game=$("#game-window");
function resizeCanvases(){
  sky.resize();
  sky.dirty=true;
  globe.resize();
  if(game.open)field.resize();
  globeFrame=0;
}
window.addEventListener("resize",resizeCanvases);
let last=performance.now(), time=0, wasStill=false, lastTheme="";
function frame(now){
  const dt=clamp((now-last)/1000,0,.25);
  last=now;
  if(!still)time+=dt;
  if(game.open){
    if (window.atmaca) window.atmaca.frame(dt);
  }
  else if(!$("dialog[open]")){
    if(scrollY<hero.offsetHeight && (!still||!wasStill||sky.dirty)){drawSky(time,dt);sky.dirty=false;}
    const rect=world.getBoundingClientRect();
    if(rect.bottom>0 && rect.top<innerHeight){
      if(!still&&!dragging)longitude+=dt*.085;
      if(!globeFrame || lastTheme!==root.dataset.theme || (!still && now-globeFrame>32)){
        drawGlobe(time);
        globeFrame=now;
        lastTheme=root.dataset.theme;
      }
    }
  }
  wasStill=still;
  requestAnimationFrame(frame);
}
resizeCanvases();
requestAnimationFrame(frame);
