/* ============ start lights: five reds, then lights out and the cars launch ============ */
import { state, $ } from "./state.js";

var LAMPS = 5;
var sceneHost = $("gridScene");
var lightsTxt = $("lightsTxt"), lightTimers = [], running = false;
function setLamp(k, on){ if(state.grid3d) state.grid3d.lamp(k, on); }
function clearLights(){ lightTimers.forEach(clearTimeout); lightTimers = []; for(var k = 0; k < LAMPS; k++) setLamp(k, false); }
function startLights(){
  clearLights(); running = true;
  lightsTxt.classList.remove("go"); lightsTxt.textContent = "Grid forming";
  for(var k = 0; k < LAMPS; k++){
    (function(k){
      lightTimers.push(setTimeout(function(){ setLamp(k, true); lightsTxt.textContent = "Light " + (k+1) + " of 5"; }, 450 + k * 700));
    })(k);
  }
  var hold = 450 + 4 * 700 + 700 + Math.random() * 900;
  lightTimers.push(setTimeout(function(){
    for(var k = 0; k < LAMPS; k++) setLamp(k, false);
    lightsTxt.textContent = "Lights out"; lightsTxt.classList.add("go");
    launchCars();
    running = false;
  }, hold));
}

/* cars launch up the straight, then come back round and settle on the grid */
function launchCars(){ if(state.reduced || !state.grid3d) return; state.grid3d.launch(); }

export function initLights(){
  $("relight").addEventListener("click", function(){ if(!running) startLights(); });
}

/* scrolling away from the grid sends the cars off too; re-arms once the grid is back in view */
var gridArmed = false;
export function checkGridExit(){
  if(state.reduced || !sceneHost || !state.grid3d) return;
  var tr = sceneHost.getBoundingClientRect(), vh = window.innerHeight;
  /* armed while the grid sits across the middle of the screen */
  if(tr.top < vh * 0.6 && tr.bottom > vh * 0.4){ gridArmed = true; return; }
  /* leaving in either direction, while the cars are still in view */
  if(gridArmed && !running){ gridArmed = false; launchCars(); }
}

/* the countdown starts the first time the grid is properly on screen */
export function armLights(){
  if(!state.grid3d) return;
  if(!("IntersectionObserver" in window)){ setTimeout(startLights, 800); return; }
  var lio = new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting){ startLights(); lio.disconnect(); } });
  }, {threshold:.5, rootMargin:"0px 0px -15% 0px"});
  lio.observe(sceneHost);
}
