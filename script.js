/* Kerem Alp Özdemir — Portfolyo
   Saf JavaScript: dil, tema, menü, örnek kod ve form etkileşimleri. */

"use strict";

const root = document.documentElement;
const languageButtons = document.querySelectorAll(".language");
const themeButton = document.getElementById("theme-toggle");
const menuButton = document.getElementById("menu-toggle");
const navLinks = document.getElementById("nav-links");
const backTop = document.getElementById("back-top");

// Tercihleri tarayıcıda sakla. Dosya doğrudan açıldığında da çalışır.
function readPreference(key, fallback) {
  try { return localStorage.getItem(key) || fallback; }
  catch { return fallback; }
}

function savePreference(key, value) {
  try { localStorage.setItem(key, value); }
  catch { /* Depolama kapalıysa sayfa yine kullanılabilir. */ }
}

let language = readPreference("kerem-language", "tr") === "en" ? "en" : "tr";
let theme = readPreference("kerem-theme", "dark") === "light" ? "light" : "dark";
let codeLanguage = "c";
let hasOutput = false;
let draftValues = null;
let draftCopied = false;

function translate(tr, en) {
  return language === "tr" ? tr : en;
}

// 1. Türkçe / İngilizce dil geçişi
function setLanguage(nextLanguage) {
  language = nextLanguage;
  root.lang = language;
  savePreference("kerem-language", language);

  // HTML'deki data-tr ve data-en özniteliklerinden metinleri değiştir.
  document.querySelectorAll("[data-tr][data-en]").forEach(element => {
    element.textContent = element.dataset[language];
  });
  document.querySelectorAll("[data-tr-placeholder]").forEach(element => {
    element.placeholder = element.getAttribute("data-" + language + "-placeholder");
  });
  document.querySelectorAll("[data-tr-aria]").forEach(element => {
    element.setAttribute(element.tagName === "IMG" ? "alt" : "aria-label", element.getAttribute("data-" + language + "-aria"));
  });

  languageButtons.forEach(button => {
    const active = button.dataset.lang === language;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });

  document.title = translate("Kerem Alp Özdemir | Portfolyo", "Kerem Alp Özdemir | Portfolio");
  updateThemeLabel();
  updateMenuLabel();
  renderCode();
  if (draftValues) renderDraft();
}

languageButtons.forEach(button => {
  button.addEventListener("click", () => setLanguage(button.dataset.lang));
});

// 2. Açık ve koyu tema
function updateThemeLabel() {
  const light = theme === "light";
  const label = light
    ? translate("Koyu temaya geç", "Switch to dark theme")
    : translate("Açık temaya geç", "Switch to light theme");
  themeButton.textContent = light ? "☾" : "☀";
  themeButton.setAttribute("aria-label", label);
  themeButton.title = label;
}

function setTheme(nextTheme) {
  theme = nextTheme;
  root.dataset.theme = theme;
  savePreference("kerem-theme", theme);
  updateThemeLabel();
}

themeButton.addEventListener("click", () => {
  setTheme(theme === "dark" ? "light" : "dark");
});

// 3. Mobil navigasyon
function updateMenuLabel() {
  const open = navLinks.classList.contains("open");
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open
    ? translate("Menüyü kapat", "Close menu")
    : translate("Menüyü aç", "Open menu"));
}

function closeMenu() {
  navLinks.classList.remove("open");
  updateMenuLabel();
}

menuButton.addEventListener("click", () => {
  navLinks.classList.toggle("open");
  updateMenuLabel();
});

document.querySelectorAll(".nav-link").forEach(link => {
  link.addEventListener("click", closeMenu);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && navLinks.classList.contains("open")) {
    closeMenu();
    menuButton.focus();
  }
});
document.addEventListener("click", event => {
  if (!event.target.closest(".header") && navLinks.classList.contains("open")) closeMenu();
});
window.addEventListener("resize", () => {
  if (window.innerWidth > 820) closeMenu();
});

// Geçerli bölümün menüde vurgulanması ve yukarı çıkma düğmesi.
const sections = document.querySelectorAll("main section[id]");
const sectionLinks = document.querySelectorAll(".nav-link");

function updateScrollState() {
  let activeId = "home";
  sections.forEach(section => {
    if (section.getBoundingClientRect().top <= 145 && [...sectionLinks].some(link => link.getAttribute("href") === "#" + section.id)) activeId = section.id;
  });
  // Kısa son bölümlerde de en altta İletişim aktif olsun.
  if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
    activeId = "contact";
  }
  sectionLinks.forEach(link => {
    const active = link.getAttribute("href") === "#" + activeId;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
  backTop.hidden = window.scrollY < 500;
}

window.addEventListener("scroll", updateScrollState, { passive: true });
window.addEventListener("resize", updateScrollState);
backTop.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
});

// 4. C ve Python temel örnekleri.
// Bu bir derleyici değildir; iki sabit örneğin beklenen çıktısını gösterir.
const codeContent = document.getElementById("code-content");
const codeOutput = document.getElementById("code-output");
const codeTabs = document.querySelectorAll(".code-tab");
const editorLanguage = document.getElementById("editor-language");

function renderCode() {
  const greeting = translate("Merhaba, Dünya!", "Hello, World!");
  // Aşağıdaki HTML yalnızca sabit, önceden tanımlı kod örneğidir.
  // Kullanıcının yazdığı hiçbir veri innerHTML'e gönderilmez.
  const cLines = [
    '<span class="syntax-purple">#include</span> <span class="syntax-green">&lt;stdio.h&gt;</span>',
    ' ',
    '<span class="syntax-blue">int</span> <span class="syntax-yellow">main</span>() {',
    '  <span class="syntax-yellow">printf</span>(<span class="syntax-green">"' + greeting + '"</span>);',
    '  <span class="syntax-purple">return</span> <span class="syntax-orange">0</span>;',
    '}'
  ];
  const pythonLines = [
    '<span class="syntax-comment"># ' + translate("İlk Python örneği", "First Python example") + '</span>',
    ' ',
    'message = <span class="syntax-green">"' + greeting + '"</span>',
    '<span class="syntax-yellow">print</span>(message)'
  ];
  const lines = codeLanguage === "c" ? cLines : pythonLines;
  codeContent.innerHTML = lines.map((line, index) =>
    '<div class="code-line"><span class="line-number">' + (index + 1) +
    '</span><code>' + line + '</code></div>'
  ).join("");
  codeTabs.forEach(tab => {
    const active = tab.dataset.code === codeLanguage;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-pressed", String(active));
  });
  editorLanguage.textContent = codeLanguage === "c" ? "C" : "Python";
  codeOutput.innerHTML = '<span class="prompt">$</span> <span></span>';
  codeOutput.lastElementChild.textContent = hasOutput
    ? greeting
    : translate("Çıktıyı görmek için butona tıkla.", "Click the button to see the output.");
}

codeTabs.forEach(tab => {
  tab.addEventListener("click", () => {
    codeLanguage = tab.dataset.code;
    hasOutput = false;
    renderCode();
  });
});

document.getElementById("run-code").addEventListener("click", () => {
  hasOutput = true;
  renderCode();
});

// 5. İletişim formu: alanları doğrular ve yerel mesaj taslağı oluşturur.
// Herhangi bir sunucuya / e-posta adresine veri gönderilmez.
const contactForm = document.getElementById("contact-form");
const nameInput = document.getElementById("name");
const messageInput = document.getElementById("message");
const draftPanel = document.getElementById("draft-panel");
const draftText = document.getElementById("draft-text");
const draftStatus = document.getElementById("draft-status");

[nameInput, messageInput].forEach(input => {
  input.addEventListener("input", () => input.setCustomValidity(""));
});

function renderDraft() {
  if (!draftValues) return;
  draftText.value =
    translate("Ad Soyad: ", "Full name: ") + draftValues.name + "\n" +
    translate("E-posta: ", "Email: ") + draftValues.email + "\n\n" +
    draftValues.message;
  draftStatus.textContent = draftCopied
    ? translate("Taslak kopyalandı. Mesaj gönderilmedi.", "Draft copied. No message was sent.")
    : translate("Taslağınız hazır. Mesaj henüz gönderilmedi.", "Your draft is ready. No message has been sent.");
}

contactForm.addEventListener("submit", event => {
  event.preventDefault();
  if (!nameInput.value.trim()) {
    nameInput.setCustomValidity(translate("Lütfen adınızı yazın.", "Please enter your name."));
    nameInput.reportValidity();
    return;
  }
  if (!messageInput.value.trim()) {
    messageInput.setCustomValidity(translate("Lütfen mesajınızı yazın.", "Please enter a message."));
    messageInput.reportValidity();
    return;
  }
  draftValues = {
    name: nameInput.value.trim(),
    email: document.getElementById("email").value.trim(),
    message: messageInput.value.trim()
  };
  draftCopied = false;
  draftPanel.hidden = false;
  renderDraft();
});

document.getElementById("copy-draft").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(draftText.value);
    draftCopied = true;
    renderDraft();
  } catch {
    draftText.focus();
    draftText.select();
    draftStatus.textContent = translate(
      "Taslak seçildi. Ctrl+C veya Cmd+C ile kopyalayabilirsiniz.",
      "Draft selected. You can copy it with Ctrl+C or Cmd+C."
    );
  }
});

// Sayfa açılışında kayıtlı tercihleri uygula.
document.getElementById("year").textContent = new Date().getFullYear();
setTheme(theme);
setLanguage(language);
updateScrollState();

// V1.2: reading progress, scroll reveals and roadmap.
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const progress = document.getElementById('reading-progress');
function readingProgress(){const max=document.documentElement.scrollHeight-innerHeight;progress.style.transform=`scaleX(${max>0?Math.min(1,Math.max(0,scrollY/max)):0})`;}
addEventListener('scroll',readingProgress,{passive:true});addEventListener('resize',readingProgress);readingProgress();
if ('IntersectionObserver' in window && !motion.matches){
  const revealObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.remove('reveal-pending','road-pending');revealObserver.unobserve(entry.target);}}),{threshold:.08});
  document.querySelectorAll('.section-heading,.project-card,.vgrid .vcard,.vroad .vcard,.live-terminal').forEach((el,i)=>{el.classList.add('reveal-ready','reveal-pending');el.style.setProperty('--reveal-delay',`${(i%4)*70}ms`);revealObserver.observe(el);});
  const road=document.querySelector('.vroad');road.classList.add('road-pending');revealObserver.observe(road);
}
// V1.2.1: responsive particle network with pointer interaction.
(()=>{
  const canvas=document.getElementById('particles'), hero=canvas?.closest('.hero');
  const ctx=canvas?.getContext('2d'); if(!ctx||!hero)return;
  let w=0,h=0,points=[],frame=0,visible=true,last=0;
  const mouse={x:-1000,y:-1000};
  function resize(){
    const r=canvas.getBoundingClientRect();w=r.width;h=r.height;
    const d=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);
    points=Array.from({length:Math.min(95,Math.max(20,Math.floor(w*h/6500)))},()=>({x:Math.random()*w,y:Math.random()*h,vx:(Math.random()-.5)*.65,vy:(Math.random()-.5)*.65,r:.7+Math.random()*1.5}));
  }
  function line(a,b,color,alpha){ctx.strokeStyle=`rgba(${color},${alpha})`;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
  function draw(t){
    frame=0;if(motion.matches||document.hidden||!visible||!w||!h)return;
    const dt=last?Math.min((t-last)/16.67,2):1;last=t;
    ctx.clearRect(0,0,w,h);const light=root.dataset.theme==='light',color=light?'3,109,158':'56,189,248';
    for(const p of points){p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.x<0||p.x>w)p.vx*=-1;if(p.y<0||p.y>h)p.vy*=-1;p.x=Math.max(0,Math.min(w,p.x));p.y=Math.max(0,Math.min(h,p.y));}
    for(let i=0;i<points.length;i++){
      const p=points[i];for(let j=i+1;j<points.length;j++){const q=points[j],d=Math.hypot(p.x-q.x,p.y-q.y);if(d<125)line(p,q,color,.42*(1-d/125));}
      const d=Math.hypot(p.x-mouse.x,p.y-mouse.y);if(d<165)line(p,mouse,color,.85*(1-d/165));
      ctx.fillStyle=d<165?(light?'#03699e':'#bae6fd'):`rgba(${color},.85)`;ctx.shadowColor=`rgb(${color})`;ctx.shadowBlur=light?0:7;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
    }frame=requestAnimationFrame(draw);
  }
  function sync(){if(frame)cancelAnimationFrame(frame);frame=0;last=0;if(motion.matches)ctx.clearRect(0,0,w,h);else if(!document.hidden&&visible&&w&&h)frame=requestAnimationFrame(draw);}
  hero.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const r=canvas.getBoundingClientRect();mouse.x=e.clientX-r.left;mouse.y=e.clientY-r.top;});
  hero.addEventListener('pointerleave',()=>{mouse.x=mouse.y=-1000;});
  resize();if('ResizeObserver'in window)new ResizeObserver(()=>{resize();sync();}).observe(hero);else addEventListener('resize',()=>{resize();sync();});
  document.addEventListener('visibilitychange',sync);motion.addEventListener('change',()=>{resize();sync();});
  if('IntersectionObserver'in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync();}).observe(hero);sync();
})();
// Built-in commands only; no eval, shell or external execution.
const terminalOutput=document.getElementById('terminal-output'),terminalInput=document.getElementById('terminal-input');
let terminalHistory=[];
function renderTerminal(){terminalOutput.replaceChildren();const line=(value,cls='')=>{const el=document.createElement('div');el.className='terminal-line '+cls;el.textContent=value;terminalOutput.append(el);};line(translate('Hoş geldin! Komutları görmek için help yaz.','Welcome! Type help to see commands.'));const responses={help:()=> 'help · about · skills · career · contact · clear',about:()=>translate('Kerem Alp Özdemir — OSTİM Teknik Üniversitesi, Bilgisayar Programcılığı.','Kerem Alp Özdemir — OSTİM Technical University, Computer Programming.'),skills:()=> 'C · Python · HTML · CSS · JavaScript',career:()=>translate('Hedef: DGS ile mühendislik eğitimine geçiş; savunma, uzay ve havacılık teknolojileri.','Goal: transfer to engineering; defense, space and aviation technology.'),contact:()=> '260501014@ostimteknik.edu.tr\nGitHub: keremalpxs11\nLinkedIn: Kerem Alp Özdemir'};for(const cmd of terminalHistory){line('$ '+cmd,'terminal-command');line(Object.hasOwn(responses,cmd)?responses[cmd]():translate('Bilinmeyen komut. help yaz.','Unknown command. Type help.'));}terminalOutput.scrollTop=terminalOutput.scrollHeight;}
function runTerminal(value){const cmd=value.trim().toLowerCase();if(!cmd)return;if(cmd==='clear')terminalHistory=[];else{terminalHistory.push(cmd);if(terminalHistory.length>40)terminalHistory.shift();}terminalInput.value='';renderTerminal();}
document.getElementById('terminal-form').addEventListener('submit',e=>{e.preventDefault();runTerminal(terminalInput.value);});document.querySelectorAll('[data-command]').forEach(b=>b.addEventListener('click',()=>runTerminal(b.dataset.command)));languageButtons.forEach(b=>b.addEventListener('click',renderTerminal));renderTerminal();

// Browser-only FIFO demonstration; no patient data or server connection.
(() => {
  let counter = 0; const queue = []; let called = null;
  const status = document.getElementById('kiosk-status');
  function render() { status.textContent = translate('Bekleyen: ', 'Waiting: ') + (queue.join(', ') || '—') + ' | ' + translate('Çağrılan: ', 'Called: ') + (called || '—'); }
  document.getElementById('kiosk-add').addEventListener('click', () => { queue.push('H-' + String(++counter).padStart(3,'0')); render(); });
  document.getElementById('kiosk-next').addEventListener('click', () => { called = queue.shift() || null; render(); });
  languageButtons.forEach(b => b.addEventListener('click', render)); render();
})();
