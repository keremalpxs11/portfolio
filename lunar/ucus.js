"use strict";
// Kısa bir arcade inişi. Yatay hız sürtünmeyle azalır. Yakıt sadece frenlemede harcanır.
const Inis = {
  start(direction=1){return {h:76,v:4,x:3.4*direction,vx:0,fuel:100,time:0,thrust:false}},
  step(s,dt,key){
    const a=Number(key("right"))-Number(key("left"));
    s.vx+=(a*4.7-s.vx*2.18)*dt;
    s.x=Math.max(-5,Math.min(5,s.x+dt*s.vx));
    s.thrust=key("thrust")&&s.fuel>0;
    s.v=Math.max(.82,Math.min(13,s.v+dt*(s.thrust?-4.4:key("down")?3.35:1.42)));
    s.fuel=Math.max(0,s.fuel-(s.thrust?dt*14:0));
    s.h=Math.max(0,s.h-s.v*dt);s.time+=dt;
    if(s.h===0){
      s.thrust=false;
      s.inside=Math.abs(s.x)<=1.22;
      s.won=s.inside&&s.v<=3.2;
      s.score=s.won?Math.round(400+s.fuel*3+(1-Math.abs(s.x)/1.22)*175+(3.2-s.v)/2.38*125):0;
    }
  }
};

const Ucus=(()=>{
  const tau=Math.PI*2, sin=Math.sin,cos=Math.cos;
  const clamp=v=>Math.min(1,Math.max(0,v));
  function smooth(a,b,t){const n=clamp((t-a)/(b-a));return n*n*(3-2*n)}
  const images=["hangar.webp","../assets/earth.webp","moon.webp"].map(url=>{
    const img=new Image();img.src=url;return img;
  });
  function cover(c,img,w,h,zoom=1,dx=.5,dy=.5){
    if(!img.naturalWidth)return;
    const ratio=zoom*Math.max(w/img.naturalWidth,h/img.naturalHeight);
    const W=ratio*img.naturalWidth,H=ratio*img.naturalHeight;
    c.drawImage(img,(w-W)*dx,(h-H)*dy,W,H);
  }
  function glow(c,x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+"00");
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function disk(c,x,y,rx,ry,color,stroke=0){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);
    if(stroke){c.strokeStyle=color;c.lineWidth=stroke;c.stroke()}
    else{c.fillStyle=color;c.fill()}
  }
  function sparkles(c,x,y,u,t,fire){
    c.save();c.globalAlpha=clamp(1-t)**1.45;c.translate(x,y);
    const color=fire?"#ff9b4d":"#62f7ff";
    glow(c,0,0,u*(.4+1.6*t),color);
    disk(c,0,0,u*t,u*t,color,2);
    for(let j=0;j<52;j++){
      const a=j*2.4,L=u*(.1+(j*.823%1))*(1-(1-t)**3);
      c.fillStyle=j%3?color:"white";c.fillRect(L*cos(a),L*sin(a),1.4+j%3,1.4+j%3);
    }
    c.restore();
  }
  function jet(c,x,y,w,L,t,blue=false){
    c.save();c.translate(x,y);c.globalCompositeOperation="lighter";
    const base=blue?"#4ad9ff":"#ff8533";
    glow(c,0,0,3.6*w,base+"cd");
    for(let i=0;i<3;i++){
      const r=w*(1-.25*i),h=L*(1-.29*i)*(.96+sin(t*43+i*.6)*.055);
      const g=c.createLinearGradient(0,0,0,h);
      g.addColorStop(0,"#fffffa");g.addColorStop(.35,i? "#fffecbdf":base+"ed");g.addColorStop(1,base+"00");
      c.fillStyle=g;c.beginPath();c.moveTo(-r,0);c.quadraticCurveTo(-r*.9,h*.36,0,h);
      c.quadraticCurveTo(r*.95,h*.52,r,0);c.fill();
    }
    c.restore();
  }
  function smoke(c,x,y,u,t,spread=1){
    c.save();c.globalAlpha=.42*spread;
    for(let j=0;j<46;j++){
      const p=(j*.712+t*.64)%1;
      const dx=(j%2?1:-1)*p*(2.2+sin(j*12))*u;
      glow(c,x+dx,y-u*(.32+sin(j*7)*.39)*p,u*(.19+.54*p),"#dbebffa8");
    }
    c.restore();
  }
  // Geri sayım, kalkış, atmosfer, Dünya'nın üstünde uçuş ve Ay'a yaklaşma
  function film(c,ship,fx,w,h,t,calm){
    const a=Math.min(h,w*1.15);
    c.fillStyle="#020919";c.fillRect(0,0,w,h);
    const lift=smooth(3,7,t), earth=smooth(5.2,7.8,t),approach=smooth(12,15,t);
    if(t<7.8){
      const sky=c.createLinearGradient(0,0,0,h);
      sky.addColorStop(0,"#0a2b60");sky.addColorStop(1,"#8fdfff");c.fillStyle=sky;c.fillRect(0,0,w,h);
      // Hangarın iki kanadı ayrılırken arkadaki gökyüzü görünür.
      const open=smooth(.45,4.4,t);
      if(open<1){
        for(const side of [-1,1]){
          c.save();c.translate(side*w*.5*open,0);
          c.beginPath();c.rect(side<0?0:w/2,0,w/2+.5,h);c.clip();
          cover(c,images[0],w,h,1+lift*.28);
          if(open>0){
            c.fillStyle="#1e3f55";c.fillRect(w/2,0,side*10,h);
            c.fillStyle="#76e8ff";c.fillRect(w/2+side*3,0,side*2,h);
          }
          c.restore();
        }
      }
      c.save();c.globalAlpha=.6*lift;
      for(let i=0;i<14;i++){
        const f=(i*.658+t*.28)%1;
        glow(c,(i%2?.9:.1)*w+cos(i*19)*a*.27,h*f,a*(.21+i%4*.1),"#dff7ffff");
      }
      c.restore();
    }
    if(t>5.2){
      c.save();c.globalAlpha=earth;cover(c,images[1],w,h,1.24-earth*.15,.48,.44);c.restore();
    }
    if(!calm&&t>4&&t<13.7){
      c.save();c.globalAlpha=.64*smooth(4,6,t)*(1-smooth(10,13.7,t));
      c.strokeStyle="#d9f8ff";c.beginPath();
      for(let i=0;i<106;i++){
        const q=(i*.618+t*(.52+.13*sin(i*5)))%1;
        const X=cos(2.4*i)*w*q*q,Y=sin(2.4*i)*h*q*q;
        c.moveTo(w*.5+X,h*.38+Y);c.lineTo(w*.5+X*(1+.05*q),h*.38+Y*(1+.05*q));
      }
      c.stroke();c.restore();
    }
    if(approach){
      c.save();c.globalAlpha=approach;cover(c,images[2],w,h,1.12-.12*approach,.22);c.restore();
    }
    const x=w*.5+(calm?0:sin(t*3)*a*.002)+a*(.18*sin((t-8)*.94)*earth*(1-approach));
    const jolt=calm?0:sin(t*43)*a*.004*(1-lift)*Number(t>3);
    const y=h*(.565-lift*.21+.16*earth-.08*approach)+jolt;
    const turn=smooth(6.4,11,t),k=a*(.076-.019*lift+.01*turn-.031*approach);
    const pitch=-.34+.25*smooth(0,2.9,t)-1.04*turn;
    const bank=calm?0:sin(t*1.8)*.55*(1-approach);
    const angle=-(1-turn)*lift*.3+sin(t*.88)*turn*.34*(1-approach);
    if(t>2.6){
      const burn=smooth(2.6,3.3,t);
      c.save();c.translate(x,y);c.rotate(-angle);
      const tail=k*3.1*cos(pitch);
      for(let i=-1;i<=1;i++)jet(c,i*k*.74,tail,k*.38,k*(i?3:4.3)*burn,t,turn>.55);
      c.restore();
      if(t<5.9)smoke(fx,x,h*.86,a*.26,t,burn*(1-smooth(3.5,5.9,t)));
    }
    Mekik.render(ship,Mekik.all,x,y,k,pitch,bank,angle,{distance:16});
    if(!calm){
      const flash=.87*(1-clamp(Math.abs(t-6.35)/.68))+.75*(1-clamp(Math.abs(t-13.5)/.62));
      if(flash>0){fx.fillStyle="rgba(196,238,255,"+flash+")";fx.fillRect(0,0,w,h)}
    }
  }
  function platform(c,x,y,r,ok){
    const color=ok?"#68ffd2":"#61e3ff";
    disk(c,x,y+5,r*1.12,r*.292,"#06101e");
    disk(c,x,y,r*1.12,r*.29,"#1b2a3b");
    c.save();c.translate(x,y);c.scale(1,.26);
    for(let j=0;j<16;j++){
      c.rotate(tau/16);c.fillStyle=j%4?"#425368":"#ffa955";
      c.fillRect(-r*.067,r*.94,r*.134,r*.14);
    }
    c.restore();
    c.save();c.shadowColor=color;c.shadowBlur=13;
    disk(c,x,y,r*.96,r*.249,color,3);disk(c,x,y,r*.72,r*.189,color,1.5);c.restore();
    disk(c,x,y,r*.65,r*.172,color+"29");
    c.fillStyle=color;c.fillRect(x-r*.35,y-1,r*.7,2);c.fillRect(x-1,y-r*.116,2,r*.232);
    for(const k of [-1,1]){
      c.fillStyle="#0c1221";c.fillRect(x+r*k-2,y-r*.125,4,r*.14);
      glow(c,x+r*k,y-r*.125,11,color);disk(c,x+r*k,y-r*.125,3,3,"white");
    }
  }
  function landing(c,ship,fx,w,h,s,after,calm){
    const a=Math.min(h,w*1.22),f=1-clamp(s.h/76),t=s.time+after;
    const dx=Math.min(w*.074,h*.115),x=w*.5+s.x*dx*.8;
    const ground=h*(.764-.054*f),pad=w*.5-s.x*dx*.2;
    const size=a*(.030+.011*f),y=ground-a*(.332*(1-f)+.084);
    c.fillStyle="#020714";c.fillRect(0,0,w,h);
    cover(c,images[2],w,h,1.04+.09*f,.24+s.x*.011,.64-.16*f);
    const radius=Math.min(.177*w,h*.195)*(.68+.32*f);
    platform(c,pad,ground,radius,Math.abs(s.x)<=1.22);
    disk(c,x,ground,size*(1+1.7*f),size*(.28+.35*f),"#02091577");
    const impact=s.h===0;
    const tilt=-1.11+(1-f)*.33, bank=-s.vx*.145;
    if(!impact||s.won){
      if(s.thrust||(!impact&&s.v<2)){
        const power=s.thrust?1:.22;
        for(const k of [-1,1])jet(c,x+size*k*1.38,y+size*.75,size*.3,size*2.5*power,t,true);
        if(f>.74)smoke(c,x,ground,a*.13,t,power*(f-.74)*3.8);
      }
      Mekik.render(ship,Mekik.all,x,y,size,tilt,bank,-.03*s.vx,{distance:15});
      if(!impact){
        fx.save();fx.setLineDash([3,6]);fx.strokeStyle="#b4edff88";fx.beginPath();
        fx.moveTo(x,y+size*1.9);fx.lineTo(x,ground);fx.stroke();fx.restore();
        disk(fx,x,ground,4,4,"#fff");
      }
    }
    if(impact&&s.won){
      const n=smooth(0,.55,after),lx=pad+radius*.85,ly=ground-size*4.35*n;
      fx.fillStyle="#d0e4f7";fx.fillRect(lx,ly,2,ground-ly);
      if(n>.1)Mekik.flag(fx,lx+2,ly,size*1.6*n);
      if(after<1.4)smoke(fx,x,ground,size*3,after,1-after/1.4);
    }else if(impact&&after<1)sparkles(fx,x,y,size*5,after,true);
  }
  return {film,landing,sparkles,glow};
})();
