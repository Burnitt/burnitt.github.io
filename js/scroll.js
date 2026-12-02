/* ============ scroll: progress bar, HUD, hero parallax, sections driving in and out ============ */
import { state, $ } from "./state.js";
import { updateDash, layoutTrack, updateTrack } from "./hud.js";
import { checkGridExit } from "./lights.js";

var prog = $("prog"), heroWrap = $("heroWrap");
var sx = Array.prototype.slice.call(document.querySelectorAll(".sx"));
var lastY = window.scrollY, ticking = false;

function shift(){
  if(state.reduced) return;
  var vh = window.innerHeight;
  var travel = Math.min(130, window.innerWidth * 0.1);
  var rects = sx.map(function(el){ return el.getBoundingClientRect(); });
  sx.forEach(function(el, i){
    var r = rects[i];
    var dir = parseFloat(el.getAttribute("data-dir") || "1");
    /* entering from the bottom: slide in from the side */
    var inAmt = Math.min(Math.max((r.top - vh * 0.7) / (vh * 0.3), 0), 1);
    /* leaving past the top: slide away the other way */
    var outAmt = Math.min(Math.max((vh * 0.24 - r.bottom) / (vh * 0.24), 0), 1);
    var x = inAmt * travel * dir - outAmt * travel * dir;
    var o = 1 - Math.max(inAmt, outAmt) * 0.9;
    var s = 1 - Math.max(inAmt, outAmt) * 0.03;
    el.style.transform = (x || s !== 1) ? "translate3d(" + x.toFixed(1) + "px,0,0) scale(" + s.toFixed(3) + ")" : "";
    el.style.opacity = o.toFixed(3);
  });
}

export function frame(){
  ticking = false;
  var y = window.scrollY, h = document.body.scrollHeight - window.innerHeight, p = h > 0 ? Math.min(y / h, 1) : 0;
  prog.style.width = (p * 100).toFixed(2) + "%";
  var dy = Math.abs(y - lastY); lastY = y; state.vel = state.vel * 0.84 + dy * 0.16;
  updateDash(y, p);
  if(heroWrap && !state.reduced && y < window.innerHeight * 1.2){
    heroWrap.style.transform = "translate3d(0," + (y * 0.16).toFixed(1) + "px,0)";
    heroWrap.style.opacity = Math.max(0, 1 - y / (window.innerHeight * 0.95)).toFixed(3);
  }
  shift();
  checkGridExit();
  updateTrack(p);
}

export function initScroll(){
  function onScroll(){ if(!ticking){ ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener("scroll", onScroll, {passive:true});
  window.addEventListener("resize", function(){ layoutTrack(); frame(); });
  layoutTrack(); frame();
  setTimeout(function(){ layoutTrack(); frame(); }, 900);
}
