const intro = document.getElementById("intro");
const cover = document.getElementById("cover");
const story = document.getElementById("story");
const seal = document.getElementById("seal");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const weddingMusic = document.getElementById("wedding-music");
const musicToggle = document.getElementById("music-toggle");
const heroVideo = document.getElementById("hero-video");
function syncMusicButton() {
  const paused = weddingMusic.paused;
  const english = document.documentElement.lang === "en";
  const label = english ? (paused ? "Play music" : "Pause music") : (paused ? "Ativar música" : "Pausar música");
  musicToggle.setAttribute("aria-label",label);
  musicToggle.title = label;
  musicToggle.classList.toggle("paused", paused);
}
function startMusic() {
  musicToggle.hidden = false;
  weddingMusic.play().then(syncMusicButton).catch(syncMusicButton);
}
weddingMusic.addEventListener("play",syncMusicButton);
weddingMusic.addEventListener("pause",syncMusicButton);
musicToggle.addEventListener("click", () => {
  if(weddingMusic.paused) startMusic();
  else weddingMusic.pause();
});
let isOpened = false;
seal.addEventListener("click", () => {
  if (isOpened) return;
  isOpened = true;
  seal.disabled = true;
  startMusic();
  intro.classList.add("dissolving");
  document.body.classList.add("opening-invite");
  story.hidden = false;
  window.scrollTo(0,0);
  if(!reduceMotion) heroVideo.play().catch(() => {});
  updateLetter();
  window.setTimeout(() => {
    intro.hidden = true;
    document.body.classList.remove("opening-invite");
    document.querySelector("h1").setAttribute("tabindex", "-1");
    document.querySelector("h1").focus({preventScroll:true});
  }, reduceMotion ? 20 : 1450);
});
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) if (entry.isIntersecting) entry.target.classList.add("visible");
}, {threshold:0.15});
document.querySelectorAll(".reveal").forEach(el=>observer.observe(el));
const section = document.getElementById("letter-section");
const sticky = section.querySelector(".letter-sticky");
const clamp = v=>Math.max(0,Math.min(1,v));
function updateLetter(){
  if(!isOpened || story.hidden) return;
  const rect=section.getBoundingClientRect();
  const travel=Math.max(1,section.offsetHeight-sticky.offsetHeight);
  const progress=clamp(-rect.top/travel);
  const flap=reduceMotion?1:clamp(progress/.36);
  const rise=reduceMotion?1:clamp((progress-.20)/.60);
  section.querySelector(".mail").classList.toggle("flap-turned",flap > .48);
  sticky.style.setProperty("--p",flap.toFixed(4));
  sticky.style.setProperty("--raise",rise.toFixed(4));
}
let queued=false;
function scrollUpdate(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;updateLetter();});}}
addEventListener("scroll",scrollUpdate,{passive:true});
addEventListener("resize",scrollUpdate,{passive:true});

// The translucent coating is erased continuously by touch or mouse. Tap and
// keyboard activation provide equally usable ways to reveal each piece.
const scratchGrid = document.getElementById("scratch-grid");
const cards = [...scratchGrid.querySelectorAll(".scratch-card")];
const cardState = new Map();
function setupCard(card) {
  const canvas = card.querySelector("canvas");
  const isTime = card.classList.contains("scratch-time");
  canvas.width = isTime ? 460 : 320; canvas.height = isTime ? 180 : 340;
  const w = canvas.width, h = canvas.height;
  const ctx = canvas.getContext("2d",{willReadFrequently:true});
  const sheen = ctx.createLinearGradient(0,0,w,h);
  sheen.addColorStop(0,"#e5d3b9"); sheen.addColorStop(.42,"#cfb18d");
  sheen.addColorStop(.7,"#e4d2b8"); sheen.addColorStop(1,"#d0b08a");
  ctx.fillStyle=sheen; ctx.fillRect(0,0,w,h);
  let seed=173;
  for(let i=0;i<Math.round(1250*w*h/(320*340));i++) {
    seed=(seed*16807)%2147483647;const x=seed%w;
    seed=(seed*16807)%2147483647;const y=seed%h;
    ctx.fillStyle=i%2?"rgba(255,252,241,.18)":"rgba(138,98,54,.055)";
    ctx.fillRect(x,y,1.6,1.6);
  }
  ctx.strokeStyle="#f5ead8";ctx.lineWidth=2;ctx.strokeRect(10,10,w-20,h-20);
  // Small, restrained star in the same cream-gold palette.
  ctx.save();ctx.translate(w/2,h/2);ctx.fillStyle="#f4e6d2";ctx.beginPath();
  ctx.moveTo(0,-14);ctx.quadraticCurveTo(4,-4,14,0);ctx.quadraticCurveTo(4,4,0,14);
  ctx.quadraticCurveTo(-4,4,-14,0);ctx.quadraticCurveTo(-4,-4,0,-14);ctx.fill();ctx.restore();
  cardState.set(card,{canvas,ctx,revealed:false,strokes:0,last:null});
  card.addEventListener("click",event=>{if(event.detail===0)revealCard(card);});
}
function revealCard(card){
  const st=cardState.get(card);
  if(!st||st.revealed)return;
  st.revealed=true;card.classList.add("revealed");
  card.setAttribute("aria-label",card.dataset.label+": "+card.dataset.value);
  card.querySelector(".scratch-value").setAttribute("aria-hidden","false");
}
function eraseAt(card,x,y,last){
  const st=cardState.get(card);
  if(!st||st.revealed)return;
  const rect=st.canvas.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  const w=st.canvas.width,h=st.canvas.height;
  const pos={x:(x-rect.left)*w/rect.width,y:(y-rect.top)*h/rect.height};
  const ctx=st.ctx;
  ctx.save();ctx.globalCompositeOperation="destination-out";ctx.lineWidth=96;ctx.lineCap="round";ctx.lineJoin="round";
  ctx.beginPath();ctx.moveTo(last?.x??pos.x,last?.y??pos.y);ctx.lineTo(pos.x+.01,pos.y+.01);ctx.stroke();ctx.restore();
  st.strokes++;
  if(st.strokes%3===0 || !last){
    const pixels=ctx.getImageData(0,0,w,h).data;
    let erased=0,total=0;
    for(let yy=4;yy<h;yy+=8)for(let xx=4;xx<w;xx+=8){total++;if(pixels[(yy*w+xx)*4+3]<60)erased++;}
    if(erased/total>.25)revealCard(card);
  }
  return pos;
}
cards.forEach(setupCard);
let activePointer=null,initial=null,moved=false,lastCard=null,lastPosition=null;
function cardAt(x,y){return document.elementFromPoint(x,y)?.closest(".scratch-card");}
function scratchMove(event){
  const target=cardAt(event.clientX,event.clientY);
  if(target && scratchGrid.contains(target)){
    lastPosition=eraseAt(target,event.clientX,event.clientY,target===lastCard?lastPosition:null)||null;
    lastCard=target;
  } else {lastCard=null;lastPosition=null;}
}
scratchGrid.addEventListener("pointerdown",event=>{
  if(event.button!==0 && event.pointerType==="mouse")return;
  if(!event.target.closest(".scratch-card"))return;
  activePointer=event.pointerId;initial={x:event.clientX,y:event.clientY,card:event.target.closest(".scratch-card")};moved=false;
  lastCard=null;lastPosition=null;
  scratchGrid.setPointerCapture(event.pointerId);
  scratchMove(event);
});
scratchGrid.addEventListener("pointermove",event=>{
  if(activePointer===event.pointerId){
    moved ||= Math.hypot(event.clientX-initial.x,event.clientY-initial.y)>8;
    scratchMove(event);
  }else if(event.pointerType==="mouse")scratchMove(event);
});
function stopScratch(event){
  if(activePointer!==event.pointerId)return;
  if(event.type==="pointerup" && !moved && initial?.card)revealCard(initial.card);
  activePointer=null;initial=null;lastCard=null;lastPosition=null;
}
scratchGrid.addEventListener("pointerup",stopScratch);
scratchGrid.addEventListener("pointercancel",stopScratch);
scratchGrid.addEventListener("pointerleave",()=>{ if(activePointer===null){lastCard=null;lastPosition=null;} });
