// Parity Aim: interactive 3D model of the final stand.
// Units are centimetres, from the team's measured dimensions: 149.5 cm total height,
// 60 cm base, 90 cm post, 37.5 cm carrier frame, 25.5 cm plywood trigger lever.
// The marker barrel points along +x; the turret turns about the post (y axis).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const stage = document.getElementById('pv-stage');
if (stage) {
  let started = false;
  const io = new IntersectionObserver((entries) => {
    if (started || !entries.some((e) => e.isIntersecting)) return;
    started = true;
    try { start(); } catch (err) { console.error('Parity Aim 3D model failed to start', err); }
  }, { rootMargin: '200px' });
  io.observe(stage);
}

const PARTS = {
  marker: ['Stock Tippmann 98 Custom', "The camp's own marker, left unmodified. Its safety and semi-auto firing stay intact, so the device adds no new way for it to go off."],
  cradle: ['Y-stand cradles and bands', '3D-printed PLA cradles hold the barrel, body, and rear. Hooks and latex-free bands stop the marker from lifting out, yet staff can remove it in about 16 s with no tools.'],
  frame: ['Carrier frame · 37.5 cm', 'A pine carrier board with wooden posts. Wood replaced long 3D-printed stems because it is stiffer and much faster to make.'],
  lever: ['Trigger extension · 25.5 cm', 'A laser-cut plywood lever clamped to the trigger by a two-part printed interface. The longer lever cuts the force to fire from 15 N to 5 N.'],
  head: ['Pan/tilt head', 'An off-the-shelf tripod head joins the frame to the post. It is rated for 4 kg, well above the 2.5 kg marker assembly.'],
  post: ['Stand · 90 cm post', 'Carries the whole marker assembly, so campers lift nothing. The stand held over 100 N, a factor of safety of 4.1.'],
  axis: ['Foot-turned axis · Ø 60 cm', 'Two plywood disks on a Lazy Susan bearing. Campers aim by turning the upper disk with their feet.'],
  stop: ['120° stop', 'A pointer on the upper disk hits fixed stops, so the barrel always stays inside the target area and never points at people.'],
};

const MATS = {
  wood: [0xd9b583, 0.78, 0], ply: [0xc9a274, 0.82, 0], pla: [0xf1f2f4, 0.55, 0],
  black: [0x1d1e22, 0.42, 0.35], dark: [0x0d0e11, 0.35, 0.45], tank: [0x15161a, 0.25, 0.6],
  steel: [0xb9c0c8, 0.3, 0.9], hose: [0x9aa1aa, 0.5, 0.85], grip: [0x27282d, 0.92, 0.05], void: [0x020203, 0.95, 0], band: [0xc29a5f, 0.85, 0], bearing: [0x3a3e46, 0.35, 0.8], lid: [0xdfe3ea, 0.12, 0],
};

// Receiver side markings, drawn in reference-photo pixels (2x) so they line up with the
// traced outline: grooves, slots, screws, the TIPPMANN logo and the 98 CUSTOM badge.
// flip puts the front of the receiver on the right, for the side that faces +z.
function sideDecal(flip) {
  const W = (1184 - 195) * 2, H = (412 - 195) * 2;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const X = (px) => { const x = (px - 195) * 2; return flip ? W - x : x; };
  const Y = (py) => (py - 195) * 2;
  g.lineCap = 'round';
  const groove = (x1, x2, y, w) => {
    g.strokeStyle = 'rgba(0,0,0,0.9)';
    g.lineWidth = w;
    g.beginPath(); g.moveTo(X(x1), Y(y)); g.lineTo(X(x2), Y(y)); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.10)';
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(X(x1), Y(y) + w / 2 + 2); g.lineTo(X(x2), Y(y) + w / 2 + 2); g.stroke();
  };
  groove(420, 1050, 232, 10);
  groove(625, 875, 312, 50);
  groove(915, 1110, 322, 26);
  g.strokeStyle = 'rgba(0,0,0,0.6)';
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(X(605), Y(200)); g.lineTo(X(605), Y(252)); g.stroke();
  for (const [sx, sy] of [[232, 236], [640, 240], [1140, 264], [565, 355], [740, 392], [1092, 396]]) {
    const gr = g.createRadialGradient(X(sx) - 4, Y(sy) - 4, 1, X(sx), Y(sy), 15);
    gr.addColorStop(0, '#9a9ea6');
    gr.addColorStop(0.6, '#3a3c42');
    gr.addColorStop(1, '#101114');
    g.fillStyle = gr;
    g.beginPath(); g.arc(X(sx), Y(sy), 14, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.8)';
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(X(sx) - 7, Y(sy)); g.lineTo(X(sx) + 7, Y(sy)); g.stroke();
  }
  const word = (text, px, py, w, font, fill) => {
    g.save();
    g.font = font;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const m = g.measureText(text).width;
    g.translate(X(px), Y(py));
    g.scale(w / m, 1);
    g.fillStyle = fill;
    g.fillText(text, 0, 0);
    g.restore();
  };
  word('TIPPMANN', 410, 309, 520, '900 92px Arial Black, Arial, sans-serif', '#d6d8de');
  g.fillStyle = '#0a0a0c';
  g.strokeStyle = 'rgba(214,216,222,0.75)';
  g.lineWidth = 3;
  const bx = Math.min(X(650), X(860)), bw = Math.abs(X(860) - X(650));
  g.beginPath(); g.roundRect(bx, Y(294), bw, Y(330) - Y(294), 30); g.fill(); g.stroke();
  word('98 CUSTOM', 755, 313, 330, 'italic 900 58px Arial Black, Arial, sans-serif', '#e6e7eb');
  word('PUSH SAFE', 945, 384, 90, '700 22px Arial, sans-serif', 'rgba(214,216,222,0.7)');
  return c;
}

function start() {
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) return;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Rotatable 3D model of the Parity Aim stand: a paintball marker on printed cradles, a wooden frame and post, and a foot-turned base');
  stage.prepend(canvas);
  stage.querySelector('.pv-fallback')?.remove();
  for (const id of ['pv-hud', 'pv-ctrl', 'pv-parts']) document.getElementById(id).hidden = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 1, 4000);
  const TARGET = new THREE.Vector3(6, 76, 0);
  const HOME = new THREE.Vector3(205, 150, 255);
  camera.position.copy(HOME);

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(TARGET);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.enableZoom = false; // turned on after a click, so the wheel still scrolls the page
  controls.minDistance = 90;
  controls.maxDistance = 620;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.autoRotate = !reduce;
  controls.autoRotateSpeed = 0.7;
  controls.update();

  // Lighting: cool key, periwinkle rim (Lucid palette)
  scene.add(new THREE.HemisphereLight(0xe8ecff, 0x141418, 1.25));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(140, 260, 160);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 50, far: 650 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.4;
  key.target.position.set(0, 70, 0);
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0x8a84e2, 1.7);
  rim.position.set(-170, 120, -180);
  const fill = new THREE.DirectionalLight(0xb7d3f2, 0.55);
  fill.position.set(-130, 70, 170);
  scene.add(rim, fill);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.ShadowMaterial({ opacity: 0.45 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const grid = new THREE.GridHelper(320, 16, 0x5a55a0, 0x34315f);
  grid.material.transparent = true;
  grid.material.opacity = 0.55;
  grid.position.y = 0.02;
  scene.add(grid);

  // ---------- builders ----------
  const byPart = {};
  const pickable = [];
  const mat = (k) => {
    const [c, r, m] = MATS[k];
    const mt = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
    if (k === 'lid') { mt.transparent = true; mt.opacity = 0.45; }
    return mt;
  };
  const box = (w, h, d, r = 0) => (r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d));
  const cyl = (r1, r2, h, s = 36) => new THREE.CylinderGeometry(r1, r2, h, s);
  const group = (parent) => { const g = new THREE.Group(); parent.add(g); return g; };
  function add(parent, geo, mk, part, pos = [0, 0, 0], rot = [0, 0, 0]) {
    const m = new THREE.Mesh(geo, mat(mk));
    m.position.set(...pos);
    m.rotation.set(...rot);
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.part = part;
    parent.add(m);
    (byPart[part] ||= []).push(m);
    pickable.push(m);
    return m;
  }
  const X = [0, 0, Math.PI / 2]; // rotate a y-axis cylinder onto the x axis

  const root = group(scene);
  const gBase = group(root), gBearing = group(root), turret = group(root);
  const gDisk = group(turret), gPost = group(turret), gHead = group(turret);
  const gFrame = group(turret), gCradle = group(turret), gMarker = group(turret);

  // Foot-turned axis: static lower disk, bearing, rotating upper disk
  add(gBase, cyl(30, 30, 1.8, 80), 'ply', 'axis', [0, 0.9, 0]);
  const STOP_DEG = 64;
  const stops = [-1, 1].map((s) => {
    const a = THREE.MathUtils.degToRad(STOP_DEG * s);
    return add(gBase, box(3, 4.5, 3.6, 0.3), 'wood', 'stop', [28.2 * Math.cos(a), 4.05, -28.2 * Math.sin(a)], [0, a, 0]);
  });
  const sector = new THREE.Mesh(
    new THREE.RingGeometry(31.5, 33.6, 64, 1, -Math.PI / 3, (2 * Math.PI) / 3),
    new THREE.MeshBasicMaterial({ color: 0x8a84e2, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
  );
  sector.rotation.x = -Math.PI / 2;
  sector.position.y = 0.06;
  gBase.add(sector);

  add(gBearing, box(23, 1.2, 23, 0.3), 'bearing', 'axis', [0, 2.4, 0]);
  add(gDisk, cyl(26, 26, 1.8, 80), 'ply', 'axis', [0, 3.9, 0]);
  add(gDisk, box(8, 1.6, 3, 0.3), 'wood', 'stop', [26, 5.6, 0]);
  add(gDisk, box(22, 2.5, 5, 0.3), 'wood', 'post', [0, 6.05, 0]);

  // Stand: 90 cm post
  add(gPost, box(4.4, 90, 3.8, 0.25), 'wood', 'post', [0, 49.8, 0]);

  // Pan/tilt head
  add(gHead, cyl(3.4, 3.4, 2.2), 'black', 'head', [0, 95.9, 0]);
  add(gHead, box(6.4, 3.6, 5, 0.6), 'black', 'head', [0, 98.8, 0]);
  add(gHead, box(8, 1, 6, 0.3), 'dark', 'head', [0, 101.1, 0]);
  add(gHead, cyl(0.55, 0.55, 13, 16), 'dark', 'head', [-8.6, 96.6, 0], [0, 0, THREE.MathUtils.degToRad(72)]);
  add(gHead, cyl(0.95, 0.95, 4.5, 20), 'black', 'head', [-16.92, 99.3, 0], [0, 0, THREE.MathUtils.degToRad(72)]);

  // Carrier frame: 37.5 cm board, front and middle uprights
  add(gFrame, box(37.5, 2, 6.2, 0.2), 'wood', 'frame', [10.75, 102.6, 0]);
  add(gFrame, box(4, 15.5, 3.6, 0.2), 'wood', 'frame', [26.5, 111.35, 0]);
  add(gFrame, box(3.6, 11, 3.4, 0.2), 'wood', 'frame', [8.5, 109.1, 0]);

  // Printed cradles and bands
  const AXIS_Y = 123.7;
  add(gCradle, box(7, 3.3, 7, 0.4), 'pla', 'cradle', [26.5, 120.77, 0]);
  for (const s of [-1, 1]) add(gCradle, box(7, 4.6, 1.4, 0.3), 'pla', 'cradle', [26.5, 124.6, 2.2 * s]);
  for (const s of [-1, 1]) add(gCradle, box(0.4, 0.4, 9.6), 'band', 'cradle', [26.5, 127.05, 0], [0, 0.72 * s, 0]);
  add(gCradle, box(5.2, 5, 6.4, 0.3), 'pla', 'cradle', [8.5, 117.1, 0]);
  for (const s of [-1, 1]) add(gCradle, box(5.2, 8, 1.1, 0.25), 'pla', 'cradle', [8.5, 121, 2.65 * s]);
  add(gCradle, box(0.6, 0.35, 4.95), 'band', 'cradle', [8.5, 127.15, 0]);
  for (const s of [-1, 1]) add(gCradle, box(0.6, 3.1, 0.35), 'band', 'cradle', [8.5, 125.75, 2.3 * s]);
  add(gCradle, box(3.4, 2.6, 4.2, 0.3), 'pla', 'cradle', [-7, 104.3, 0]);
  const rearBand = add(gCradle, new THREE.TorusGeometry(1.95, 0.22, 10, 28), 'band', 'cradle', [-7, 107.2, 0], [0, Math.PI / 2, 0]);
  rearBand.castShadow = false;

  // Marker: Tippmann 98 Custom, traced from side photos of the camp's marker.
  // Outlines are in reference-photo pixels: the receiver front sits at px 195, the
  // barrel axis at py 273, and 33.5 px is 1 cm. P() maps them into the model.
  const PX = 33.5, XF = 20;
  const P = ([px, py]) => new THREE.Vector2(XF - (px - 195) / PX, (273 - py) / PX);
  function prof(outer, depth, { holes = [], bevel = 0.22 } = {}) {
    const sh = new THREE.Shape(outer.map(P));
    for (const h of holes) sh.holes.push(new THREE.Path(h.map(P)));
    const core = Math.max(0.05, depth - 2 * bevel);
    const g = new THREE.ExtrudeGeometry(sh, { depth: core, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 10 });
    g.translate(0, AXIS_Y, -core / 2);
    return g;
  }
  const M = gMarker;
  const ZR = [Math.PI / 2, 0, 0]; // y-axis cylinder onto the z axis
  // receiver, lower trigger housing, front grip, pistol grip, trigger guard
  add(M, prof([[197, 195], [1158, 195], [1180, 212], [1184, 300], [1182, 362], [1170, 410], [400, 410], [228, 402], [204, 388], [196, 366]], 4.2, { bevel: 0.35 }), 'black', 'marker');
  add(M, prof([[680, 404], [962, 404], [962, 430], [690, 430]], 3.6), 'black', 'marker');
  add(M, prof([[262, 404], [405, 404], [408, 440], [398, 470], [396, 545], [305, 545], [300, 520], [288, 512], [296, 492], [284, 482], [292, 462], [278, 452], [284, 432], [264, 425]], 3.6), 'black', 'marker');
  add(M, prof([[305, 538], [398, 538], [438, 560], [462, 620], [470, 690], [455, 715], [345, 718], [330, 700], [336, 676], [322, 656], [330, 630], [316, 606], [322, 580], [306, 560]], 3.9, { bevel: 0.45 }), 'grip', 'marker');
  add(M, prof([[890, 404], [1172, 404], [1178, 470], [1192, 600], [1208, 735], [1200, 768], [1010, 770], [996, 735], [984, 712], [990, 690], [972, 668], [978, 640], [962, 616], [966, 590], [948, 566], [952, 540], [930, 515], [915, 470], [898, 440]], 3.4, { bevel: 0.4 }), 'black', 'marker');
  add(M, prof([[955, 425], [1165, 425], [1176, 520], [1190, 640], [1196, 740], [1150, 752], [1090, 752], [1060, 680], [1030, 600], [1000, 530], [975, 470]], 3.9, { bevel: 0.3 }), 'grip', 'marker');
  add(M, prof([[712, 410], [900, 410], [900, 530], [738, 530], [712, 508]], 1.5, { holes: [[[732, 426], [884, 426], [884, 514], [744, 514], [732, 500]]], bevel: 0.15 }), 'black', 'marker');
  // top rail and rear sight
  add(M, box(21.8, 0.5, 2.4, 0.1), 'dark', 'marker', [2.4, 126.3, 0]);
  for (let i = 0; i < 21; i++) add(M, box(0.55, 0.45, 2.5, 0.08), 'black', 'marker', [13 - i * 1.05, 126.75, 0]);
  add(M, box(1.2, 1, 1.6, 0.2), 'black', 'marker', [-8.9, 126.6, 0]);
  // cocking handle, cocking pin, cross-bolt safety
  add(M, box(0.9, 2.4, 1.6, 0.25), 'steel', 'marker', [-9.95, 122.15, 0]);
  add(M, cyl(0.3, 0.3, 4.9, 12), 'steel', 'marker', [-3, 122.25, 0], ZR);
  add(M, cyl(0.38, 0.38, 4.7, 14), 'dark', 'marker', [-1.2, 120.05, 0], ZR);
  // printed side markings, mirrored so both sides read correctly
  const decalW = (1184 - 195) / PX, decalH = (412 - 195) / PX;
  for (const s of [1, -1]) {
    const tex = new THREE.CanvasTexture(sideDecal(s > 0));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const dm = new THREE.Mesh(new THREE.PlaneGeometry(decalW, decalH), new THREE.MeshStandardMaterial({
      map: tex, transparent: true, depthWrite: false, roughness: 0.5, metalness: 0.15, polygonOffset: true, polygonOffsetFactor: -2,
    }));
    dm.position.set(XF - decalW / 2, AXIS_Y + (273 - (195 + 412) / 2) / PX, 2.115 * s);
    if (s < 0) dm.rotation.y = Math.PI;
    dm.userData.part = 'marker';
    M.add(dm);
    byPart.marker.push(dm);
  }
  // barrel: threaded collar, 16 cm tube, ported tip
  add(M, cyl(1.65, 1.65, 1.6), 'dark', 'marker', [20.6, AXIS_Y, 0], X);
  add(M, cyl(1.28, 1.28, 16), 'black', 'marker', [29.4, AXIS_Y, 0], X);
  add(M, cyl(1.52, 1.52, 3.4), 'dark', 'marker', [39.1, AXIS_Y, 0], X);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) add(M, cyl(0.26, 0.26, 0.2, 12), 'void', 'marker', [37.95 + i * 0.75, AXIS_Y, s * 1.47], ZR);
  add(M, cyl(0.88, 0.88, 0.1, 24), 'void', 'marker', [40.82, AXIS_Y, 0], X);
  // trigger, pivoting inside the guard
  const trigPivot = group(M);
  const tp = P([840, 425]);
  trigPivot.position.set(tp.x, AXIS_Y + tp.y, 0);
  const trigGeo = prof([[838, 426], [856, 426], [852, 460], [858, 498], [846, 502], [838, 470], [836, 446]], 0.9, { bevel: 0.1 });
  trigGeo.translate(-trigPivot.position.x, -trigPivot.position.y, 0);
  add(trigPivot, trigGeo, 'dark', 'marker');
  // ASA, neck and CO2 tank, angled back and slightly down
  const dir = new THREE.Vector3(-Math.cos(0.14), -Math.sin(0.14), 0);
  const asaC = new THREE.Vector3(-9, 106.9, 0);
  const along = (d) => asaC.clone().addScaledVector(dir, d);
  const tankRot = [0, 0, Math.PI / 2 - 0.14];
  add(M, cyl(1.7, 1.7, 5), 'dark', 'marker', along(0).toArray(), tankRot);
  add(M, cyl(1.2, 1.2, 2.2), 'steel', 'marker', along(3.6).toArray(), tankRot);
  add(M, cyl(2.9, 2.9, 21), 'tank', 'marker', along(15.2).toArray(), tankRot);
  add(M, new THREE.SphereGeometry(2.9, 28, 16), 'tank', 'marker', along(25.7).toArray());
  add(M, new THREE.SphereGeometry(2.9, 28, 16), 'tank', 'marker', along(4.7).toArray());
  // braided hose from the front of the trigger guard down and back to the ASA
  const hose = new THREE.CatmullRomCurve3([
    new THREE.Vector3(6.3, 118.6, 1.2), new THREE.Vector3(6.6, 114, 1.5), new THREE.Vector3(6, 110, 1.8),
    new THREE.Vector3(4.2, 107.6, 2), new THREE.Vector3(0, 107, 2), new THREE.Vector3(-4, 107, 1.6), new THREE.Vector3(-6.2, 107.1, 1),
  ]);
  add(M, new THREE.TubeGeometry(hose, 60, 0.4, 10), 'hose', 'marker');
  add(M, cyl(0.55, 0.55, 1.3, 14), 'steel', 'marker', [6.3, 118.4, 1.2]);
  add(M, cyl(0.55, 0.55, 1.3, 14), 'steel', 'marker', [-5.9, 107.1, 1], X);
  // feed elbow and hopper (lid faces back and up, as on the camp's marker)
  add(M, cyl(1.7, 1.7, 7.4), 'dark', 'marker', [15.3, 129.7, 0]);
  add(M, cyl(2.05, 2.05, 2, 28), 'black', 'marker', [15.3, 127.4, 0]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    add(M, box(0.35, 1.8, 0.5), 'dark', 'marker', [15.3 + 2.1 * Math.cos(a), 127.4, 2.1 * Math.sin(a)], [0, -a, 0]);
  }
  const gHopper = group(M);
  gHopper.position.set(17.8, 139.2, 0);
  const HOP = [[0, 0], [2.4, 0.4], [4.3, 1.5], [5.8, 3.2], [6.7, 5.5], [6.95, 8.2], [6.8, 11], [6.3, 14], [5.7, 17], [5.25, 19.6], [5.1, 21.6], [5.35, 22.6], [5.35, 23.4], [0, 23.4]];
  const hopGeo = new THREE.LatheGeometry(HOP.map(([r, t]) => new THREE.Vector2(r, t)), 56);
  hopGeo.translate(0, -11.7, 0);
  const HOP_TILT = THREE.MathUtils.degToRad(84);
  const shell = add(gHopper, hopGeo, 'black', 'marker', [0, 0, 0], [0, 0, HOP_TILT]);
  shell.scale.z = 0.86;
  const gLid = group(gHopper);
  gLid.position.set(-Math.sin(HOP_TILT) * 11.9, Math.cos(HOP_TILT) * 11.9, 0);
  gLid.rotation.z = THREE.MathUtils.degToRad(164);
  add(gLid, new THREE.TorusGeometry(5.25, 0.4, 12, 44), 'dark', 'marker', [0, 0, 0], [0, Math.PI / 2, 0]).scale.x = 0.86;
  const lid = add(gLid, cyl(5.25, 5.25, 0.4, 44), 'lid', 'marker', [0.3, 0, 0], X);
  lid.scale.z = 0.86;
  lid.castShadow = false;
  add(gLid, box(0.8, 1.2, 2.2, 0.2), 'dark', 'marker', [0.4, -5.2, 0]);

  // Trigger extension: printed clamp + 25.5 cm plywood lever, pivoting at the trigger
  const gLever = group(gMarker);
  gLever.position.set(0.45, 116.9, 0);
  const LEVER_REST = 0.5, LEVER_PULL = 0.28;
  gLever.rotation.z = LEVER_REST;
  add(gLever, box(1.8, 3.2, 1.6, 0.3), 'pla', 'lever', [0, -1.3, 0]);
  add(gLever, box(2.6, 4.2, 2.2, 0.4), 'pla', 'lever', [0, -2.4, 1.9]);
  add(gLever, box(1, 25.5, 2.6, 0.3), 'ply', 'lever', [0, -15.4, 4]);

  // ---------- explode / assemble ----------
  const EXPLODE = [
    [gBearing, 0, 3, 0], [gDisk, 0, 7, 0], [gPost, 0, 12, 0], [gHead, 0, 18, 0],
    [gFrame, 0, 25, 0], [gCradle, 0, 34, 0], [gMarker, 0, 47, 0], [gHopper, 0, 11, 0], [gLever, 0, -4, 14],
  ].map(([g, x, y, z]) => ({ g, base: g.position.clone(), off: new THREE.Vector3(x, y, z) }));
  let explode = 0, explodeTarget = 0;

  // ---------- UI ----------
  const info = document.getElementById('pv-info'), infoT = document.getElementById('pv-info-t'), infoD = document.getElementById('pv-info-d');
  const partsBar = document.getElementById('pv-parts');
  const chips = {};
  for (const [k, [label]] of Object.entries(PARTS)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = label.split(' · ')[0];
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => select(selected === k ? null : k));
    partsBar.appendChild(b);
    chips[k] = b;
  }
  let selected = null;
  const HILITE = new THREE.Color(0x8a84e2);
  function select(k) {
    selected = k;
    for (const [p, meshes] of Object.entries(byPart)) {
      // Emissive alone barely shows on pale wood and white PLA, so also tint the
      // base colour toward periwinkle: light parts turn lilac, dark parts glow.
      for (const m of meshes) {
        const mt = m.material, on = p === k;
        mt.userData.base ||= mt.color.clone();
        mt.color.copy(mt.userData.base);
        if (on) mt.color.lerp(HILITE, 0.55 + 0.4 * mt.userData.base.getHSL({}).l);
        mt.emissive.setHex(on ? 0x6a63d6 : 0x000000);
        mt.emissiveIntensity = on ? 0.5 : 0;
      }
    }
    for (const [p, b] of Object.entries(chips)) b.setAttribute('aria-pressed', p === k ? 'true' : 'false');
    if (k) { infoT.textContent = PARTS[k][0]; infoD.textContent = PARTS[k][1]; info.hidden = false; } else info.hidden = true;
  }

  const aim = document.getElementById('pv-aim'), aimOut = document.getElementById('pv-aim-out');
  let aimDeg = 0, aimTarget = 0, stopFlash = 0;
  aim.addEventListener('input', () => {
    aimTarget = Number(aim.value);
    aimOut.textContent = `${aimTarget > 0 ? '+' : ''}${aimTarget}°`;
    if (Math.abs(aimTarget) >= 60) stopFlash = 1;
    stopIntro();
  });

  // Taken apart, the stack is taller: frame it from a little higher and farther back.
  const EXPLODED_TARGET = new THREE.Vector3(6, 102, 0);
  let camAnim = null;
  function flyTo(toP, toT) {
    camAnim = { t0: performance.now(), fromP: camera.position.clone(), fromT: controls.target.clone(), toP, toT };
    // Drop any leftover orbit momentum and hold input until the move finishes,
    // so a recent drag or zoom can't pull the camera back off course.
    controls.enabled = false;
    controls._sphericalDelta?.set(0, 0, 0);
    controls._panOffset?.set(0, 0, 0);
    if ('_scale' in controls) controls._scale = 1;
  }
  function homeFor(exploded) {
    const t = exploded ? EXPLODED_TARGET : TARGET;
    return [t.clone().add(homePos().sub(TARGET).multiplyScalar(exploded ? 1.26 : 1)), t.clone()];
  }

  const explodeBtn = document.getElementById('pv-explode');
  function setExplode(on) {
    explodeTarget = on ? 1 : 0;
    explodeBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    explodeBtn.textContent = on ? 'Put together' : 'Take apart';
    flyTo(...homeFor(on));
  }
  explodeBtn.addEventListener('click', () => { setExplode(!explodeTarget); stopIntro(); });

  let pull = 0, pullT = -1, fired = false;
  document.getElementById('pv-fire').addEventListener('click', () => {
    if (explodeTarget) setExplode(false);
    if (pullT < 0) { pullT = 0; fired = false; }
    stopIntro();
  });

  // Reset puts everything back: aim centred, assembled, nothing selected, home camera.
  document.getElementById('pv-reset').addEventListener('click', () => {
    aimTarget = 0;
    aim.value = '0';
    aimOut.textContent = '0°';
    select(null);
    stopIntro();
    setExplode(false);
  });

  function stopIntro() { controls.autoRotate = false; }
  canvas.addEventListener('pointerdown', (e) => {
    stopIntro();
    controls.enableZoom = true;
    downAt = [e.clientX, e.clientY];
  });
  canvas.addEventListener('pointerleave', () => { controls.enableZoom = false; });

  // click (not drag) on the model selects a part
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let downAt = null;
  canvas.addEventListener('pointerup', (e) => {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickable, false)[0];
    select(hit ? (hit.object.userData.part === selected ? null : hit.object.userData.part) : null);
  });

  // ---------- paintballs ----------
  const balls = [], splats = [];
  const ballGeo = new THREE.SphereGeometry(0.9, 16, 12);
  const ballMat = new THREE.MeshStandardMaterial({ color: 0x8a84e2, emissive: 0x4b45a8, emissiveIntensity: 0.6, roughness: 0.3 });
  function fire() {
    const muzzle = gMarker.localToWorld(new THREE.Vector3(41.4, AXIS_Y, 0));
    const ahead = gMarker.localToWorld(new THREE.Vector3(42.4, AXIS_Y, 0)).sub(muzzle).normalize();
    const b = new THREE.Mesh(ballGeo, ballMat);
    b.position.copy(muzzle);
    b.castShadow = true;
    b.userData.v = ahead.multiplyScalar(1500);
    scene.add(b);
    balls.push(b);
  }

  // ---------- sizing ----------
  function homePos() {
    const a = camera.aspect;
    const k = a < 0.9 ? 0.98 : 0.94;
    return TARGET.clone().add(HOME.clone().sub(TARGET).multiplyScalar(k));
  }
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const first = camera.aspect === 1;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (first) camera.position.copy(homePos());
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  // ---------- loop (only while on screen) ----------
  let visible = true;
  new IntersectionObserver((es) => { visible = es.some((e) => e.isIntersecting); }).observe(stage);
  const clock = new THREE.Clock();
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!visible || document.hidden) return;

    // aim the turret, never past the 120 degree window
    aimDeg += (aimTarget - aimDeg) * Math.min(1, dt * 7);
    turret.rotation.y = THREE.MathUtils.degToRad(THREE.MathUtils.clamp(aimDeg, -60, 60));
    stopFlash = Math.max(0, stopFlash - dt * 1.6);
    for (const s of stops) {
      if (selected === 'stop') continue;
      s.material.emissive.setHex(0xb7d3f2);
      s.material.emissiveIntensity = stopFlash * 0.9;
    }

    // explode
    explode += (explodeTarget - explode) * Math.min(1, dt * 5);
    for (const { g, base, off } of EXPLODE) g.position.copy(base).addScaledVector(off, explode);

    // trigger pull: press 0.16 s, hold 0.1 s, release 0.3 s
    if (pullT >= 0) {
      pullT += dt;
      if (pullT < 0.16) pull = ease(pullT / 0.16);
      else if (pullT < 0.26) { pull = 1; if (!fired) { fired = true; fire(); } }
      else if (pullT < 0.56) pull = 1 - ease((pullT - 0.26) / 0.3);
      else { pull = 0; pullT = -1; }
      gLever.rotation.z = LEVER_REST - LEVER_PULL * pull;
      trigPivot.rotation.z = -0.35 * pull;
    }

    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      b.userData.v.y -= 981 * dt;
      b.position.addScaledVector(b.userData.v, dt);
      if (b.position.y < 0.9 || b.position.length() > 2400) {
        if (b.position.length() < 2400) {
          const s = new THREE.Mesh(new THREE.CircleGeometry(3.2, 24), new THREE.MeshBasicMaterial({ color: 0x8a84e2, transparent: true, opacity: 0.85 }));
          s.rotation.x = -Math.PI / 2;
          s.position.set(b.position.x, 0.08, b.position.z);
          scene.add(s);
          splats.push({ m: s, t: 0 });
        }
        scene.remove(b);
        balls.splice(i, 1);
      }
    }
    for (let i = splats.length - 1; i >= 0; i--) {
      const s = splats[i];
      s.t += dt;
      s.m.material.opacity = Math.max(0, 0.85 * (1 - s.t / 3));
      if (s.t > 3) { scene.remove(s.m); s.m.geometry.dispose(); s.m.material.dispose(); splats.splice(i, 1); }
    }

    if (camAnim) {
      camAnim.t = Math.min(1, (performance.now() - camAnim.t0) / 700);
      const k = ease(camAnim.t);
      camera.position.lerpVectors(camAnim.fromP, camAnim.toP, k);
      controls.target.lerpVectors(camAnim.fromT, camAnim.toT, k);
      if (camAnim.t >= 1) { camAnim = null; controls.enabled = true; }
    }
    controls.update();
    renderer.render(scene, camera);
  }
  frame();
}
