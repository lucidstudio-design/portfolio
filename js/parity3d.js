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
  steel: [0xb9c0c8, 0.3, 0.9], band: [0xc29a5f, 0.85, 0], bearing: [0x3a3e46, 0.35, 0.8], lid: [0xdfe3ea, 0.12, 0],
};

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
  const grid = new THREE.GridHelper(320, 16, 0x3c3c48, 0x25252d);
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
  add(gHead, cyl(0.95, 0.95, 4.5, 20), 'black', 'head', [-15.2, 94.6, 0], [0, 0, THREE.MathUtils.degToRad(72)]);

  // Carrier frame: 37.5 cm board, front and middle uprights
  add(gFrame, box(37.5, 2, 6.2, 0.2), 'wood', 'frame', [10.75, 102.6, 0]);
  add(gFrame, box(4, 15.5, 3.6, 0.2), 'wood', 'frame', [26.5, 111.35, 0]);
  add(gFrame, box(3.6, 11, 3.4, 0.2), 'wood', 'frame', [8.5, 109.1, 0]);

  // Printed cradles and bands
  const AXIS_Y = 123.7;
  add(gCradle, box(7, 3.2, 7, 0.4), 'pla', 'cradle', [26.5, 120.7, 0]);
  for (const s of [-1, 1]) add(gCradle, box(7, 4.6, 1.4, 0.3), 'pla', 'cradle', [26.5, 124.6, 2.2 * s]);
  for (const s of [-1, 1]) add(gCradle, box(0.4, 0.4, 9.6), 'band', 'cradle', [26.5, 127.05, 0], [0, 0.72 * s, 0]);
  add(gCradle, box(5.2, 2.4, 6.4, 0.3), 'pla', 'cradle', [8.5, 115.8, 0]);
  for (const s of [-1, 1]) add(gCradle, box(5.2, 8, 1.1, 0.25), 'pla', 'cradle', [8.5, 121, 2.65 * s]);
  add(gCradle, box(0.6, 0.35, 6), 'band', 'cradle', [8.5, 127.7, 0]);
  for (const s of [-1, 1]) add(gCradle, box(0.6, 2.8, 0.35), 'band', 'cradle', [8.5, 126.3, 3.0 * s]);
  add(gCradle, box(3.4, 2.6, 4.2, 0.3), 'pla', 'cradle', [-7, 104.9, 0]);
  const rearBand = add(gCradle, new THREE.TorusGeometry(1.95, 0.22, 10, 28), 'band', 'cradle', [-7, 107.8, 0], [0, Math.PI / 2, 0]);
  rearBand.castShadow = false;

  // Marker: Tippmann 98 Custom (simplified)
  add(gMarker, cyl(1.35, 1.35, 30), 'black', 'marker', [26, AXIS_Y, 0], X);
  add(gMarker, cyl(1.55, 1.55, 1.2), 'dark', 'marker', [40.6, AXIS_Y, 0], X);
  add(gMarker, cyl(1.95, 1.95, 3), 'dark', 'marker', [12.5, AXIS_Y, 0], X);
  add(gMarker, box(22, 10.5, 4.2, 0.8), 'black', 'marker', [1, 122.25, 0]);
  add(gMarker, box(16, 1, 2.3, 0.2), 'dark', 'marker', [2, 128, 0]);
  for (let i = 0; i < 10; i++) add(gMarker, box(0.55, 0.5, 2.4), 'black', 'marker', [-5.2 + i * 1.6, 128.6, 0]);
  add(gMarker, box(2, 6, 3.6, 0.4), 'dark', 'marker', [-10.6, 123.5, 0]);
  add(gMarker, box(3, 9, 3.4, 1.1), 'black', 'marker', [4.5, 112.5, 0], [0, 0, 0.08]);
  add(gMarker, box(5.5, 0.6, 1.2, 0.2), 'dark', 'marker', [-1.4, 112.4, 0]);
  add(gMarker, box(0.6, 4.6, 1.2, 0.2), 'dark', 'marker', [1.1, 114.7, 0]);
  const grip = add(gMarker, box(3.4, 11.5, 3.8, 1.1), 'black', 'marker', [-4.2, 111.6, 0], [0, 0, -0.26]);
  grip.userData.part = 'marker';
  // trigger, pivoting at the receiver
  const trigPivot = group(gMarker);
  trigPivot.position.set(-0.5, 117, 0);
  add(trigPivot, box(0.7, 3.8, 1, 0.2), 'steel', 'marker', [0, -1.9, 0]);
  // ASA, neck and CO2 tank, angled back and slightly down
  const dir = new THREE.Vector3(-Math.cos(0.14), -Math.sin(0.14), 0);
  const asaC = new THREE.Vector3(-7, 107.8, 0);
  const along = (d) => asaC.clone().addScaledVector(dir, d);
  const tankRot = [0, 0, Math.PI / 2 - 0.14];
  add(gMarker, cyl(1.7, 1.7, 5), 'dark', 'marker', along(0).toArray(), tankRot);
  add(gMarker, cyl(1.2, 1.2, 2.2), 'steel', 'marker', along(3.6).toArray(), tankRot);
  add(gMarker, cyl(2.9, 2.9, 21), 'tank', 'marker', along(15.2).toArray(), tankRot);
  add(gMarker, new THREE.SphereGeometry(2.9, 28, 16), 'tank', 'marker', along(25.7).toArray());
  add(gMarker, new THREE.SphereGeometry(2.9, 28, 16), 'tank', 'marker', along(4.7).toArray());
  // braided hose from the foregrip to the ASA
  const hose = new THREE.CatmullRomCurve3([
    new THREE.Vector3(4.5, 108.4, 1.3), new THREE.Vector3(3, 105.2, 1.9), new THREE.Vector3(-2, 104.6, 2.2),
    new THREE.Vector3(-5.8, 106.2, 1.7), new THREE.Vector3(-6.8, 107.7, 1.2),
  ]);
  add(gMarker, new THREE.TubeGeometry(hose, 40, 0.38, 10), 'steel', 'marker');
  // feed neck and hopper
  add(gMarker, cyl(1.7, 1.7, 5.5), 'dark', 'marker', [9, 131.2, 0]);
  const gHopper = group(gMarker);
  gHopper.position.set(4.5, 141.3, 0);
  gHopper.rotation.z = 0.12;
  const shell = add(gHopper, new THREE.SphereGeometry(1, 48, 28), 'black', 'marker');
  shell.scale.set(13, 7.8, 7.6);
  add(gHopper, new THREE.TorusGeometry(5.1, 0.4, 12, 40), 'dark', 'marker', [12.2, 0.4, 0], [0, Math.PI / 2, 0]);
  const lid = add(gHopper, cyl(5.1, 5.1, 0.5, 40), 'lid', 'marker', [12.4, 0.4, 0], X);
  lid.castShadow = false;

  // Trigger extension: printed clamp + 25.5 cm plywood lever, pivoting at the trigger
  const gLever = group(gMarker);
  gLever.position.set(-0.5, 117, 0);
  const LEVER_REST = 0.5, LEVER_PULL = 0.28;
  gLever.rotation.z = LEVER_REST;
  add(gLever, box(2.6, 4.2, 2.6, 0.4), 'pla', 'lever', [0, -2.4, 0]);
  add(gLever, box(2.6, 4.2, 2.6, 0.4), 'pla', 'lever', [0, -2.6, 2.2]);
  add(gLever, box(1, 25.5, 2.6, 0.3), 'ply', 'lever', [0, -17.4, 4]);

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
  function select(k) {
    selected = k;
    for (const [p, meshes] of Object.entries(byPart)) {
      for (const m of meshes) {
        m.material.emissive.setHex(p === k ? 0x8a84e2 : 0x000000);
        m.material.emissiveIntensity = p === k ? 0.55 : 0;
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
    camAnim = { t: 0, fromP: camera.position.clone(), fromT: controls.target.clone(), toP, toT };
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

  document.getElementById('pv-reset').addEventListener('click', () => flyTo(...homeFor(explodeTarget === 1)));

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
    const k = a < 0.9 ? 0.92 : 0.86;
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
      camAnim.t = Math.min(1, camAnim.t + dt / 0.7);
      const k = ease(camAnim.t);
      camera.position.lerpVectors(camAnim.fromP, camAnim.toP, k);
      controls.target.lerpVectors(camAnim.fromT, camAnim.toT, k);
      if (camAnim.t >= 1) camAnim = null;
    }
    controls.update();
    renderer.render(scene, camera);
  }
  frame();
}
