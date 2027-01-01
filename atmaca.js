"use strict";
// ATMACA — tüm konumlar bu oyuna ait, boyutsuz ekran koordinatlarıdır.
window.atmaca=(()=>{
  const courses=[
    {tr:"Buz Geçidi",en:"Ice Pass",gap:2.55,r:.395,obstacles:[3,6],
      path:[[0,0],[.54,-.2],[.78,.42],[.05,.58],[-.65,.14],[-.46,-.51],[.33,-.63],[.71,.05],[0,.43],[-.42,-.28]]},
    {tr:"Gece Hattı",en:"Night Run",gap:2.1,r:.315,obstacles:[2,5,8,11],
      path:[[.15,.3],[-.59,.35],[-.76,-.32],[0,-.68],[.7,-.17],[.52,.59],[-.36,.65],[-.78,.13],[.07,-.45],[.8,-.5],[.42,.31],[-.39,.33],[.11,-.25]]},
    {tr:"Tutulma",en:"Eclipse",gap:1.82,r:.255,obstacles:[2,4,6,8,11,13,14],
      path:[[0,-.32],[.79,-.5],[.46,.49],[-.35,.7],[-.88,-.04],[-.15,-.73],[.58,-.27],[.8,.68],[-.07,.38],[-.74,-.4],[.08,-.6],[.67,.27],[-.14,.66],[-.75,-.26],[.52,-.46],[-.08,.23]]}
  ];
  const canvas=field.canvas, keys=new Set(), pan={x:0,y:0};
  const choices=$$(".course-select button"), board=$("#hangar"), hud=$(".flight-hud");
  const report=$(".report-wrap"),again=$("#continue"),back=$("#to-menu");
  const guide=$("#guide"),pauseBtn=$("#game-pause"),fx=$("#fx"),status=$("#feedback");
  const livery=$("#livery"),shields=$$("#shield i");
  const progress=$(".flight-track i"), countText=$("#countdown");
  const position={x:0,y:0}, paths=$("#course-path");
  let level=Number(read("atmaca-course","0"));
  if(!Number.isInteger(level)||!courses[level])level=0;
  let s={stage:"menu",clock:0}, drag=null, previous="",soundOn=false,ac,noise;
  const course=()=>courses[level];
  const name=()=>t(course().tr,course().en);
  const record=()=>Number(read("atmaca-best-"+level,"0"))||0;
  const numbers=n=>n.toLocaleString(t("tr-TR","en-US"));
  const label=(selector,txt)=>{const el=$(selector);if(el.textContent!==txt)el.textContent=txt};
  const focus=el=>el.focus({preventScroll:true});

  // Sesler, kullanıcı açtığında tarayıcıda kısa efektler olarak üretilir.
  function effect(type){
    if(!soundOn||!ac)return;
    const noisy=["launch","impact","hit"].includes(type);
    const [from,to,duration,volume]={
      hit:[810,90,.34,.43], gate:[480,1240,.17,.11], tick:[350,330,.115,.1],
      launch:[180,1500,.92,.22], impact:[1800,60,1.15,.57],select:[520,660,.08,.07],
      final:[920,1390,.28,.085]
    }[type];
    const now=ac.currentTime, vol=ac.createGain();
    let src,osc;
    if(noisy){
      src=ac.createBufferSource();src.buffer=noise;
      osc=ac.createBiquadFilter();osc.type="lowpass";src.connect(osc);
    }else{src=osc=ac.createOscillator()}
    osc.frequency.setValueAtTime(from,now);osc.frequency.exponentialRampToValueAtTime(to,now+duration);
    vol.gain.setValueAtTime(.0001,now);
    vol.gain.linearRampToValueAtTime(volume,now+.015);vol.gain.exponentialRampToValueAtTime(.0001,now+duration);
    osc.connect(vol).connect(ac.destination);src.start(now);src.stop(now+duration);
  }
  fx.onclick=async()=>{
    try{
      if(!ac){
        ac=new (window.AudioContext||window.webkitAudioContext)();
        noise=ac.createBuffer(1,Math.ceil(ac.sampleRate*1.3),ac.sampleRate);
        const data=noise.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      }
      if(!soundOn)await ac.resume();else await ac.suspend();
      soundOn=!soundOn;fx.setAttribute("aria-pressed",String(soundOn));effect("select");
    }catch{fx.disabled=true;fx.title=t("Ses açılamadı","Sound unavailable")}
    if(s.stage==="run"||s.stage==="count")focus(canvas);
  };

  // İlk isabetten sonra açılan kaplama sadece bu tarayıcıda saklanır.
  let skin=read("atmaca-skin","locked");
  function setSkin(selection){
    skin=selection;
    const dark=skin==="eagle";
    livery.setAttribute("aria-pressed",String(dark));
    livery.title=t("Kara Kartal kaplaması","Black Eagle livery");
    game.dataset.skin=skin;frozen=false;
  }
  livery.onclick=()=>{
    setSkin(skin==="eagle"?"classic":"eagle");save("atmaca-skin",skin);effect("select");
  };
  function choose(i){
    level=i;game.dataset.course=i;save("atmaca-course",String(i));
    choices.forEach((el,j)=>el.setAttribute("aria-pressed",String(i===j)));
    const {path,obstacles}=course(),n=path.length-1;
    label("#course-name",name());label("#course-data",n+t(" halka"," rings")+" · "+obstacles.length+t(" dron"," drones"));
    label("#flight-record",numbers(record()));
    const pts=path.map(([x,y],j)=>[10+j*360/n,34+y*29-x*4]);
    const route=pts.map(pair=>pair.join(",")).join(" ");
    paths.innerHTML='<path d="M0 34H380M0 12H380M0 56H380" stroke="#cde6ff30" stroke-dasharray="2 5"/>'+
      '<polyline points="'+route+'" stroke-width="1.6"/>'+
      pts.map(([x,y],j)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(j===n?6:3.7)+'" stroke="'+
        (j===n?"#ffbd59":"#7af1ff")+'" fill="'+(j===n?"#ffad34":j?"#061729":"#78edff")+'"/>').join("");
  }
  choices.forEach((button,i)=>button.onclick=()=>{choose(i);effect("select")});
  function release(){
    keys.clear();drag=null;position.x=s.x||0;position.y=s.y||0;
  }
  function show(stage){
    frozen=false;
    s.stage=game.dataset.stage=stage;
    const menu=stage==="menu",play=["count","run","impact"].includes(stage);
    livery.hidden=!menu||skin==="locked";
    board.hidden=!menu;hud.hidden=!play;report.hidden=menu||play;
    pauseBtn.hidden=!play||stage==="impact";guide.hidden=!menu;
    $(".flight-brand").hidden=play;
    if(!play)release();
  }
  function menuScreen(){
    s={clock:0,stage:"menu"};pan.x=pan.y=0;
    setSkin(skin);choose(level);show("menu");board.scrollTop=0;focus($("#launch"));
  }
  function open(){
    if(game.open)return;
    finishIntro();game.showModal();field.resize();menuScreen();scene.hangar(0,pan);
  }
  $$("[data-launch]").forEach(button=>button.onclick=open);
  game.addEventListener("close",()=>{
    release();s.stage="idle";
    if(ac&&soundOn)ac.suspend().catch(()=>{});
    soundOn=false;fx.setAttribute("aria-pressed","false");
    if(location.hash==="#atmaca"){
      try{history.replaceState(null,"",location.pathname+location.search)}catch{}
    }
  });
  function popup(stage,tag,title,desc,button){
    show(stage);label("#report-label",tag);label("#report-title",title);
    label("#report-desc",desc);label("#continue span",button);
    back.hidden=stage==="help";report.scrollTop=0;focus(again);
  }
  guide.onclick=()=>popup("help","ATMACA",t("Nasıl oynanır?","How to play"),
    t("WASD veya ok tuşlarıyla yön ver. Fareyle ya da parmağınla ekranın herhangi bir yerinde sürükleyebilirsin.\n\nBeyaz nişangâhı mavi halkanın içine getir. Ortaya yaklaştıkça puanın artar. Kaçırdığın her halka ve çarptığın her kırmızı dron bir kalkan götürür.\n\nÜç kalkanı kaybetmeden altın hedefi vur. Boşluk tuşuyla duraklat, R ile yeniden başla.",
      "Steer with WASD or the arrow keys. You can also drag anywhere with a mouse or finger.\n\nGuide the white sight into the blue rings. Closer to the center scores more points. Each missed ring or red drone collision costs one shield.\n\nHit the gold target before you lose all three shields. Press Space to pause and R to restart."),t("Anladım","Got it"));
  back.onclick=menuScreen;
  function launch(){
    const {path,gap,r,obstacles}=course();
    let at=0;
    const route=path.map(([x,y],i)=>{
      const goal=i===path.length-1;
      at+=goal?gap+.45:i===0?2.45:gap*(1-.18*i/path.length);
      return {x,y,time:at,r:goal?r*1.08:r,goal};
    });
    const drones=obstacles.map((j,i)=>{
      const a=route[j-1],b=route[j];
      return {x:0,y:0,mx:(a.x+b.x)/2,my:(a.y+b.y)/2,time:(a.time+b.time)*.5,
        sign:i%2?1:-1,r:.176+.015*level,vertical:Math.abs(a.x-b.x)>Math.abs(a.y-b.y),passed:false};
    });
    s={clock:0,route,drones,time:0,index:0,score:0,hits:0,streak:0,shields:3,roll:0,hurt:0,power:0,
      x:0,y:0,vx:0,vy:0,bursts:[],count:2.4,flash:0,impact:0};
    setDrones();release();show("count");effect("tick");
    status.textContent="";countText.textContent="3";updateBoard();focus(canvas);
  }
  $("#launch").onclick=launch;
  function pause(){
    if(!["run","count"].includes(s.stage))return;
    previous=s.stage;
    popup("pause",name(),t("Uçuş durdu","Flight paused"),
      numbers(s.score)+t(" puan"," points")+"  ·  "+s.hits+" / "+(s.route.length-1)+t(" halka"," rings")+
      t("\nBeyaz nişangâhı halkanın içinde tut.\nBoşluk ile devam et, R ile baştan başla.","\nKeep the white sight inside the ring.\nSpace resumes. R restarts."),t("Devam et","Resume"));
  }
  pauseBtn.onclick=pause;
  function resume(){show(previous);focus(canvas)}
  again.onclick=()=>{
    if(s.stage==="pause")resume();
    else if(s.stage==="help")menuScreen();
    else launch();
  };
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&game.open)pause()});
  window.addEventListener("blur",()=>{if(game.open)pause()});
  function updateBoard(){
    const n=s.route.length-1, left=s.route[n].time-s.time;
    label("#flight-score",numbers(s.score));label("#gates",s.hits+" / "+n);
    shields.forEach((el,i)=>el.classList.toggle("spent",i>=s.shields));
    $("#shield").setAttribute("aria-label",s.shields+" / 3");
    progress.style.width=clamp(100*s.time/s.route[n].time,0,100)+"%";
    label("#flight-status",s.index===n?t("Altın hedefi vur","Hit the gold target"):name());
    label("#flight-pace",t("Kalan ","Remaining ")+Math.max(0,Math.ceil(left))+" s");
  }
  function flash(message,color,duration=.85){
    s.flash=duration;status.textContent=message;status.style.color=color;
  }
  function burst(p,color,big=false){
    const max=big?1.2:.62;
    s.bursts.push({x:p.x,y:p.y,r:p.r||.12,life:max,max,color,big});
  }
  function finish(won,reason){
    const best=record();
    if(won&&skin==="locked"){
      setSkin("eagle");save("atmaca-skin",skin);
      reason+=t("\nKara Kartal kaplaması açıldı. Menüden değiştirebilirsin.","\nBlack Eagle livery unlocked. Switch it in the menu.");
    }
    if(s.score>best)save("atmaca-best-"+level,String(s.score));
    const stats=numbers(s.score)+t(" puan"," points")+"  ·  "+s.hits+" / "+(s.route.length-1)+t(" halka"," rings");
    popup(won?"won":"lost",name(),won?t("Hedef vuruldu","Target hit"):t("Görev başarısız","Mission failed"),
      stats+"\n"+reason+(s.score>best?t("\nYeni parkur rekoru!","\nNew course record!"):""),t("Tekrar oyna","Play again"));
  }
  function impact(win,text){
    release();s.won=win;s.reason=text;s.impact=1.14;show("impact");
    burst(s,win?"#ffbf50":"#ff5c32",true);effect("impact");status.textContent="";
  }
  function damage(message){
    s.shields--;s.hurt=1;s.streak=0;burst(s,"#ff5252");
    if(s.shields<=0)impact(false,t("Kalkanın tükendi.","Your shields ran out."));
    else{flash(message+"  −1","#ff9e93");effect("hit")}
  }
  function checkGate(){
    const g=s.route[s.index],offset=Math.hypot(s.x-g.x,s.y-g.y)/g.r;
    if(g.goal){
      if(offset<=1){
        const bonus=500+s.shields*100;s.score+=bonus;
        const perfect=s.hits===s.route.length-1&&s.shields===3;
        impact(true,(perfect?t("Kusursuz uçuş! ","Flawless flight! "):"")+t("Hedef bonusu +","Target bonus +")+bonus);
      }else impact(false,t("Nişangâh altın hedefin dışında kaldı.","The sight missed the gold target."));
      return;
    }
    s.index++;
    if(offset<=1){
      const award=100+Math.round(100*(1-offset))+25*Math.min(4,s.streak);
      s.score+=award;s.streak++;s.hits++;s.power=1;
      flash((offset<.28?t("Tam isabet","Bullseye"):t("Geçiş","Cleared"))+"  +"+award,"#8affec");
      burst(g,"#62edff");effect("gate");
    }else damage(t("Halka kaçtı","Missed ring"));
    if(s.index===s.route.length-1&&s.stage==="run")effect("final");
  }


  // Fareyle basılı tut, dokunmatik ekranda herhangi bir yerden sürükle.
  function point(event){
    const scale=Math.min(field.w*.36,field.h*.31);
    position.x=clamp((event.clientX-drag.x)/scale+drag.startX,-1.12,1.12);
    position.y=clamp((event.clientY-drag.y)/scale+drag.startY,-1,1);
  }
  canvas.onpointerdown=event=>{
    if(!["count","run"].includes(s.stage)||!event.isPrimary||event.button!==0)return;
    event.preventDefault();focus(canvas);canvas.setPointerCapture(event.pointerId);
    const touch=event.pointerType!=="mouse";
    drag={id:event.pointerId,x:touch?event.clientX:field.w*.5,y:touch?event.clientY:field.h*.49,
      startX:touch?s.x:0,startY:touch?s.y:0};
    point(event);
  };
  game.onpointermove=event=>{
    if(s.stage==="menu"&&event.pointerType==="mouse"&&!still){
      pan.x=event.clientX/field.w-.5;pan.y=event.clientY/field.h-.5;
    }
    if(drag&&drag.id===event.pointerId)point(event);
  };
  canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=e=>{
    if(drag?.id===e.pointerId)drag=null;
  };
  game.addEventListener("keydown",event=>{
    if(event.ctrlKey||event.metaKey||event.altKey)return;
    const code=event.code, playing=s.stage==="run"||s.stage==="count";
    if(code==="KeyR"&&(playing||["pause","lost","won"].includes(s.stage))){
      event.preventDefault();if(!event.repeat)launch();return;
    }
    if(code==="Space"&&(playing||s.stage==="pause")&&
      (event.target===canvas||event.target===again||event.target===pauseBtn)){
      event.preventDefault();if(!event.repeat)(playing?pause():resume());return;
    }
    if(playing&&["KeyW","KeyS","KeyA","KeyD","ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(code)){
      event.preventDefault();drag=null;keys.add(code);
    }
  });
  window.addEventListener("keyup",event=>keys.delete(event.code));
  function control(dt){
    const held=(a,b)=>Number(keys.has(a)||keys.has(b));
    let dx=held("KeyD","ArrowRight")-held("KeyA","ArrowLeft"),
      dy=held("KeyS","ArrowDown")-held("KeyW","ArrowUp");
    const speed=(1.64+level*.19)/Math.max(1,Math.hypot(dx,dy));
    if(drag){
      dx=clamp((position.x-s.x)*15,-3.6,3.6);dy=clamp((position.y-s.y)*15,-3.6,3.6);
    }else{dx*=speed;dy*=speed}
    s.vx+=(dx-s.vx)*(1-Math.exp(-dt*24));s.vy+=(dy-s.vy)*(1-Math.exp(-dt*24));
    s.x=clamp(s.x+s.vx*dt,-1.12,1.12);s.y=clamp(s.y+s.vy*dt,-1,1);
    s.roll+=(clamp(s.vx*.155,-.38,.38)-s.roll)*(1-Math.exp(-dt*9));
  }
  function setDrones(){
    for(const d of s.drones){
      const drift=Math.sin((s.time-d.time)*2.45+.64)*.51*d.sign;
      d.x=clamp(d.mx+(d.vertical?0:drift),-1,1);
      d.y=clamp(d.my+(d.vertical?drift:0),-.94,.94);
    }
  }
  function advance(dt){
    s.clock+=dt;s.power=Math.max(0,s.power-dt*2);s.hurt=Math.max(0,s.hurt-dt*2.8);
    for(const p of s.bursts)p.life-=dt;
    s.bursts=s.bursts.filter(p=>p.life>0);
    if(s.flash>0){
      s.flash-=dt;if(s.flash<=0)status.textContent="";
    }
    if(s.stage==="impact"){
      s.impact-=dt;if(s.impact<=0)finish(s.won,s.reason);return;
    }
    control(dt);
    if(s.stage==="count"){
      s.count-=dt;
      if(s.count<=0){
        show("run");s.power=1;countText.textContent="";effect("launch");
        flash(t("Mavi halkalardan geç","Fly through the blue rings"),"#baf7ff",1.45);
      }else{
        const count=String(Math.ceil(s.count/.8));
        if(countText.textContent!==count){countText.textContent=count;effect("tick")}
      }
      return;
    }
    s.time+=dt;setDrones();
    for(const d of s.drones){
      if(!d.passed&&s.time>=d.time){
        d.passed=true;
        if(Math.hypot(s.x-d.x,s.y-d.y)<=d.r)damage(t("Dron çarpması","Drone hit"));
        else{s.score+=50;flash(t("Manevra  +50","Evasion  +50"),"#aeeaff",.52)}
      }
    }
    if(s.stage==="run"&&s.time>=s.route[s.index].time)checkGate();
  }
  let frozen=false;
  window.addEventListener("resize",()=>{frozen=false;release()});
  function frame(dt){
    const freeze=["pause","lost","won","help"].includes(s.stage)||(still&&s.stage==="menu");
    if(freeze&&frozen)return;
    frozen=freeze;
    if(s.stage==="menu"||s.stage==="help"){
      if(!still)s.clock+=dt;
      scene.hangar(s.clock,pan);return;
    }
    if(s.stage==="pause"||s.stage==="lost"||s.stage==="won"){scene.render(s);return}
    if(s.stage==="idle")return;
    // Aynı uçuşu düşük ve yüksek yenileme hızlarında küçük adımlarla işle.
    let left=Math.min(dt,.10);
    while(left>0&&["run","count","impact"].includes(s.stage)){
      const step=Math.min(left,1/120);advance(step);left-=step;
    }
    updateBoard();scene.render(s);
  }
  function deepLink(){if(location.hash==="#atmaca")open()}
  window.addEventListener("hashchange",deepLink);
  deepLink();
  return {frame};
})();
