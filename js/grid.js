/* ============ STARTING GRID: grid numbers, card glow, skill filter, and loading the 3D scene ============ */
import { state, $ } from "./state.js";
import { CARS, GRID_N, SLOTS } from "./cars.js";
import { openPit } from "./pit.js";
import { initGrid3D } from "./grid3d.js";
import { refreshPaint } from "./livery.js";
import { armLights } from "./lights.js";
import { visitOpened } from "./visits.js";

var sceneHost = $("gridScene");
var towerRows = [], tagBtns = [], leadPaths = [];
var gfMatch = [];                                     /* cars picked out by the skill filter keep their glow */

function lit(i, on){
  towerRows[i].classList.toggle("lit", on);
  tagBtns[i] && tagBtns[i].classList.toggle("lit", on);
  if(leadPaths[i]) leadPaths[i].g.classList.toggle("lit", on || !!gfMatch[i]);
  if(state.grid3d) state.grid3d.highlight(i, on || !!gfMatch[i]);
}
function applyGlow(){ CARS.forEach(function(c, i){ lit(i, false); }); }

/* a grid number for each car, and hover/click on the cards */
export function initGrid(){
  var tagsEl = $("gridTags");
  CARS.forEach(function(c, i){
    var tag = document.createElement("button");
    tag.className = "gtag"; tag.type = "button";
    tag.setAttribute("data-side", SLOTS[i] && SLOTS[i].x < 0 ? "l" : "r");
    tag.setAttribute("aria-label", "P" + (i+1) + ", " + c.name + ". Open pit board");
    tag.innerHTML = '<span class="pn">P' + (i+1) + '</span><span class="nm" aria-hidden="true">' + c.name + '</span>';
    tag.addEventListener("click", function(){ openPit(i, tag); });
    if(i < GRID_N) tagsEl.appendChild(tag);              /* software cards have no car, so no grid number */
    tagBtns.push(tag);

    var row = c.btn;
    row.addEventListener("click", function(){ openPit(i, row); });
    towerRows.push(row);

    var warmed = false;
    ["mouseenter","focus","touchstart"].forEach(function(ev){ row.addEventListener(ev, function(){
      if(warmed) return; warmed = true;
      Array.prototype.forEach.call(c.detail.querySelectorAll("img"), function(im, k){ var u = im.getAttribute("src"); if(k < 3 && u){ var p = new Image(); p.src = u; } });
    }, {passive:true}); });
    [tag, row].forEach(function(node){
      ["mouseenter","focus"].forEach(function(ev){ node.addEventListener(ev, function(){ lit(i, true); }); });
      ["mouseleave","blur"].forEach(function(ev){ node.addEventListener(ev, function(){ lit(i, false); }); });
    });
  });
}

function noGrid3D(){
  $("grid").classList.add("no3d");
  $("gridHint").innerHTML = "<span>Click a project card to open its pit board</span>";
}

/* bring in three.js only when the grid is about to scroll into view */
export function loadGridScene(){
  var asked = false;
  function loadThree(){
    if(asked) return; asked = true;
    var s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
    s.async = true;
    s.onload = function(){
      try{
        state.grid3d = initGrid3D({host:sceneHost, slots:SLOTS, cars:CARS, tagBtns:tagBtns, leadPaths:leadPaths, lit:lit, openPit:openPit});
      }catch(e){ state.grid3d = null; if(window.console) console.warn("Grid scene failed", e); }
      if(state.grid3d){ refreshPaint(); armLights(); applyGlow(); } else noGrid3D();
    };
    s.onerror = noGrid3D;
    document.head.appendChild(s);
  }
  var gridSec = $("grid");
  var wide = window.matchMedia ? window.matchMedia("(min-width:1040px)") : {matches:true};
  function watch(){
    if(!("IntersectionObserver" in window) || !gridSec){ loadThree(); return; }
    var tio = new IntersectionObserver(function(es){
      if(es.some(function(e){ return e.isIntersecting; })){ tio.disconnect(); loadThree(); }
    }, {rootMargin:"700px 0px"});
    tio.observe(gridSec);
  }
  /* phones and tablets never show the 3D scene, so they never download three.js;
     if the window is widened later, it loads then */
  if(wide.matches) watch();
  else if(wide.addEventListener) wide.addEventListener("change", function h(e){ if(e.matches){ wide.removeEventListener("change", h); watch(); } });
}

/* skill filter: matching projects light up and pulse, the rest dim */
export function initFilter(){
  var sec = $("grid"), chips = Array.prototype.slice.call(document.querySelectorAll(".gf"));
  if(!sec || !chips.length) return;
  chips.forEach(function(ch){                          /* counts come from the cards, so they never go stale */
    var k = ch.getAttribute("data-skill"), n = CARS.filter(function(c){ return !k || c.skills.indexOf(k) >= 0; }).length;
    ch.querySelector("i").textContent = n;
  });
  function set(k){
    chips.forEach(function(ch){ var on = ch.getAttribute("data-skill") === k; ch.classList.toggle("on", on); ch.setAttribute("aria-pressed", String(on)); });
    sec.classList.toggle("filtering", !!k);
    CARS.forEach(function(c, i){
      var m = !!k && c.skills.indexOf(k) >= 0;
      c.li.classList.toggle("match", m);
      gfMatch[i] = m;
      if(tagBtns[i]) tagBtns[i].classList.toggle("dim", !!k && !m);
      if(leadPaths[i]) leadPaths[i].g.classList.toggle("dim", !!k && !m);
    });
    applyGlow();
  }
  chips.forEach(function(ch){
    ch.addEventListener("click", function(){
      var k = ch.getAttribute("data-skill");
      if(k && ch.classList.contains("on")) k = "";          /* clicking the active chip clears it */
      set(k);
      if(k) visitOpened("Filter: " + ch.firstChild.nodeValue);
    });
  });
}
