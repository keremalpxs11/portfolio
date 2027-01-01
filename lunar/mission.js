"use strict";
(() => {
  const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)];
  const read=(key,alt)=>{try{return localStorage.getItem(key)??alt}catch{return alt}};
  const save=(key,v)=>{try{localStorage.setItem(key,String(v))}catch{}};
  const ctx=id=>$(id).getContext("2d");
  const bg=ctx("#sky"), ship=ctx("#surface"), fx=ctx("#light");
  const calm=read("yorunge-21-motion",matchMedia("(prefers-reduced-motion: reduce)").matches?"off":"on")==="off";
  let lang=new URLSearchParams(location.search).get("lang")||read("yorunge-21-lang","tr");
  const tr=(a,b)=>lang==="en"?b:a;
  const names=[["Kokpit","Cockpit"],["Gövde","Fuselage"],["Sol kanat","Left wing"],["Sağ kanat","Right wing"],["Kuyruk","Tail"],["Motorlar","Engines"]];
  const name=i=>tr(...names[i]);
  const workshop=$("#workshop"),panel=$("#panel"),drop=$("#drop"),ignite=$("#ignite");
  const dial=$("#blueprint"),buttons=[],keys=new Set(),touches=new Map();
  const pieces=$("#pieces").children,mount=$("#mount"), prompt=$("#prompt");
  const missing=new Set(),slots=[],positions=[],bursts=[];
  let w,h,unit,cx,cy,order,phase="build",overlay="",picked=-1,drag,orbit,spin=0;
  let tick=0,movie=0,clock=0,state,after=0,record=0,oldBest=0,dirty=true,focusBack;
  const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
  const pickLabel=(i)=>tr(name(i)+" parçasını yerleştir","Place "+name(i).toLowerCase());
  const setText=(q,value)=>{const el=$(q);if(el.textContent!==value)el.textContent=value};
  const spot=(el,x,y)=>{el.style.left=x+"px";el.style.top=y+"px"};
  function selectStage(next){
    phase=next;document.body.dataset.phase=next;
    setText("#announcement","");
    const build=phase==="build",film=phase==="film",moving=phase==="land";
    workshop.hidden=dial.hidden=!build;
    $("#hangar").hidden=!build;
    $("#movie").hidden=!film;$("#instruments").hidden=!moving;
    $("#pause").hidden=!moving&&!film;$("#guide").hidden=!build;
    $$("#steps li").forEach((el,i)=>{
      const n=build?0:film?1:2;
      el.classList.toggle("active",i===n);el.classList.toggle("past",i<n);
    });
    dirty=true;
  }
  // Web Audio ses efektleri. Kullanıcı sesi açana kadar bir ses kaynağı oluşturulmaz.
  let audio,on=false,noise,hum,filter;
  function sound(type){
    if(!on)return;
    const now=audio.currentTime;
    const table={snap:[1250,190,.13],tick:[490,440,.15],start:[260,800,.33],land:[510,1280,.45],fail:[240,48,.46]};
    const [a,b,t]=table[type];
    const source=audio.createOscillator(),level=audio.createGain();source.type=type==="snap"?"triangle":"sine";
    source.frequency.setValueAtTime(a,now);source.frequency.exponentialRampToValueAtTime(b,now+t);
    level.gain.setValueAtTime(.0001,now);level.gain.linearRampToValueAtTime(.15,now+.008);
    level.gain.exponentialRampToValueAtTime(.0001,now+t);
    source.connect(level).connect(audio.destination);source.start(now);source.stop(now+t);
  }
  let power=-1;
  function engine(n){
    if(!audio||n===power)return;power=n;
    hum.gain.setTargetAtTime(n*.48,audio.currentTime,.07);
    filter.frequency.setTargetAtTime(170+n*710,audio.currentTime,.16);
  }
  $("#audio").onclick=async()=>{
    try{
      if(!audio){
        audio=new(window.AudioContext||window.webkitAudioContext)();
        const buf=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);
        const a=buf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
        noise=audio.createBufferSource();noise.buffer=buf;noise.loop=true;
        hum=audio.createGain();hum.gain.value=0;filter=audio.createBiquadFilter();filter.type="lowpass";
        noise.connect(filter).connect(hum).connect(audio.destination);noise.start();
      }
      if(on)await audio.suspend();else await audio.resume();
      on=!on;$("#audio").setAttribute("aria-pressed",String(on));sound("tick");
    }catch{on=false;$("#audio").disabled=true;$("#announcement").textContent=tr("Ses açılamadı","Audio unavailable")}
  };
  function translate(){
    document.documentElement.lang=lang;
    for(const el of $$("[data-en]")){el.dataset.tr??=el.textContent;el.textContent=tr(el.dataset.tr,el.dataset.en)}
    for(const el of $$("[data-label]")){el.dataset.trlabel??=el.getAttribute("aria-label");el.setAttribute("aria-label",tr(el.dataset.trlabel,el.dataset.label))}
    $("#lang").textContent=tr("EN","TR");$("#lang").setAttribute("aria-label",tr("English","Türkçe"));
    buttons.forEach((el,i)=>el.firstChild.textContent=name(i));
    refresh();if(phase==="film")captions();
  }
  $("#lang").onclick=()=>{
    lang=tr("en","tr");save("yorunge-21-lang",lang);
    try{history.replaceState(null,"","?lang="+lang)}catch{}
    translate();
  };

  // Montaj. Her yuvanın etkileşim merkezi, modelle aynı kameradan hesaplanır.
  function layout(){
    w=$("main").clientWidth;h=$("main").clientHeight;
    const dpr=Math.min(2,devicePixelRatio||1,Math.sqrt(3500000/(w*h)));
    for(const c of [bg,ship,fx]){
      c.canvas.width=Math.round(w*dpr);c.canvas.height=Math.round(h*dpr);
      c.setTransform(dpr,0,0,dpr,0,0);
    }
    const small=w<640,short=h<521,portrait=w/h<.92;
    cx=w*.5;cy=h*(short?.527:portrait?.55:.535);
    unit=Math.min(h*(short?.077:.078),w*(portrait?.079:.083));
    const size=unit*7.33;
    spot(dial,cx,cy);dial.style.width=dial.style.height=size+"px";
    const col=Math.min(w*(small?.206:.18),h*.245,238);
    const top=h*(short?.162:portrait?.274:.186),end=h*(short?.842:portrait?.84:.854);
    const ph=Math.min((end-top)*.29,col*1.02,202);
    order.forEach((i,j)=>{
      const sign=j<3?-1:1,k=j%3;
      const x=w*.5+sign*Math.min(w*(portrait?.376:.332),h*.588);
      const y=top+(end-top)*(k+.5)/3;
      const el=buttons[i];spot(el,x,y);el.style.width=col+"px";el.style.height=ph+"px";
      const p=Mekik.slot(i,unit);slots[i]={x:cx+p.x,y:cy+p.y};
      const space=Math.min(col*.8,(ph-(short?18:24))*.96);
      positions[i]={x,y:y-(short?9:12),scale:space/[2.42,4.1,3.52,3.52,2.46,2.35][i]};
    });
    if(picked!==-1)placeTarget();
    drag=null;orbit=null;clearControls();dirty=true;
  }
  function placeTarget(){
    const p=slots[picked];spot(drop,p.x,p.y);
    const d=Math.max(54,unit*2.35);
    drop.style.width=d+"px";drop.style.height=d*(picked===1?1.47:1.1)+"px";
    drop.setAttribute("aria-label",pickLabel(picked));
  }
  function refresh(){
    const n=6-missing.size;
    buttons.forEach((el,i)=>{
      el.disabled=!missing.has(i);el.classList.toggle("done",el.disabled);
      el.setAttribute("aria-pressed",String(picked===i));
      pieces[i].classList.toggle("fixed",i<n);
    });
    setText("#total",n+" / 6");ignite.hidden=n<6;mount.hidden=n===6;
    drop.hidden=picked<0;
    if(picked>=0)placeTarget();
    prompt.textContent=n===6?tr("Mekik hazır. Sürükleyerek döndürebilirsin.","Shuttle ready. Drag to rotate."):
      picked<0?tr("Altı parçayı mekiğin üzerindeki yerlerine sürükle.","Drag all six parts into place on the shuttle."):
        tr(name(picked)+" için parlayan yuvayı seç.","Select the glowing slot for the "+name(picked).toLowerCase()+".");
    dirty=true;
  }
  function reset(){
    hidePanel();selectStage("build");movie=0;after=0;spin=0;tick=0;state=null;
    drag=orbit=null;picked=-1;bursts.length=0;
    order=Mekik.all.slice();
    for(let j=5;j>0;j--){const k=Math.floor(Math.random()*(j+1));[order[j],order[k]]=[order[k],order[j]]}
    order.forEach(i=>missing.add(i));layout();refresh();
  }
  function select(i){picked=i;refresh()}
  function attach(){
    if(picked<0||phase!=="build"||!missing.has(picked))return;
    const i=picked;missing.delete(i);drag=null;picked=-1;
    bursts.push({i,time:clock});sound("snap");refresh();
    $("#announcement").textContent=name(i)+tr(" takıldı. "," fitted. ")+(6-missing.size)+" / 6";
    if(!missing.size){ignite.focus({preventScroll:true});sound("start")}
  }
  // Hem yuva merkezi hem de parçanın görünen kenarları kabul edilir.
  function near(x,y){
    const p=slots[picked],dx=x-p.x,dy=y-p.y;
    const scale=Math.max(29,unit*1.18);
    return Math.hypot(dx/(picked===2||picked===3?1.22:1),dy/(picked===1?1.55:1))<=scale;
  }
  for(const i of Mekik.all){
    const el=document.createElement("button");
    el.className="part";el.append(document.createElement("span"));$("#rack").append(el);buttons.push(el);
    el.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||overlay||drag)return;
      select(i);el.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false};
    };
    el.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return;
      drag.x=e.clientX;drag.y=e.clientY;
      if(Math.hypot(drag.x-drag.sx,drag.y-drag.sy)>6)drag.moved=true;
      dirty=true;
    };
    el.onpointerup=e=>{
      if(drag?.id!==e.pointerId)return;
      const moved=drag.moved;drag=null;dirty=true;
      if(moved){if(near(e.clientX,e.clientY))attach();else select(-1)}
    };
    el.onpointercancel=el.onlostpointercapture=e=>{if(drag?.id===e.pointerId){drag=null;select(-1)}};
    el.onclick=e=>{
      if(e.detail===0&&missing.has(i)){select(i);drop.focus({preventScroll:true})}
    };
  }
  drop.onclick=attach;
  workshop.onpointerdown=e=>{
    if(!missing.size&&!e.target.closest("button")){
      orbit={x:e.clientX,start:spin,id:e.pointerId};workshop.setPointerCapture(e.pointerId);
    }
  };
  workshop.onpointermove=e=>{if(orbit?.id===e.pointerId){spin=orbit.start+(e.clientX-orbit.x)*.014;dirty=true}};
  workshop.onlostpointercapture=()=>orbit=null;
  $("#shuffle").onclick=reset;
  function assembly(){
    const allDone=!missing.size;
    const angle=allDone?spin:0;
    if(picked!==-1){
      const p=slots[picked];
      Ucus.glow(bg,p.x,p.y,unit*(2.2+.1*Math.sin(5*clock)),"#39cfff9a");
    }
    Mekik.render(ship,Mekik.all,cx,cy,unit,-.36,.22+angle,-.09,{missing,hot:picked});
    if(picked!==-1){
      const p=slots[picked],r=clamp(unit*.28,10,21);
      fx.save();fx.translate(p.x,p.y);
      fx.fillStyle="#021e3dce";fx.strokeStyle="#d3fcff";fx.lineWidth=1.6;
      fx.beginPath();fx.arc(0,0,r,0,Math.PI*2);fx.fill();fx.stroke();
      fx.beginPath();fx.moveTo(-r*.5,0);fx.lineTo(r*.5,0);fx.moveTo(0,-r*.5);fx.lineTo(0,r*.5);
      fx.stroke();fx.restore();
    }
    for(const i of missing){
      const {x,y,scale}=positions[i];
      const active=i===picked,held=active&&drag?.moved;
      const a=calm?0:Math.sin(clock*1.52+i)*.085;
      const turn=[-.67,.9,-.21,.21,.57,.26][i];
      if(held)continue;
      Mekik.render(ship,[i],x,y,scale*(active?1.07:1),i===5?-.88:-.55,.39+a,turn,{single:true,distance:12});
    }
    if(drag?.moved&&picked>=0){
      const p=slots[picked],f=near(drag.x,drag.y)?.56:0;
      const x=drag.x+(p.x-drag.x)*f,y=drag.y+(p.y-drag.y)*f;
      ship.globalAlpha=.84;
      Mekik.render(ship,[picked],x,y,unit,-.36,.22,-.09,{single:true});ship.globalAlpha=1;
    }
    for(let j=bursts.length-1;j>=0;j--){
      const b=bursts[j],p=slots[b.i],f=(clock-b.time)*1.9;
      if(f>=1||calm)bursts.splice(j,1);
      else Ucus.sparkles(fx,p.x,p.y,unit*1.35,f,false);
    }
  }


  // Zaman çizelgesi ve iniş komutları
  function captions(){
    const n=movie<3?3-Math.floor(movie):0;
    if(n&&tick!==n)sound("tick");tick=n;
    setText("#count",n?String(n):"");
    setText("#chapter",movie<3?tr("Geri sayım","Countdown"):movie<7?tr("Kalkış","Liftoff"):
      movie<12?tr("Dünya yörüngesi","Earth orbit"):tr("Ay’a yaklaşma","Lunar approach"));
  }
  ignite.onclick=()=>{
    if(missing.size)return;
    previous=performance.now();spin=0;movie=0;tick=0;selectStage("film");captions();
  };
  function prepare(){
    selectStage("land");after=0;state=Inis.start(Math.random()>.5?1:-1);
    displayFlight();showPanel("ready");
  }
  $("#skip").onclick=prepare;
  function clearControls(){
    keys.clear();touches.clear();
    for(const b of $$("#steer button"))b.classList.remove("lit");
  }
  const commands={ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right",KeyW:"thrust",ArrowUp:"thrust",Space:"thrust",KeyS:"down",ArrowDown:"down"};
  const held=k=>keys.has(k)||Array.from(touches.values()).includes(k);
  const steer=$$("#steer button");
  function showKeys(){steer.forEach(el=>el.classList.toggle("lit",held(el.dataset.key)))}
  for(const el of steer){
    el.onpointerdown=e=>{
      if(overlay||phase!=="land")return;
      e.preventDefault();el.setPointerCapture(e.pointerId);touches.set(e.pointerId,el.dataset.key);showKeys();
    };
    el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{touches.delete(e.pointerId);showKeys()};
  }
  function displayFlight(){
    const s=state, aligned=Math.abs(s.x)<=1.22,slow=s.v<=3.2;
    setText("#alt",String(Math.ceil(s.h)));setText("#speed",tr(s.v.toFixed(1).replace(".",","),s.v.toFixed(1)));
    setText("#fuel",String(Math.ceil(s.fuel)));$("#tank i").style.width=s.fuel+"%";
    $("#speed").className=slow?"safe":"danger";$("#fuel").className=s.fuel<22?"danger":"";
    $("#alt").className=aligned?"safe":"";
    const hint=!aligned?(s.x>0?tr("Sola yaklaş","Move left"):tr("Sağa yaklaş","Move right")):
      !slow&&s.h<25?tr("Fren yap","Brake now"):slow?tr("Hız güvenli","Speed safe"):tr("Hedefle hizalandın","On target");
    setText("#hudMsg",s.fuel<=0?tr("Yakıt bitti","Out of fuel"):hint);
  }
  function hidePanel(){
    overlay="";panel.hidden=true;clearControls();dirty=true;previous=performance.now();
    for(const el of $$("main > :not(.layer)"))el.inert=false;
    if(focusBack&&!focusBack.disabled)focusBack.focus({preventScroll:true});
  }
  function showPanel(mode){
    if(!overlay)focusBack=document.activeElement;
    overlay=mode;engine(0);clearControls();dirty=true;
    if(drag){drag=null;select(-1)}
    const help=mode==="help",ready=mode==="ready",paused=mode==="paused",won=mode==="won";
    const pad=tr("A ve D ile mavi alana hizalan. W ile fren yap, S ile alçal. Dokunmatik ekranda alttaki düğmeleri basılı tut.",
        "Line up with the blue pad using A and D. Hold W to brake, S to descend. On touchscreens, hold the controls at the bottom.");
    const goal=tr("İniş hızın en fazla 3,2 m/s olmalı. Yakıtın sınırlı.","Touch down at 3.2 m/s or less. Fuel is limited.");
    let title,text,action;
    if(help){
      title=tr("Nasıl oynanır?","How to play");
      text=tr("Bir parçayı tutup ışıklı yuvaya sürükle. Parçayı ve ardından yuvayı seçerek de takabilirsin. Altı parçayı tamamlayıp ATEŞLE’ye bas.",
        "Drag each part into its glowing slot or select the part and then the slot. Once all six are in place, press LAUNCH.");
      text+="\n\n"+pad+"\n\n"+goal;action=tr("Anladım","Got it");
    }else if(ready){
      title=tr("Ay’a iniş","Moon landing");text=pad+"\n\n"+goal;action=tr("İnişe başla","Start descent");
    }else if(paused){
      title=tr("Görev duraklatıldı","Mission paused");text=phase==="land"?pad+"\n\n"+goal:tr("Fırlatma kaldığı yerden devam edecek.","The launch will resume where you left off.");
      action=tr("Devam et","Resume");
    }else{
      title=won?tr("Ay’a indin!","Touchdown!"):tr("İniş başarısız","Landing failed");
      text=won?(state.score>oldBest?tr("Yeni rekor! ","New record! "):"")+tr("KAÖ-L01 güvenle yüzeyde.","KAÖ-L01 is safely on the surface."):
        (!state.inside?tr("İniş alanının dışında kaldın. Mavi alanın ortasına yaklaş.","You missed the pad. Aim for the middle of the blue circle."):
        tr("Yüzeye fazla hızlı ulaştın. Son 25 metrede fren yap.","You reached the surface too fast. Brake in the final 25 metres."));
      action=tr("İnişi tekrarla","Retry landing");
    }
    setText("#headline",title);setText("#copy",text);setText("#okay",action);
    let info="";
    if(mode==="lost"||won){
      const num=n=>tr(n.toFixed(1).replace(".",","),n.toFixed(1));
      info=tr("Süre ","Time ")+num(movie+state.time)+" s  ·  "+tr("Yakıt %","Fuel ")+Math.ceil(state.fuel)+tr("","%")+
        "\n"+tr("İniş hızı ","Descent ")+num(state.v)+" m/s";
      if(won)info+="\n"+tr("Puan ","Score ")+state.score+tr("  ·  Rekor ","  ·  Best ")+record;
    }
    setText("#result",info);$("#restart").hidden=help||ready;
    panel.dataset.mode=mode;panel.hidden=false;panel.scrollTop=0;
    for(const el of $$("main > :not(.layer)"))el.inert=true;
    $("#okay").focus({preventScroll:true});
  }
  $("#okay").onclick=()=>{
    const last=overlay;hidePanel();
    if(last==="lost"||last==="won"){
      state=Inis.start(state.x>0?1:-1);after=0;selectStage("land");displayFlight();
    }
    if(phase==="land")sound("tick");
  };
  $("#restart").onclick=reset;
  $("#guide").onclick=()=>showPanel("help");
  function pause(){if(!overlay&&(phase==="land"||phase==="film"))showPanel("paused")}
  $("#pause").onclick=pause;
  window.addEventListener("blur",()=>{clearControls();pause()});
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause()});
  document.addEventListener("keydown",e=>{
    if(e.metaKey||e.altKey||e.ctrlKey)return;
    if(e.code==="Escape"||e.code==="KeyP"){
      e.preventDefault();if(e.repeat)return;
      if(overlay==="paused"||overlay==="help")hidePanel();
      else if(!overlay&&phase==="build")select(-1);
      else pause();return;
    }
    if(overlay){
      if(e.code==="Tab"){
        e.preventDefault();const a=$("#okay"),b=$("#restart");
        ((document.activeElement===a&&!b.hidden)?b:a).focus({preventScroll:true});
      }
      return;
    }
    if(phase==="build"&&!missing.size&&["ArrowLeft","ArrowRight"].includes(e.code)){
      spin+=e.code==="ArrowLeft"?-.13:.13;dirty=true;
    }
    const k=commands[e.code];
    if(phase==="land"&&k){
      e.preventDefault();keys.add(k);showKeys();
    }
  });
  document.addEventListener("keyup",e=>{keys.delete(commands[e.code]);showKeys()});

  function step(dt){
    clock+=dt;
    if(phase==="film"){
      movie=Math.min(16,movie+dt);captions();
      engine(movie<2.65?0:movie<6.5?.82:movie<13?.12:.21);
      if(movie>=16)prepare();
    }else if(phase==="land"){
      // Küçük zaman adımları ile farklı ekran hızlarında tutarlı hareket.
      for(let left=dt;left>0&&state.h>0;left-=1/120)Inis.step(state,Math.min(left,1/120),held);
      engine(state.thrust?.52:.055);displayFlight();
      if(state.h===0){
        clearControls();engine(0);selectStage("result");
        oldBest=Number(read("kao-lunar-best","0"))||0;record=Math.max(oldBest,state.score);
        if(state.won)save("kao-lunar-best",record);
        sound(state.won?"land":"fail");
      }
    }else if(phase==="result"){
      after+=dt;
      if(after>=1.8)showPanel(state.won?"won":"lost");
    }
  }
  let previous=performance.now(),lastDraw=0;
  function frame(now){
    requestAnimationFrame(frame);
    const elapsed=Math.max(0,(now-previous)/1000);previous=now;
    const dt=phase==="film"||phase==="result"?elapsed:Math.min(.25,elapsed);
    if(!overlay)step(dt);
    if(!dirty){
      if(overlay)return;
      if(phase==="build"&&((calm&&!bursts.length)||now-lastDraw<40))return;
    }
    dirty=false;lastDraw=now;
    for(const c of [bg,ship,fx])c.clearRect(0,0,w,h);
    if(phase==="build")assembly();
    else if(phase==="film")Ucus.film(bg,ship,fx,w,h,movie,calm);
    else Ucus.landing(bg,ship,fx,w,h,state,after,calm);
  }
  reset();translate();window.addEventListener("resize",layout);
  window.addEventListener("load",()=>{dirty=true});
  requestAnimationFrame(frame);
})();
