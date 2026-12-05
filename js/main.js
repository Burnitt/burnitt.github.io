/* Starts every part of the page, in this order. Each file in js/ is one part:

   state.js       shared values: motion setting, livery colours, scroll speed, the 3D scene
   cars.js        project list, read from the cards in the HTML
   motion.js      Motion on/off button
   grid.js        starting grid: grid numbers, card glow, skill filter, loading three.js
   grid3d.js      the 3D scene itself
   pit.js         pit board (project detail panel) and its #links
   telemetry.js   distance-error chart in the radar test pit board
   lights.js      start lights and launching the cars
   livery.js      colour schemes
   covers.js      book cover fallback (full site)
   glow.js        cursor glow on the background
   lightbox.js    photo viewer
   nav.js         in-page links, nav highlight
   experience.js  experience rows
   skills.js      setup sheet folders and photo groups
   mbar.js        floating action buttons on phones
   resume-view.js #resume view
   hud.js         counters, shift lights, circuit map
   scroll.js      everything that follows the scroll position
   trace.js       hero wave lines
   visits.js      visit pings */
import { state } from "./state.js";
import { initMotion } from "./motion.js";
import { initGrid, loadGridScene, initFilter } from "./grid.js";
import { initPit } from "./pit.js";
import { initLights } from "./lights.js";
import { initLivery } from "./livery.js";
import { initCovers } from "./covers.js";
import { initCursorGlow } from "./glow.js";
import { initLightbox } from "./lightbox.js";
import { initNav, initNavHighlight } from "./nav.js";
import { initExperience } from "./experience.js";
import { initFolders, initPhotoGroups } from "./skills.js";
import { initResume } from "./resume-view.js";
import { initHud } from "./hud.js";
import { initScroll } from "./scroll.js";
import { startTrace } from "./trace.js";
import { initVisits } from "./visits.js";
import { initMbar } from "./mbar.js";

initMotion();
initGrid();
initPit();
initLights();
initLivery();
loadGridScene();
initCovers();
initCursorGlow();
initLightbox();      /* before initNav: its click handler claims photo links first */
initNav();
initFilter();
initExperience();
initFolders();
initPhotoGroups();
initResume();
initHud();
initScroll();
initNavHighlight();
if(!state.reduced) startTrace();
initVisits();
initMbar();
