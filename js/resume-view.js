/* ============ resume view: #resume opens it, Back or Escape closes it ============ */
import { root, $ } from "./state.js";
import { visitEvent } from "./visits.js";

export function initResume(){
  var cv = $("cvView"), back = $("cvBack"), fromPage = false, lastFocus = null;
  if(!cv) return;
  function show(){
    if(!cv.hidden) return;
    lastFocus = document.activeElement;
    cv.hidden = false; root.classList.add("cv-open"); cv.scrollTop = 0; back.focus();
    visitEvent("resume");
  }
  function hide(){
    if(cv.hidden) return;
    cv.hidden = true; root.classList.remove("cv-open");
    if(lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function route(){ if(location.hash === "#resume") show(); else hide(); }
  document.querySelectorAll('a[href="#resume"]').forEach(function(a){ a.addEventListener("click", function(){ fromPage = true; }); });
  back.addEventListener("click", function(){
    if(fromPage){ fromPage = false; history.back(); }
    else { try{ history.replaceState(null, "", location.pathname + location.search); }catch(e){} hide(); }
  });
  window.addEventListener("hashchange", route);
  document.addEventListener("keydown", function(e){ if(e.key === "Escape" && !cv.hidden) back.click(); });
  $("cvPdf").addEventListener("click", function(){ visitEvent("pdf"); });
  route();
}
