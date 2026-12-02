/* ============ Motion on/off button ============ */
import { state, root, $ } from "./state.js";
import { frame } from "./scroll.js";
import { startTrace } from "./trace.js";

export function initMotion(){
  root.classList.toggle("calm", state.reduced);
  if(!state.reduced) root.classList.add("js-anim");
  var fxBtn = $("fx");
  fxBtn.setAttribute("aria-pressed", String(!state.reduced));
  fxBtn.textContent = state.reduced ? "Motion off" : "Motion on";
  fxBtn.addEventListener("click", function(){
    state.reduced = !state.reduced;
    try{ localStorage.setItem("motion", state.reduced ? "off" : "on"); }catch(e){}
    root.classList.toggle("calm", state.reduced);
    root.classList.toggle("js-anim", !state.reduced);
    fxBtn.setAttribute("aria-pressed", String(!state.reduced));
    fxBtn.textContent = state.reduced ? "Motion off" : "Motion on";
    if(state.reduced){
      document.querySelectorAll(".sx").forEach(function(el){ el.style.transform = ""; el.style.opacity = ""; });
      var hw = $("heroWrap"); hw.style.transform = ""; hw.style.opacity = "";
    } else startTrace();
    frame();
  });
}
