/* ============ pit board: the project detail panel ============ */
import { state, root, $ } from "./state.js";
import { CARS, PROFILE } from "./cars.js";
import { renderTele } from "./telemetry.js";
import { visitOpened } from "./visits.js";

var pit = $("pit"), lastFocus = null, current = 0;

function fillPit(i){
  var c = CARS[i]; current = i;
  $("pitLbl").textContent = "Pit board · Car " + (i+1) + " of " + CARS.length;
  $("pitPos").textContent = "P" + (i+1);
  $("pitTitle").textContent = c.name;
  $("pitYr").textContent = c.yr;
  $("pitTags").innerHTML = c.tags.map(function(t){ return "<span>" + t + "</span>"; }).join("");
  $("pitWhat").textContent = c.what;
  pit.style.setProperty("--car-rgb", c.rgb || "214,33,95");
  $("pitDetail").innerHTML = c.detail.innerHTML;
  pit.querySelector(".pit-body").scrollTop = 0;
  renderTele($("pitDetail"));
  if(!pit.hidden) pitHash(i, false);
  pitVideo();
  var repo = $("pitRepo");
  repo.href = c.repo || PROFILE;
  repo.textContent = c.repoLabel || (c.repo ? "View repo" : "GitHub profile");
  $("pitPrev").disabled = i === 0; $("pitNext").disabled = i === CARS.length - 1;
  $("pitPrev").style.opacity = i === 0 ? .35 : 1; $("pitNext").style.opacity = i === CARS.length - 1 ? .35 : 1;
}
function pitVideo(){
  var v = pit.querySelector("#pitDetail video");
  if(!v) return;
  v.muted = true; v.poster = v.getAttribute("data-poster"); v.preload = "auto";
  if(state.reduced){ v.controls = true; v.removeAttribute("autoplay"); return; }
  v.autoplay = true;
  var go = v.play(); if(go && go.catch) go.catch(function(){ v.controls = true; });
}
/* every pit board has its own address (#radar-test, ...), so a project can be linked from a resume or an application */
var pitPushed = false;
function pitHash(i, push){
  var sl = CARS[i].slug; if(!sl) return;
  try{
    if(push){ history.pushState({pit:1}, "", "#" + sl); pitPushed = true; }
    else history.replaceState(history.state, "", "#" + sl);
  }catch(e){}
}
export function openPit(i, from, fromRoute){
  lastFocus = from || document.activeElement;
  visitOpened(CARS[i].name);
  fillPit(i);
  if(!fromRoute) pitHash(i, true);
  root.classList.add("pit-open");
  pit.hidden = false;
  requestAnimationFrame(function(){ requestAnimationFrame(function(){ pit.classList.add("open"); }); });
  document.body.style.overflow = "hidden";
  setTimeout(function(){ $("pitClose").focus(); }, 60);
}
function closePit(fromRoute){
  if(pit.hidden) return;
  pit.classList.remove("open"); root.classList.remove("pit-open");
  if(fromRoute !== true){
    if(pitPushed){ pitPushed = false; history.back(); }
    else { try{ history.replaceState(null, "", location.pathname + location.search); }catch(e){} }
  }
  var v = pit.querySelector("#pitDetail video"); if(v) v.pause();
  document.body.style.overflow = "";
  setTimeout(function(){ pit.hidden = true; if(lastFocus) lastFocus.focus(); }, state.reduced ? 0 : 380);
}
/* the address decides which board is open: on load, and when Back or Forward is pressed */
function pitRoute(){
  var h = location.hash.slice(1), k = -1;
  CARS.forEach(function(c, i){ if(h && c.slug === h) k = i; });
  if(k >= 0){
    if(pit.hidden){ var g = $("grid"); if(g) g.scrollIntoView(); openPit(k, CARS[k].btn, true); }
    else if(current !== k) fillPit(k);
  } else if(!pit.hidden && pit.classList.contains("open")){ pitPushed = false; closePit(true); }
}

export function initPit(){
  $("pitClose").addEventListener("click", closePit);
  pit.querySelector("[data-close]").addEventListener("click", closePit);
  /* links between related projects (the radar and its test report) flip the open pit board */
  $("pitDetail").addEventListener("click", function(e){
    var a = e.target.closest && e.target.closest("a.pit-jump");
    if(!a) return;
    e.preventDefault();
    var k = +a.getAttribute("data-pit");
    if(CARS[k]){ fillPit(k); visitOpened(CARS[k].name); }
  });
  $("pitPrev").addEventListener("click", function(){ if(current > 0) fillPit(current - 1); });
  $("pitNext").addEventListener("click", function(){ if(current < CARS.length - 1) fillPit(current + 1); });
  $("pitLink").addEventListener("click", function(){
    var b = this, url = location.origin + location.pathname + "#" + CARS[current].slug;
    function done(t){ b.textContent = t; setTimeout(function(){ b.textContent = "Copy link"; }, 1600); }
    try{ navigator.clipboard.writeText(url).then(function(){ done("Copied"); }, function(){ done("Link is in the address bar"); }); }
    catch(e){ done("Link is in the address bar"); }
  });
  window.addEventListener("popstate", pitRoute);
  pitRoute();
  document.addEventListener("keydown", function(e){
    if(pit.hidden || !document.getElementById("lb").hidden) return;
    if(e.key === "Escape") closePit();
    if(e.key === "ArrowRight" && current < CARS.length - 1) fillPit(current + 1);
    if(e.key === "ArrowLeft" && current > 0) fillPit(current - 1);
    if(e.key === "Tab"){ /* keep focus inside the panel */
      var f = pit.querySelectorAll("button:not([disabled]),a[href]");
      if(!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if(e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
    }
  });
}
