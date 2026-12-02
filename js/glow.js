/* ============ background glow that follows the cursor (mouse/trackpad only) ============ */
import { root } from "./state.js";

export function initCursorGlow(){
  if(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches){
    var gx = 0, gy = 0, gq = 0, glowEls = document.querySelectorAll(".bg-lit,.bg-wash");
    window.addEventListener("pointermove", function(e){
      if(e.pointerType !== "mouse") return;
      gx = e.clientX; gy = e.clientY;
      if(!gq) gq = requestAnimationFrame(function(){
        gq = 0;
        for(var gi = 0; gi < glowEls.length; gi++){ glowEls[gi].style.setProperty("--mx", gx + "px"); glowEls[gi].style.setProperty("--my", gy + "px"); }
        root.classList.add("glow-on");
      });
    }, {passive:true});
    document.addEventListener("pointerleave", function(){ root.classList.remove("glow-on"); });
    window.addEventListener("blur", function(){ root.classList.remove("glow-on"); });
  }
}
