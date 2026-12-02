/* ============ livery: the three colour schemes in the nav ============ */
import { state, root } from "./state.js";

var paints = Array.prototype.slice.call(document.querySelectorAll(".paint"));

/* the canvas and 3D scene can't read CSS variables, so the current colours are copied into state.paint */
export function refreshPaint(){
  var cs = getComputedStyle(root);
  state.paint.a = cs.getPropertyValue("--maroon").trim() || "#9E0E48";
  state.paint.b = cs.getPropertyValue("--amber").trim() || "#F2A900";
  state.paint.c = cs.getPropertyValue("--coolant").trim() || "#33C3D6";
  state.paint.h = cs.getPropertyValue("--maroon-hot").trim() || "#D6215F";
  if(state.grid3d) state.grid3d.paint(state.paint.a, state.paint.b, state.paint.h);
}
function setLivery(name, save){
  if(name === "mac") root.removeAttribute("data-livery"); else root.setAttribute("data-livery", name);
  paints.forEach(function(b){ b.setAttribute("aria-pressed", String(b.getAttribute("data-livery") === name)); });
  if(save){ try{ localStorage.setItem("livery", name); }catch(e){} }
  refreshPaint();
}

export function initLivery(){
  paints.forEach(function(b){ b.addEventListener("click", function(){ setLivery(b.getAttribute("data-livery"), true); }); });
  refreshPaint();
  try{ var saved = localStorage.getItem("livery"); if(saved === "gulf" || saved === "night") setLivery(saved, false); }catch(e){}
}
