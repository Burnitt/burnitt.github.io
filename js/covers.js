/* ============ book covers: fall back to a typeset cover if the image fails ============ */
export function initCovers(){
  document.querySelectorAll(".cover img").forEach(function(img){
    function drop(){ img.remove(); }
    img.addEventListener("error", drop);
    img.addEventListener("load", function(){ if(img.naturalWidth < 20) drop(); });
    if(img.complete && img.naturalWidth === 0 && img.getAttribute("src")) drop();
  });
}
