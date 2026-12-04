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
const tmpC = new THREE.Color(), frustum = new THREE.Frustum();

// Kinds this small (their radius, m) have no outline: on a board of thousands of crumbs it would
// double their triangles for a line too thin to see. tools/tris.mjs counts the same way.
export const OUTLINE_R = 0.2;

// The board is cut into squares TILE m wide for drawing: each frame only the squares the camera
// can see are drawn. The edge squares reach far past the board, so nothing is left out.
const TILE = 4;
function tilesFor(w, d) {
  const x0 = -w / 2 - 1, z0 = -d / 2 - 1, nx = Math.ceil((w + 2) / TILE), nz = Math.ceil((d + 2) / TILE), n = nx * nz;
  const T = { x0, z0, nx, nz, n, box: Array.from({ length: n }, () => new THREE.Box3()), pad: new Float32Array(n), top: new Float32Array(n), seen: new Uint8Array(n) };
  for (let t = 0; t < n; t++) tileBox(T, t);
  return T;
}
function tileAt(T, x, z) {
  const i = Math.min(T.nx - 1, Math.max(0, Math.floor((x - T.x0) / TILE)));
  const j = Math.min(T.nz - 1, Math.max(0, Math.floor((z - T.z0) / TILE)));
  return i + j * T.nx;
}
// A square's box: its things' widest reach around it, from below the ground (a thing sinking
// into the hole) to its tallest thing's top.
function tileBox(T, t) {
  const i = t % T.nx, j = (t - i) / T.nx, p = T.pad[t], far = 100;
  T.box[t].min.set(i ? T.x0 + i * TILE - p : -far, -3, j ? T.z0 + j * TILE - p : -far);
  T.box[t].max.set(i < T.nx - 1 ? T.x0 + (i + 1) * TILE + p : far, T.top[t], j < T.nz - 1 ? T.z0 + (j + 1) * TILE + p : far);
}
// Send only the numbers `from` up to `to` of an instance list to the graphics card.
function upload(attr, to, from = 0) {
  attr.clearUpdateRanges();
  attr.addUpdateRange(from, to - from);
  attr.needsUpdate = true;
}
// A thing has a blob shadow under it while it stands on the ground (not on another thing).
const casts = it => it.on == null && (it.state === 'ground' || (it.state === 'falling' && it.fallT <= 0));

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

    // The things: one instanced mesh per kind, and an outline for kinds big enough to show one.
    // Each thing's place, tilt and size is kept in its kind's `mats` (at its `slot`) and worked out
    // again only when it changes (placeThings); the meshes hold only the things the camera can see
    // (showThings), so a board of thousands draws what is on the screen.
    this.kinds = new Map();
    const byKind = new Map();
    for (const it of game.items) {
      if (!byKind.has(it.kind)) byKind.set(it.kind, []);
      byKind.get(it.kind).push(it);
    }
    const T = this.tiles = tilesFor(game.lv.w, game.lv.d);
    this.stacked = []; this.lively = []; this.settling = []; this.frame = 0;
    for (const [kind, list] of byKind) {
      const geo = geometryFor(kind);
      const k = KINDS[kind];
      const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: this.ramp });
      if (k.tints) tintW(mat);
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      L.add(mesh);
      let out = null;
      if (k.r >= OUTLINE_R) {
        out = new THREE.InstancedMesh(geo, outlineMaterial(Math.min(0.045, 0.014 + k.r * 0.022)), list.length);
        out.instanceMatrix = mesh.instanceMatrix;
        out.frustumCulled = false;
        L.add(out);
      }
      let cols = null;
      if (k.tints) {
        cols = new Float32Array(list.length * 3);
        list.forEach((it, i) => tmpC.set(k.tints[Math.max(0, it.tint)]).toArray(cols, i * 3));
        mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 3), 3).setUsage(THREE.DynamicDrawUsage);
      }
      // How far the model reaches from its spot, sideways and up (a little more for a sway or a bob).
      const { center: c, radius } = geo.boundingSphere;
      const K = {
        mesh, out, list, k, cols, mats: new Float32Array(list.length * 16), refill: true, fresh: false, lo: Infinity, hi: -1,
        // Where each thing is in the mesh (-1: not drawn), and its shadow in the shadows' mesh.
        at: new Int32Array(list.length).fill(-1), shAt: new Int32Array(list.length).fill(-1),
        reach: (Math.hypot(c.x, c.z) + radius) * 1.15 + 0.05, top: (c.y + radius) * 1.15 + 0.2,
        tiles: [], used: [], tileOf: new Int32Array(list.length).fill(-1), stamp: new Uint32Array(list.length),
      };
      list.forEach((it, i) => {
        it.slot = i;
        if (it.on != null) this.stacked.push(it);
      });
      if (k.hazard || k.pickup) this.lively.push(K);
      this.kinds.set(kind, K);
    }
    // Blob shadows under everything, in one mesh.
    const shMat = cutHole(new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false }), this.holeU, this.boardU);
    const shGeo = new THREE.PlaneGeometry(1, 1); shGeo.rotateX(-Math.PI / 2);
    this.shadows = new THREE.InstancedMesh(shGeo, shMat, Math.max(1, game.items.length));
    this.shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.shadows.frustumCulled = false;
    this.shadows.renderOrder = 1;
    L.add(this.shadows);
    this.items = game.items;
    // What walks (js/logic.js walk()) is placed every frame, its shadow with it.
    this.walkers = (game.walkers || []).map(i => game.items[i]);
    // The rules note each frame's stirred things here for placeThings (js/logic.js).
    game.stirredLog = [];
    // Every thing's place now, in its square of the board; the camera as it is when the frame is
    // drawn picks the squares in view (the scene's onBeforeRender comes after the camera has moved).
    for (const K of this.kinds.values()) for (const it of K.list) this.place(K, it, 0, game.hole);
    // The things placed since the last drawing, and those of them that moved (for the shadows).
    this.touched = []; this.shTouched = []; this.full = true;
    this.scene.onBeforeRender = (renderer, scene, camera) => this.showThings(camera);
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

    // Every thing's place, tilt and size: the ones that changed.
    this.placeThings(dt, game);

    // The camera stands back so the hole takes its share of the screen (js/camera.js), times the
    // pinch. It eases back as the hole grows (most of the way in 0.6 s, after a size up's hold) and
    // follows a pinch at once.
    this.hold = Math.max(0, (this.hold || 0) - dt);
    const want = camDist(h.R, this.w, this.h);
    // A canvas of no size (hidden, mid-rotation) gives no distance: the camera keeps the one it has,
    // and takes the new one at once if it had none.
    if (Number.isFinite(want) && want > 0) {
      if (!(Number.isFinite(this.baseDist) && this.baseDist > 0)) this.baseDist = want;
      else if (!this.hold || want < this.baseDist) this.baseDist += (want - this.baseDist) * (1 - Math.exp(-dt * 5));
    }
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

  // The things whose place, tilt or size changed since the last frame are worked out again: what
  // is sinking, drawn in or rocking, what stopped doing so last frame (once more, where it came to
  // rest), what is settling onto what is left of its stack, the prickle balls and pickups, which
  // never keep still, and what walks (with its shadow). A frame with no time in it (a new level) works out every thing.
  placeThings(dt, game) {
    const h = game.hole, f = ++this.frame;
    const visit = (it, changed) => {
      const K = this.kinds.get(it.kind);
      if (!K || K.list[it.slot] !== it || K.stamp[it.slot] === f) return; // put on the board after load
      K.stamp[it.slot] = f;
      this.place(K, it, dt, h);
      this.touched.push(it);
      if (changed) this.shTouched.push(it);
    };
    if (!dt || !game.falling || !game.stirredLog) {
      for (const K of this.kinds.values()) for (const it of K.list) visit(it, true);
      if (game.stirredLog) game.stirredLog.length = 0;
      this.settling = [];
      this.touched.length = this.shTouched.length = 0; this.full = true;
      return;
    }
    const now = [...game.falling];
    for (const i of game.stirredLog) now.push(game.items[i]);
    game.stirredLog.length = 0;
    for (const it of this.stacked) if (it.state === 'ground' && it.ly !== this.stackHeight(it)) now.push(it);
    for (const it of now) visit(it, true);
    for (const it of this.settling) visit(it, true);
    this.settling = now;
    for (const K of this.lively) for (const it of K.list) if (it.state === 'ground') visit(it, false);
    for (const it of this.walkers) if (it.state === 'ground' && !it.stopped) visit(it, true);
  }

  // How high a thing in a stack stands: on everything under it.
  stackHeight(it) {
    let want = 0;
    for (let s = it.on; s != null; s = this.items[s].on) want += KINDS[this.items[s].kind].h;
    return want;
  }

  // One thing's place, tilt and size, into its kind's `mats`; and its square of the board.
  place(K, it, dt, h) {
    const { k } = K;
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
      // A walking animal bobs as it goes.
      if (k.waddle && it.walk && !it.stopped) y = Math.abs(Math.sin(this.time * 11 + it.id)) * k.waddle;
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
    // A thing in a stack stands on what is under it, and drops softly when that goes (and stops
    // within a millimetre of where it is going).
    if (it.on != null || it.ly) {
      const want = this.stackHeight(it);
      it.ly = it.ly === undefined ? want : it.ly + (want - it.ly) * (1 - Math.exp(-dt * 14));
      if (Math.abs(it.ly - want) < 1e-3) it.ly = want;
      y += it.ly;
    }
    tmpP.set(it.x, y, it.z);
    tmpS.setScalar(sc);
    tmpM.compose(tmpP, tmpQ, tmpS).toArray(K.mats, it.slot * 16);
    // A thing that moved onto another square of the board goes with it (and its kind's mesh is
    // filled again); the square's box grows to hold it if need be.
    const T = this.tiles, t = tileAt(T, it.x, it.z), was = K.tileOf[it.slot];
    if (t !== was) {
      if (was >= 0) { const l = K.tiles[was], i = l.indexOf(it.slot); l[i] = l[l.length - 1]; l.pop(); K.refill = true; }
      if (!K.tiles[t]) { K.tiles[t] = []; K.used.push(t); }
      K.tiles[t].push(it.slot);
      K.tileOf[it.slot] = t;
    }
    const top = K.top + (it.ly || 0);
    if (K.reach > T.pad[t] || top > T.top[t]) {
      T.pad[t] = Math.max(T.pad[t], K.reach); T.top[t] = Math.max(T.top[t], top);
      tileBox(T, t);
    }
  }

  // Just before the frame is drawn: the squares of the board in the camera's view, and into each
  // kind's mesh the things in them. When the view is as it was, only the things placed since the
  // last drawing are written, each where it is in the mesh (a kind whose thing changed square is
  // filled again). The blob shadows likewise.
  showThings(camera) {
    const T = this.tiles;
    if (!T || !this.level) return;
    frustum.setFromProjectionMatrix(tmpM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    let moved = this.full;
    for (let t = 0; t < T.n; t++) {
      const v = T.top[t] > 0 && frustum.intersectsBox(T.box[t]) ? 1 : 0;
      if (v !== T.seen[t]) { T.seen[t] = v; moved = true; }
    }
    for (const K of this.kinds.values()) if (moved || K.refill) this.fill(K);
    if (moved) this.fillShadows(); else this.patch();
    for (const K of this.kinds.values()) K.fresh = false;
    this.touched.length = this.shTouched.length = 0; this.full = false;
  }

  fill(K) {
    const { mesh, out, list, mats, cols, tiles, at } = K, seen = this.tiles.seen;
    const m = mesh.instanceMatrix.array, c = cols && mesh.instanceColor.array;
    let n = 0;
    at.fill(-1);
    for (const t of K.used) {
      if (!seen[t]) continue;
      for (const s of tiles[t]) {
        if (list[s].state === 'gone') continue;
        for (let j = 0, a = s * 16, b = n * 16; j < 16; j++) m[b + j] = mats[a + j];
        if (c) for (let j = 0, a = s * 3, b = n * 3; j < 3; j++) c[b + j] = cols[a + j];
        at[s] = n++;
      }
    }
    mesh.count = n; mesh.visible = n > 0;
    if (out) { out.count = n; out.visible = n > 0; }
    if (n) { upload(mesh.instanceMatrix, n * 16); if (c) upload(mesh.instanceColor, n * 3); }
    K.refill = false; K.fresh = true;
  }

  // The things placed since the last drawing, written where they are drawn: a thing gone (or a
  // shadow no longer under one) becomes nothing there until the next fill. A thing in view that
  // now needs a shadow it had not got fills the shadows again.
  patch() {
    for (const it of this.touched) {
      const K = this.kinds.get(it.kind), i = K.at[it.slot];
      if (K.fresh || i < 0) continue;
      const m = K.mesh.instanceMatrix.array, b = i * 16;
      if (it.state === 'gone') m.fill(0, b, b + 16);
      else for (let j = 0, a = it.slot * 16; j < 16; j++) m[b + j] = K.mats[a + j];
      K.lo = Math.min(K.lo, i); K.hi = Math.max(K.hi, i);
    }
    for (const K of this.kinds.values()) {
      if (K.hi >= K.lo) upload(K.mesh.instanceMatrix, (K.hi + 1) * 16, K.lo * 16);
      K.lo = Infinity; K.hi = -1;
    }
    const seen = this.tiles.seen;
    let lo = Infinity, hi = -1;
    for (const it of this.shTouched) {
      const K = this.kinds.get(it.kind), i = K.shAt[it.slot], has = casts(it);
      if (i < 0) {
        if (has && seen[K.tileOf[it.slot]]) return this.fillShadows();
        continue;
      }
      this.shadowAt(it, i, has);
      lo = Math.min(lo, i); hi = Math.max(hi, i);
    }
    if (hi >= lo) upload(this.shadows.instanceMatrix, (hi + 1) * 16, lo * 16);
  }

  // A blob under each thing in view standing on the ground (not on another thing).
  fillShadows() {
    const seen = this.tiles.seen;
    let n = 0;
    for (const K of this.kinds.values()) {
      K.shAt.fill(-1);
      for (const t of K.used) {
        if (!seen[t]) continue;
        for (const s of K.tiles[t]) {
          const it = K.list[s];
          if (!casts(it)) continue;
          this.shadowAt(it, n, true);
          K.shAt[s] = n++;
        }
      }
    }
    this.shadows.count = n; this.shadows.visible = n > 0;
    if (n) upload(this.shadows.instanceMatrix, n * 16);
  }

  // The shadow at `i` in the shadows' mesh: under `it`, or (`has` false) nothing.
  shadowAt(it, i, has) {
    const m = this.shadows.instanceMatrix.array, b = i * 16, w = it.r * 2.5;
    m.fill(0, b, b + 16);
    if (has) { m[b] = w; m[b + 5] = 1; m[b + 10] = w; m[b + 12] = it.x; m[b + 13] = 0.01; m[b + 14] = it.z; m[b + 15] = 1; }
  }

  // Where a thing is drawn now (its kept place, tilt and size), for the checks.
  matrixOf(it, m) {
    return m.fromArray(this.kinds.get(it.kind).mats, it.slot * 16);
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
