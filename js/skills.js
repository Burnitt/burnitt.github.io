/* ============ skills: the setup sheet folders and their photo groups ============ */
import { state, $ } from "./state.js";
import { visitOpened } from "./visits.js";

/* one folder open at a time */
export function initFolders(){
  var tiles = Array.prototype.slice.call(document.querySelectorAll(".folder"));
  function set(tile, on){
    var panel = $(tile.getAttribute("aria-controls"));
    tile.setAttribute("aria-expanded", String(on)); panel.hidden = !on;
  }
  tiles.forEach(function(t){
    t.addEventListener("click", function(){
      var opening = t.getAttribute("aria-expanded") !== "true";
      tiles.forEach(function(o){ set(o, false); });
      if(opening){
        set(t, true);
        visitOpened("Folder: " + t.querySelector(".f-tab").textContent);
        var panel = $(t.getAttribute("aria-controls"));
        var r = panel.getBoundingClientRect();
        if(r.top > innerHeight * .75) panel.scrollIntoView({behavior: state.reduced ? "auto" : "smooth", block:"start"});
      }
    });
  });
  document.querySelectorAll(".f-close").forEach(function(b){
    b.addEventListener("click", function(){
      var panel = b.closest(".f-open"), tile = document.querySelector('.folder[aria-controls="' + panel.id + '"]');
      set(tile, false); tile.focus();
    });
  });
}

/* each photo group shows one row, the rest behind "+N more" (and back) */
export function initPhotoGroups(){
  function fit(grid){
    var figs = Array.prototype.slice.call(grid.querySelectorAll(".ft")), open = grid.dataset.all === "1";
    var old = grid.querySelector(".ft-more"); if(old) old.remove();
    var cols = getComputedStyle(grid).gridTemplateColumns.split(" ").length || 1;
    var cap = cols <= 2 ? cols * 2 : cols;
    if(!grid.offsetParent || figs.length <= cap){ figs.forEach(function(f){ f.hidden = false; }); return; }
    var lim = open ? figs.length : cap - 1;
    figs.forEach(function(f, i){ f.hidden = i >= lim; });
    var b = document.createElement("button"); b.type = "button"; b.className = "ft-more";
    b.innerHTML = open ? "<b>−</b>Show fewer" : "<b>+" + (figs.length - lim) + "</b>more photos";
    b.setAttribute("aria-expanded", String(open));
    b.addEventListener("click", function(){ grid.dataset.all = open ? "" : "1"; fit(grid); var nb = grid.querySelector(".ft-more"); if(nb) nb.focus(); });
    grid.appendChild(b);
  }
  function all(){ document.querySelectorAll(".f-open:not([hidden]) .ft-grid").forEach(fit); }
  document.querySelectorAll(".folder").forEach(function(t){ t.addEventListener("click", function(){ setTimeout(all, 0); }); });
  var rt; window.addEventListener("resize", function(){ clearTimeout(rt); rt = setTimeout(all, 120); });
}
