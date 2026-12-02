/* Visit pings: tells the Cloudflare Worker when someone arrives and what they looked at before leaving.
   Visit the site once with ?me to stop counting your own visits on that browser (?me=off undoes it). */
var EP = "https://site-visits.cgurnit.workers.dev";

/* decided up front, so anything reported before the pings start is kept or dropped correctly */
var active = (function(){
  if(location.protocol === "file:") return false;
  try{
    var q = new URLSearchParams(location.search).get("me");
    if(q === "off") localStorage.removeItem("gc-me"); else if(q !== null) localStorage.setItem("gc-me", "1");
    if(localStorage.getItem("gc-me")) return false;
  }catch(e){}
  return !navigator.webdriver;
})();

var t0 = Date.now(), maxScroll = 0, seen = [], opened = [], visit = null, sentAt = 0, pending = [];
var names = {history:"Experience", grid:"Projects", setup:"Skills", education:"Education", reading:"Reading", offtrack:"About", contact:"Contact"};

/* something the visitor opened (a pit board, a folder, a filter): sent with the end-of-visit ping */
export function visitOpened(name){ if(active && opened.indexOf(name) < 0) opened.push(name); }

/* something worth its own ping (the resume view, the PDF); waits until the visit has an id */
export function visitEvent(type){ if(!active) return; if(visit) event(type); else pending.push(type); }

function event(type){
  var data = JSON.stringify({id: visit.id, sig: visit.sig, type: type});
  if(navigator.sendBeacon && navigator.sendBeacon(EP + "/event", data)) return;
  fetch(EP + "/event", {method:"POST", body:data, keepalive:true}).catch(function(){});
}
function onScroll(){
  var h = document.documentElement.scrollHeight - innerHeight;
  var p = h > 0 ? scrollY / h * 100 : 100;
  if(p > maxScroll) maxScroll = p;
}
function leave(){
  if(!visit || Date.now() - sentAt < 1500) return;
  sentAt = Date.now(); onScroll();
  var data = JSON.stringify({id: visit.id, sig: visit.sig, secs: Math.round((Date.now() - t0) / 1000),
    scroll: maxScroll, seen: seen, opened: opened});
  if(navigator.sendBeacon) navigator.sendBeacon(EP + "/end", data);
  else fetch(EP + "/end", {method:"POST", body:data, keepalive:true}).catch(function(){});
}

export function initVisits(){
  if(!active) return;
  var dev = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  addEventListener("scroll", onScroll, {passive:true});
  if("IntersectionObserver" in window){
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ var n = names[e.target.id]; if(e.isIntersecting && n && seen.indexOf(n) < 0) seen.push(n); });
    }, {threshold:.35});
    Object.keys(names).forEach(function(id){ var el = document.getElementById(id); if(el) io.observe(el); });
  }

  fetch(EP + "/start", {method:"POST", body: JSON.stringify({
    page: location.pathname + location.hash, ref: document.referrer, lang: navigator.language,
    tz: (Intl.DateTimeFormat().resolvedOptions() || {}).timeZone, dev: dev
  })}).then(function(r){ return r.ok ? r.json() : null; }).then(function(v){
    if(!v || !v.id) return;
    visit = v;
    /* the resume page (same site) reads this to report a PDF download on this same card */
    try{ localStorage.setItem("gc-visit", JSON.stringify({id: v.id, sig: v.sig, t: Date.now()})); }catch(e){}
    pending.splice(0).forEach(event);
  }).catch(function(){});

  document.addEventListener("visibilitychange", function(){ if(document.visibilityState === "hidden") leave(); });
  addEventListener("pagehide", leave);
}
