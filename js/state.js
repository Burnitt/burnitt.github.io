/* values more than one part of the page reads or changes */
export var root = document.documentElement;
export function $(id){ return document.getElementById(id); }

/* motion follows the OS "reduce motion" setting by default, but the visitor can override it */
var osReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var pref = null;
try{ pref = localStorage.getItem("motion"); }catch(e){}

export var state = {
  reduced: pref === "on" ? false : pref === "off" ? true : osReduced,
  vel: 0,          /* smoothed scroll speed: drives the rev lights and the hero trace */
  paint: {},       /* current livery colours, read from the CSS */
  grid3d: null     /* the 3D starting grid, once three.js has loaded */
};
