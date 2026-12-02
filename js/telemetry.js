/* ============ telemetry chart in the radar test pit board: distance error from the CSVs, before and after the firmware fix ============ */
var TELE = {"before":{"5":[0.51,0.51,0.51,0.51,0.51,0.51,0.53,0.51,0.51,0.51,0.51,0.51,0.51,0.53,0.53,0.53,0.51,0.51,0.51,0.51],"10":[-0.56,-0.58,-0.56,-0.58,-0.58,-0.56,-0.58,-0.58,-0.58,-0.56,-0.56,-0.58,-0.56,-0.56,-0.56,-0.56,-0.56,-0.56,-0.58,-0.56],"15":[-0.18,-0.18,-0.18,-0.18,-0.18,-0.18,-0.18,-0.18,-0.18,-0.18,-0.18,-0.18,-0.18,-0.16,-0.18,-0.18,-0.18,-0.18,-0.18,-0.18],"20":[-0.89,-0.89,-0.89,-0.89,-0.89,-0.89,-0.89,-0.91,-0.89,-0.89,-0.89,-0.89,-0.89,-0.89,-0.89,-0.89,-0.89,-0.89,-0.89,-0.89],"25":[-1.73,-1.74,-0.55,-0.55,-0.84,-0.55,-0.54,-0.55,-0.55,-0.55,-0.55,-1.74,-1.74,-1.74,-1.74,-1.74,-1.73,-1.73,-1.73,-1.73],"30":[-0.56,-0.05,-0.05,-0.56,-0.56,-0.56,-0.56,-0.57,-0.05,-0.57,-0.56,-0.05,-0.05,-0.05,-0.56,-0.56,-0.57,-0.56,-0.56,-0.57],"35":[-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.29],"40":[-1.58,-1.6,-2.06,-2.04,-2.06,-2.04,-2.06,-2.06,-2.06,-2.04,-2.06,-2.04,-2.04,-2.04,-2.04,-2.06,-1.6,-1.6,-1.6,-1.6]},"after":{"5":[0.88,-0.08,0.88,-0.08,-0.08,-0.08,0.88,0.88,-0.08,0.88,-0.08,0.9,0.88,0.88,0.88,0.88,-0.08,0.88,0.88,0.88],"10":[-0.48,-0.48,-0.5,-0.48,-0.48,-0.48,-0.48,-0.5,-0.48,-0.48,-0.5,-0.48,-0.48,-0.48,-0.48,-0.48,-0.48,-0.5,-0.5,-0.48],"15":[-0.39,-0.73,-0.73,-0.73,-0.37,-0.73,-0.73,-0.73,-0.73,-0.73,-0.73,-0.73,-0.71,-0.73,-0.73,-0.73,-0.71,-0.73,-0.73,-0.73],"20":[-1.05,-1.05,-1.03,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05],"25":[-0.63,-0.65,-0.63,-0.63,-0.63,-0.63,-0.63,-0.63,-0.63,-0.63,-0.63,-0.63,-0.65,-0.63,-0.65,-0.63,-0.63,-0.65,-0.63,-0.65],"30":[-0.6,-0.59,-0.6,-0.57,-0.6,-0.6,-0.62,-0.6,-0.6,-0.59,-0.6,-0.59,-0.6,-0.57,-0.6,-0.59,-0.6,-0.59,-0.59,-0.6],"35":[-0.51,-0.51,-0.51,-0.51,-0.51,-0.53,-0.53,-0.51,-0.51,-0.51,-0.53,-0.51,-0.51,-0.53,-0.51,-0.53,-1.03,-0.51,-0.51,-0.53],"40":[-0.56,-0.09,-0.07,-0.09,-0.09,-0.07,-0.07,-0.07,-0.07,-0.07,-0.09,-0.07,-0.09,-0.09,-0.09,-0.07,-0.07,-0.07,-0.09,-0.07]}};
export function renderTele(scope){
  var fig = scope.querySelector("[data-tele]"); if(!fig) return;
  var NS = "http://www.w3.org/2000/svg", W = 520, H = 292, L = 40, R = 52, T = 12, B = 38;
  var xs = [5,10,15,20,25,30,35,40], COL = {before:"#DD4F4B", after:"#1BA3B8"}, NAME = {before:"Before", after:"After"};
  function X(v){ return L + (v - 2.5) / 40 * (W - L - R); }
  function Y(v){ return T + (1.25 - v) / 3.5 * (H - T - B); }
  function el(n, at, txt){ var e = document.createElementNS(NS, n); for(var k in at) e.setAttribute(k, at[k]); if(txt != null) e.textContent = txt; return e; }
  function mean(a){ return a.reduce(function(p, c){ return p + c; }, 0) / a.length; }
  function fmt(v){ return (v > 0 ? "+" : v < 0 ? "\u2212" : "") + Math.abs(v).toFixed(2); }
  var svg = el("svg", {viewBox:"0 0 " + W + " " + H, role:"img", "aria-label":"Distance error in centimetres against true distance, before and after the firmware fix"});
  svg.appendChild(el("rect", {x:L, y:Y(1), width:W - L - R, height:Y(-1) - Y(1), fill:"rgba(54,194,122,.07)"}));
  [1, 0, -1, -2].forEach(function(v){
    svg.appendChild(el("line", {x1:L, x2:W - R, y1:Y(v), y2:Y(v), stroke:v === 0 ? "#3A4652" : "#232B34", "stroke-width":1}));
    svg.appendChild(el("text", {x:L - 7, y:Y(v) + 3.5, "text-anchor":"end"}, fmt(v).replace(".00", "")));
  });
  svg.appendChild(el("text", {x:W - R - 4, y:Y(1) + 12, "text-anchor":"end", "class":"ax"}, "\u00b11 cm limit"));
  xs.forEach(function(v){ svg.appendChild(el("text", {x:X(v), y:H - B + 15, "text-anchor":"middle"}, v)); });
  svg.appendChild(el("text", {x:(L + W - R) / 2, y:H - 5, "text-anchor":"middle", "class":"ax"}, "TRUE DISTANCE (CM)"));
  svg.appendChild(el("text", {x:11, y:(T + H - B) / 2, "text-anchor":"middle", "class":"ax", transform:"rotate(-90 11 " + (T + H - B) / 2 + ")"}, "ERROR (CM)"));
  var cross = el("line", {y1:T, y2:H - B, stroke:"#55626E", "stroke-width":1, "stroke-dasharray":"3 3", visibility:"hidden"}); svg.appendChild(cross);
  var groups = {}, means = {};
  ["before", "after"].forEach(function(run, ri){
    var g = el("g", {}), d = "";
    means[run] = xs.map(function(v){ return mean(TELE[run][v]); });
    xs.forEach(function(v){ TELE[run][v].forEach(function(e, k){
      g.appendChild(el("circle", {cx:(X(v) + (ri ? 4 : -4) + ((k % 5) - 2) * 1.3).toFixed(1), cy:Y(e).toFixed(1), r:1.8, fill:COL[run], opacity:.32}));
    }); });
    xs.forEach(function(v, k){ d += (k ? "L" : "M") + X(v).toFixed(1) + " " + Y(means[run][k]).toFixed(1); });
    g.appendChild(el("path", {d:d, fill:"none", stroke:COL[run], "stroke-width":2, "stroke-linejoin":"round", "stroke-linecap":"round"}));
    xs.forEach(function(v, k){ g.appendChild(el("circle", {cx:X(v).toFixed(1), cy:Y(means[run][k]).toFixed(1), r:4, fill:COL[run], stroke:"#171C23", "stroke-width":2})); });
    g.appendChild(el("text", {x:X(40) + 9, y:Y(means[run][7]) + 3.5, "class":"lbl"}, NAME[run]));
    svg.appendChild(g); groups[run] = g;
  });
  var read = fig.querySelector(".tele-read"), idle = "<b>RMS error 0.92 \u2192 0.63 cm.</b> Hover or tap a distance for its readings.";
  function show(k){
    if(k < 0){ cross.setAttribute("visibility", "hidden"); read.innerHTML = idle; return; }
    cross.setAttribute("x1", X(xs[k])); cross.setAttribute("x2", X(xs[k])); cross.setAttribute("visibility", "visible");
    read.innerHTML = "<b>" + xs[k] + " cm</b>" + ["before", "after"].filter(function(r){ return groups[r].style.display !== "none"; }).map(function(r){
      return '<i style="background:' + COL[r] + '"></i>' + NAME[r] + " <b>" + fmt(means[r][xs.indexOf(xs[k])]) + " cm</b>"; }).join("") + " \u00b7 mean of 20";
  }
  xs.forEach(function(v, k){
    var hit = el("rect", {x:X(v) - 26, y:T, width:52, height:H - T - B, fill:"transparent", tabindex:0, "aria-label":v + " cm: before " + fmt(means.before[k]) + ", after " + fmt(means.after[k]) + " cm"});
    hit.style.outline = "none";
    ["mouseenter", "focus", "click"].forEach(function(ev){ hit.addEventListener(ev, function(){ show(k); }); });
    svg.appendChild(hit);
  });
  svg.addEventListener("mouseleave", function(){ show(-1); });
  var plot = fig.querySelector(".tele-plot"); plot.textContent = ""; plot.appendChild(svg); show(-1);
  var btns = fig.querySelectorAll(".tele-tog button");
  Array.prototype.forEach.call(btns, function(b){
    b.addEventListener("click", function(){
      var on = b.getAttribute("aria-pressed") !== "true";
      if(!on && fig.querySelectorAll('.tele-tog button[aria-pressed="true"]').length < 2) return;   /* one run always stays on */
      b.setAttribute("aria-pressed", String(on)); groups[b.getAttribute("data-run")].style.display = on ? "" : "none"; show(-1);
    });
  });
  fig.querySelector(".tele-tbl-in").innerHTML = "<table><tr><th>True (cm)</th><th>Before (cm)</th><th>After (cm)</th></tr>" + xs.map(function(v, k){
    return "<tr><td>" + v + "</td><td>" + fmt(means.before[k]) + "</td><td>" + fmt(means.after[k]) + "</td></tr>"; }).join("") + "</table>";
}
