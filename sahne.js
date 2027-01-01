"use strict";
// Oyun alanı, kameranın önündeki sanal bir düzleme yansıtılıyor.
// Çizim işlemleri puan, kalkan veya parkur durumunu değiştirmez.
const scene = (() => {
  const c=field.ctx, radar=$("#flight-radar").getContext("2d");
  const vista=$(".flight-vista");
  const snow=Array.from({length:175},()=>({
    a:Math.random()*tau, z:Math.random(), v:.25+Math.random()*.65, size:.4+Math.random()*1.2
  }));
  const ice="#54edff", red="#ff4357", gold="#ffc046";
  const line=(x1,y1,x2,y2,color,width=1)=>{
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
  };
  function shape(path,paint,edge,width=1){
    const p=new Path2D(path);
    c.fillStyle=paint;c.fill(p);
    if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke(p)}
  }
  function fade(x1,y1,x2,y2,...colors){
    const g=c.createLinearGradient(x1,y1,x2,y2);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function halo(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+"00");
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function arc(r,color,width=1,a=0,b=tau){
    c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.arc(0,0,r,a,b);c.stroke();
  }
  function background(t,x,y,tilt,zoom,home){
    const {w,h}=field, tall=home&&w<=h;
    const area=tall?.58*h:h;
    c.clearRect(0,0,w,h);
    const transform="translate("+(-x*2.3)+"%,"+(-y*2.3)+"%) rotate("+tilt+"rad) scale("+(1.05+zoom)+")";
    if(vista.style.transform!==transform)vista.style.transform=transform;
    if(still)return;
    // Buz taneciklerinin ekran üzerindeki hızı kameraya yaklaştıkça artar.
    const unit=Math.max(w,area),pace=home?.1:.77;
    for(const p of snow){
      const z=(p.z+t*pace*p.v)%1, d=z*z, l=home?.002:.014+.035*d;
      const a=p.a, u=Math.cos(a)*unit,v=Math.sin(a)*unit*.81;
      const X=w*.5+u*d-x*60*d,Y=area*.54+v*d-y*50*d;
      c.globalAlpha=Math.min(1,z*2)*(home?.65:.52);
      if(home)dot(c,X,Y,p.size*.7,"#b6eaff");
      else line(X,Y,X-u*d*l,Y-v*d*l,"#bbebff",p.size);
    }
    c.globalAlpha=1;
  }

  // Profil çizimi. Gövde, kuyruk, kanatlar ve alev ayrı katmanlardır.
  function profile(t,x,y,size,angle){
    const eagle=game.dataset.skin==="eagle";
    c.save();c.translate(x,y);c.rotate(angle);c.scale(size/600,size/600);
    c.globalCompositeOperation="lighter";
    for(let i=0;i<15;i++){
      const k=(i*31+t*225)%440;
      line(-k,Math.sin(i*8)*24,-k-19-i*2,Math.sin(i*8)*25,i%2?"#ffc48177":"#ff713e69",1+i%3*.55);
    }
    const trail=fade(-460,0,0,0,"#ff8c3300","#ff6b2322","#ff731699","#fffacf");
    shape("M5 -19 Q-160 -23 -487 0 Q-180 17 5 19Z",trail);
    shape("M-4 -10 L-290 0 L-4 10Z",fade(-283,0,0,0,"#ff621200","#ff911480","#fff6d4"));
    halo(0,0,143,"#fd7220b5");halo(-76,0,80,"#ff7a2580");
    c.globalCompositeOperation="source-over";
    const wing=eagle?fade(0,-91,0,14,"#f2feff","#121724","#080b13"):fade(0,-91,0,14,"#fbc995","#607d9e","#1b334d","#0c1828");
    shape("M18 -19 L-11 -99 L15 -99 L99 -23Z",wing,"#526a7e");
    shape("M-11 -99 H15 L31 -84 H-5Z",eagle?"#fff":"#f04f32");
    shape("M242 -17 L176 -112 L197 -112 L338 -19Z",wing,"#6585a0");
    line(197,-112,338,-19,"#ffd5a2",2);
    shape("M13 17 L0 80 L24 80 L99 23Z","#13283d","#637d91");
    shape("M14 -23 L-4 -24 L-4 24 L14 23Z",fade(0,-25,0,25,"#f9ddbd","#191f29","#945952","#202937"));
    shape("M9 -22 L42 -28 H482 Q546 -24 600 0 Q546 24 482 28 H42 L9 22Z",
      eagle?fade(0,-28,0,28,"#fafcff","#515966","#222c3c","#111820","#08090e","#212735"):fade(0,-28,0,28,"#ffe6bb","#ebf5ff","#c2d9ef","#83a6c9","#446482","#20334e","#132437","#345579"),"#6e8b9f",.9);
    shape("M9 -22 L42 -28 H89 V28 H42 L9 22Z",fade(0,-28,0,28,"#efc092","#758ba3","#304862","#0d1524","#304057"));
    for(let i=0;i<7;i++)line(14+4*i,-22-i*.78,14+4*i,22+i*.78,"#081526cc",2);
    for(const p of [85,112,141,245,250,399,462,487]){
      line(p,-27,p,27,"#152a40b3",1.3);line(p+2,-27,p+2,24,"#e9ffff77");
    }
    const vermilion=fade(0,-28,0,28,"#ffbe8c","#ec4029","#921d18","#391321");
    c.fillStyle=eagle?"#f5f5f6":vermilion;
    for(const [p,b] of [[96,12],[117,4],[445,14],[438,3]])c.fillRect(p,-28,b,56);
    shape("M494 -27 Q550 -23 600 0 Q550 23 494 27Z",
      fade(0,-26,0,26,"#ffd197","#6591af","#253e5b","#0c1726","#16273d"),"#2c4458");
    shape("M515 -22 Q566 -14 600 0 Q575 -5 514 -16Z","#b5d6ed8c");
    line(40,-26,478,-26,"#fff1d3",2);
    line(52,16,480,16,"#162f4caa",1.4);
    shape("M41 6 L28 8 L-31 65 H3 L122 6Z",fade(0,4,0,62,"#1a344f","#617e9d","#b2daf0"),"#1f334b");
    shape("M-15 50 L-31 65 H3 L34 50Z",eagle?"#fff":"#cc3b26");
    shape("M247 8 L154 91 L197 91 L345 8Z",fade(0,5,0,94,"#263f56","#7d9db9","#a0bed5"),"#172d40");
    shape("M154 91 L197 91 L222 77 H170Z","#132337");
    line(197,91,345,8,"#c7e7ff",2);
    shape("M189 9H244L241 15H162Z","#193954");
    for(let i=0;i<5;i++)line(150+i*7,-13,147+i*7,-5,"#213244",3.7);
    c.fillStyle=eagle?"#fff":"#172e48";c.font="bold 13px Space, sans-serif";c.fillText(eagle?"KAÖ-03":"KAÖ-01",348,1);
    if(eagle){
      shape("M264 -12L286 -4L310 -12L303 -2L286 5L271 -2ZM276 5L286 9L296 5L286 15Z","#fff");
      for(let i=0;i<3;i++)line(204+i*9,-24,192+i*9,24,"#eceff3",5);
    }
    c.fillStyle="#d52c35";c.fillRect(407,-12,24,16);
    dot(c,417,-4,5,"#fff");dot(c,418.5,-4,4,"#d52c35");
    shape("M421 -4L427 -6L423 -1L423 -7L427 -2Z","#fff");
    for(let i=0;i<3;i++){
      halo(-3,0,53+i*27,"#ff722b69");
      c.fillStyle=i===0?"#fffcd7":"#fffbe6bb";
      c.beginPath();c.ellipse(-3,0,6.5+i,19,0,0,tau);c.fill();
    }
    c.globalCompositeOperation="lighter";
    line(-180,0,69,0,"#ffddbb73",2+Math.sin(t*45));c.restore();
  }
  function hangar(t,pan){
    const {w,h}=field,phone=w<=h,offset=still?0:Math.sin(t*1.5);
    background(t,pan.x,pan.y,0,0,true);
    const size=phone?Math.min(.72*w,.4*h):Math.min(.418*w,.86*h);
    const angle=phone?-.37:-.44;
    const mx=(phone?.535:.728)*w+pan.x*8, my=(phone?.235:.53)*h+offset*4+pan.y*6;
    c.save();c.translate(mx,my);c.rotate(angle);
    for(let i=0;i<11;i++){
      const z=(t*.32+i*.29)%1;
      const y=Math.sin(i*121)*size*.35;
      line((.5-z)*size,y,(.6-z)*size,y,"#bae9ff42",.9);
    }
    c.restore();
    profile(t,mx-Math.cos(angle)*size/2,my-Math.sin(angle)*size/2,size,angle+pan.y*.025);
  }


  function ring(time,x,y,r,near,inside,left,index,goal){
    const color=goal?gold:inside&&near?"#78ffcf":ice;
    c.save();c.translate(x,y);
    dot(c,0,0,r,color+(inside?"22":"0a"));
    arc(r,"#031426ac",r*.135+2);
    arc(r,color+"47",r*.16+7);
    arc(r,color,Math.max(1.8,r*.047));
    arc(r*.915,"#e1faff",Math.max(.8,r*.012));
    if(r>13){
      c.save();c.rotate(time*.32);
      for(let i=0;i<8;i++){
        c.rotate(tau/8);
        arc(r*1.06,"#062134",r*.085,-.24,.24);
        arc(r*1.063,color,r*.033,-.18,.18);
        arc(r,"#ffffff",r*.048,-.07,.07);
        if(i%2===1){
          halo(r,0,r*.36,color+"99");
          line(r*.86,0,r*1.11,0,"#fff",2);
        }
      }
      c.restore();
    }
    if(goal){
      c.save();c.rotate(-time*.73);
      for(let i=0;i<6;i++){
        c.rotate(tau/6);
        arc(r*.64,"#311f1b",r*.33,-.45,.45);
        arc(r*.67,gold,r*.045,-.42,.42);
        arc(r*.53,"#fff9db",r*.024,-.31,.31);
      }
      dot(c,0,0,r*.42,"#9e4614");dot(c,0,0,.34*r,gold);
      halo(0,0,r*.93,"#ff8c21ce");dot(c,0,0,r*.19,"#fffcda");c.restore();
    }else{
      dot(c,0,0,Math.max(1.7,r*.037),color);
    }
    if(near){
      arc(r*1.19,"#041a30af",3);
      arc(r*1.19,color,3,-tau*.25,-tau*.25+tau*clamp(1-left/2.2,.01,1));
      const label=goal?t("HEDEF","TARGET"):String(index+1).padStart(2,"0");
      c.font="bold 14px Space, Arial";c.textAlign="center";
      const half=c.measureText(label).width*.5+9;
      c.fillStyle="#02101eed";c.fillRect(-half,-1.25*r-25,half*2,22);
      c.fillStyle=color;c.fillText(label,0,-1.25*r-9);
    }
    c.restore();
  }
  function drone(t,x,y,r){
    c.save();c.translate(x,y);c.rotate(.18*Math.sin(t*3+x*.001));
    halo(0,0,r*1.8,"#ff254599");arc(r,red,2);
    c.scale(r/48,r/48);
    for(const k of [-1,1]){
      c.save();c.scale(k,1);
      shape("M9 12L36 20L46 4L42 -26L28 -6L8 -11Z",fade(0,-23,0,20,"#ffbcc3","#651c39","#170d23"),"#ff6583",2);
      line(39,-11,32,6,"#ffafa2",3);
      c.restore();
    }
    shape("M-23 -9L0 -25L23 -9L16 13L0 24L-16 13Z","#270e20","#ff5469",3);
    dot(c,0,0,12,"#ff1d2b");dot(c,0,0,7,"#fff");halo(0,0,41,"#ff111ec2");
    arc(53,red,3,t*2,t*2+1.2);arc(53,red,3,t*2+Math.PI,t*2+Math.PI+1.2);
    c.restore();
  }

  // Arkadan görülen füzenin merkez işareti çarpışma noktasıdır.
  function missile(t,x,y,scale,roll,thrust){
    c.save();c.translate(x,y);c.scale(scale,scale);
    c.lineCap="round";
    for(let i=0;i<4;i++){
      c.rotate(Math.PI*.5);line(8,0,14,0,"#031223cc",4);line(8,0,14,0,"white",2);
    }
    dot(c,0,0,3,"#081320");dot(c,0,0,1.9,"white");
    c.rotate(roll);
    const eagle=game.dataset.skin==="eagle";
    const steel=eagle?fade(-18,0,18,0,"#e3eeff","#444956","#1d2028","#090b0e","#353d47","#b0b6c7"):fade(-18,0,18,0,"#173761","#7691b4","#f7f8fd","#acbed7","#455476","#ffc591");
    const flame=eagle?fade(0,120,0,275,"#fff","#96b8ff","#3594fb82","#84dfff00"):fade(0,120,0,275,"#fff","#ffbd38","#ff70225e","#ff462200");
    c.save();c.translate(0,123);c.scale(1,thrust*(1+.06*Math.sin(t*56)));c.translate(0,-123);
    shape("M-15 122Q-10 200 0 271Q13 185 15 122Z",flame);
    shape("M-10 122L0 202L10 122Z",fade(0,132,0,198,"#fff","#ffefab","#ff972900"));
    halo(0,155,58,"#ff7d24a0");c.restore();
    for(const d of [-1,1]){
      c.save();c.scale(d,1);
      shape("M8 45L53 94L49 100L12 80Z",fade(0,42,0,98,"#fcfcff","#798da9","#143157"),"#0b1a34");
      shape("M38 78L53 94L49 100L38 93Z",eagle?"#fff":"#fa5535");
      shape("M10 98L34 69L30 107L16 123Z",steel,"#21394e");
      line(15,99,34,69,"#fff3ca",1.4);
      c.restore();
    }
    shape("M0 16 Q-12 27 -15 68 L-18 116Q-15 138 0 138Q15 138 18 116L15 68Q12 27 0 16Z",steel,"#183652",1);
    shape("M0 16Q-6 21 -9 34Q0 29 9 34Q6 21 0 16Z","#233454");
    for(const h of [42,49,94,100,115]){
      const b=h<60?11:16;
      c.beginPath();c.moveTo(-b,h);c.quadraticCurveTo(0,h-10,b,h);c.lineWidth=h===42||h===94?5:1.5;
      c.strokeStyle=h===42||h===94?(eagle?"#fff":"#d9422f"):"#273a52";c.stroke();
    }
    shape("M0 70L-5 99L-4 126H4L5 99Z",steel,"#334560");
    for(const d of [-1,1]){
      c.save();c.scale(d,1);
      shape("M11 109L42 136L40 146L10 130Z",steel,"#152b49");
      line(34,131,32,140,eagle?"#fff":"#ff4e2b",4);c.restore();
    }
    dot(c,0,123,18,"#092042");arcAtNozzle();
    c.restore();
  }
  function arcAtNozzle(){
    c.translate(0,123);
    arc(16,"#788da2",2);arc(13,"#f99456",2);
    halo(0,0,43,"#ff751cdc");dot(c,0,0,10,"#fffbd7");
    line(-48,0,48,0,"#ffb66e9e",1.2);
  }

  function dial(state,next,goal,hazard){
    const d=radar;
    d.setTransform(2,0,0,2,108,108);d.clearRect(-54,-54,108,108);
    dot(d,0,0,52,"#04121fca");
    for(const R of [26,51]){
      d.strokeStyle="#80dbff80";d.lineWidth=1;d.beginPath();d.arc(0,0,R,0,tau);d.stroke();
    }
    d.beginPath();d.moveTo(-51,0);d.lineTo(51,0);d.moveTo(0,-51);d.lineTo(0,51);d.stroke();
    if(next){
      d.beginPath();d.strokeStyle=goal?gold:ice;d.lineWidth=1.8;
      d.arc(next.x*36,next.y*36,next.r*36,0,tau);d.stroke();
    }
    if(hazard)dot(d,hazard.x*36,hazard.y*36,4,red);
    dot(d,state.x*36,state.y*36,3.8,"white");
  }
  function render(s){
    const {w,h}=field, u=Math.min(w*.36,h*.31), t=s.clock;
    const px=w*.5+s.x*u,py=h*.49+s.y*u;
    const zoom=s.stage==="count"?Math.max(0,s.count/2.55)*.14:0;
    background(t,s.x,s.y,still?0:-s.roll*.042,zoom+.045,false);
    const ended=["impact","won","lost"].includes(s.stage);
    const next=ended?null:s.route[s.index], activeDrone=s.drones.find(b=>b.time>=s.time&&b.time-s.time<2.4);
    const views=[];
    // Zaman azaldıkça halkanın izdüşümü gerçek çarpışma alanıyla örtüşür.
    function project(g){
      const left=g.time-s.time, k=1/(1+Math.max(left,0)*.48);
      return {x:px+(g.x-s.x)*u*k,y:py+(g.y-s.y)*u*k,r:g.r*u*k,left};
    }
    for(let i=s.index;!ended&&i<s.route.length;i++){
      const g=s.route[i];
      if(g.time-s.time>7.5)break;
      views.push({...project(g),i,goal:g.goal,inside:Math.hypot(s.x-g.x,s.y-g.y)<=g.r});
    }
    for(const g of s.drones){
      if(!ended&&g.time>=s.time&&g.time-s.time<3.25)views.push({...project(g),danger:true});
    }
    views.sort((a,b)=>b.left-a.left);
    if(next){
      const p=project(next);
      c.save();c.setLineDash([4,8]);line(px,py,p.x,p.y,next.goal?"#ffe09cbb":"#e2faffc4",1.5);c.restore();
    }
    for(const p of views){
      c.globalAlpha=p.danger?clamp((3.25-p.left)*.8,0,1):p.i===s.index?1:clamp((7.5-p.left)*.12,0,.55);
      if(p.danger)drone(t,p.x,p.y,p.r);
      else ring(t,p.x,p.y,p.r,p.i===s.index,p.inside,p.left,p.i,p.goal);
    }
    c.globalAlpha=1;
    if(!ended){
      const size=clamp(u/219,.44,1.23);
      const target=project(next);
      // Dikey dönüşte alttaki halkanın merkezi gövdenin arkasında kalmasın.
      const obscured=target.y-py>size*18&&target.y-py<size*160&&
        Math.abs(target.x-px+Math.sin(s.roll)*(target.y-py))<size*37;
      if(obscured)c.globalAlpha=.46;
      missile(t,px,py,size*(1+zoom*3),s.roll,.95+s.power*.6);
      c.globalAlpha=1;
      if(obscured)dot(c,target.x,target.y,3,"#f6ffff");
    }
    if(s.hurt>0){
      const g=c.createRadialGradient(px,py,u*.5,px,py,Math.max(w,h)*.71);
      g.addColorStop(0,"#ff213300");g.addColorStop(1,"#ff102acc");
      c.globalAlpha=s.hurt;c.fillStyle=g;c.fillRect(0,0,w,h);c.globalAlpha=1;
    }
    // Işık halkaları ve parçacıklar açılırken zemindeki bakış açısı korunur.
    for(const p of s.bursts){
      const k=1-p.life/p.max,ox=w*.5+p.x*u,oy=h*.49+p.y*u;
      c.save();c.translate(ox,oy);c.globalAlpha=(1-k)**1.55;
      if(p.big)halo(0,0,u*(.4+k*2.7),p.color);
      arc(u*(p.r+k*(p.big?1.5:.67)),p.color,2+5*(1-k));
      if(!still){
        for(let j=0;j<(p.big?100:32);j++){
          const a=j*2.4,L=u*(p.r+(1-(1-k)**3)*(.15+(j*.789%1))*(p.big?2:.54));
          const dx=Math.cos(a)*L,dy=Math.sin(a)*L;
          line(dx*.9,dy*.9,dx,dy,j%4?p.color:"#fff",1+j%3);
        }
      }
      c.restore();
    }
    dial(s,next,next?.goal,activeDrone);
  }
  return {hangar,render};
})();
