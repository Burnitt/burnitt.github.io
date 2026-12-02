/* ============ navigation: in-page links, the name link, the hero "Latest" link, and the nav highlight ============ */
import { state } from "./state.js";
import { openPit } from "./pit.js";

export function initNav(){
  /* in-page links (nav, hero, map) scroll smoothly to their section; instant when motion is off */
  document.addEventListener("click", function(e){
    if(e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if(!a || a.hasAttribute("data-resume") || a.hasAttribute("data-pit-open") || a.classList.contains("pit-jump")) return;
    var id = a.getAttribute("href");
    if(id.length < 2 || id === "#resume") return;
    var el = document.getElementById(id.slice(1));
    if(!el) return;
    e.preventDefault();
    el.scrollIntoView({behavior: state.reduced ? "auto" : "smooth", block: "start"});
    try{ history.pushState(null, "", id); }catch(err){}
  });

  /* the name in the nav goes back to the very top */
  document.querySelector("a.marque").addEventListener("click", function(e){ e.preventDefault(); window.scrollTo({top:0, behavior: state.reduced ? "auto" : "smooth"}); try{ history.pushState(null, "", location.pathname + location.search); }catch(err){} });

  /* hero "Latest" link opens that project's pit board */
  document.querySelectorAll("[data-pit-open]").forEach(function(a){
    a.addEventListener("click", function(e){ e.preventDefault(); openPit(+a.getAttribute("data-pit-open"), a); });
  });
}

/* the nav link for the section in the middle of the screen is highlighted */
export function initNavHighlight(){
  var navLinks = Array.prototype.slice.call(document.querySelectorAll("nav.links a"));
  var sections = navLinks.map(function(a){ return document.querySelector(a.getAttribute("href")); });
  if(!("IntersectionObserver" in window)) return;
  var nio = new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting){ var i = sections.indexOf(e.target); navLinks.forEach(function(a, j){ a.classList.toggle("on", i === j); }); } });
  }, {rootMargin:"-45% 0px -50% 0px"});
  sections.forEach(function(s){ if(s) nio.observe(s); });
}
