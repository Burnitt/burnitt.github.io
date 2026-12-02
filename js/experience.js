/* ============ experience: hover previews the about line, Show more opens the rest ============ */
import { $ } from "./state.js";
import { visitOpened } from "./visits.js";

export function initExperience(){
  var laps = Array.prototype.slice.call(document.querySelectorAll("#history .lap")), all = $("lapsAll");
  var fine = window.matchMedia ? window.matchMedia("(hover:hover) and (pointer:fine) and (min-width:900px)") : {matches:false};
  function setOpen(lap, on){
    lap.classList.toggle("open", on);
    var b = lap.querySelector(".lap-toggle");
    b.setAttribute("aria-expanded", String(on));
    b.firstChild.nodeValue = on ? "Show less" : "Show more";
  }
  function syncAll(){
    var every = laps.every(function(l){ return l.classList.contains("open"); });
    all.textContent = every ? "Collapse all" : "Expand all"; all.setAttribute("aria-pressed", String(every));
  }
  laps.forEach(function(lap){
    var t = 0;
    lap.querySelector(".lap-toggle").addEventListener("click", function(){ setOpen(lap, !lap.classList.contains("open")); syncAll(); });
    /* a short delay so sweeping the mouse down the list doesn't make every row jump */
    lap.addEventListener("mouseenter", function(){ if(!fine.matches) return; clearTimeout(t); t = setTimeout(function(){ lap.classList.add("peek"); }, 140); });
    lap.addEventListener("mouseleave", function(){ clearTimeout(t); t = setTimeout(function(){ lap.classList.remove("peek"); }, 120); });
  });
  all.addEventListener("click", function(){
    var open = !laps.every(function(l){ return l.classList.contains("open"); });
    laps.forEach(function(l){ setOpen(l, open); }); syncAll();
    visitOpened(open ? "Experience: expand all" : "Experience: collapse all");
  });
}
