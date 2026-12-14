/* 3D model viewer – a portal-frame hall built from the prototype's assemblies */
import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';

const members = [];
const add = (asm, a, b, s = .3) => members.push({ asm, a, b, s });
const H = 7.5, R = 9.5, SPAN = 24, BAY = 6;
const roofY = z => H + (R - H) * (1 - Math.abs(z - SPAN / 2) / (SPAN / 2));
const colA = ['C-101', 'C-102', 'C-402', 'C-401', 'C-562', 'C-562', 'C-563'];
const rafA = ['B-110', 'B-110', 'B-402', 'B-401', 'B-562', 'B-561', 'G-570'];
for (let g = 0; g < 7; g++) {
  const x = g * BAY;
  add(colA[g], [x, 0, 0], [x, H, 0], .4); add(colA[g], [x, 0, SPAN], [x, H, SPAN], .4);
  add(rafA[g], [x, H, 0], [x, R, SPAN / 2], .34); add(rafA[g], [x, R, SPAN / 2], [x, H, SPAN], .34);
}
[6, 12, 18].forEach(z => add('C-563', [36, 0, z], [36, roofY(z), z], .3));
for (let b = 0; b < 6; b++) {
  const x0 = b * BAY, x1 = x0 + BAY;
  [0.6, 4, 8, 12, 16, 20, 23.4].forEach(z => add(b < 4 ? 'PU-410' : 'PU-571', [x0, roofY(z) + .25, z], [x1, roofY(z) + .25, z], .16));
  [0, SPAN].forEach(z => {
    add(b === 0 ? 'TB-130' : b < 3 ? 'ER-420' : 'ER-575', [x0, H, z], [x1, H, z], .24);
    [2.5, 5].forEach(y => add(b < 3 ? 'WR-430' : 'WR-580', [x0, y, z], [x1, y, z], .14));
  });
}
[0, SPAN].forEach(z => { add('BR-120', [0, 0, z], [6, H, z], .1); add('BR-120', [6, 0, z], [0, H, z], .1); });
const roofX = (asm, x0) => [[0, 12], [12, 24]].forEach(([z0, z1]) => { add(asm, [x0, roofY(z0) + .1, z0], [x0 + 6, roofY(z1) + .1, z1], .1); add(asm, [x0 + 6, roofY(z0) + .1, z0], [x0, roofY(z1) + .1, z1], .1); });
roofX('BR-121', 0); roofX('BR-440', 12); roofX('BR-590', 30);
// mezzanine + stair
const MZ = 3.2;
[[1, 2], [6, 2], [11, 2], [1, 10], [6, 10], [11, 10]].forEach(([x, z]) => add('MC-702', [x, 0, z], [x, MZ, z], .22));
[2, 10].forEach(z => { add('MB-701', [1, MZ, z], [6, MZ, z], .24); add('MB-701', [6, MZ, z], [11, MZ, z], .24); });
[1, 6, 11].forEach(x => add('MJ-703', [x, MZ, 2], [x, MZ, 10], .22));
[3, 4.2].forEach(z => { add('ST-710', [11, MZ, z], [15.5, 0, z], .18); add('HR-730', [11, MZ + 1, z], [15.5, 1, z], .06); });
for (let i = 1; i <= 6; i++) { const t = i / 7; add('TR-720', [11 + 4.5 * t, MZ * (1 - t), 3], [11 + 4.5 * t, MZ * (1 - t), 4.2], .12); }

let renderer, scene, camera, controls, meshes = [], root, cbs = {}, selAsm = null, isoOn = false, hover = null, anim = null, labelEl, ro;
const box = new THREE.BoxGeometry(1, 1, 1);
const up = new THREE.Vector3(0, 1, 0);
const HOME = { pos: new THREE.Vector3(-22, 30, 52), tgt: new THREE.Vector3(18, 3, 12) };

function init() {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(38, 1, .1, 500);
  camera.position.copy(HOME.pos);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc8ccd2, 1.6));
  const d = new THREE.DirectionalLight(0xffffff, 1.4); d.position.set(-20, 40, 30); scene.add(d);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 44), new THREE.MeshBasicMaterial({ color: 0xe9ecef }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(18, -.02, 12); scene.add(ground);
  const grid = new THREE.GridHelper(60, 20, 0xd5d9de, 0xdde1e5); grid.position.set(18, 0, 12); scene.add(grid);
  root = new THREE.Group(); scene.add(root);
  members.forEach((m, i) => {
    const a = new THREE.Vector3(...m.a), b = new THREE.Vector3(...m.b), dir = b.clone().sub(a), len = dir.length();
    const mat = new THREE.MeshLambertMaterial({ color: 0x0070ce, transparent: true, opacity: 1 });
    const mesh = new THREE.Mesh(box, mat);
    mesh.scale.set(m.s, len, m.s); mesh.position.copy(a.clone().add(b).multiplyScalar(.5));
    mesh.quaternion.setFromUnitVectors(up, dir.normalize());
    mesh.userData = { asm: m.asm, i }; root.add(mesh); meshes.push(mesh);
  });
  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(HOME.tgt); controls.enableDamping = true; controls.dampingFactor = .12; controls.maxDistance = 140; controls.minDistance = 3; controls.maxPolarAngle = Math.PI / 2 - .03;
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null;
  const pick = e => { const r = renderer.domElement.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, camera); return ray.intersectObjects(meshes.filter(m => m.visible && (!isoOn || m.userData.asm === selAsm)))[0]?.object; };
  renderer.domElement.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
  renderer.domElement.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; const o = pick(e); cbs.onSelect?.(o ? o.userData.asm : null, o ? o.userData.i : null); });
  renderer.domElement.addEventListener('pointermove', e => { const o = pick(e); const a = o?.userData.asm || null; if (a !== hover) { hover = a; paint(); renderer.domElement.style.cursor = a ? 'pointer' : 'grab'; } });
  renderer.domElement.addEventListener('pointerleave', () => { hover = null; paint(); });
  loop();
}
function loop() {
  requestAnimationFrame(loop);
  if (!renderer.domElement.isConnected) return;
  if (anim) { const t = Math.min(1, (performance.now() - anim.t0) / 700), k = 1 - Math.pow(1 - t, 3); camera.position.lerpVectors(anim.p0, anim.p1, k); controls.target.lerpVectors(anim.g0, anim.g1, k); if (t >= 1) anim = null; }
  controls.update(); renderer.render(scene, camera); placeLabel();
}
function placeLabel() {
  if (!labelEl) return;
  const ms = meshes.filter(m => m.userData.asm === selAsm && m.visible);
  if (!ms.length) { labelEl.style.display = 'none'; return; }
  const m = cbs.focusIdx != null ? meshes[cbs.focusIdx] : ms[0];
  const v = m.position.clone(); v.y += .4; v.project(camera);
  const r = renderer.domElement;
  labelEl.style.display = v.z < 1 ? 'block' : 'none';
  labelEl.style.left = ((v.x + 1) / 2 * r.clientWidth) + 'px'; labelEl.style.top = ((1 - v.y) / 2 * r.clientHeight) + 'px';
}
function paint() {
  meshes.forEach(m => {
    const a = m.userData.asm, vis = cbs.visible ? cbs.visible(a) : true; m.visible = vis;
    const sel = a === selAsm, c = sel ? 0xb1051d : (cbs.colorOf ? cbs.colorOf(a) : 0x0070ce);
    m.material.color.set(c);
    if (a === hover && !sel) m.material.color.offsetHSL(0, 0, .15);
    const ghost = isoOn && !sel; m.material.opacity = ghost ? .06 : 1; m.material.depthWrite = !ghost;
  });
}
function frame(list, pad = 1.35, keepDir = true) {
  const b = new THREE.Box3(); list.forEach(m => b.expandByObject(m));
  const c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length() / 2;
  const dist = Math.max(5, r * pad / Math.sin(camera.fov * Math.PI / 360));
  const dir = keepDir ? camera.position.clone().sub(controls.target).normalize() : HOME.pos.clone().sub(HOME.tgt).normalize();
  anim = { t0: performance.now(), p0: camera.position.clone(), p1: c.clone().add(dir.multiplyScalar(dist)), g0: controls.target.clone(), g1: c };
}
window.M3 = {
  mount(el, o) {
    if (!renderer) init();
    cbs = o; el.prepend(renderer.domElement); labelEl = el.querySelector('.mlabel');
    const size = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    ro?.disconnect(); ro = new ResizeObserver(size); ro.observe(el); size();
    selAsm = o.sel; isoOn = !!o.iso; paint();
    if (o.focusOnMount && selAsm) { const ms = meshes.filter(m => m.userData.asm === selAsm); frame(o.focusIdx != null ? [meshes[o.focusIdx]] : ms, o.iso ? 1.6 : 2.4); }
  },
  set(o) { Object.assign(cbs, o); if ('sel' in o) selAsm = o.sel; if ('iso' in o) isoOn = o.iso; paint(); },
  focus(asm, idx, tight) { const ms = idx != null ? [meshes[idx]] : meshes.filter(m => m.userData.asm === asm); if (ms.length) frame(ms, tight ? 1.6 : 2.4); },
  instances: asm => meshes.filter(m => m.userData.asm === asm).map(m => m.userData.i),
  fit() { frame(meshes.filter(m => m.visible), 1.05); },
  reset() { anim = { t0: performance.now(), p0: camera.position.clone(), p1: HOME.pos.clone(), g0: controls.target.clone(), g1: HOME.tgt.clone() }; },
  zoom(f) { const d = camera.position.clone().sub(controls.target); anim = { t0: performance.now(), p0: camera.position.clone(), p1: controls.target.clone().add(d.multiplyScalar(f)), g0: controls.target.clone(), g1: controls.target.clone() }; },
  asms: () => [...new Set(members.map(m => m.asm))],
};
window.dispatchEvent(new Event('m3ready'));
