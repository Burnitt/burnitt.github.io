/* ============ photo viewer: any photo link inside a gallery opens here ============ */
import { $ } from "./state.js";

export function initLightbox(){
  var lb = $("lb"), lbImg = $("lbImg"), lbCap = $("lbCap"), group = [], at = 0, back = null;
  function show(k){
    at = (k + group.length) % group.length;
    var a = group[at], im = a.querySelector("img"), cap = a.parentNode.querySelector("figcaption");
    lbImg.src = a.getAttribute("href"); lbImg.alt = im ? im.alt : "";
    lbCap.textContent = cap ? cap.childNodes[0].textContent : "";
  }
  function open(a){
    var gal = a.closest("[data-gallery]");
    group = gal ? Array.prototype.slice.call(gal.querySelectorAll("a.zoom")) : [a];
    back = a; lb.classList.toggle("single", group.length < 2);
    show(group.indexOf(a)); lb.hidden = false; $("lbClose").focus();
  }
  function close(){ lb.hidden = true; lbImg.removeAttribute("src"); if(back) back.focus(); }
  document.addEventListener("click", function(e){
    var a = e.target.closest && e.target.closest("a.zoom");
    if(a){ e.preventDefault(); open(a); }
  });
  $("lbClose").addEventListener("click", close);
  $("lbPrev").addEventListener("click", function(){ show(at - 1); });
  $("lbNext").addEventListener("click", function(){ show(at + 1); });
  lb.addEventListener("click", function(e){ if(e.target === lb) close(); });
  document.addEventListener("keydown", function(e){
    if(lb.hidden) return;
    if(e.key === "Escape"){ e.stopPropagation(); close(); }
    if(e.key === "ArrowRight") show(at + 1);
    if(e.key === "ArrowLeft") show(at - 1);
    if(e.key === "Tab"){ e.preventDefault(); var f = [$("lbClose"), $("lbPrev"), $("lbNext")].filter(function(b){ return b.offsetParent; });
      var k = f.indexOf(document.activeElement); f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
  }, true);
}
