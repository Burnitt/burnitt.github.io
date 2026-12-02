/* ============ HUD: hero counters, shift lights and gear, and the circuit map ============ */
import { state, root, $ } from "./state.js";

/* counters: the hero numbers count up once */
var counted = false;
function runCounters(){
  if(counted) return; counted = true;
  document.querySelectorAll("[data-count]").forEach(function(el){
    var target = parseFloat(el.getAttribute("data-count")), dec = parseInt(el.getAttribute("data-dec") || "0", 10);
    var suf = el.getAttribute("data-suffix") || "";
    if(state.reduced){ el.textContent = target.toFixed(dec) + suf; return; }
    var t0 = null;
    (function step(ts){ if(!t0) t0 = ts; var p = Math.min((ts - t0) / 1100, 1);
      el.textContent = (target * (1 - Math.pow(1 - p, 3))).toFixed(dec) + suf; if(p < 1) requestAnimationFrame(step); })(performance.now());
  });
}

/* shift lights */
var leds = Array.prototype.slice.call(document.querySelectorAll("#leds i"));
function setLeds(n){ leds.forEach(function(l, k){ l.classList.toggle("on", k < n); }); }

var gearEl = $("gear"), spdEl = $("spd"), igniting = false;

/* ignition self-test on load, then the rev lights fall back when scrolling stops */
export function initHud(){
  if(state.reduced){ runCounters(); }
  else {
    igniting = true; root.classList.add("ign"); gearEl.textContent = "IGN";
    var i0 = null;
    (function ignite(ts){
      if(!i0) i0 = ts;
      var p = Math.min((ts - i0) / 1300, 1);
      var v = p < .45 ? p / .45 : (p < .62 ? 1 : 1 - (p - .62) / .38);
      setLeds(Math.round(Math.max(0, v) * 10));
      if(p < 1) requestAnimationFrame(ignite);
      else { igniting = false; root.classList.remove("ign"); gearEl.textContent = window.scrollY < 40 ? "N" : "1"; setLeds(0); runCounters(); }
    })(performance.now());
    setTimeout(function(){ if(igniting){ igniting = false; root.classList.remove("ign"); setLeds(0); } runCounters(); }, 2400);
  }
  setInterval(function(){ if(!igniting && state.vel > 0.2){ state.vel *= 0.6; setLeds(Math.min(10, Math.round(state.vel / 4))); } }, 120);
}

/* gear from how far down the page, rev lights from scroll speed */
export function updateDash(y, p){
  if(igniting) return;
  gearEl.textContent = y < 40 ? "N" : String(Math.min(8, 1 + Math.floor(p * 8)));
  setLeds(Math.min(10, Math.round(state.vel / 4)));
  spdEl.textContent = Math.round(p * 100) + "%";
}

/* track map: one corner per section; sections a page doesn't have are skipped */
var circuit = $("circuit"), driven = $("driven"), carDot = $("cardot"), marksG = $("marks"), secLabel = $("tsec");
var CORNERS = [{id:"#grid",name:"Projects"},{id:"#history",name:"Experience"},{id:"#setup",name:"Skills"},{id:"#education",name:"Education"},{id:"#offtrack",name:"About"},{id:"#contact",name:"Contact"}];
var LEN = 0, marks = [];
export function layoutTrack(){
  if(!circuit.getTotalLength) return;
  LEN = circuit.getTotalLength();
  driven.style.strokeDasharray = LEN + " " + LEN;
  marksG.textContent = ""; marks = [];
  var h = document.body.scrollHeight - window.innerHeight;
  CORNERS.forEach(function(c){
    var el = document.querySelector(c.id); if(!el) return;
    var frac = h > 0 ? Math.min(Math.max(el.offsetTop / h, 0), 1) : 0;
    var pt = circuit.getPointAtLength(frac * LEN);
    var dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    dot.setAttribute("class", "mk"); dot.setAttribute("r", "4.2");
    dot.setAttribute("cx", pt.x.toFixed(2)); dot.setAttribute("cy", pt.y.toFixed(2));
    dot.addEventListener("click", function(){ el.scrollIntoView({behavior: state.reduced ? "auto" : "smooth"}); });
    var t = document.createElementNS("http://www.w3.org/2000/svg", "title"); t.textContent = c.name; dot.appendChild(t);
    marksG.appendChild(dot); marks.push({el:dot, frac:frac, name:c.name});
  });
}
export function updateTrack(p){
  if(!LEN) return;
  var pt = circuit.getPointAtLength(p * LEN);
  carDot.setAttribute("cx", pt.x.toFixed(2)); carDot.setAttribute("cy", pt.y.toFixed(2));
  driven.style.strokeDashoffset = (LEN - p * LEN).toFixed(1);
  var cur = "Start";
  marks.forEach(function(m){ var on = p >= m.frac - .02; m.el.classList.toggle("on", on); if(on) cur = m.name; });
  if(secLabel.textContent !== cur) secLabel.textContent = cur;
}
