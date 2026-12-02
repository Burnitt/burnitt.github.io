/* ============ hero telemetry trace ============ */
/* draws only while the hero is on screen and motion is on, instead of every frame for as long as the page is open */
import { state, $ } from "./state.js";

var cv = $("trace");
var ctx = null, W = 0, H = 0, dpr = 1, t = 0, on = false, seen = true;
function size(){ W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
function wave(x, ph, a){ return Math.sin(x * .012 + ph) * a + Math.sin(x * .031 + ph * 1.7) * a * .42 + Math.sin(x * .006 + ph * .6) * a * .7; }
function draw(){
  if(state.reduced || !seen){ on = false; return; }
  ctx.clearRect(0, 0, W, H);
  [{c:state.paint.a,a:.85,amp:H*.2,off:H*.55,ph:t*.9,w:1.6},{c:state.paint.b,a:.55,amp:H*.14,off:H*.68,ph:t*.62,w:1.2},{c:state.paint.c,a:.35,amp:H*.09,off:H*.8,ph:t*1.25,w:1}]
  .forEach(function(L){
    ctx.beginPath();
    for(var x = 0; x <= W; x += 6){ var yy = L.off + wave(x, L.ph, L.amp); if(x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); }
    ctx.globalAlpha = L.a; ctx.strokeStyle = L.c; ctx.lineWidth = L.w; ctx.stroke(); ctx.globalAlpha = 1;
  });
  t += .012 + Math.min(state.vel, 60) * .0009; /* traces speed up while you scroll */
  requestAnimationFrame(draw);
}

export function startTrace(){
  if(!cv || on || state.reduced || !seen) return;
  if(!ctx){
    ctx = cv.getContext("2d"); dpr = Math.min(window.devicePixelRatio || 1, 2);
    size(); window.addEventListener("resize", size);
    if("IntersectionObserver" in window) new IntersectionObserver(function(es){ seen = es[0].isIntersecting; if(seen) startTrace(); }).observe(cv);
  }
  on = true; requestAnimationFrame(draw);
}
