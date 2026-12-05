/* ============ phone action buttons: slide away while scrolling down, back on the way up ============ */
export function initMbar(){
  var bar = document.querySelector(".mbar");
  if(!bar) return;
  var lastY = window.scrollY, ticking = false;
  function update(){
    ticking = false;
    var y = window.scrollY, dy = y - lastY;
    var nearEnd = window.innerHeight + y >= document.documentElement.scrollHeight - 80;
    if(y < 120 || nearEnd || bar.contains(document.activeElement)) bar.classList.remove("away");
    else if(dy > 6) bar.classList.add("away");
    else if(dy < -6) bar.classList.remove("away");
    if(Math.abs(dy) > 6) lastY = y;
  }
  window.addEventListener("scroll", function(){
    if(!ticking){ ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
}
