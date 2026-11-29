import * as T from 'https://cdn.jsdelivr.net/npm/three@0.162.0/build/three.module.js';
import { buildStructure, buildingTheme, districtSizes } from './district-models.js';

const layouts = [
  [0, -2.4], [-2.6, -5.6], [2.6, -5.6], [-2.6, .65], [2.65, .65], [-5.65, -5.6],
  [5.7, -5.6], [-5.7, -2.4], [5.7, -2.4], [-5.7, .65], [5.7, .65], [-2.55, 3.95],
  [2.55, 3.95], [-5.7, 5], [5.7, 5], [-2.55, 7.1], [2.55, 7.1],
];
const metal = (color, metalness = .68, roughness = .37) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
const light = color => new T.MeshBasicMaterial({ color });

export function mountMotherboard(canvas, view, select, skins) {
  const small = matchMedia('(pointer: coarse)').matches;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new T.WebGLRenderer({ canvas, antialias: !small, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.35 : 1.75));
  const scene = new T.Scene();
  scene.background = new T.Color(0x07101a);
  scene.fog = new T.FogExp2(0x07101a, .026);
  const camera = new T.PerspectiveCamera(39, 1, .1, 90);
  const hemi = new T.HemisphereLight(0xd6eaff, 0x304b41, 2.15);
  scene.add(hemi);
  for (const [color, intensity, x, y, z] of [
    [0xe3faff, 3.1, -4, 9, 3], [0x36eadf, 1.6, 6, 5, -7], [0x91ff36, 1, -8, 3, -5],
  ]) {
    const source = new T.DirectionalLight(color, intensity);
    source.position.set(x, y, z);
    scene.add(source);
  }

  const surface = metal(0x202932, .12, .88);
  const paving = metal(0x35434e, .17, .72);
  const road = metal(0x141d25, .15, .8);
  const curb = metal(0x697a84, .42, .63);
  const foundation = metal(0x182631, .27, .68);
  const trimPaint = light(0x82764f);
  const pathLamp = light(0x6cbaa8);
  const traceGreen = light(0x446e59);
  const traceCyan = light(0x287589);
  const noise = new Uint8Array(64 * 64 * 4);
  let grain = 73231;
  for (let i = 0; i < noise.length; i += 4) {
    grain = (Math.imul(grain, 1664525) + 1013904223) >>> 0;
    noise[i] = noise[i + 1] = noise[i + 2] = 170 + (grain >>> 27) * 2;
    noise[i + 3] = 255;
  }
  const concrete = new T.DataTexture(noise, 64, 64);
  concrete.wrapS = concrete.wrapT = T.RepeatWrapping;
  concrete.magFilter = T.LinearFilter;
  concrete.minFilter = T.LinearMipmapLinearFilter;
  concrete.generateMipmaps = true;
  concrete.repeat.set(5, 5);
  concrete.needsUpdate = true;
  surface.map = concrete;
  paving.map = concrete;
  const shadow = metal(0x101923, .04, .89);
  const themeMaterials = new Map();
  const box = new T.BoxGeometry(1, 1, 1);
  const geometries = {
    box, hex: new T.CylinderGeometry(.5, .5, 1, 6),
    gem: new T.OctahedronGeometry(.5),
    ring: new T.TorusGeometry(.43, .025, 5, 24).rotateX(-Math.PI / 2),
  };
  const scratch = new T.Object3D();
  const batches = new Map();
  const beacons = [];
  const hits = [];
  const routes = [];
  const anchors = [];

  function part(material, x, y, z, w, h, d, yaw = 0, geometry = box) {
    let byShape = batches.get(material);
    if (!byShape) batches.set(material, byShape = new Map());
    let matrices = byShape.get(geometry);
    if (!matrices) byShape.set(geometry, matrices = []);
    scratch.position.set(x, y, z);
    scratch.rotation.set(0, yaw, 0);
    scratch.scale.set(w, h, d);
    scratch.updateMatrix();
    matrices.push(scratch.matrix.clone());
  }

  part(foundation, 0, -.55, .55, 15.4, .49, 17.5);
  part(surface, 0, -.14, .55, 15.32, .29, 17.42);
  for (const x of [-7.26, -4.15, 0, 4.15, 7.26]) {
    part(road, x, .019, .55, x === 0 ? 1.17 : .61, .025, 16.64);
    for (let i = 0; i < 21; i++) {
      const z = -7.2 + i * .77;
      if (x || Math.abs(z + 2.4) > 1.44) part(trimPaint, x, .036, z, .027, .015, .36);
    }
  }
  for (const z of [-7.53, -4.08, -.86, 2.26, 6.1, 8.49]) {
    part(road, 0, .031, z, 14.54, .033, .63);
    for (const x of [-6.39, -3.12, 3.12, 6.39]) {
      for (let i = 0; i < 4; i++) part(curb, x + i * .079, .052, z, .033, .012, .34);
    }
  }
  for (const x of [-7.51, 7.51]) {
    part(curb, x, .16, .55, .12, .3, 17.1);
    for (let i = 0; i < 18; i++) {
      const z = -7.45 + i * .94;
      part(foundation, x, .24, z, .22, .47, .16);
      part(pathLamp, x, .48, z, .11, .04, .11);
    }
  }
  for (const x of [-4.55, 4.55]) for (const z of [-7, -3.66, -.43, 2.73, 6.6, 8.02]) {
    part(curb, x, .21, z, .054, .42, .054);
    part(pathLamp, x, .43, z, .19, .05, .12);
    part(paving, x + .26, .067, z, .31, .11, .44);
  }

  function trace(points, material, width) {
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1], [bx, bz] = points[i];
      part(material, (ax + bx) / 2, .013, (az + bz) / 2,
        Math.hypot(bx - ax, bz - az) + width, .014, width, -Math.atan2(bz - az, bx - ax));
    }
  }

  layouts.forEach(([x, z], i) => {
    const [w, d] = districtSizes[i];
    const skin = i < 5 ? Number(skins[i]) || 0 : 0;
    const [glow, cladding, windows] = buildingTheme(i, skin);
    const key = [glow, cladding, windows].join(':');
    if (!themeMaterials.has(key)) themeMaterials.set(key, {
      base: foundation, trim: metal(cladding, .4, .38), shell: metal(cladding, .27, .56),
      glass: new T.MeshStandardMaterial({ color: windows, emissive: glow, emissiveIntensity: .15,
        metalness: .48, roughness: .28 }), light: light(glow),
    });
    const materials = themeMaterials.get(key);
    part(shadow, x + .12, .018, z + .12, w + .61, .035, d + .61);
    part(paving, x, .037, z, w + .38, .065, d + .46);
    part(curb, x, .072, z + d / 2 + .17, w + .35, .045, .084);
    part(surface, x, .073, z + d / 2 + .26, .49, .042, .4);
    const height = buildStructure(i, skin, (shape, material, dx, y, dz, a, b, c, yaw) => {
      if (shape === 'ring' && material === 'light') {
        const halo = new T.Mesh(geometries.ring, materials.light);
        halo.position.set(x + dx, y + .07, z + dz);
        halo.scale.set(a, b, c);
        scene.add(halo);
        beacons.push({ halo, a, b, c });
      } else part(materials[material], x + dx, y + .07, z + dz, a, b, c, yaw, geometries[shape]);
    });

    const hit = new T.Mesh(box, foundation);
    hit.visible = false;
    hit.position.set(x, (height + .07) / 2, z);
    hit.scale.set(w + .18, height + .07, d + .18);
    hit.userData.index = i;
    hit.updateMatrixWorld();
    hits.push(hit);
    anchors.push(new T.Vector3(x, .18, z + d / 2 + .13));

    if (i === 0) return;
    const lane = x < 0 ? -1.6 : 1.6;
    const tap = z + d / 2 + .16;
    const join = -2.4 + (i % 8 - 3.5) * .21;
    const rail = lane + Math.sign(x) * (.085 + i % 4 * .06);
    const points = [[Math.sign(x) * 1.15, join], [rail, join], [rail, tap], [x, tap], [x, z]];
    trace(points, i % 2 ? traceGreen : traceCyan, .042);
    trace(points.map(([a, b]) => [a + .082, b + .082]), i % 2 ? traceGreen : traceCyan, .024);
    routes.push(new T.CurvePath());
    for (let j = 1; j < points.length; j++) {
      const [ax, az] = points[j - 1], [bx, bz] = points[j];
      routes.at(-1).add(new T.LineCurve3(new T.Vector3(ax, .047, az), new T.Vector3(bx, .047, bz)));
    }
  });

  for (const [material, byShape] of batches) for (const [geometry, matrices] of byShape) {
    const mesh = new T.InstancedMesh(geometry, material, matrices.length);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    scene.add(mesh);
  }
  const pulses = new T.InstancedMesh(box, light(0xffffff), routes.length);
  routes.forEach((_, i) => pulses.setColorAt(i, new T.Color(i % 2 ? 0x90ff60 : 0xbaffff)));
  pulses.instanceMatrix.setUsage(T.DynamicDrawUsage);
  pulses.frustumCulled = false;
  scene.add(pulses);

  const raycaster = new T.Raycaster();
  const point = new T.Vector2();
  const projected = new T.Vector3();
  const target = new T.Vector3();
  const contacts = new Map();
  let viewport, labels, frame = 0, width = 1, height = 1, baseline = 20;
  let last = -Infinity, moved = false, dirty = true, lost = false;
  let origin, pinchDistance;
  const observer = new ResizeObserver(resize);

  function resize() {
    if (!viewport) return;
    const w = viewport.clientWidth, h = viewport.clientHeight;
    if (!w || !h) return;
    width = w;
    height = h;
    camera.aspect = width / height;
    baseline = Math.max(18, 12 / Math.min(1, camera.aspect));
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    dirty = true;
  }

  function updateCamera() {
    const distance = baseline / view.zoom;
    target.set(view.x, 0, view.z);
    camera.position.set(view.x + distance * .19, distance * .88, view.z + distance * .46);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    anchors.forEach((anchor, i) => {
      projected.copy(anchor).project(camera);
      const x = (projected.x + 1) * width / 2;
      const y = (1 - projected.y) * height / 2;
      const onScreen = projected.z < 1 && x >= 0 && x <= width && y >= 0 && y <= height;
      if (!labels[i]) return;
      labels[i].hidden = !onScreen;
      if (onScreen) labels[i].style.transform = `translate(${x}px,${y}px) translate(-50%,0)`;
    });
    dirty = false;
  }

  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (document.hidden || lost || (!dirty && (reducedMotion || now - last < (small ? 32 : 16)))) return;
    last = now;
    if (dirty) updateCamera();
    const time = reducedMotion ? 0 : now / 1000;
    beacons.forEach(({ halo, a, b, c }, i) => {
      const pulse = 1 + .048 * Math.sin(time * 2.7 + i);
      halo.scale.set(a * pulse, b, c * pulse);
    });
    routes.forEach((route, i) => {
      route.getPoint((time * (.21 + i % 3 * .04) + i * .37) % 1, scratch.position);
      scratch.rotation.set(0, 0, 0);
      scratch.scale.set(.095, .05, .095);
      scratch.updateMatrix();
      pulses.setMatrixAt(i, scratch.matrix);
    });
    pulses.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  }

  function pan(dx, dy) {
    const scale = 2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * baseline / view.zoom / height;
    view.x = T.MathUtils.clamp(view.x + (-dx * .925 - dy * .38) * scale, -7, 7);
    view.z = T.MathUtils.clamp(view.z + (dx * .38 - dy * .925) * scale, -6.6, 7.2);
    dirty = true;
  }
  function zoom(ratio) {
    view.zoom = T.MathUtils.clamp(view.zoom * ratio, .65, 2.8);
    dirty = true;
  }
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function down(event) {
    if (lost || event.button !== 0 || contacts.size === 2 || event.target.closest('.cityRecenter')) return;
    const location = { x: event.clientX, y: event.clientY };
    if (!contacts.size) {
      moved = false;
      origin = location;
    }
    contacts.set(event.pointerId, location);
    event.target.setPointerCapture(event.pointerId);
    if (contacts.size === 2) {
      pinchDistance = distance(...contacts.values());
      moved = true;
    }
  }
  function move(event) {
    const previous = contacts.get(event.pointerId);
    if (!previous) return;
    const location = { x: event.clientX, y: event.clientY };
    if (contacts.size === 1 && !moved && distance(origin, location) < 6) return;
    contacts.set(event.pointerId, location);
    if (contacts.size === 2) {
      const nextDistance = distance(...contacts.values());
      if (pinchDistance > 0 && nextDistance > 0) zoom(nextDistance / pinchDistance);
      pinchDistance = nextDistance;
    } else {
      moved = true;
      pan(location.x - previous.x, location.y - previous.y);
    }
  }
  function up(event) {
    if (!contacts.delete(event.pointerId) || event.type !== 'pointerup' || moved || event.target !== canvas) return;
    if (dirty) updateCamera();
    const rect = canvas.getBoundingClientRect();
    point.set((event.clientX - rect.left) / width * 2 - 1, 1 - (event.clientY - rect.top) / height * 2);
    raycaster.setFromCamera(point, camera);
    const hit = raycaster.intersectObjects(hits.filter(h => labels[h.userData.index]), false)[0];
    if (hit) select(hit.object.userData.index);
  }
  function click(event) {
    if (!lost && moved && event.detail !== 0 && !event.target.closest('.cityRecenter')) {
      event.preventDefault();
      event.stopPropagation();
    }
  }
  function wheel(event) {
    if (lost) return;
    event.preventDefault();
    zoom(Math.exp(-event.deltaY * (event.deltaMode === 1 ? .035 : .0015)));
  }
  function keydown(event) {
    if (lost || event.target !== viewport) return;
    switch (event.key) {
      case 'ArrowLeft': pan(65, 0); break;
      case 'ArrowRight': pan(-65, 0); break;
      case 'ArrowUp': pan(0, 65); break;
      case 'ArrowDown': pan(0, -65); break;
      case '+':
      case '=': zoom(1.2); break;
      case '-': zoom(1 / 1.2); break;
      default: return;
    }
    event.preventDefault();
  }
  const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up,
    lostpointercapture: up, click, wheel, keydown };
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    lost = true;
    viewport?.classList.remove('motherboardReady');
    const status = viewport?.querySelector('.motherboardStatus');
    if (status) status.textContent = '3D HQ interrupted. Select a building below.';
    labels?.forEach(label => { if(label) label.hidden = false; });
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    viewport?.classList.add('motherboardReady');
    dirty = true;
  });

  function detach() {
    observer.disconnect();
    if (viewport) for (const [type, handler] of Object.entries(events))
      viewport.removeEventListener(type, handler, true);
    viewport = null;
    contacts.clear();
    cancelAnimationFrame(frame);
  }

  return {
    attach(next) {
      detach();
      viewport = next;
      labels = Array(layouts.length).fill(null);
      for (const label of next.querySelectorAll('[data-building]')) labels[Number(label.dataset.building)] = label;
      next.prepend(canvas);
      if (!lost) next.classList.add('motherboardReady');
      else next.querySelector('.motherboardStatus').textContent =
        '3D HQ interrupted. Select a building below.';
      for (const [type, handler] of Object.entries(events))
        next.addEventListener(type, handler, { capture: true, passive: type.startsWith('pointer') });
      observer.observe(next);
      resize();
      dirty = true;
      frame = requestAnimationFrame(draw);
    },
    detach,
    reset() {
      Object.assign(view, { x: 0, z: -1.6, zoom: 1 });
      dirty = true;
    },
    dispose() {
      detach();
      scene.traverse(object => { if (object.isInstancedMesh) object.dispose(); });
      for (const geometry of Object.values(geometries)) geometry.dispose();
      const cosmeticMaterials = [...themeMaterials.values()].flatMap(Object.values);
      for (const material of new Set([...batches.keys(), ...cosmeticMaterials, pulses.material])) material.dispose();
      concrete.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
