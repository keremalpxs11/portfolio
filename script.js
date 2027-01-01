"use strict";
// Bu dosya gezinmeyi ve sayfadaki etkileşimleri yönetir.
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const root = document.documentElement;
function read(key, fallback) {
  try { return localStorage.getItem('yorunge-21-'+key) ?? fallback; }
  catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem('yorunge-21-'+key, value); } catch {}
}
let language = read("lang", "tr") === "en" ? "en" : "tr";
const t = (tr, en) => language === "tr" ? tr : en;
let still = read("motion", matchMedia("(prefers-reduced-motion: reduce)").matches ? "off":"on")==="off";
let sound = false;
const header = $(".site-header");
function icon(node, id) { node.querySelector("use").setAttribute("href","#"+id); }
function menu(open) {
  header.classList.toggle("open",open);
  $(".hamburger").setAttribute("aria-expanded",String(open));
  icon($(".hamburger"),open?"x":"bars");
}
$(".hamburger").onclick = () => menu(!header.classList.contains("open"));
document.addEventListener("click",event=>{
  if(!event.target.closest(".hamburger")) menu(false);
});
document.addEventListener("keydown",event=>{
  if(event.key==="Escape") menu(false);
  if(event.key==="/" && !$("dialog[open]") && !event.metaKey && !event.ctrlKey) {
    event.preventDefault();
    $("#console").showModal();
  }
});
const links = $$("nav a");
const sections = links.map(link=>$(link.hash));
function updateScroll() {
  const position = window.scrollY;
  header.classList.toggle("solid",position > 35);
  const max = Math.max(1,root.scrollHeight-innerHeight);
  $("#progress").style.transform = "scaleX("+Math.max(0, Math.min(1, position/max))+")";
  let active = 0;
  sections.forEach((section,index)=>{
    if(section.getBoundingClientRect().top < innerHeight*.38) active=index;
  });
  if (position>=max-3) active=links.length-1;
  links.forEach((link,i)=>{
    if(i===active) link.setAttribute("aria-current","page");
    else link.removeAttribute("aria-current");
  });
}
addEventListener("scroll",updateScroll,{passive:true});
addEventListener("resize",updateScroll);
addEventListener("load",updateScroll);
const observer = new IntersectionObserver(entries=>{
  for (const entry of entries) if(entry.isIntersecting) {
    entry.target.classList.remove("pending");
    entry.target.classList.add("visible");
    observer.unobserve(entry.target);
  }
},{threshold:.06});
$$(".appear").forEach(node=>{
  if(!still)node.classList.add("pending");
  observer.observe(node);
});
$$("[data-panel]").forEach(button=>button.onclick=()=>{
  button.parentElement.querySelectorAll("button").forEach(other=>{
    other.setAttribute("aria-pressed",String(button===other));
    document.getElementById(other.dataset.panel).hidden = button!==other;
  });
  updateScroll();
});

// Etkileşim pencerelerinde tarayıcının odak yönetimi ve Escape desteği kullanılır.
$$("dialog").forEach(dialog=>{
  const close = document.createElement("button");
  close.className = "icon-btn close";
  close.setAttribute("aria-label","Kapat");
  close.dataset.label = "Close";
  close.innerHTML = '<svg><use href="#x"/></svg>';
  (dialog.querySelector(".dialog-head")||dialog).append(close);
  close.onclick=()=>dialog.close();
  dialog.addEventListener("click",e=>{
    if(e.target!==dialog)return;
    const r = dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  });
});
// Seçim ekranını oyun başlamadan önce kapat.
$("#arcade").addEventListener("click", event => {
  if(event.target.closest("[data-launch], a")) $("#arcade").close();
}, true);
$$("[data-open]").forEach(button=>button.onclick=()=>document.getElementById(button.dataset.open).showModal());

// Örnek kod bir derleyiciye gönderilmez.
let sample = "c";
function showSample(){
  const text=t("Merhaba, Dünya!","Hello, World!");
  $("#sample").textContent=sample==="c"
    ? '#include <stdio.h>\nint main(void) {\n  printf("'+text+'\\n");\n  return 0;\n}'
    : 'print("'+text+'")';
  $("#out").textContent="";
  $("#run").onclick=()=>$("#out").textContent=text;
  $$("[data-code]").forEach(button=>button.setAttribute("aria-pressed",String(sample===button.dataset.code)));
}
$$("[data-code]").forEach(button=>button.onclick=()=>{sample=button.dataset.code;showSample();});

// FIFO. Sıranın sonuna ekle, başından çıkar.
let serial=0;
const queue=[];
function renderQueue(){
  $("#waiting").textContent = queue.join(" · ") || t("Sıra boş","Queue empty");
  $("#next").disabled=!queue.length;
  $("#ticket").disabled=queue.length>=9;
}
$("#ticket").onclick=()=>{
  queue.push("A"+String(++serial).padStart(2,"0"));
  renderQueue();
};
$("#next").onclick=()=>{
  if(queue.length)$("#current").textContent=queue.shift();
  renderQueue();
};
$("#reset").onclick=()=>{
  queue.length=serial=0;
  $("#current").textContent="—";
  renderQueue();
};
const clock = new Intl.DateTimeFormat("tr-TR",{timeZone:"Europe/Istanbul",hour:"2-digit",minute:"2-digit",second:"2-digit"});
function tick(){
  const now = new Date();
  const time = $("#clock");
  time.dateTime = now.toISOString();
  time.textContent = clock.format(now);
}
tick();
setInterval(tick,1000);

// Kullanıcı açtığında uzaktan gelen motor uğultusu ve telsiz gürültüsü üret.
let audio;
$(".sound").onclick=async ()=>{
  try {
    if(!audio){
      const Context=window.AudioContext||window.webkitAudioContext;
      audio=new Context();
      const buffer=audio.createBuffer(1, audio.sampleRate*5, audio.sampleRate);
      const data=buffer.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      const engine=audio.createBufferSource();
      engine.buffer=buffer;
      engine.loop=true;
      const filter=audio.createBiquadFilter(), gain=audio.createGain();
      filter.type="lowpass";
      filter.frequency.value=285;
      filter.Q.value=3;
      gain.gain.value=.28;
      const drift=audio.createOscillator(), depth=audio.createGain();
      drift.frequency.value=.078;
      depth.gain.value=95;
      drift.connect(depth).connect(filter.frequency);
      engine.connect(filter).connect(gain).connect(audio.destination);
      drift.start();
      engine.start();
    }
    if(sound)await audio.suspend();else await audio.resume();
    sound=!sound;
    settings();
  } catch { $("#sound-label").textContent=t("Ses açılamadı","Audio unavailable"); }
};
function settings(){
  const light=root.dataset.theme==="light";
  icon($(".theme"),light?"moon":"sun");
  $(".theme").setAttribute("aria-label",light?t("Koyu temaya geç","Use dark mode"):t("Açık temaya geç","Use light mode"));
  root.classList.toggle("still",still);
  icon($(".motion"),still?"play":"pause");
  $(".motion").setAttribute("aria-label",still?t("Hareketi başlat","Resume motion"):t("Hareketi durdur","Pause motion"));
  $(".sound").setAttribute("aria-pressed",String(sound));
  $("#sound-label").textContent=sound?t("Ses açık","Sound on"):t("Ses kapalı","Sound off");
  $$(".icon-btn").forEach(button=>button.title=button.getAttribute("aria-label"));
}
root.dataset.theme=read("theme","dark");
$(".theme").onclick=()=>{
  root.dataset.theme=root.dataset.theme==="dark"?"light":"dark";
  save("theme",root.dataset.theme);
  settings();
};
$(".motion").onclick=()=>{
  still=!still;
  root.classList.toggle("override",!still);
  save("motion",still?"off":"on");
  settings();
};

// Türkçe metnin aslı ilk çalıştırmada alınır. Dil değişince bölümler sıfırlanmaz.
function translate(){
  root.lang=language;
  $$('a[href^="lunar/"]').forEach(el=>el.href="lunar/index.html?lang="+language);
  document.title="Kerem Alp Özdemir • "+t("Yörünge","Orbit");
  $$("[data-en]").forEach(el=>{
    el.dataset.tr ??= el.textContent;
    el.textContent=t(el.dataset.tr,el.dataset.en);
  });
  for(const [name,attr] of [["label","aria-label"],["alt","alt"]]){
    $$("[data-"+name+"]").forEach(el=>{
      el.dataset["tr"+name] ??= el.getAttribute(attr);
      el.setAttribute(attr,t(el.dataset["tr"+name],el.dataset[name]));
    });
  }
  $$(".language button").forEach(el=>el.setAttribute("aria-pressed",String(el.lang===language)));
  settings();
  renderQueue();
  showSample();
  updateScroll();
}
$$(".language button").forEach(button=>button.onclick=()=>{
  language=button.lang;
  save("lang",language);
  translate();
});
translate();

// Terminal yalnızca önceden tanımlanan komutları tanır.
const historyList=[];
let cursor=0;
function execute(raw){
  const cmd=raw.trim().toLowerCase();
  const input=$("#command"), log=$("#log");
  input.value="";
  input.focus();
  if(!cmd)return;
  historyList.push(cmd);
  cursor=historyList.length;
  if(cmd==="clear"){log.replaceChildren();return;}
  const info={
    help:t("about · skills · projects · career · contact · radar · network · launch · lunar · clear\nlaunch ile ATMACA’yı oyna. Geçmiş için yukarı ve aşağı oklarını kullan.","about · skills · projects · career · contact · radar · network · launch · lunar · clear\nUse launch to play ATMACA. Use the up and down keys for history."),
    about:t("Kerem Alp Özdemir · OSTİM Teknik Üniversitesi\nBilgisayar Programcılığı, 1. sınıf · Ankara","Kerem Alp Özdemir · OSTİM Technical University\nFirst-year Computer Programming student · Ankara"),
    skills:"C · Python · HTML · CSS · JavaScript · VS Code",
    projects:t("Hastane sıra sistemi · Dijital Oyun Zirvesi · Lunar Mission · Yörünge","Hospital queue system · Digital Gaming Summit · Lunar Mission · Orbit"),
    career:t("Hedefim DGS ile mühendisliğe geçip havacılık ve uzay yazılımları üzerine çalışmak.","I want to transfer to engineering through DGS and work on aerospace software."),
    contact:"260501014@ostimteknik.edu.tr\ngithub.com/keremalpxs11",
    radar:t("Radar görünümü","Radar view"),
    network:t("Sinir ağı görünümü","Neural network view"),
    lunar:t("Ay görevi başlatıldı.","Lunar Mission launched."),
    launch:t("ATMACA başlatıldı.","ATMACA launched.")
  };
  const line=document.createElement("div");
  line.textContent="kaö ~ $ "+cmd;
  log.append(line,document.createTextNode(Object.hasOwn(info,cmd)?info[cmd]:t("Bilinmeyen komut. help yaz.","Unknown command. Type help.")));
  log.scrollTop=log.scrollHeight;
  if(cmd==="radar" || cmd==="network"){
    $("#console").close();
    setLayer(cmd);
    $(".globe").scrollIntoView({block:"center"});
  }
  if(cmd==="lunar")location.href="lunar/index.html?lang="+language;
  if(cmd==="launch"){
    $("#console").close();
    $("#arcade [data-launch]").click();
  }
}
$("#shell").onsubmit=e=>{e.preventDefault();execute($("#command").value);};
$$(".commands button").forEach(button=>button.onclick=()=>execute(button.textContent));
$("#command").onkeydown=e=>{
  if(!["ArrowUp","ArrowDown"].includes(e.key))return;
  e.preventDefault();
  cursor=Math.max(0,Math.min(historyList.length,cursor+(e.key==="ArrowUp"?-1:1)));
  e.target.value=historyList[cursor]||"";
};

// Adres ve mesaj sadece yerel bir e-posta taslağında kullanılır.
const draft=$("#draft");
draft.oninput=()=>{$("#result").hidden=true;draft.elements.body.setCustomValidity("");};
draft.onsubmit=e=>{
  e.preventDefault();
  const data=new FormData(draft), name=data.get("fullname").trim(), body=data.get("body").trim();
  if(!body){
    draft.elements.body.setCustomValidity(t("Bir mesaj yaz.","Enter a message."));
    draft.reportValidity();
    return;
  }
  const text=body+"\n\n"+name+"\n"+data.get("from");
  $("#text").value=text;
  $("#mailto").href="mailto:260501014@ostimteknik.edu.tr?subject="+encodeURIComponent(t("Portföy","Portfolio")+" · "+name)+"&body="+encodeURIComponent(text);
  $("#result").hidden=false;
  $("#copied").textContent="";
  $("#result").scrollIntoView({block:"nearest"});
};
$("#copy").onclick=async()=>{
  try{
    await navigator.clipboard.writeText($("#text").value);
    $("#copied").textContent=t("Kopyalandı.","Copied.");
  }catch{
    $("#text").select();
    $("#copied").textContent=t("Metin seçildi. Kopyalamak için ⌘C veya Ctrl+C kullan.","Text selected. Press ⌘C or Ctrl+C to copy.");
  }
};

// Marka açılışı her sekmede bir kez oynar. Alt bilgiden tekrar izlenebilir.
const cinema = $("#cinema");
let introTimeout;
function finishIntro() {
  clearTimeout(introTimeout);
  cinema.hidden = true;
}
function playIntro() {
  cinema.hidden = false;
  introTimeout = setTimeout(finishIntro, still ? 2400 : 1950);
}
cinema.onclick = finishIntro;
$(".replay").onclick = playIntro;
document.addEventListener("keydown", () => {
  if (!cinema.hidden) finishIntro();
});
window.addEventListener("wheel", finishIntro, {passive:true});
try {
  if (!location.hash && !still && !sessionStorage.getItem("yorunge-intro")) {
    sessionStorage.setItem("yorunge-intro","1");
    playIntro();
  }
} catch { /* Depolama kapalıyken sayfa doğrudan açılır. */ }
