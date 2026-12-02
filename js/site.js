(function(){
  "use strict";
  var root = document.documentElement;
  /* Motion follows the OS "reduce motion" setting by default, but the visitor can override it */
  var osReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var pref = null;
  try{ pref = localStorage.getItem("motion"); }catch(e){}
  var reduced = pref === "on" ? false : pref === "off" ? true : osReduced;
  root.classList.toggle("calm", reduced);
  if(!reduced) root.classList.add("js-anim");
  var fxBtn = document.getElementById("fx");
  fxBtn.setAttribute("aria-pressed", String(!reduced));
  fxBtn.textContent = reduced ? "Motion off" : "Motion on";
  fxBtn.addEventListener("click", function(){
    reduced = !reduced;
    try{ localStorage.setItem("motion", reduced ? "off" : "on"); }catch(e){}
    root.classList.toggle("calm", reduced);
    root.classList.toggle("js-anim", !reduced);
    fxBtn.setAttribute("aria-pressed", String(!reduced));
    fxBtn.textContent = reduced ? "Motion off" : "Motion on";
    if(reduced){
      document.querySelectorAll(".sx").forEach(function(el){ el.style.transform = ""; el.style.opacity = ""; });
      var hw = document.getElementById("heroWrap"); hw.style.transform = ""; hw.style.opacity = "";
    } else if(window.__startTrace){ window.__startTrace(); }
    if(window.__frame) window.__frame();
  });

  /* ============ PROJECTS: read from the cards in the HTML (P1 = most recent) ============ */
  var PROFILE = "https://github.com/Burnitt";
  /* every card in the section, hardware grid first and then the software row; the pit board steps through all of them */
  var CARS = Array.prototype.map.call(document.querySelectorAll("#grid .pcard"), function(li){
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

  /* ============ STARTING GRID ============ */
  /* grid slots in metres: P1 on pole (left), the rest staggered 6.6 m apart back toward the camera */
  var GRID_N = document.querySelectorAll("#tower .pcard").length;
  var SLOTS = CARS.slice(0, GRID_N).map(function(c, i){ return {x:(i % 2 ? 1 : -1) * 3.1, z:-40 + (i + 5 - GRID_N) * 6.6}; });
  var sceneHost = document.getElementById("gridScene");
  var tagsEl = document.getElementById("gridTags");
  var towerRows = [], tagBtns = [], leadPaths = [], grid3d = null;

  var gfMatch = [];                                     /* cars picked out by the skill filter keep their glow */
  function lit(i, on){
    towerRows[i].classList.toggle("lit", on);
    tagBtns[i] && tagBtns[i].classList.toggle("lit", on);
    if(leadPaths[i]) leadPaths[i].g.classList.toggle("lit", on || !!gfMatch[i]);
    if(grid3d) grid3d.highlight(i, on || !!gfMatch[i]);
  }
  function applyGlow(){ CARS.forEach(function(c, i){ lit(i, false); }); }

  CARS.forEach(function(c, i){
    var tag = document.createElement("button");
    tag.className = "gtag"; tag.type = "button";
    tag.setAttribute("data-side", SLOTS[i] && SLOTS[i].x < 0 ? "l" : "r");
    tag.setAttribute("aria-label", "P" + (i+1) + ", " + c.name + ". Open pit board");
    tag.innerHTML = '<span class="pn">P' + (i+1) + '</span><span class="nm" aria-hidden="true">' + c.name + '</span>';
    tag.addEventListener("click", function(){ openPit(i, tag); });
    if(i < GRID_N) tagsEl.appendChild(tag);              /* software cards have no car, so no grid number */
    tagBtns.push(tag);

    var row = c.btn;
    row.addEventListener("click", function(){ openPit(i, row); });
    towerRows.push(row);

    var warmed = false;
    ["mouseenter","focus","touchstart"].forEach(function(ev){ row.addEventListener(ev, function(){
      if(warmed) return; warmed = true;
      Array.prototype.forEach.call(c.detail.querySelectorAll("img"), function(im, k){ var u = im.getAttribute("src"); if(k < 3 && u){ var p = new Image(); p.src = u; } });
    }, {passive:true}); });
    [tag, row].forEach(function(node){
      ["mouseenter","focus"].forEach(function(ev){ node.addEventListener(ev, function(){ lit(i, true); }); });
      ["mouseleave","blur"].forEach(function(ev){ node.addEventListener(ev, function(){ lit(i, false); }); });
    });
  });

  /* ---------------------------------------------------------------
     The scene. Units are metres. The track runs away from the camera
     along -z; the camera sits behind the last car, a few metres up.
     --------------------------------------------------------------- */
  function initGrid3D(){
    var T = window.THREE;
    if(!T || !sceneHost) return null;
    var canvas = document.getElementById("gridCanvas");
    var renderer;
    try{ renderer = new T.WebGLRenderer({canvas:canvas, antialias:true, alpha:true, powerPreference:"high-performance"}); }
    catch(e){ return null; }
    if(!renderer.getContext()) return null;

    var small = Math.min(window.innerWidth, window.innerHeight) < 700;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;          /* only re-cast shadows when something moves */
    var aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    /* ---- small helpers ---- */
    function C(hex){ return new T.Color(hex).convertSRGBToLinear(); }
    function assign(m, o){ if(o) for(var k in o) m[k] = o[k]; return m; }
    function std(hex, rough, metal, o){ return assign(new T.MeshStandardMaterial({color:C(hex), roughness:rough, metalness:metal || 0}), o); }
    function lam(hex, o){ return assign(new T.MeshLambertMaterial({color:C(hex)}), o); }
    function flat(hex, o){ return assign(new T.MeshBasicMaterial({color:C(hex)}), o); }
    function decal(mat, depth){ mat.polygonOffset = true; mat.polygonOffsetFactor = -depth; mat.polygonOffsetUnits = -depth; return mat; }
    function tex(w, h, draw, rx, ry){
      var c = document.createElement("canvas"); c.width = w; c.height = h;
      draw(c.getContext("2d"), w, h);
      var t = new T.CanvasTexture(c);
      t.encoding = T.sRGBEncoding; t.anisotropy = aniso;
      if(rx || ry){ t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx || 1, ry || 1); }
      return t;
    }
    var scene = new T.Scene();
    function add(obj, parent){ (parent || scene).add(obj); return obj; }
    function box(w, h, d, mat, x, y, z, parent){
      var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return add(m, parent);
    }
    function flatOnGround(w, d, mat, x, z, y, parent){
      var m = new T.Mesh(new T.PlaneGeometry(w, d), mat);
      m.rotation.x = -Math.PI / 2; m.position.set(x, y || 0, z); m.receiveShadow = true;
      return add(m, parent);
    }
    function wallPlane(w, h, mat, x, y, z, facing){       /* facing: +1 looks toward +x, -1 toward -x, 0 toward +z */
      var m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
      m.position.set(x, y, z);
      if(facing) m.rotation.y = facing * Math.PI / 2;
      return add(m);
    }

    /* soft round sprite used for glows and contact shadows */
    var soft = tex(128, 128, function(g){
      var gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.35, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    });
    function glowSprite(hex, size, opacity){
      var s = new T.Sprite(new T.SpriteMaterial({map:soft, color:C(hex), blending:T.AdditiveBlending, depthWrite:false, transparent:true, fog:false, opacity:opacity}));
      s.scale.set(size, size, 1); return s;
    }

    /* ---- camera, fog, lights ---- */
    var BASE_VFOV = 31;
    var camera = new T.PerspectiveCamera(BASE_VFOV, 16 / 9, 1, 420);
    var CAM = new T.Vector3(0, 6.6, 20), LOOK = new T.Vector3(0, 1.3, -26);
    camera.position.copy(CAM); camera.lookAt(LOOK);
    scene.fog = new T.Fog(new T.Color("#0B1016"), 60, 200);   /* fog blends in output space, so this is the sky hex as-is */

    /* a little floodlit environment so the paint picks up highlights */
    var pmrem = new T.PMREMGenerator(renderer);
    var envScene = new T.Scene();
    envScene.add(new T.Mesh(new T.SphereGeometry(50, 16, 10), new T.MeshBasicMaterial({color:C("#0E151E"), side:T.BackSide})));
    var envFloor = new T.Mesh(new T.CircleGeometry(49, 24), new T.MeshBasicMaterial({color:C("#07080a")}));
    envFloor.rotation.x = -Math.PI / 2; envFloor.position.y = -8; envScene.add(envFloor);
    for(var ei = 0; ei < 7; ei++){
      var ang = ei / 7 * Math.PI * 2;
      var bank = new T.Mesh(new T.PlaneGeometry(9, 3), new T.MeshBasicMaterial({color:new T.Color(2.4, 2.3, 2.15), side:T.DoubleSide}));
      bank.position.set(Math.cos(ang) * 38, 22, Math.sin(ang) * 38); bank.lookAt(0, 0, 0);
      envScene.add(bank);
    }
    scene.environment = pmrem.fromScene(envScene, .03).texture;
    pmrem.dispose();

    add(new T.HemisphereLight(C("#7F95B8"), C("#15110E"), .32));
    var key = new T.SpotLight(C("#EEF2FF"), 1.7, 200, .62, .7, 1);   /* floodlights over the main grandstand: shadows fall across the track */
    key.position.set(-30, 42, -20); key.target.position.set(1, 0, -20);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);                 /* 2048 looked the same at this size and cost ~40 MB more */
    key.shadow.camera.near = 20; key.shadow.camera.far = 120;
    key.shadow.bias = -.0006; key.shadow.normalBias = .02;
    add(key); add(key.target);
    var fill = new T.DirectionalLight(C("#FFE4C8"), .55);   /* warm fill from behind the camera lights the car rears */
    fill.position.set(9, 12, 30); fill.target.position.set(0, 0, -20);
    add(fill); add(fill.target);
    var START_Z = -45.6, GZ = -46.6;
    var lampLight = new T.PointLight(C("#FF2A2A"), 0, 40, 1.6);  /* red wash on the tarmac while the lights count down */
    lampLight.position.set(0, 6.2, GZ + 3);
    add(lampLight);

    /* ---- ground and track ---- */
    var Z0 = 40, Z1 = -270, LEN = Z0 - Z1, ZM = (Z0 + Z1) / 2, HALF = 7.5;
    function grainDraw(base){
      return function(g, w, h){
        g.fillStyle = base; g.fillRect(0, 0, w, h);
        for(var i = 0; i < w * h / 7; i++){
          var v = 95 + Math.random() * 125 | 0;
          g.fillStyle = "rgba(" + v + "," + v + "," + v + ",.55)";
          g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 1.4, 1 + Math.random() * 1.4);
        }
      };
    }
    var apronMat = std("#171A1F", .95, 0, {envMapIntensity:.3});
    apronMat.map = tex(256, 256, grainDraw("#8c8c8c"), 60, 90);
    flatOnGround(220, LEN, apronMat, 0, ZM);

    var trackTex = tex(512, 512, function(g, w, h){
      grainDraw("#9a9a9a")(g, w, h);
      /* rubber laid down in the launch lanes, one streak per tyre */
      [3.1 - .8, 3.1 + .8].forEach(function(off){
        [-1, 1].forEach(function(s){
          var u = (HALF + s * off) / (HALF * 2) * w, bw = w * .03;
          var gr = g.createLinearGradient(u - bw, 0, u + bw, 0);
          gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(.5, "rgba(0,0,0,.32)"); gr.addColorStop(1, "rgba(0,0,0,0)");
          g.fillStyle = gr; g.fillRect(u - bw, 0, bw * 2, h);
        });
      });
    }, 1, LEN / 34);
    trackTex.wrapS = T.ClampToEdgeWrapping;
    var trackMat = decal(std("#2E343B", .86, 0, {envMapIntensity:.45, map:trackTex}), 1);
    flatOnGround(HALF * 2, LEN, trackMat, 0, ZM);

    var pitMat = decal(std("#22272D", .9, 0, {envMapIntensity:.35}), 1);
    pitMat.map = apronMat.map.clone(); pitMat.map.needsUpdate = true; pitMat.map.repeat.set(4, 90);
    flatOnGround(10, LEN, pitMat, 14, ZM);

    var paintW = decal(std("#DDE2E8", .6), 3);
    [-1, 1].forEach(function(s){ flatOnGround(.28, LEN, paintW, s * (HALF - .22), ZM); });
    flatOnGround(.2, LEN, paintW, 12.4, ZM);                   /* pit lane working-lane line */

    var chk = tex(512, 32, function(g, w, h){
      var n = 32, sq = w / n;
      for(var i = 0; i < n; i++) for(var j = 0; j < 2; j++){ g.fillStyle = (i + j) % 2 ? "#15181c" : "#e8ebee"; g.fillRect(i * sq, j * h / 2, sq, h / 2); }
    });
    flatOnGround(HALF * 2, 1.1, decal(std("#ffffff", .6, 0, {map:chk}), 4), 0, START_Z);

    SLOTS.forEach(function(s){                             /* grid boxes painted ahead of each car */
      var fz = s.z - 3.95;
      flatOnGround(2.6, .16, paintW, s.x, fz);
      flatOnGround(.14, 1.15, paintW, s.x - 1.23, fz + .57);
      flatOnGround(.14, 1.15, paintW, s.x + 1.23, fz + .57);
    });

    /* painted run-off on the grandstand side, in the livery colour */
    var hatch = tex(128, 128, function(g, w, h){
      g.strokeStyle = "#fff"; g.lineWidth = 26;
      for(var i = -2; i < 4; i++){ g.beginPath(); g.moveTo(i * 64, h); g.lineTo(i * 64 + h, 0); g.stroke(); }
    }, 1, LEN / 3);
    var runoffMat = decal(std("#9E0E48", .7, 0, {map:hatch, transparent:true, opacity:.34, depthWrite:false}), 2);
    flatOnGround(2.7, LEN, runoffMat, -9.05, ZM);

    /* ---- barriers and catch fencing ---- */
    var concrete = std("#4B525B", .92, 0, {envMapIntensity:.4});
    var LW = -10.75, PW = 8.85;
    [LW, PW].forEach(function(x){ box(.5, 1.1, LEN, concrete, x, .55, ZM).receiveShadow = true; });
    var boardMat = flat("#9E0E48");                                 /* LED boards along the walls */
    wallPlane(LEN, .42, boardMat, LW + .26, .7, ZM, 1);
    wallPlane(LEN, .42, boardMat, PW - .26, .7, ZM, -1);
    var fenceTex = tex(64, 64, function(g){
      g.strokeStyle = "rgba(200,210,220,.9)"; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke();
    }, LEN / .9, 3.4 / .9);
    var fenceMat = flat("#9AA6B2", {map:fenceTex, transparent:true, opacity:.28, side:T.DoubleSide, depthWrite:false});
    wallPlane(LEN, 3.4, fenceMat, LW, 2.8, ZM, 1);
    wallPlane(LEN, 3.4, fenceMat, PW, 2.8, ZM, -1);
    var postGeo = new T.BoxGeometry(.08, 3.5, .08), postMat = std("#39414B", .5, .6);
    var nPost = Math.floor(LEN / 6) * 2, posts = new T.InstancedMesh(postGeo, postMat, nPost), dummy = new T.Object3D(), pi = 0;
    for(var pz = Z0; pz > Z1 && pi < nPost - 1; pz -= 6){
      dummy.position.set(LW, 2.85, pz); dummy.updateMatrix(); posts.setMatrixAt(pi++, dummy.matrix);
      dummy.position.set(PW, 2.85, pz); dummy.updateMatrix(); posts.setMatrixAt(pi++, dummy.matrix);
    }
    posts.count = pi; add(posts);

    /* ---- grandstands: stepped concrete, extruded along the straight ---- */
    var SZ0 = 16, SZ1 = -160, SLEN = SZ0 - SZ1, SZM = (SZ0 + SZ1) / 2;
    function stepped(x0, dir, base, rows, d, rise, mat){
      var shp = new T.Shape(), x = x0, y = base;
      shp.moveTo(x0, 0); shp.lineTo(x0, base);
      for(var r = 0; r < rows; r++){
        if(r > 0){ y += rise; shp.lineTo(x, y); }
        x += dir * d; shp.lineTo(x, y);
      }
      shp.lineTo(x, 0); shp.lineTo(x0, 0);
      var geo = new T.ExtrudeGeometry(shp, {depth:SLEN, bevelEnabled:false});
      var m = new T.Mesh(geo, mat); m.position.z = SZ1; return add(m);
    }
    var standMat = lam("#1B222B", {side:T.DoubleSide});
    var L = {x0:-13.6, dir:-1, base:2.4, rows:22, d:.92, rise:.56};
    var R = {x0:20.4, dir:1, base:8.8, rows:12, d:.92, rise:.56};
    stepped(L.x0, L.dir, L.base, L.rows, L.d, L.rise, standMat);

    /* main grandstand roof, cantilevered from a back wall, with light strips under the front edge */
    var backX = L.x0 + L.dir * L.rows * L.d, roofY = L.base + L.rows * L.rise + 6.2;
    box(.7, roofY, SLEN, standMat, backX - .35, roofY / 2, SZM);
    var roofW = (L.x0 + .8) - (backX - .8);
    var roof = box(roofW, .5, SLEN, lam("#141A21"), (L.x0 + backX) / 2, roofY, SZM);
    roof.rotation.z = .04;
    var stripMat = flat("#FFF1D8");
    box(.16, .1, SLEN, stripMat, L.x0 - 1.1, roofY - .52, SZM);
    box(.16, .1, SLEN, stripMat, L.x0 - 9, roofY - .1, SZM);
    for(var cz = SZ0 - 4; cz > SZ1; cz -= 18){                    /* roof trusses */
      var tr = box(.18, .9, .18, lam("#222A33"), (backX + L.x0) / 2 - 1, roofY - .6, cz);
      tr.scale.x = (L.x0 - backX) / .18 * .9;
    }

    /* pit building with lit garages, glass hospitality floor, and a fan terrace on the roof */
    var bldgMat = lam("#161C23");
    var faceX = 19.2;
    box(15, R.base, SLEN, bldgMat, faceX + 7.5, R.base / 2, SZM);
    stepped(R.x0, R.dir, R.base, R.rows, R.d, R.rise, standMat);
    var winTex = tex(1024, 64, function(g, w, h){
      g.fillStyle = "#0B1119"; g.fillRect(0, 0, w, h);
      for(var x = 0; x < w; x += 16){
        var r = Math.random();
        g.fillStyle = r < .38 ? "rgba(236,204,150," + (.25 + Math.random() * .4) + ")" : r < .55 ? "rgba(150,190,230," + (.18 + Math.random() * .3) + ")" : "rgba(40,55,70,.4)";
        g.fillRect(x + 2, 8, 12, h - 16);
      }
    }, SLEN / 60, 1);
    wallPlane(SLEN, 2.6, flat("#ffffff", {map:winTex}), faceX - .01, 6, SZM, -1);
    var garageIn = [flat("#3B3226"), flat("#2B3440"), flat("#3A2A2E")];
    var garageLamp = flat("#FFF0D2");
    var spillMat = flat("#FFD9A0", {map:soft, transparent:true, opacity:.10, blending:T.AdditiveBlending, depthWrite:false});
    decal(spillMat, 5);
    var gIdx = 0;
    for(var gz = SZ0 - 5; gz > SZ1 + 4; gz -= 7.6){
      wallPlane(5.4, 3.8, garageIn[gIdx++ % 3], faceX - .02, 1.9, gz, -1);
      wallPlane(5, .14, garageLamp, faceX - .03, 3.6, gz, -1);
      flatOnGround(7, 7, spillMat, faceX - 3.2, gz, .02);
    }

    /* far end: a bridge over the straight with an LED band */
    var bridgeZ = -128;
    box(110, 3, 3, lam("#151B22"), 0, 10, bridgeZ);
    var ledMat = flat("#9E0E48");
    wallPlane(110, 1.2, ledMat, 0, 10, bridgeZ + 1.52, 0);
    [-32, -11.5, 11.5, 32].forEach(function(x){ box(1.4, 8.5, 1.4, lam("#1A2029"), x, 4.25, bridgeZ); });

    /* floodlight towers */
    var poleMat = std("#262E38", .6, .5);
    [[-42, -78], [-42, -140], [42, -78], [42, -140], [-30, -200], [30, -200]].forEach(function(p){
      var h = 25;
      var pole = new T.Mesh(new T.CylinderGeometry(.3, .45, h, 8), poleMat); pole.position.set(p[0], h / 2, p[1]); add(pole);
      var head = new T.Group(); head.position.set(p[0], h + 1.2, p[1]); head.lookAt(0, 0, p[1] + 20); add(head);
      box(5.2, 3, .6, lam("#1D242D"), 0, 0, 0, head);
      var face = new T.Mesh(new T.PlaneGeometry(4.8, 2.6), flat("#FFF6E6")); face.position.z = .31; head.add(face);
      var gl = glowSprite("#FFF1DC", 22, .42); gl.position.set(p[0], h + 1.2, p[1]); add(gl);
    });

    /* ---- the crowd: thousands of tiny instanced people ---- */
    var people = [];
    function seat(S, zA, zB, occ){
      for(var r = 0; r < S.rows; r++){
        var seatY = S.base + r * S.rise, xc = S.x0 + S.dir * (r + .5) * S.d;
        for(var z = zA; z > zB; z -= .6){
          if(Math.random() > occ) continue;
          people.push({x:xc + (Math.random() - .5) * .14, y:seatY, z:z + (Math.random() - .5) * .16, up:Math.random() < .07});
        }
      }
    }
    seat(L, SZ0 - 1, SZ1 + 1, small ? .62 : .84);
    seat(R, SZ0 - 1, SZ1 + 1, small ? .5 : .72);
    var SHIRTS = ["#9E0E48","#F2A900","#E8EDF2","#23344F","#1F6F46","#C43A3A","#3E7CB1","#6B7079","#D9D2C3","#12161C","#7A2E8C","#E07B2E","#9E0E48","#F2A900","#1B1F26","#B8C2CC"];
    var SKIN = ["#F1C8A5","#D9A47C","#B77B55","#8A5A3C","#5E3B28","#E8B896","#C68E62"];
    var bodyGeo = new T.BoxGeometry(.44, .6, .3), headGeo = new T.SphereGeometry(.13, 7, 5);
    var crowdMat = new T.MeshLambertMaterial({color:C("#9A9A9A")});
    var bodies = new T.InstancedMesh(bodyGeo, crowdMat, people.length);
    var heads = new T.InstancedMesh(headGeo, crowdMat, people.length);
    people.forEach(function(p, i){
      var sy = p.up ? 1.55 : 1, s = .9 + Math.random() * .2;
      dummy.position.set(p.x, p.y + .3 * sy * s + .04, p.z); dummy.scale.set(s, sy * s, s); dummy.rotation.set(0, (Math.random() - .5) * .5, 0);
      dummy.updateMatrix(); bodies.setMatrixAt(i, dummy.matrix);
      dummy.position.y = p.y + .6 * sy * s + .17; dummy.scale.set(s, s, s);
      dummy.updateMatrix(); heads.setMatrixAt(i, dummy.matrix);
      bodies.setColorAt(i, C(SHIRTS[Math.random() * SHIRTS.length | 0]));
      heads.setColorAt(i, C(SKIN[Math.random() * SKIN.length | 0]));
    });
    add(bodies); add(heads);

    /* ---- start light gantry: legs on the walls, five panels of two lamps ---- */
    var gMat = new T.MeshPhongMaterial({color:C("#14181E"), specular:C("#1C2026"), shininess:30});
    var gDark = new T.MeshPhongMaterial({color:C("#0B0E12"), specular:C("#15181C"), shininess:20});
    [LW, PW].forEach(function(x){ box(.6, 8.4, .6, gMat, x, 4.2 + 1.1, GZ).castShadow = true; });
    box(PW - LW + .6, 1, 1, gMat, (LW + PW) / 2, 9.9, GZ).castShadow = true;
    box(7.6, 2.6, .5, gDark, 0, 8.1, GZ).castShadow = true;
    var LAMP_OFF = C("#2A0808"), LAMP_ON = C("#FF2B2B"), lamps = [];
    var lampGeo = new T.CircleGeometry(.37, 24), hoodGeo = new T.BoxGeometry(.86, .05, .3);
    for(var k = 0; k < 5; k++){
      var px = (k - 2) * 1.45;
      box(1.18, 2.35, .42, gMat, px, 8.1, GZ + .3);
      var lm = new T.MeshBasicMaterial({color:LAMP_OFF.clone()});
      [8.62, 7.56].forEach(function(ly){
        var disc = new T.Mesh(lampGeo, lm); disc.position.set(px, ly, GZ + .52); add(disc);
        var hood = new T.Mesh(hoodGeo, gDark); hood.position.set(px, ly + .44, GZ + .62); add(hood);
      });
      var glow = glowSprite("#FF2B2B", 2.5, .7); glow.position.set(px, 8.1, GZ + 1); glow.visible = false; add(glow);
      lamps.push({mat:lm, glow:glow});
    }

    /* ---- the cars ---- */
    var M = {
      body:new T.MeshPhongMaterial({color:C("#9E0E48"), specular:C("#4A3A42"), shininess:38}),
      acc:new T.MeshPhongMaterial({color:C("#F2A900"), specular:C("#3A3530"), shininess:30}),
      carbon:new T.MeshPhongMaterial({color:C("#14171B"), specular:C("#2A2E35"), shininess:48}),
      tyre:std("#17191C", .92),
      rim:std("#3A4049", .35, .8),
      light:flat("#FF2A2A"),
      hit:new T.MeshBasicMaterial({visible:false})
    };
    /* a box whose front (-z) end is resized; the bottom stays at y = 0 so parts sit where they are placed */
    function taper(w0, h0, w1, h1, len, drop){
      var g = new T.BoxGeometry(w0, h0, len), p = g.attributes.position;
      for(var i = 0; i < p.count; i++){
        var front = p.getZ(i) < 0, top = p.getY(i) > 0;
        var w = front ? w1 : w0, h = front ? h1 : h0;
        p.setXYZ(i, p.getX(i) * w / w0, (top ? h : 0) - (front ? drop || 0 : 0), p.getZ(i));
      }
      g.computeVertexNormals();
      return g;
    }
    function part(geo, mat, x, y, z, parent, noShadow){
      var m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = !noShadow; parent.add(m); return m;
    }
    function B(w, h, d){ return new T.BoxGeometry(w, h, d); }
    var tyreGeoF = new T.CylinderGeometry(.35, .35, .31, 22), tyreGeoR = new T.CylinderGeometry(.37, .37, .42, 22);
    var rimGeoF = new T.CylinderGeometry(.23, .23, .32, 14), rimGeoR = new T.CylinderGeometry(.24, .24, .43, 14);
    var bandGeoF = new T.TorusGeometry(.29, .016, 4, 28), bandGeoR = new T.TorusGeometry(.305, .018, 4, 28);

    function makeCar(body, acc){
      var car = new T.Group();
      part(B(1.55, .05, 3.9), M.carbon, 0, .08, .15, car);                          /* floor */
      part(taper(.78, .5, .52, .4, 1.9), body, 0, .2, -.85, car);                 /* survival cell */
      part(taper(.5, .34, .2, .16, 1.35, .1), body, 0, .22, -2.45, car);          /* nose */
      [-1, 1].forEach(function(s){
        part(taper(.34, .24, .5, .5, 1.8), body, s * .6, .12, .15, car);          /* sidepods */
        part(B(.12, .07, .04), body, s * .46, .8, -1.02, car);                     /* mirrors */
        part(B(.03, .14, .03), M.carbon, s * .44, .7, -1.0, car);
        part(B(.035, .62, .66), body, s * .53, .76, 2.2, car);                     /* rear wing endplates */
        part(B(.03, .26, .62), body, s * .975, .16, -2.95, car);                   /* front wing endplates */
      });
      part(taper(.3, .32, .66, .7, 2.1), body, 0, .25, .95, car);                 /* engine cover */
      part(B(.3, .26, .42), body, 0, .92, .02, car);                               /* airbox */
      part(taper(.03, .06, .03, .3, 1.05), acc, 0, .74, .72, car);                /* shark fin */
      part(B(.42, .08, .72), M.carbon, 0, .69, -.62, car);                           /* cockpit rim */
      part(new T.SphereGeometry(.14, 16, 12), acc, 0, .8, -.5, car);              /* helmet */
      var halo = part(new T.TorusGeometry(.3, .028, 6, 22, Math.PI), M.carbon, 0, .93, -.55, car);
      halo.rotation.x = -Math.PI / 2;
      part(B(.05, .24, .05), M.carbon, 0, .8, -.85, car);
      part(B(1.06, .045, .34), M.carbon, 0, .9, 2.18, car);                          /* rear wing */
      part(B(1.06, .04, .2), acc, 0, 1.02, 2.36, car).rotation.x = .35;
      part(B(.92, .03, .18), M.carbon, 0, .46, 2.12, car);                           /* beam wing */
      part(B(.05, .42, .08), M.carbon, 0, .67, 2.05, car);
      part(B(1.12, .16, .35), M.carbon, 0, .16, 2.1, car);                           /* diffuser */
      part(B(.16, .07, .03), M.light, 0, .33, 2.29, car, true);                      /* rain light */
      part(B(1.95, .035, .55), M.carbon, 0, .1, -3.0, car);                          /* front wing */
      part(B(1.8, .03, .28), acc, 0, .17, -2.86, car).rotation.x = .3;

      var wheels = [];
      [[-1.78, .35, .83, tyreGeoF, rimGeoF, bandGeoF, .155], [1.55, .37, .8, tyreGeoR, rimGeoR, bandGeoR, .21]].forEach(function(w){
        [-1, 1].forEach(function(s){
          var wg = new T.Group(); wg.position.set(s * w[2], w[1], w[0]); car.add(wg);
          var t = part(w[3], M.tyre, 0, 0, 0, wg); t.rotation.z = Math.PI / 2;
          var r = part(w[4], M.rim, 0, 0, 0, wg, true); r.rotation.z = Math.PI / 2;
          var band = part(w[5], acc, s * (w[6] + .003), 0, 0, wg, true); band.rotation.y = Math.PI / 2;
          part(B(w[6] * 2 + .03, .3, .05), M.carbon, 0, 0, 0, wg, true);            /* spoke, so the spin reads */
          var arm = w[2] - .3;                                                          /* wishbones, on the chassis so they do not spin */
          part(B(arm, .03, .05), M.carbon, s * (.15 + arm / 2), w[1] + .06, w[0], car);
          part(B(arm, .03, .05), M.carbon, s * (.15 + arm / 2), w[1] - .1, w[0], car);
          wheels.push(wg);
        });
      });
      return {group:car, wheels:wheels};
    }

    var shadowMat = decal(flat("#000000", {map:soft, transparent:true, opacity:.72, depthWrite:false}), 6);
    var cars = SLOTS.map(function(s, i){
      var paint = CARS[i] || {};
      var c = makeCar(new T.MeshPhongMaterial({color:C(paint.color || "#9E0E48"), specular:C("#4A3A42"), shininess:38}),
                      new T.MeshPhongMaterial({color:C(paint.acc || "#F2A900"), specular:C("#3A3530"), shininess:30}));
      c.group.scale.setScalar(1.12);
      c.group.position.set(s.x, 0, s.z);
      flatOnGround(2.4, 6.6, shadowMat, 0, -.3, .01, c.group);
      c.glowMat = decal(flat(paint.color || "#D6215F", {map:soft, transparent:true, opacity:0, blending:T.AdditiveBlending, depthWrite:false}), 7);
      flatOnGround(3.6, 7.8, c.glowMat, 0, -.3, .02, c.group);
      c.hit = new T.Mesh(B(2.4, 1.6, 6.2), M.hit); c.hit.position.set(0, .8, -.4); c.hit.userData.i = i;
      c.group.add(c.hit);
      c.slot = s; c.z = s.z;
      add(c.group);
      return c;
    });

    /* ---- sizing: keep the horizontal field of view steady so narrow screens still see the whole grid ---- */
    var W = 0, H = 0;
    function resize(){
      W = sceneHost.clientWidth; H = sceneHost.clientHeight;
      if(!W || !H) return;
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      var hf = Math.tan(BASE_VFOV * Math.PI / 360) * 16 / 9;
      camera.fov = Math.min(64, Math.atan(hf / camera.aspect) * 360 / Math.PI);
      camera.updateProjectionMatrix();
      kick();
    }

    /* ---- grid numbers follow their cars ---- */
    var v3 = new T.Vector3(), tagSize = [];
    var NS = "http://www.w3.org/2000/svg", leadSvg = document.getElementById("gridLeaders");
    cars.forEach(function(c, i){
      var g = document.createElementNS(NS, "g"); g.style.setProperty("--c", CARS[i] ? CARS[i].color : "#D6215F");
      if(tagBtns[i] && CARS[i]) tagBtns[i].style.setProperty("--c", CARS[i].color);
      var path = document.createElementNS(NS, "path"), dot = document.createElementNS(NS, "circle"); dot.setAttribute("r", "2.6");
      g.appendChild(path); g.appendChild(dot); leadSvg.appendChild(g);
      leadPaths[i] = {g:g, path:path, dot:dot};
    });
    /* each card's inner edge, then straight across and down at 45 degrees to the outer edge of its grid number */
    function placeLeaders(){
      var sr = sceneHost.getBoundingClientRect(), ox = sr.left + sceneHost.clientLeft, oy = sr.top + sceneHost.clientTop;
      leadSvg.setAttribute("viewBox", "0 0 " + W + " " + H);
      cars.forEach(function(c, i){
        var L = leadPaths[i], card = CARS[i] && CARS[i].btn;
        if(!L || !card || !card.offsetParent){ if(L) L.g.style.display = "none"; return; }
        L.g.style.display = "";
        var r = card.getBoundingClientRect(), left = c.slot.x < 0, dir = left ? 1 : -1;
        var sx = (left ? r.right : r.left) - ox, sy = r.top + r.height / 2 - oy;
        var t = tagBtns[i], tw = t.offsetWidth || 24;
        var ex = tagPos[i].x - (left ? tw + 3 : -tw - 3), ey = tagPos[i].y;
        var nm = sy < ey ? "below" : "above";
        if(t.getAttribute("data-nm") !== nm) t.setAttribute("data-nm", nm);
        var dx = Math.abs(ex - sx), dy = Math.abs(ey - sy);
        var run = Math.min(Math.max(18, dx - dy), dx);
        var mx = sx + dir * run;
        L.path.setAttribute("d", "M" + sx.toFixed(1) + " " + sy.toFixed(1) + "H" + mx.toFixed(1) + "L" + ex.toFixed(1) + " " + ey.toFixed(1));
        L.dot.setAttribute("cx", ex.toFixed(1)); L.dot.setAttribute("cy", ey.toFixed(1));
      });
    }
    var tagPos = [];
    function placeTags(){
      cars.forEach(function(c, i){
        var p = c.group.position, side = c.slot.x < 0 ? -1 : 1;
        v3.set(p.x + side * 1.45, .45, p.z + .4).project(camera);
        var x = (v3.x * .5 + .5) * W, y = (-v3.y * .5 + .5) * H;
        var dist = camera.position.distanceTo(p);
        var fs = Math.round(Math.max(11, Math.min(18, 330 / dist * Math.min(1, Math.max(.72, W / 1000)))));
        if(tagSize[i] !== fs){ tagBtns[i].style.fontSize = fs + "px"; tagSize[i] = fs; }
        tagBtns[i].style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) translate(" + (side < 0 ? "-100%" : "0") + ",-50%)";
        tagPos[i] = {x:x, y:y};
      });
      placeLeaders();
    }

    /* ---- render on demand ---- */
    var raf = 0, dirty = true, visible = true, last = performance.now();
    var par = {x:0, y:0, tx:0, ty:0};
    function kick(){ dirty = true; if(!raf && visible) raf = requestAnimationFrame(loop); }
    function loop(now){
      raf = 0;
      var dt = Math.min(.05, (now - last) / 1000); last = now;
      var busy = false;
      if(flying) busy = stepLaunch(now) || busy;
      var ease = 1 - Math.pow(.004, dt);
      par.x += (par.tx - par.x) * ease; par.y += (par.ty - par.y) * ease;
      if(Math.abs(par.tx - par.x) > .002 || Math.abs(par.ty - par.y) > .002) busy = true;
      if(dirty || busy){
        camera.position.set(CAM.x + par.x, CAM.y + par.y, CAM.z);
        camera.lookAt(LOOK);
        renderer.render(scene, camera);
        placeTags();
        dirty = false;
      }
      if(busy && visible) raf = requestAnimationFrame(loop);
    }

    /* ---- lights out: the grid launches away and comes back round from behind ---- */
    var flying = false, flyT0 = 0;
    var ACC = 110, OUT = 1.6, WAIT = .35, IN = 1.7, GAP = .13, BACK_Z = 30;
    function launch(){
      if(flying) return;
      flying = true; flyT0 = performance.now(); last = flyT0;
      sceneHost.classList.add("flying");
      kick();
    }
    function stepLaunch(now){
      var t = (now - flyT0) / 1000, busy = false;
      cars.forEach(function(c, i){
        var tt = t - i * GAP, s = c.slot, z;
        if(tt < 0){ z = s.z; busy = true; }
        else if(tt < OUT){ z = s.z - .5 * ACC * tt * tt; busy = true; }
        else if(tt < OUT + WAIT){ z = Z1; busy = true; }
        else if(tt < OUT + WAIT + IN){ var k = (tt - OUT - WAIT) / IN; z = BACK_Z + (s.z - BACK_Z) * (1 - Math.pow(1 - k, 3)); busy = true; }
        else z = s.z;
        var moved = z - c.z;
        if(Math.abs(moved) < 60) c.wheels.forEach(function(w){ w.rotation.x += moved / .36; });
        c.z = z; c.group.position.z = z; c.group.visible = z > Z1 + 1;
      });
      renderer.shadowMap.needsUpdate = true;
      if(!busy){ flying = false; sceneHost.classList.remove("flying"); }
      return busy;
    }

    /* ---- pointer: hover and click on the cars themselves, plus a little parallax ---- */
    var ray = new T.Raycaster(), ndc = new T.Vector2(), hits = cars.map(function(c){ return c.hit; }), hover = -1;
    function pick(ev){
      var r = canvas.getBoundingClientRect();
      ndc.set((ev.clientX - r.left) / r.width * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      var h = ray.intersectObjects(hits, false);
      return h.length ? h[0].object.userData.i : -1;
    }
    function setHover(i){
      if(i === hover) return;
      if(hover >= 0) lit(hover, false);
      hover = i;
      if(i >= 0) lit(i, true);
      sceneHost.classList.toggle("hot", i >= 0);
    }
    canvas.addEventListener("pointermove", function(ev){
      if(flying) return;
      if(ev.pointerType === "mouse"){
        setHover(pick(ev));
        if(!reduced){
          var r = canvas.getBoundingClientRect();
          par.tx = ((ev.clientX - r.left) / r.width - .5) * 2.6;
          par.ty = -((ev.clientY - r.top) / r.height - .5) * 1.1;
          kick();
        }
      }
    });
    canvas.addEventListener("pointerleave", function(){ setHover(-1); par.tx = 0; par.ty = 0; kick(); });
    canvas.addEventListener("click", function(ev){ if(flying) return; var i = pick(ev); if(i >= 0) openPit(i, tagBtns[i]); });

    /* ---- only draw while the grid is on screen ---- */
    if("IntersectionObserver" in window){
      new IntersectionObserver(function(es){ visible = es[0].isIntersecting; if(visible) kick(); }, {rootMargin:"120px"}).observe(sceneHost);
    }
    if("ResizeObserver" in window) new ResizeObserver(resize).observe(sceneHost);
    else window.addEventListener("resize", resize);

    var livery = [boardMat, ledMat];
    resize();
    renderer.shadowMap.needsUpdate = true;
    sceneHost.classList.add("ready");

    return {
      lamp:function(k, on){
        var L = lamps[k]; if(!L) return;
        L.mat.color.copy(on ? LAMP_ON : LAMP_OFF); L.glow.visible = on; L.on = on;
        lampLight.intensity = lamps.filter(function(l){ return l.on; }).length * .55;
        kick();
      },
      launch:launch,
      isFlying:function(){ return flying; },
      highlight:function(i, on){ if(!cars[i]) return; cars[i].glowMat.opacity = on ? .85 : 0; kick(); },
      paint:function(a, b, h){
        livery.forEach(function(m){ m.color.copy(C(a)); });
        runoffMat.color.copy(C(a));
        kick();
      },
      redraw:kick
    };
  }

  function noGrid3D(){
    document.getElementById("grid").classList.add("no3d");
    document.getElementById("gridHint").innerHTML = "<span>Click a project card to open its pit board</span>";
  }

  /* ============ telemetry: distance error from the radar test's CSVs, before and after the firmware fix ============ */
  var TELE = {"before":{"5":[0.51,0.51,0.51,0.51,0.51,0.51,0.53,0.51,0.51,0.51,0.51,0.51,0.51,0.53,0.53,0.53,0.51,0.51,0.51,0.51],"10":[-0.56,-0.58,-0.56,-0.58,-0.58,-0.56,-0.58,-0.58,-0.58,-0.56,-0.56,-0.58,-0.56,-0.56,-0.56,-0.56,-0.56,-0.56,-0.58,-0.56],"15":[-0.18,-0.18,-0.18,-0.18,-0.18,-0.18,-0.18,-0.18,-0.18,-0.18,-0.18,-0.18,-0.18,-0.16,-0.18,-0.18,-0.18,-0.18,-0.18,-0.18],"20":[-0.89,-0.89,-0.89,-0.89,-0.89,-0.89,-0.89,-0.91,-0.89,-0.89,-0.89,-0.89,-0.89,-0.89,-0.89,-0.89,-0.89,-0.89,-0.89,-0.89],"25":[-1.73,-1.74,-0.55,-0.55,-0.84,-0.55,-0.54,-0.55,-0.55,-0.55,-0.55,-1.74,-1.74,-1.74,-1.74,-1.74,-1.73,-1.73,-1.73,-1.73],"30":[-0.56,-0.05,-0.05,-0.56,-0.56,-0.56,-0.56,-0.57,-0.05,-0.57,-0.56,-0.05,-0.05,-0.05,-0.56,-0.56,-0.57,-0.56,-0.56,-0.57],"35":[-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.27,-0.29],"40":[-1.58,-1.6,-2.06,-2.04,-2.06,-2.04,-2.06,-2.06,-2.06,-2.04,-2.06,-2.04,-2.04,-2.04,-2.04,-2.06,-1.6,-1.6,-1.6,-1.6]},"after":{"5":[0.88,-0.08,0.88,-0.08,-0.08,-0.08,0.88,0.88,-0.08,0.88,-0.08,0.9,0.88,0.88,0.88,0.88,-0.08,0.88,0.88,0.88],"10":[-0.48,-0.48,-0.5,-0.48,-0.48,-0.48,-0.48,-0.5,-0.48,-0.48,-0.5,-0.48,-0.48,-0.48,-0.48,-0.48,-0.48,-0.5,-0.5,-0.48],"15":[-0.39,-0.73,-0.73,-0.73,-0.37,-0.73,-0.73,-0.73,-0.73,-0.73,-0.73,-0.73,-0.71,-0.73,-0.73,-0.73,-0.71,-0.73,-0.73,-0.73],"20":[-1.05,-1.05,-1.03,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05,-1.05],"25":[-0.63,-0.65,-0.63,-0.63,-0.63,-0.63,-0.63,-0.63,-0.63,-0.63,-0.63,-0.63,-0.65,-0.63,-0.65,-0.63,-0.63,-0.65,-0.63,-0.65],"30":[-0.6,-0.59,-0.6,-0.57,-0.6,-0.6,-0.62,-0.6,-0.6,-0.59,-0.6,-0.59,-0.6,-0.57,-0.6,-0.59,-0.6,-0.59,-0.59,-0.6],"35":[-0.51,-0.51,-0.51,-0.51,-0.51,-0.53,-0.53,-0.51,-0.51,-0.51,-0.53,-0.51,-0.51,-0.53,-0.51,-0.53,-1.03,-0.51,-0.51,-0.53],"40":[-0.56,-0.09,-0.07,-0.09,-0.09,-0.07,-0.07,-0.07,-0.07,-0.07,-0.09,-0.07,-0.09,-0.09,-0.09,-0.07,-0.07,-0.07,-0.09,-0.07]}};
  function renderTele(scope){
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

  /* ============ pit board ============ */
  var pit = document.getElementById("pit"), lastFocus = null, current = 0;
  var $ = function(id){ return document.getElementById(id); };
  function fillPit(i){
    var c = CARS[i]; current = i;
    $("pitLbl").textContent = "Pit board · Car " + (i+1) + " of " + CARS.length;
    $("pitPos").textContent = "P" + (i+1);
    $("pitTitle").textContent = c.name;
    $("pitYr").textContent = c.yr;
    $("pitTags").innerHTML = c.tags.map(function(t){ return "<span>" + t + "</span>"; }).join("");
    $("pitWhat").textContent = c.what;
    pit.style.setProperty("--car-rgb", c.rgb || "214,33,95");
    $("pitDetail").innerHTML = c.detail.innerHTML;
    pit.querySelector(".pit-body").scrollTop = 0;
    renderTele($("pitDetail"));
    if(!pit.hidden) pitHash(i, false);
    pitVideo();
    var repo = $("pitRepo");
    repo.href = c.repo || PROFILE;
    repo.textContent = c.repoLabel || (c.repo ? "View repo" : "GitHub profile");
    $("pitPrev").disabled = i === 0; $("pitNext").disabled = i === CARS.length - 1;
    $("pitPrev").style.opacity = i === 0 ? .35 : 1; $("pitNext").style.opacity = i === CARS.length - 1 ? .35 : 1;
  }
  function pitVideo(){
    var v = pit.querySelector("#pitDetail video");
    if(!v) return;
    v.muted = true; v.poster = v.getAttribute("data-poster"); v.preload = "auto";
    if(reduced){ v.controls = true; v.removeAttribute("autoplay"); return; }
    v.autoplay = true;
    var go = v.play(); if(go && go.catch) go.catch(function(){ v.controls = true; });
  }
  /* every pit board has its own address (#radar-test, ...), so a project can be linked from a resume or an application */
  var pitPushed = false;
  function pitHash(i, push){
    var sl = CARS[i].slug; if(!sl) return;
    try{
      if(push){ history.pushState({pit:1}, "", "#" + sl); pitPushed = true; }
      else history.replaceState(history.state, "", "#" + sl);
    }catch(e){}
  }
  function openPit(i, from, fromRoute){
    lastFocus = from || document.activeElement;
    if(window.__visitOpened) window.__visitOpened(CARS[i].name);
    fillPit(i);
    if(!fromRoute) pitHash(i, true);
    root.classList.add("pit-open");
    pit.hidden = false;
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ pit.classList.add("open"); }); });
    document.body.style.overflow = "hidden";
    setTimeout(function(){ $("pitClose").focus(); }, 60);
  }
  function closePit(fromRoute){
    if(pit.hidden) return;
    pit.classList.remove("open"); root.classList.remove("pit-open");
    if(fromRoute !== true){
      if(pitPushed){ pitPushed = false; history.back(); }
      else { try{ history.replaceState(null, "", location.pathname + location.search); }catch(e){} }
    }
    var v = pit.querySelector("#pitDetail video"); if(v) v.pause();
    document.body.style.overflow = "";
    setTimeout(function(){ pit.hidden = true; if(lastFocus) lastFocus.focus(); }, reduced ? 0 : 380);
  }
  $("pitClose").addEventListener("click", closePit);
  pit.querySelector("[data-close]").addEventListener("click", closePit);
  /* links between related projects (the radar and its test report) flip the open pit board */
  $("pitDetail").addEventListener("click", function(e){
    var a = e.target.closest && e.target.closest("a.pit-jump");
    if(!a) return;
    e.preventDefault();
    var k = +a.getAttribute("data-pit");
    if(CARS[k]){ fillPit(k); if(window.__visitOpened) window.__visitOpened(CARS[k].name); }
  });
  $("pitPrev").addEventListener("click", function(){ if(current > 0) fillPit(current - 1); });
  $("pitNext").addEventListener("click", function(){ if(current < CARS.length - 1) fillPit(current + 1); });
  $("pitLink").addEventListener("click", function(){
    var b = this, url = location.origin + location.pathname + "#" + CARS[current].slug;
    function done(t){ b.textContent = t; setTimeout(function(){ b.textContent = "Copy link"; }, 1600); }
    try{ navigator.clipboard.writeText(url).then(function(){ done("Copied"); }, function(){ done("Link is in the address bar"); }); }
    catch(e){ done("Link is in the address bar"); }
  });
  /* the address decides which board is open: on load, and when Back or Forward is pressed */
  function pitRoute(){
    var h = location.hash.slice(1), k = -1;
    CARS.forEach(function(c, i){ if(h && c.slug === h) k = i; });
    if(k >= 0){
      if(pit.hidden){ var g = $("grid"); if(g) g.scrollIntoView(); openPit(k, CARS[k].btn, true); }
      else if(current !== k) fillPit(k);
    } else if(!pit.hidden && pit.classList.contains("open")){ pitPushed = false; closePit(true); }
  }
  window.addEventListener("popstate", pitRoute);
  pitRoute();
  document.addEventListener("keydown", function(e){
    if(pit.hidden || !document.getElementById("lb").hidden) return;
    if(e.key === "Escape") closePit();
    if(e.key === "ArrowRight" && current < CARS.length - 1) fillPit(current + 1);
    if(e.key === "ArrowLeft" && current > 0) fillPit(current - 1);
    if(e.key === "Tab"){ /* keep focus inside the panel */
      var f = pit.querySelectorAll("button:not([disabled]),a[href]");
      if(!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if(e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
    }
  });

  /* ============ start lights ============ */
  var LAMPS = 5;
  var lightsTxt = $("lightsTxt"), lightTimers = [], running = false;
  function setLamp(k, on){ if(grid3d) grid3d.lamp(k, on); }
  function clearLights(){ lightTimers.forEach(clearTimeout); lightTimers = []; for(var k = 0; k < LAMPS; k++) setLamp(k, false); }
  function startLights(){
    clearLights(); running = true;
    lightsTxt.classList.remove("go"); lightsTxt.textContent = "Grid forming";
    for(var k = 0; k < LAMPS; k++){
      (function(k){
        lightTimers.push(setTimeout(function(){ setLamp(k, true); lightsTxt.textContent = "Light " + (k+1) + " of 5"; }, 450 + k * 700));
      })(k);
    }
    var hold = 450 + 4 * 700 + 700 + Math.random() * 900;
    lightTimers.push(setTimeout(function(){
      for(var k = 0; k < LAMPS; k++) setLamp(k, false);
      lightsTxt.textContent = "Lights out"; lightsTxt.classList.add("go");
      launchCars();
      running = false;
    }, hold));
  }

  /* cars launch up the straight, then come back round and settle on the grid */
  function launchCars(){ if(reduced || !grid3d) return; grid3d.launch(); }

  $("relight").addEventListener("click", function(){ if(!running) startLights(); });

  /* scrolling away from the grid sends the cars off too; re-arms once the grid is back in view */
  var gridArmed = false;
  function checkGridExit(){
    if(reduced || !sceneHost || !grid3d) return;
    var tr = sceneHost.getBoundingClientRect(), vh = window.innerHeight;
    /* armed while the grid sits across the middle of the screen */
    if(tr.top < vh * 0.6 && tr.bottom > vh * 0.4){ gridArmed = true; return; }
    /* leaving in either direction, while the cars are still in view */
    if(gridArmed && !running){ gridArmed = false; launchCars(); }
  }
  function armLights(){
    if(!grid3d) return;
    if(!("IntersectionObserver" in window)){ setTimeout(startLights, 800); return; }
    var lio = new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ startLights(); lio.disconnect(); } });
    }, {threshold:.5, rootMargin:"0px 0px -15% 0px"});
    lio.observe(sceneHost);
  }

  /* ============ livery ============ */
  var paints = Array.prototype.slice.call(document.querySelectorAll(".paint"));
  var paintCache = {};
  function refreshPaint(){
    var cs = getComputedStyle(root);
    paintCache.a = cs.getPropertyValue("--maroon").trim() || "#9E0E48";
    paintCache.b = cs.getPropertyValue("--amber").trim() || "#F2A900";
    paintCache.c = cs.getPropertyValue("--coolant").trim() || "#33C3D6";
    paintCache.h = cs.getPropertyValue("--maroon-hot").trim() || "#D6215F";
    if(grid3d) grid3d.paint(paintCache.a, paintCache.b, paintCache.h);
  }
  function setLivery(name, save){
    if(name === "mac") root.removeAttribute("data-livery"); else root.setAttribute("data-livery", name);
    paints.forEach(function(b){ b.setAttribute("aria-pressed", String(b.getAttribute("data-livery") === name)); });
    if(save){ try{ localStorage.setItem("livery", name); }catch(e){} }
    refreshPaint();
  }
  paints.forEach(function(b){ b.addEventListener("click", function(){ setLivery(b.getAttribute("data-livery"), true); }); });
  refreshPaint();
  try{ var saved = localStorage.getItem("livery"); if(saved === "gulf" || saved === "night") setLivery(saved, false); }catch(e){}

  /* ============ bring in three.js only when the grid is about to scroll into view ============ */
  (function(){
    var asked = false;
    function loadThree(){
      if(asked) return; asked = true;
      var s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
      s.async = true;
      s.onload = function(){
        try{ grid3d = initGrid3D(); }catch(e){ grid3d = null; if(window.console) console.warn("Grid scene failed", e); }
        if(grid3d){ refreshPaint(); armLights(); applyGlow(); } else noGrid3D();
      };
      s.onerror = noGrid3D;
      document.head.appendChild(s);
    }
    var gridSec = document.getElementById("grid");
    var wide = window.matchMedia ? window.matchMedia("(min-width:1040px)") : {matches:true};
    function watch(){
      if(!("IntersectionObserver" in window) || !gridSec){ loadThree(); return; }
      var tio = new IntersectionObserver(function(es){
        if(es.some(function(e){ return e.isIntersecting; })){ tio.disconnect(); loadThree(); }
      }, {rootMargin:"700px 0px"});
      tio.observe(gridSec);
    }
    /* phones and tablets never show the 3D scene, so they never download three.js;
       if the window is widened later, it loads then */
    if(wide.matches) watch();
    else if(wide.addEventListener) wide.addEventListener("change", function h(e){ if(e.matches){ wide.removeEventListener("change", h); watch(); } });
  })();

  /* ============ book covers: fall back to a typeset cover if the image fails ============ */
  document.querySelectorAll(".cover img").forEach(function(img){
    function drop(){ img.remove(); }
    img.addEventListener("error", drop);
    img.addEventListener("load", function(){ if(img.naturalWidth < 20) drop(); });
    if(img.complete && img.naturalWidth === 0 && img.getAttribute("src")) drop();
  });

  /* ============ background glow that follows the cursor (mouse/trackpad only) ============ */
  if(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches){
    var gx = 0, gy = 0, gq = 0, glowEls = document.querySelectorAll(".bg-lit,.bg-wash");
    window.addEventListener("pointermove", function(e){
      if(e.pointerType !== "mouse") return;
      gx = e.clientX; gy = e.clientY;
      if(!gq) gq = requestAnimationFrame(function(){
        gq = 0;
        for(var gi = 0; gi < glowEls.length; gi++){ glowEls[gi].style.setProperty("--mx", gx + "px"); glowEls[gi].style.setProperty("--my", gy + "px"); }
        root.classList.add("glow-on");
      });
    }, {passive:true});
    document.addEventListener("pointerleave", function(){ root.classList.remove("glow-on"); });
    window.addEventListener("blur", function(){ root.classList.remove("glow-on"); });
  }

  /* ============ photo viewer: any photo link inside a gallery opens here ============ */
  (function(){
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
  })();

  /* ============ in-page links (nav, hero, map) scroll smoothly to their section; instant when motion is off ============ */
  document.addEventListener("click", function(e){
    if(e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if(!a || a.hasAttribute("data-resume") || a.hasAttribute("data-pit-open") || a.classList.contains("pit-jump")) return;
    var id = a.getAttribute("href");
    if(id.length < 2 || id === "#resume") return;
    var el = document.getElementById(id.slice(1));
    if(!el) return;
    e.preventDefault();
    el.scrollIntoView({behavior: reduced ? "auto" : "smooth", block: "start"});
    try{ history.pushState(null, "", id); }catch(err){}
  });

  /* ============ starting grid filter: matching projects light up and pulse, the rest dim ============ */
  (function(){
    var sec = $("grid"), chips = Array.prototype.slice.call(document.querySelectorAll(".gf"));
    if(!sec || !chips.length) return;
    chips.forEach(function(ch){                          /* counts come from the cards, so they never go stale */
      var k = ch.getAttribute("data-skill"), n = CARS.filter(function(c){ return !k || c.skills.indexOf(k) >= 0; }).length;
      ch.querySelector("i").textContent = n;
    });
    function set(k){
      chips.forEach(function(ch){ var on = ch.getAttribute("data-skill") === k; ch.classList.toggle("on", on); ch.setAttribute("aria-pressed", String(on)); });
      sec.classList.toggle("filtering", !!k);
      CARS.forEach(function(c, i){
        var m = !!k && c.skills.indexOf(k) >= 0;
        c.li.classList.toggle("match", m);
        gfMatch[i] = m;
        if(tagBtns[i]) tagBtns[i].classList.toggle("dim", !!k && !m);
        if(leadPaths[i]) leadPaths[i].g.classList.toggle("dim", !!k && !m);
      });
      applyGlow();
    }
    chips.forEach(function(ch){
      ch.addEventListener("click", function(){
        var k = ch.getAttribute("data-skill");
        if(k && ch.classList.contains("on")) k = "";          /* clicking the active chip clears it */
        set(k);
        if(k && window.__visitOpened) window.__visitOpened("Filter: " + ch.firstChild.nodeValue);
      });
    });
  })();

  /* ============ experience: hover previews the about line, Show more opens the rest ============ */
  (function(){
    var laps = Array.prototype.slice.call(document.querySelectorAll("#history .lap")), all = $("lapsAll");
    var fine = window.matchMedia ? window.matchMedia("(hover:hover) and (pointer:fine) and (min-width:900px)") : {matches:false};
    function setOpen(lap, on){
      lap.classList.toggle("open", on);
      var b = lap.querySelector(".lap-toggle");
      b.setAttribute("aria-expanded", String(on));
      b.firstChild.nodeValue = on ? "Show less" : "Show more";
    }
    function syncAll(){
      var every = laps.every(function(l){ return l.classList.contains("open"); });
      all.textContent = every ? "Collapse all" : "Expand all"; all.setAttribute("aria-pressed", String(every));
    }
    laps.forEach(function(lap){
      var t = 0;
      lap.querySelector(".lap-toggle").addEventListener("click", function(){ setOpen(lap, !lap.classList.contains("open")); syncAll(); });
      /* a short delay so sweeping the mouse down the list doesn't make every row jump */
      lap.addEventListener("mouseenter", function(){ if(!fine.matches) return; clearTimeout(t); t = setTimeout(function(){ lap.classList.add("peek"); }, 140); });
      lap.addEventListener("mouseleave", function(){ clearTimeout(t); t = setTimeout(function(){ lap.classList.remove("peek"); }, 120); });
    });
    all.addEventListener("click", function(){
      var open = !laps.every(function(l){ return l.classList.contains("open"); });
      laps.forEach(function(l){ setOpen(l, open); }); syncAll();
      if(window.__visitOpened) window.__visitOpened(open ? "Experience: expand all" : "Experience: collapse all");
    });
  })();

  /* the name in the nav goes back to the very top */
  document.querySelector("a.marque").addEventListener("click", function(e){ e.preventDefault(); window.scrollTo({top:0, behavior: reduced ? "auto" : "smooth"}); try{ history.pushState(null, "", location.pathname + location.search); }catch(err){} });

  /* ============ hero "Latest" link opens that project's pit board ============ */
  document.querySelectorAll("[data-pit-open]").forEach(function(a){
    a.addEventListener("click", function(e){ e.preventDefault(); openPit(+a.getAttribute("data-pit-open"), a); });
  });

  /* ============ setup sheet folders: one open at a time ============ */
  (function(){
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
          if(window.__visitOpened) window.__visitOpened("Folder: " + t.querySelector(".f-tab").textContent);
          var panel = $(t.getAttribute("aria-controls"));
          var r = panel.getBoundingClientRect();
          if(r.top > innerHeight * .75) panel.scrollIntoView({behavior: reduced ? "auto" : "smooth", block:"start"});
        }
      });
    });
    document.querySelectorAll(".f-close").forEach(function(b){
      b.addEventListener("click", function(){
        var panel = b.closest(".f-open"), tile = document.querySelector('.folder[aria-controls="' + panel.id + '"]');
        set(tile, false); tile.focus();
      });
    });
  })();

  /* ============ folder photo groups: one row each, the rest behind "+N more" (and back) ============ */
  (function(){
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
  })();

  /* ============ resume view: #resume opens it, Back or Escape closes it ============ */
  (function(){
    var cv = $("cvView"), back = $("cvBack"), fromPage = false, lastFocus = null;
    if(!cv) return;
    /* the tracker script loads after this one; anything sent before it exists waits in a queue it drains */
    function tell(type){ if(window.__visitEvent) window.__visitEvent(type); else (window.__visitQ = window.__visitQ || []).push(type); }
    function show(){
      if(!cv.hidden) return;
      lastFocus = document.activeElement;
      cv.hidden = false; root.classList.add("cv-open"); cv.scrollTop = 0; back.focus();
      tell("resume");
    }
    function hide(){
      if(cv.hidden) return;
      cv.hidden = true; root.classList.remove("cv-open");
      if(lastFocus && lastFocus.focus) lastFocus.focus();
    }
    function route(){ if(location.hash === "#resume") show(); else hide(); }
    document.querySelectorAll('a[href="#resume"]').forEach(function(a){ a.addEventListener("click", function(){ fromPage = true; }); });
    back.addEventListener("click", function(){
      if(fromPage){ fromPage = false; history.back(); }
      else { try{ history.replaceState(null, "", location.pathname + location.search); }catch(e){} hide(); }
    });
    window.addEventListener("hashchange", route);
    document.addEventListener("keydown", function(e){ if(e.key === "Escape" && !cv.hidden) back.click(); });
    $("cvPdf").addEventListener("click", function(){ tell("pdf"); });
    route();
  })();

  /* ============ counters ============ */
  var counted = false;
  function runCounters(){
    if(counted) return; counted = true;
    document.querySelectorAll("[data-count]").forEach(function(el){
      var target = parseFloat(el.getAttribute("data-count")), dec = parseInt(el.getAttribute("data-dec") || "0", 10);
      var suf = el.getAttribute("data-suffix") || "";
      if(reduced){ el.textContent = target.toFixed(dec) + suf; return; }
      var t0 = null;
      (function step(ts){ if(!t0) t0 = ts; var p = Math.min((ts - t0) / 1100, 1);
        el.textContent = (target * (1 - Math.pow(1 - p, 3))).toFixed(dec) + suf; if(p < 1) requestAnimationFrame(step); })(performance.now());
    });
  }

  /* ============ shift lights ============ */
  var leds = Array.prototype.slice.call(document.querySelectorAll("#leds i"));
  function setLeds(n){ leds.forEach(function(l, k){ l.classList.toggle("on", k < n); }); }

  /* ============ ignition self-test ============ */
  var gearEl = $("gear"), spdEl = $("spd"), igniting = false;
  if(reduced){ runCounters(); }
  else {
    igniting = true; root.classList.add("ign"); gearEl.textContent = "IGN";
    var i0 = null;
    (function ignite(ts){
      if(!i0) i0 = ts;
      var p = Math.min((ts - i0) / 1300, 1);
      var v = p < .45 ? p / .45 : (p < .62 ? 1 : 1 - (p - .62) / .38);
      setLeds(Math.round(Math.max(0, v) * 10));
      if(p < 1) requestAnimationFrame(ignite);
      else { igniting = false; root.classList.remove("ign"); gearEl.textContent = window.scrollY < 40 ? "N" : "1"; setLeds(0); runCounters(); }
    })(performance.now());
    setTimeout(function(){ if(igniting){ igniting = false; root.classList.remove("ign"); setLeds(0); } runCounters(); }, 2400);
  }

  /* ============ scroll: progress, HUD, hero parallax, drive-in/out ============ */
  var prog = $("prog"), heroWrap = $("heroWrap");
  var sx = Array.prototype.slice.call(document.querySelectorAll(".sx"));
  var lastY = window.scrollY, vel = 0, ticking = false;

  function shift(){
    if(reduced) return;
    var vh = window.innerHeight;
    var travel = Math.min(130, window.innerWidth * 0.1);
    var rects = sx.map(function(el){ return el.getBoundingClientRect(); });
    sx.forEach(function(el, i){
      var r = rects[i];
      var dir = parseFloat(el.getAttribute("data-dir") || "1");
      /* entering from the bottom: slide in from the side */
      var inAmt = Math.min(Math.max((r.top - vh * 0.7) / (vh * 0.3), 0), 1);
      /* leaving past the top: slide away the other way */
      var outAmt = Math.min(Math.max((vh * 0.24 - r.bottom) / (vh * 0.24), 0), 1);
      var x = inAmt * travel * dir - outAmt * travel * dir;
      var o = 1 - Math.max(inAmt, outAmt) * 0.9;
      var s = 1 - Math.max(inAmt, outAmt) * 0.03;
      el.style.transform = (x || s !== 1) ? "translate3d(" + x.toFixed(1) + "px,0,0) scale(" + s.toFixed(3) + ")" : "";
      el.style.opacity = o.toFixed(3);
    });
  }

  function frame(){
    ticking = false;
    var y = window.scrollY, h = document.body.scrollHeight - window.innerHeight, p = h > 0 ? Math.min(y / h, 1) : 0;
    prog.style.width = (p * 100).toFixed(2) + "%";
    var dy = Math.abs(y - lastY); lastY = y; vel = vel * 0.84 + dy * 0.16;
    if(!igniting){
      gearEl.textContent = y < 40 ? "N" : String(Math.min(8, 1 + Math.floor(p * 8)));
      setLeds(Math.min(10, Math.round(vel / 4)));
      spdEl.textContent = Math.round(p * 100) + "%";
    }
    if(heroWrap && !reduced && y < window.innerHeight * 1.2){
      heroWrap.style.transform = "translate3d(0," + (y * 0.16).toFixed(1) + "px,0)";
      heroWrap.style.opacity = Math.max(0, 1 - y / (window.innerHeight * 0.95)).toFixed(3);
    }
    shift();
    checkGridExit();
    updateTrack(p);
  }
  /* let the rev lights fall back when scrolling stops */
  setInterval(function(){ if(!igniting && vel > 0.2){ vel *= 0.6; setLeds(Math.min(10, Math.round(vel / 4))); } }, 120);

  /* ============ track map ============ */
  var circuit = $("circuit"), driven = $("driven"), carDot = $("cardot"), marksG = $("marks"), secLabel = $("tsec");
  var CORNERS = [{id:"#grid",name:"Projects"},{id:"#history",name:"Experience"},{id:"#setup",name:"Skills"},{id:"#education",name:"Education"},{id:"#offtrack",name:"About"},{id:"#contact",name:"Contact"}];
  var LEN = 0, marks = [];
  function layoutTrack(){
    if(!circuit.getTotalLength) return;
    LEN = circuit.getTotalLength();
    driven.style.strokeDasharray = LEN + " " + LEN;
    marksG.textContent = ""; marks = [];
    var h = document.body.scrollHeight - window.innerHeight;
    CORNERS.forEach(function(c){
      var el = document.querySelector(c.id); if(!el) return;
      var frac = h > 0 ? Math.min(Math.max(el.offsetTop / h, 0), 1) : 0;
      var pt = circuit.getPointAtLength(frac * LEN);
      var dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      dot.setAttribute("class", "mk"); dot.setAttribute("r", "4.2");
      dot.setAttribute("cx", pt.x.toFixed(2)); dot.setAttribute("cy", pt.y.toFixed(2));
      dot.addEventListener("click", function(){ el.scrollIntoView({behavior: reduced ? "auto" : "smooth"}); });
      var t = document.createElementNS("http://www.w3.org/2000/svg", "title"); t.textContent = c.name; dot.appendChild(t);
      marksG.appendChild(dot); marks.push({el:dot, frac:frac, name:c.name});
    });
  }
  function updateTrack(p){
    if(!LEN) return;
    var pt = circuit.getPointAtLength(p * LEN);
    carDot.setAttribute("cx", pt.x.toFixed(2)); carDot.setAttribute("cy", pt.y.toFixed(2));
    driven.style.strokeDashoffset = (LEN - p * LEN).toFixed(1);
    var cur = "Start";
    marks.forEach(function(m){ var on = p >= m.frac - .02; m.el.classList.toggle("on", on); if(on) cur = m.name; });
    if(secLabel.textContent !== cur) secLabel.textContent = cur;
  }

  function onScroll(){ if(!ticking){ ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener("scroll", onScroll, {passive:true});
  window.addEventListener("resize", function(){ layoutTrack(); frame(); });
  layoutTrack(); frame();
  setTimeout(function(){ layoutTrack(); frame(); }, 900);

  /* ============ nav highlight ============ */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll("nav.links a"));
  var sections = navLinks.map(function(a){ return document.querySelector(a.getAttribute("href")); });
  if("IntersectionObserver" in window){
    var nio = new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ var i = sections.indexOf(e.target); navLinks.forEach(function(a, j){ a.classList.toggle("on", i === j); }); } });
    }, {rootMargin:"-45% 0px -50% 0px"});
    sections.forEach(function(s){ if(s) nio.observe(s); });
  }

  /* ============ hero telemetry trace ============ */
  /* draws only while the hero is on screen and motion is on, instead of every frame for as long as the page is open */
  (function(){
    var cv = $("trace"); if(!cv) return;
    var ctx = null, W = 0, H = 0, dpr = 1, t = 0, on = false, seen = true;
    function size(){ W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function wave(x, ph, a){ return Math.sin(x * .012 + ph) * a + Math.sin(x * .031 + ph * 1.7) * a * .42 + Math.sin(x * .006 + ph * .6) * a * .7; }
    function draw(){
      if(reduced || !seen){ on = false; return; }
      ctx.clearRect(0, 0, W, H);
      [{c:paintCache.a,a:.85,amp:H*.2,off:H*.55,ph:t*.9,w:1.6},{c:paintCache.b,a:.55,amp:H*.14,off:H*.68,ph:t*.62,w:1.2},{c:paintCache.c,a:.35,amp:H*.09,off:H*.8,ph:t*1.25,w:1}]
      .forEach(function(L){
        ctx.beginPath();
        for(var x = 0; x <= W; x += 6){ var yy = L.off + wave(x, L.ph, L.amp); if(x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); }
        ctx.globalAlpha = L.a; ctx.strokeStyle = L.c; ctx.lineWidth = L.w; ctx.stroke(); ctx.globalAlpha = 1;
      });
      t += .012 + Math.min(vel, 60) * .0009; /* traces speed up while you scroll */
      requestAnimationFrame(draw);
    }
    window.__startTrace = function(){
      if(on || reduced || !seen) return;
      if(!ctx){
        ctx = cv.getContext("2d"); dpr = Math.min(window.devicePixelRatio || 1, 2);
        size(); window.addEventListener("resize", size);
        if("IntersectionObserver" in window) new IntersectionObserver(function(es){ seen = es[0].isIntersecting; if(seen) window.__startTrace(); }).observe(cv);
      }
      on = true; requestAnimationFrame(draw);
    };
  })();
  if(!reduced) window.__startTrace();
  window.__frame = frame;
})();
