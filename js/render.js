// Draws a level with three.js: the board, the hole (a shaft cut into the ground with a bouncy
// rim), every thing on the board, soft blob shadows and a camera that follows the hole and pulls
// back as it grows. It only reads the rules' state (js/logic.js); it never changes it.
import * as THREE from 'three';
import { KINDS, WORLDS, rng } from './levels.js';
import { geometryFor } from './models.js';
import { FALL_TIME, MAX_SIZE } from './logic.js';

import { PITCH, FOV, camDist, moving } from './camera.js'; // how the camera looks down, and how far back it stands
const OUTLINE = new THREE.Color('#2a1a3d');
const DEPTH = 2.4; // the shaft's depth, in hole radii

// The soft three-step shading every thing uses.
function toonRamp() {
  const data = new Uint8Array([120, 120, 120, 255, 200, 200, 200, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

// Ground and shadows are not drawn over the hole's mouth: their shader drops what lies inside it,
// and on the board only (`board`: its half width and half depth), as the hole is cut off there.
function cutHole(material, hole, board) {
  material.onBeforeCompile = shader => {
    shader.uniforms.uHole = hole;
    shader.uniforms.uBoard = board;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wp = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwp = instanceMatrix * wp;\n#endif\nvWPos = (modelMatrix * wp).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nuniform vec3 uHole;\nuniform vec2 uBoard;')
      .replace('void main() {', 'void main() {\nif (length(vWPos.xz - uHole.xy) < uHole.z && abs(vWPos.x) < uBoard.x && abs(vWPos.z) < uBoard.y) discard;');
  };
  return material;
}

// A big hole's mouth may hang over the board's edge (js/logic.js EDGE). Its shaft and floor are
// pressed flat against the edge, so the edge closes the hole like a wall (CLAMP_VS); its rim and
// growth ring stop at the edge (clipToBoard), so nothing of the hole floats off the board.
const CLAMP_VS = 'uniform vec2 uBoard;\nvec4 onBoard(vec3 p) { vec4 w = modelMatrix * vec4(p, 1.0); w.x = clamp(w.x, -uBoard.x, uBoard.x); w.z = clamp(w.z, -uBoard.y, uBoard.y); return projectionMatrix * viewMatrix * w; }\n';
function clipToBoard(material, board) {
  const prev = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    prev.call(material, shader, renderer);
    shader.uniforms.uBoard = board;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvBPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBPos;\nuniform vec2 uBoard;')
      .replace('void main() {', 'void main() {\nif (abs(vBPos.x) > uBoard.x || abs(vBPos.z) > uBoard.y) discard;');
  };
  material.customProgramCacheKey = () => `${key}|board`;
  return material;
}

// A kind with tints takes its thing's colour only on its W parts (js/models.js): the rest keep theirs.
function tintW(material) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float tint;')
      .replace('#include <color_vertex>', THREE.ShaderChunk.color_vertex.replace('vColor.rgb *= instanceColor.rgb;', 'vColor.rgb *= mix(vec3(1.0), instanceColor.rgb, tint);'));
  };
  return material;
}

// The outline: the same shape drawn again from behind, pushed out along its normals, in plum.
function outlineMaterial(width) {
  const m = new THREE.MeshBasicMaterial({ color: OUTLINE, side: THREE.BackSide });
  m.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed += normal * ${width.toFixed(4)};`);
  };
  m.customProgramCacheKey = () => `outline${width.toFixed(4)}`;
  return m;
}

// The board's top, painted on a canvas: each scene's own patterns.
function paintBoard(lv, world) {
  const ppm = Math.min(64, 2048 / Math.max(lv.w, lv.d)); // pixels a metre
  const cw = Math.round(lv.w * ppm), ch = Math.round(lv.d * ppm);
  const c = document.createElement('canvas');
  c.width = cw; c.height = ch;
  const g = c.getContext('2d');
  const rand = rng(77 + lv.n);
  g.fillStyle = world.ground; g.fillRect(0, 0, cw, ch);
  const m = v => v * ppm;
  if (world.mark === 'blankets') {
    // Mowed stripes, flowers, and gingham picnic blankets.
    g.fillStyle = world.ground2;
    for (let x = 0; x < lv.w; x += 2) g.fillRect(m(x), 0, m(1), ch);
    for (let k = 0; k < lv.w * lv.d * 0.6; k++) {
      g.fillStyle = ['#ffffff', '#ffe14d', '#ff8fc4'][k % 3];
      g.beginPath(); g.arc(rand() * cw, rand() * ch, m(0.05), 0, 7); g.fill();
    }
    for (let k = 0; k < 3; k++) {
      const bw = m(1.6 + rand()), bx = rand() * (cw - bw), by = rand() * (ch - bw);
      g.save(); g.translate(bx + bw / 2, by + bw / 2); g.rotate((rand() - 0.5) * 0.6);
      g.fillStyle = '#ffffff'; g.fillRect(-bw / 2, -bw / 2, bw, bw);
      g.fillStyle = 'rgba(255,79,94,0.55)';
      const n = 6, s = bw / n;
      for (let i = 0; i < n; i++) { g.fillRect(-bw / 2 + i * s, -bw / 2, s / 2, bw); g.fillRect(-bw / 2, -bw / 2 + i * s, bw, s / 2); }
      g.restore();
    }
  } else if (world.mark === 'rugs') {
    // Planks, then round rugs.
    for (let y = 0, i = 0; y < lv.d; y += 0.7, i++) {
      g.fillStyle = i % 2 ? world.ground2 : world.ground;
      g.fillRect(0, m(y), cw, m(0.7));
      g.fillStyle = 'rgba(120,60,20,0.25)'; g.fillRect(0, m(y), cw, 2);
      const off = rand() * 3;
      for (let x = off; x < lv.w; x += 3) g.fillRect(m(x), m(y), 2, m(0.7));
    }
    const rugs = [['#7fd4ff', '#ffffff', '#ff8fc4'], ['#ffd23f', '#ff6b9a', '#ffffff'], ['#a3e88c', '#ffffff', '#4ecbff']];
    for (let k = 0; k < 3; k++) {
      const r = m(1.4 + rand()), x = r + rand() * (cw - 2 * r), y = r + rand() * (ch - 2 * r);
      rugs[k].forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r * (1 - i * 0.28), 0, 7); g.fill(); });
    }
  } else if (world.mark === 'waves') {
    // Ripples in the sand and a few pebbles.
    g.strokeStyle = world.ground2; g.lineWidth = m(0.08); g.lineCap = 'round';
    for (let y = 0.5; y < lv.d; y += 0.9) {
      g.beginPath();
      for (let x = 0; x <= lv.w; x += 0.25) g.lineTo(m(x), m(y + Math.sin(x * 1.3 + y) * 0.15));
      g.stroke();
    }
    for (let k = 0; k < lv.w * lv.d * 0.3; k++) {
      g.fillStyle = ['#ffffff', '#f5c86a', '#ffd6a5'][k % 3];
      g.beginPath(); g.arc(rand() * cw, rand() * ch, m(0.04 + rand() * 0.04), 0, 7); g.fill();
    }
  } else if (world.mark === 'rows') {
    // Grass, with ploughed fields in brown furrows.
    for (let k = 0; k < lv.w * lv.d * 0.5; k++) {
      g.fillStyle = k % 2 ? '#8ad44f' : '#b4ec7a';
      g.fillRect(rand() * cw, rand() * ch, m(0.06), m(0.18));
    }
    for (let k = 0; k < 2; k++) {
      const fw = m(lv.w * 0.32), fh = m(lv.d * 0.38), fx = k ? cw - fw - m(0.4) : m(0.4), fy = m(0.5);
      g.fillStyle = world.ground2; g.fillRect(fx, fy, fw, fh);
      g.fillStyle = 'rgba(110,70,30,0.35)';
      for (let x = fx + m(0.3); x < fx + fw; x += m(0.9)) g.fillRect(x, fy, m(0.12), fh);
    }
  }
  // A soft darker band round the edge, so the board reads as a raised slab: along all four sides.
  const band = m(0.25);
  for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [[0, 0, 0, band, 0, 0, cw, band], [0, ch, 0, ch - band, 0, ch - band, cw, band],
    [0, 0, band, 0, 0, 0, band, ch], [cw, 0, cw - band, 0, cw - band, 0, band, ch]]) {
    const grd = g.createLinearGradient(x0, y0, x1, y1);
    grd.addColorStop(0, 'rgba(0,0,0,0.12)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(rx, ry, rw, rh);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// A soft round shadow, drawn once.
function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  grd.addColorStop(0, 'rgba(30,15,50,0.42)'); grd.addColorStop(0.6, 'rgba(30,15,50,0.22)'); grd.addColorStop(1, 'rgba(30,15,50,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpQ2 = new THREE.Quaternion(), tmpP = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpAx = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

export class Render {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);
    this.ramp = toonRamp();
    this.hemi = new THREE.HemisphereLight('#ffffff', '#a78bd0', 1.5);
    this.sun = new THREE.DirectionalLight('#fff6e8', 2.1);
    this.sun.position.set(-4, 10, 6);
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.holeU = { value: new THREE.Vector3(0, 0, 0) }; // x, z, radius
    this.shaftU = { value: new THREE.Vector3(0, 0, 0) }; // the same at the shaft's full radius, for the floor below
    this.boardU = { value: new THREE.Vector2(0, 0) }; // the board's half width and half depth
    this.shadowTex = shadowTexture();
    this.level = null;
    this.camDist = 12;
    this.camAt = new THREE.Vector3();
    this.kick = 0;
    this.zoom = 1; // the player's pinch (js/main.js), a multiple of the camera's distance
    this.time = 0;
    this.resize();
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.w = w; this.h = h;
  }

  // Builds the scene for a game (js/logic.js Game), throwing away the last one.
  load(game) {
    if (this.level) this.unload();
    const lv = game.lv, world = WORLDS[lv.world];
    this.world = world;
    this.lv = lv;
    this.boardU.value.set(lv.w / 2, lv.d / 2);
    const L = this.level = new THREE.Group();
    this.scene.add(L);
    this.scene.background = new THREE.Color(world.sky);
    // The board: a painted top with the hole cut out, on a slab whose sides show.
    const topMat = cutHole(new THREE.MeshBasicMaterial({ map: paintBoard(lv, world) }), this.holeU, this.boardU);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(lv.w, lv.d), topMat);
    top.rotation.x = -Math.PI / 2;
    L.add(top);
    const sideMat = new THREE.MeshToonMaterial({ color: world.edge, gradientMap: this.ramp });
    const hidden = new THREE.MeshBasicMaterial({ visible: false });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(lv.w, 1.2, lv.d), [sideMat, sideMat, hidden, sideMat, sideMat, sideMat]);
    slab.position.y = -0.6;
    L.add(slab);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(lv.w + 0.16, 0.12, lv.d + 0.16), [sideMat, sideMat, hidden, hidden, sideMat, sideMat]);
    lip.position.y = -0.03;
    L.add(lip);
    // A pale floor far below, so the board floats like a toy on a table. A big hole's shaft goes
    // deeper than the floor, so the floor too is cut where the shaft is.
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), cutHole(new THREE.MeshBasicMaterial({ color: new THREE.Color(world.sky).lerp(new THREE.Color('#ffffff'), 0.35) }), this.shaftU, this.boardU));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -4;
    L.add(floor);
    const under = new THREE.Mesh(new THREE.PlaneGeometry(lv.w + 2, lv.d + 2), cutHole(new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false, opacity: 0.8 }), this.shaftU, this.boardU));
    under.rotation.x = -Math.PI / 2; under.position.y = -3.98;
    L.add(under);

    // The hole: the shaft (its inside wall darkening with depth), a black floor, the rim and the
    // growth ring round it. All of it is drawn at radius 1 and scaled to the hole.
    const H = this.hole = new THREE.Group();
    const wallMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { uTop: { value: new THREE.Color('#5a2f8f') }, uBottom: { value: new THREE.Color('#0b0614') }, uBoard: this.boardU },
      vertexShader: `${CLAMP_VS}varying float vY; void main(){ vY = position.y; gl_Position = onBoard(position); }`,
      fragmentShader: `uniform vec3 uTop; uniform vec3 uBottom; varying float vY;
        void main(){ float t = clamp(-vY / ${(DEPTH * 0.55).toFixed(2)}, 0.0, 1.0); gl_FragColor = vec4(mix(uTop, uBottom, pow(t, 0.55)), 1.0);
        #include <colorspace_fragment>
        }`,
    });
    const wallGeo = new THREE.CylinderGeometry(1, 1, DEPTH, 56, 1, true);
    wallGeo.translate(0, -DEPTH / 2, 0);
    H.add(new THREE.Mesh(wallGeo, wallMat));
    const floorDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color('#07030d') }, uBoard: this.boardU },
      vertexShader: `${CLAMP_VS}void main(){ gl_Position = onBoard(position); }`,
      fragmentShader: `uniform vec3 uColor; void main(){ gl_FragColor = vec4(uColor, 1.0);
        #include <colorspace_fragment>
        }`,
    }));
    floorDisc.rotation.x = -Math.PI / 2; floorDisc.position.y = -DEPTH;
    H.add(floorDisc);
    const rimGeo = new THREE.TorusGeometry(1.0, 0.085, 14, 96);
    rimGeo.rotateX(Math.PI / 2);
    this.rimMat = clipToBoard(new THREE.MeshToonMaterial({ color: world.lip, gradientMap: this.ramp }), this.boardU);
    this.rim = new THREE.Group();
    this.rim.add(new THREE.Mesh(rimGeo, this.rimMat), new THREE.Mesh(rimGeo, clipToBoard(outlineMaterial(0.02), this.boardU)));
    H.add(this.rim);
    this.meterU = { uProgress: { value: 0 }, uFill: { value: new THREE.Color('#ffffff') }, uEmpty: { value: new THREE.Color('#2a1a3d') }, uFlash: { value: 0 }, uBoard: this.boardU };
    const meterMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: this.meterU,
      vertexShader: 'varying vec2 vP; varying vec3 vB; void main(){ vP = position.xy; vB = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uProgress; uniform vec3 uFill; uniform vec3 uEmpty; uniform float uFlash; uniform vec2 uBoard; varying vec2 vP; varying vec3 vB;
        void main(){ if (abs(vB.x) > uBoard.x || abs(vB.z) > uBoard.y) discard; float f = atan(vP.x, vP.y) / 6.2831853; if (f < 0.0) f += 1.0;
          bool on = f < uProgress;
          vec3 c = on ? mix(uFill, vec3(1.0, 0.9, 0.3), uFlash) : uEmpty;
          gl_FragColor = vec4(c, on ? 0.95 : 0.22);
          #include <colorspace_fragment>
        }`,
    });
    // The ring is laid flat by the mesh, not its geometry: the shader reads the ring's own x and y.
    this.meter = new THREE.Mesh(new THREE.RingGeometry(1.16, 1.3, 96), meterMat);
    this.meter.rotation.x = -Math.PI / 2; this.meter.position.y = 0.015;
    this.meter.renderOrder = 2;
    H.add(this.meter);
    // Two cartoon eyes peeking over the far rim: they look where the hole is going and blink.
    this.eyes = new THREE.Group();
    this.pupils = [];
    const eyeWhite = new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: this.ramp });
    const black = new THREE.MeshBasicMaterial({ color: '#1e1530' });
    const eyeGeo = new THREE.SphereGeometry(0.27, 20, 14), pupilGeo = new THREE.SphereGeometry(0.13, 14, 10), shineGeo = new THREE.SphereGeometry(0.045, 8, 6);
    for (const side of [-1, 1]) {
      const eye = new THREE.Group();
      eye.position.set(side * 0.32, 0.26, -1.0);
      eye.add(new THREE.Mesh(eyeGeo, eyeWhite), new THREE.Mesh(eyeGeo, outlineMaterial(0.025)));
      const pupil = new THREE.Group();
      pupil.add(new THREE.Mesh(pupilGeo, black));
      const shine = new THREE.Mesh(shineGeo, new THREE.MeshBasicMaterial({ color: '#ffffff' }));
      shine.position.set(0.035, 0.04, 0.08);
      pupil.add(shine);
      eye.add(pupil);
      this.pupils.push(pupil);
      this.eyes.add(eye);
    }
    H.add(this.eyes);
    this.blink = 2;
    L.add(H);

    // The things: one instanced mesh (and its outline) per kind.
    this.kinds = new Map();
    const byKind = new Map();
    for (const it of game.items) {
      if (!byKind.has(it.kind)) byKind.set(it.kind, []);
      byKind.get(it.kind).push(it);
    }
    for (const [kind, list] of byKind) {
      const geo = geometryFor(kind);
      const k = KINDS[kind];
      const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: this.ramp });
      if (k.tints) tintW(mat);
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      const width = Math.min(0.045, 0.014 + k.r * 0.022);
      const out = new THREE.InstancedMesh(geo, outlineMaterial(width), list.length);
      out.instanceMatrix = mesh.instanceMatrix;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (k.tints) list.forEach((it, i) => mesh.setColorAt(i, new THREE.Color(k.tints[Math.max(0, it.tint)])));
      mesh.frustumCulled = out.frustumCulled = false;
      L.add(mesh, out);
      list.forEach((it, i) => { it.slot = i; });
      this.kinds.set(kind, { mesh, out, list, k });
    }
    // Blob shadows under everything, in one mesh.
    const shMat = cutHole(new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false }), this.holeU, this.boardU);
    const shGeo = new THREE.PlaneGeometry(1, 1); shGeo.rotateX(-Math.PI / 2);
    this.shadows = new THREE.InstancedMesh(shGeo, shMat, game.items.length);
    this.shadows.frustumCulled = false;
    this.shadows.renderOrder = 1;
    L.add(this.shadows);
    this.items = game.items;
    this.baseDist = camDist(game.hole.R, this.w, this.h); this.zoomNow = this.zoom || 1; this.hold = 0;
    this.camDist = this.baseDist * this.zoomNow;
    this.camAt.set(game.hole.x, 0, game.hole.z);
    this.squash = 0; this.kick = 0; this.flash = 0;
    this.update(0, game);
  }

  unload() {
    this.level.traverse(o => {
      if (o.isMesh) {
        if (o.geometry && !o.isInstancedMesh) o.geometry.dispose();
        for (const m of [].concat(o.material)) { if (m.map && m.map !== this.shadowTex) m.map.dispose(); m.dispose(); }
        if (o.isInstancedMesh) o.dispose();
      }
    });
    // The things' geometries are kept (js/models.js); the shadows' plane is made for each level.
    this.shadows.geometry.dispose();
    this.scene.remove(this.level);
    this.level = null;
  }

  // Pops of feeling from the rules' events: a gulp squashes the rim; a size up pops the rim and
  // holds the camera still for 0.3 s, so the hole is seen to grow before the camera eases back.
  gulp(big) { this.squash = Math.min(1, this.squash + (big ? 0.9 : 0.35)); }
  sizeUp() { this.kick = 1; this.flash = 1; this.hold = 0.3; }

  update(dt, game) {
    this.time += dt;
    const h = game.hole;
    // The hole and its rim, with a squash after each gulp that springs back.
    this.squash = Math.max(0, this.squash - dt * 3.2);
    this.kick = Math.max(0, this.kick - dt * 2.2);
    this.flash = Math.max(0, this.flash - dt * 1.8);
    const wob = Math.sin(this.time * 30) * this.squash * 0.08;
    const pop = this.kick > 0 ? Math.sin((1 - this.kick) * Math.PI * 3) * this.kick * 0.12 : 0;
    this.hole.position.set(h.x, 0, h.z);
    this.hole.scale.setScalar(h.R);
    this.rim.scale.set(1 + wob + pop, 1 - wob * 2 + pop * 1.5, 1 - wob + pop);
    this.holeU.value.set(h.x, h.z, h.R * 0.995);
    // The floor and its shadow are cut only once the shaft reaches them (Size 8 on): a shallower
    // shaft hides nothing there, and the cut would show the sky under the board's front edge.
    this.shaftU.value.set(h.x, h.z, h.R * DEPTH > 3.98 ? h.R : 0);
    this.meterU.uProgress.value = game.meter();
    this.meterU.uFlash.value = this.flash;
    this.meter.visible = h.size < MAX_SIZE;
    this.rimMat.color.set(h.gulpT > 0 ? '#ffd23f' : this.world.lip);
    // The eyes: pupils toward where the hole is heading (or toward the camera when still), a blink
    // every few seconds, wide open with a Gobble Star.
    const hs = Math.hypot(h.vx, h.vz), look = Math.min(1, hs / 2);
    const lx = hs > 0.05 ? (h.vx / hs) * look : 0, lz = hs > 0.05 ? (h.vz / hs) * look : 0;
    for (const p of this.pupils) p.position.set(lx * 0.11, 0.03 - lz * 0.07, 0.16 + Math.max(0, lz) * 0.04);
    this.blink -= dt;
    if (this.blink < -0.13) this.blink = 2.5 + Math.random() * 2.5;
    const open = this.blink < 0 ? 0.12 : 1;
    const wide = h.gulpT > 0 ? 1.25 : 1;
    for (const e of this.eyes.children) e.scale.set(wide, open * wide, wide);
    this.eyes.position.y = 0.04 * Math.sin(this.time * 3) + this.squash * 0.1;
    // A far rim at or over the board's edge would leave the eyes in the air: they come in just far
    // enough to stand on the board (an eye is 0.27 of the hole's radius across its middle).
    this.eyes.position.z = Math.max(0, -this.lv.d / 2 + 0.3 * h.R - (h.z - h.R)) / h.R;

    // Every thing's place, tilt and size.
    let si = 0;
    for (const [, K] of this.kinds) {
      const { mesh, list, k } = K;
      for (const it of list) {
        let y = 0, sc = 1;
        tmpQ.setFromAxisAngle(UP, it.rot);
        if (it.state === 'gone') { sc = 0; }
        else if (it.state === 'falling' && it.fallT > 0) {
          // It tips toward the middle of the hole and drops away, a little smaller as it goes.
          const t = it.fallT;
          y = -9 * t * t - 0.4 * t;
          sc = 1 - 0.25 * Math.min(1, t / FALL_TIME);
          tmpAx.set(-(it.z - h.z), 0, it.x - h.x);
          if (tmpAx.lengthSq() < 1e-6) tmpAx.set(1, 0, 0);
          tmpAx.normalize();
          tmpQ2.setFromAxisAngle(tmpAx, -Math.min(1.4, t * 5));
          tmpQ.premultiply(tmpQ2);
        } else {
          // A prickle ball bounces and sways, its cross face always to the camera.
          if (k.hazard) { y = Math.abs(Math.sin(this.time * 4 + it.id)) * 0.08; tmpQ.setFromAxisAngle(UP, Math.sin(this.time * 2.2 + it.id) * 0.35); }
          if (k.pickup) { y = 0.08 + Math.sin(this.time * 3 + it.id) * 0.06; sc = 1 + Math.sin(this.time * 5 + it.id) * 0.06; tmpQ2.setFromAxisAngle(UP, this.time * 2); tmpQ.copy(tmpQ2); }
          if (it.wobble > 0 || it.pull) {
            // Too big, it rocks on the rim; drawn in, it jiggles.
            const amp = it.wobble > 0 ? it.wobble * 0.14 : 0.06;
            tmpAx.set(-(it.z - h.z), 0, it.x - h.x);
            if (tmpAx.lengthSq() < 1e-6) tmpAx.set(1, 0, 0);
            tmpAx.normalize();
            tmpQ2.setFromAxisAngle(tmpAx, -Math.abs(Math.sin(this.time * 18 + it.id)) * amp);
            tmpQ.premultiply(tmpQ2);
          }
        }
        // A thing in a stack stands on what is under it, and drops softly when that goes.
        if (it.on != null || it.ly) {
          let want = 0;
          for (let s = it.on; s != null; s = this.items[s].on) want += KINDS[this.items[s].kind].h;
          it.ly = it.ly === undefined ? want : it.ly + (want - it.ly) * (1 - Math.exp(-dt * 14));
          if (it.ly < 1e-3) it.ly = 0;
          y += it.ly;
        }
        tmpP.set(it.x, y, it.z);
        tmpS.setScalar(sc);
        tmpM.compose(tmpP, tmpQ, tmpS);
        mesh.setMatrixAt(it.slot, tmpM);
        // Its shadow, while it stands on the ground.
        const down = it.on == null && (it.state === 'ground' || (it.state === 'falling' && it.fallT <= 0));
        const s = down ? it.r * 2.5 : 0;
        tmpM.makeScale(s || 1e-4, 1, s || 1e-4).setPosition(it.x, 0.01, it.z);
        this.shadows.setMatrixAt(si++, tmpM);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
    this.shadows.instanceMatrix.needsUpdate = true;

    // The camera stands back so the hole takes its share of the screen (js/camera.js), times the
    // pinch. It eases back as the hole grows (most of the way in 0.6 s, after a size up's hold) and
    // follows a pinch at once.
    this.hold = Math.max(0, (this.hold || 0) - dt);
    const want = camDist(h.R, this.w, this.h);
    if (!this.hold || want < this.baseDist) this.baseDist += (want - this.baseDist) * (1 - Math.exp(-dt * 5));
    this.zoomNow += ((this.zoom || 1) - this.zoomNow) * (1 - Math.exp(-dt * 14));
    const D = this.camDist = this.baseDist * this.zoomNow;
    // It keeps the hole near the middle of the screen at every speed: it aims a little ahead of the
    // hole (0.12 s of travel) and closes on that at 12 a second, so on the move it sits about 0.04 s
    // of travel ahead and settles within 0.1 s of a turn. A hole held at the board's edge is not
    // moving that way, whatever its speed says. It looks a little up the screen, ahead of the hole.
    const [vx, vz] = moving(h, this.lv.w, this.lv.d);
    let ax = h.x + vx * 0.12, az = h.z + vz * 0.12 - D * 0.04;
    // Near the board's edges the camera stops short, so the screen shows board, not the floor
    // below it: the near edge stays at the bottom of the screen and the sides at its sides.
    const f = THREE.MathUtils.degToRad(FOV / 2), sp = Math.sin(PITCH) * D, cp = Math.cos(PITCH) * D;
    const nearZ = cp - sp / Math.tan(PITCH + f), farZ = sp / Math.tan(PITCH - f) - cp;
    const zMax = this.lv.d / 2 + 0.5 - nearZ, zMin = -this.lv.d / 2 - 0.8 + farZ * 0.8;
    az = zMin > zMax ? (zMin + zMax) / 2 : Math.min(zMax, Math.max(zMin, az));
    const hw = D * Math.tan(f) * this.camera.aspect, xMax = this.lv.w / 2 + 0.5 - hw;
    ax = xMax < 0 ? 0 : Math.min(xMax, Math.max(-xMax, ax));
    const k = dt ? 1 - Math.exp(-dt * 12) : 1;
    this.camAt.x += (ax - this.camAt.x) * k;
    this.camAt.z += (az - this.camAt.z) * k;
    this.camera.position.set(this.camAt.x, Math.sin(PITCH) * this.camDist, this.camAt.z + Math.cos(PITCH) * this.camDist);
    this.camera.lookAt(this.camAt.x, 0, this.camAt.z);
    this.sun.target.position.set(this.camAt.x, 0, this.camAt.z);
    this.sun.position.set(this.camAt.x - 4, 10, this.camAt.z + 6);
    this.renderer.render(this.scene, this.camera);
  }

  // Where a point of the board shows on the screen, in CSS pixels; `behind` when off it.
  project(x, y, z) {
    tmpP.set(x, y, z).project(this.camera);
    return { x: (tmpP.x + 1) / 2 * this.w, y: (1 - tmpP.y) / 2 * this.h, behind: tmpP.z > 1 };
  }

  // A picture of a kind, for the goal list and the cards: drawn once into a small square.
  icon(kind, px = 96) {
    this.icons ||= new Map();
    if (this.icons.has(kind)) return this.icons.get(kind);
    const rt = new THREE.WebGLRenderTarget(px, px, { samples: 4 });
    rt.texture.colorSpace = THREE.SRGBColorSpace;
    const sc = new THREE.Scene();
    sc.add(new THREE.HemisphereLight('#ffffff', '#a78bd0', 1.6));
    const sun = new THREE.DirectionalLight('#fff6e8', 2.2); sun.position.set(-3, 6, 5); sc.add(sun);
    const geo = geometryFor(kind);
    const k = KINDS[kind];
    // One instance, so a tinted kind is coloured as on the board: its first tint on its W parts.
    const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: this.ramp });
    const mesh = new THREE.InstancedMesh(geo, mat, 1);
    if (k.tints) { tintW(mat); mesh.setColorAt(0, new THREE.Color(k.tints[0])); }
    const width = Math.min(0.045, 0.014 + k.r * 0.022) * 1.4;
    const outline = outlineMaterial(width);
    sc.add(mesh, new THREE.Mesh(geo, outline));
    geo.computeBoundingSphere();
    const bs = geo.boundingSphere;
    const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
    const dist = bs.radius / Math.sin(THREE.MathUtils.degToRad(15)) * 1.02;
    cam.position.set(bs.center.x + dist * 0.42, bs.center.y + dist * 0.55, bs.center.z + dist * 0.72);
    cam.lookAt(bs.center);
    const r = this.renderer;
    const keep = r.getRenderTarget();
    const clear = r.getClearAlpha();
    r.setRenderTarget(rt);
    r.setClearColor(0x000000, 0);
    r.clear();
    r.render(sc, cam);
    const buf = new Uint8Array(px * px * 4);
    r.readRenderTargetPixels(rt, 0, 0, px, px, buf);
    r.setRenderTarget(keep);
    r.setClearAlpha(clear);
    const c = document.createElement('canvas');
    c.width = c.height = px;
    const g = c.getContext('2d');
    const img = g.createImageData(px, px);
    for (let y = 0; y < px; y++) img.data.set(buf.subarray((px - 1 - y) * px * 4, (px - y) * px * 4), y * px * 4);
    g.putImageData(img, 0, 0);
    const url = c.toDataURL();
    rt.dispose(); mat.dispose(); outline.dispose(); mesh.dispose();
    this.icons.set(kind, url);
    return url;
  }
}
