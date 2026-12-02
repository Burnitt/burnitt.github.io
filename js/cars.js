/* ============ PROJECTS: read from the cards in the HTML (P1 = most recent) ============ */
export var PROFILE = "https://github.com/Burnitt";

/* every card in the section, hardware grid first and then the software row; the pit board steps through all of them */
export var CARS = Array.prototype.map.call(document.querySelectorAll("#grid .pcard"), function(li){
  return {
    name: li.querySelector(".pc-name").textContent,
    yr: li.querySelector(".pc-meta span").textContent,
    what: li.querySelector(".pc-what").textContent,
    tags: Array.prototype.map.call(li.querySelectorAll(".pc-tags i"), function(t){ return t.textContent; }),
    repo: li.getAttribute("data-repo"),
    repoLabel: li.getAttribute("data-repo-label"),
    slug: li.getAttribute("data-slug"),
    color: li.getAttribute("data-car") || "#9E0E48",
    rgb: li.style.getPropertyValue("--car-rgb").trim(),
    skills: (li.getAttribute("data-skills") || "").split(" "),
    li: li,
    acc: li.getAttribute("data-acc") || "#F2A900",
    detail: li.querySelector(".pc-detail"),
    btn: li.querySelector(".pc")
  };
});

/* only the hardware cards get a car on the grid */
export var GRID_N = document.querySelectorAll("#tower .pcard").length;
/* grid slots in metres: P1 on pole (left), the rest staggered 6.6 m apart back toward the camera */
export var SLOTS = CARS.slice(0, GRID_N).map(function(c, i){ return {x:(i % 2 ? 1 : -1) * 3.1, z:-40 + (i + 5 - GRID_N) * 6.6}; });
