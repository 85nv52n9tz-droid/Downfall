import * as T from 'https://cdn.jsdelivr.net/npm/three@0.162.0/build/three.module.js';

const layouts = [
  [0, -2.4, 2.35, 2.2], [-2.6, -5.6, 2.9, 1.25], [2.6, -5.6, 2.1, 1.7],
  [-2.6, .65, 2.05, 1.8], [2.65, .65, 2.2, 1.9], [-5.65, -5.6, 2.4, 1.8],
  [5.7, -5.6, 2.35, 1.8], [-5.7, -2.4, 2.05, 1.8], [5.7, -2.4, 2.2, 1.8],
  [-5.7, .65, 2.15, 1.8], [5.7, .65, 2.65, 1.6], [-2.55, 3.95, 2.2, 1.55],
  [2.55, 3.95, 2.5, 1.75], [-5.7, 5, 2.1, 1.65], [5.7, 5, 2.5, 1.8],
  [-2.55, 7.1, 2.35, 1.6], [2.55, 7.1, 2.2, 1.75],
];
const skinColors = [0x37f5df, 0x9ceaff, 0xe96cff, 0xffba63, 0xa58cff,
  0x78ff9d, 0xffdd80, 0xa2a8ff, 0xff91b5, 0xffffff];
const metal = (color, metalness = .68, roughness = .37) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
const light = color => new T.MeshBasicMaterial({ color });
const range = (count, fn) => { for (let i = 0; i < count; i++) fn(i); };

export function mountMotherboard(canvas, view, select) {
  const small = matchMedia('(pointer: coarse)').matches;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new T.WebGLRenderer({ canvas, antialias: !small, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.35 : 1.75));
  const scene = new T.Scene();
  scene.background = new T.Color(0x050a10);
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

  const board = metal(0x123a31, .27, .76);
  const edge = metal(0x264c3c);
  const black = metal(0x161e26, .28, .59);
  const alloy = metal(0x9ba9b5);
  const dark = metal(0x3c4c58);
  const gold = metal(0xc79242);
  const copper = metal(0xb76036);
  const green = light(0x9aff32);
  const cyan = light(0x00eeeb);
  const traceGreen = light(0x47763a);
  const traceCyan = light(0x216c73);
  const socket = metal(0x111b21);
  const accent = layouts.slice(0, 5).map((_, i) => light(i % 2 ? 0x9aff32 : 0x00eeeb));

  const box = new T.BoxGeometry(1, 1, 1);
  const cylinder = new T.CylinderGeometry(.5, .5, 1, 16);
  const ring = new T.TorusGeometry(.43, .025, 5, 24).rotateX(-Math.PI / 2);
  const scratch = new T.Object3D();
  const batches = new Map();
  const fans = [];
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

  part(edge, 0, -.25, .55, 14.85, .18, 16.9);
  part(board, 0, -.12, .55, 14.8, .24, 16.85);
  for (const x of [-7.1, 7.1]) {
    part(gold, x, .005, .55, .025, .01, 16.3);
    for (const z of [-7.45, -2.4, 3.1, 8.55]) {
      part(alloy, x, .03, z, .28, .05, .28, 0, cylinder);
      part(black, x, .057, z, .13, .014, .13, 0, cylinder);
    }
  }
  range(52, i => {
    const x = (i % 13 - 6) * 1.03;
    const z = [-7.55, -4.07, 2.3, 8.66][Math.floor(i / 13)];
    part(gold, x, .025, z, .19, .026, .12);
    part(dark, x, .075, z, .11, .1, .14);
  });

  function trace(points, material, width) {
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1], [bx, bz] = points[i];
      part(material, (ax + bx) / 2, .013, (az + bz) / 2,
        Math.hypot(bx - ax, bz - az) + width, .014, width, -Math.atan2(bz - az, bx - ax));
    }
  }

  layouts.forEach(([x, z, w, d], i) => {
    const glow = accent[i] ?? (i % 2 ? green : cyan);
    const p = (mat, dx, y, dz, a, b, c, yaw, shape) =>
      part(mat, x + dx, y, z + dz, a, b, c, yaw, shape);
    const cap = (mat, dx, y, dz, diameter, height) =>
      p(mat, dx, y, dz, diameter, height, diameter, 0, cylinder);
    const halo = (mat, dx, y, dz, diameter) =>
      p(mat, dx, y, dz, diameter, diameter, diameter, 0, ring);
    const fins = (count, span, y, height, depth) =>
      range(count, j => p(alloy, span * (j / (count - 1) - .5), y, 0, .07, height, depth));
    function fan(dx, dz, y, diameter) {
      cap(black, dx, y - .075, dz, diameter, .15);
      halo(glow, dx, y, dz, diameter * 1.07);
      const rotor = new T.InstancedMesh(box, dark, 7);
      rotor.position.set(x + dx, y, z + dz);
      range(7, j => {
        const angle = j * Math.PI * 2 / 7;
        scratch.position.set(Math.cos(angle) * diameter * .24, 0, Math.sin(angle) * diameter * .24);
        scratch.scale.set(diameter * .33, .055, diameter * .16);
        scratch.rotation.set(0, -angle + .5, 0);
        scratch.updateMatrix();
        rotor.setMatrixAt(j, scratch.matrix);
      });
      scene.add(rotor);
      fans.push(rotor);
      cap(alloy, dx, y + .04, dz, diameter * .25, .10);
    }

    p(socket, 0, .09, 0, w + .14, .18, d + .14);
    p(board, 0, .20, 0, w, .08, d);
    p(glow, 0, .085, d / 2 + .075, w * .66, .034, .036);
    for (const a of [-1, 1]) for (const b of [-1, 1])
      cap(alloy, a * (w / 2 - .13), .258, b * (d / 2 - .13), .12, .035);

    let height = .75;
    switch (i) {
      case 0: // CPU and socket retention frame
        p(black, 0, .33, 0, 2.06, .22, 1.96);
        p(gold, 0, .45, 0, 1.92, .065, 1.83);
        p(alloy, 0, .56, 0, 1.77, .18, 1.66);
        p(dark, 0, .66, 0, 1.28, .035, 1.18);
        p(glow, 0, .69, 0, .86, .025, .86, Math.PI / 4);
        p(black, 0, .71, 0, .66, .025, .66, Math.PI / 4);
        range(12, j => {
          const t = (j - 5.5) * .15;
          p(gold, t, .28, .94, .065, .06, .19);
          p(gold, t, .28, -.94, .065, .06, .19);
          p(gold, .99, .28, t, .19, .06, .065);
          p(gold, -.99, .28, t, .19, .06, .065);
        });
        break;
      case 1: // M.2 SSD
        p(dark, -.18, .36, 0, 2.05, .23, .88);
        range(3, j => p(black, -.9 + j * .68, .51, 0, .49, .1, .61));
        range(11, j => p(gold, 1.17, .272, (j - 5) * .065, .32, .035, .037));
        p(glow, -.18, .57, .32, 1.95, .02, .025);
        break;
      case 2: // Dual-channel memory
        for (const row of [-.39, .39]) {
          p(black, 0, .29, row, 1.91, .16, .25);
          p(dark, 0, .55, row, 1.76, .52, .18);
          range(5, j => p(alloy, (j - 2) * .31, .58, row + .105, .24, .29, .06));
          p(glow, 0, .825, row, 1.75, .06, .11);
        }
        height = .94;
        break;
      case 3: // Tensor accelerator chip
        p(dark, 0, .39, 0, 1.27, .30, 1.27, Math.PI / 4);
        p(alloy, 0, .59, 0, .98, .13, .98, Math.PI / 4);
        p(glow, 0, .67, 0, .64, .035, .64, Math.PI / 4);
        range(4, j => p(black, (j % 2 - .5) * .24, .7, (Math.floor(j / 2) - .5) * .24, .14, .04, .14));
        break;
      case 4: // Inductor array
        for (const dx of [-.52, .52]) for (const dz of [-.43, .43]) {
          cap(dark, dx, .44, dz, .68, .42);
          range(3, j => halo(copper, dx, .38 + j * .092, dz, .78));
          halo(glow, dx, .67, dz, .7);
        }
        break;
      case 5: // Axial cooler
        p(dark, 0, .41, 0, 1.88, .35, 1.55);
        fan(0, 0, .67, 1.37);
        break;
      case 6: // Tower heatsink with copper heat pipes
        p(dark, 0, .38, 0, 1.94, .25, 1.42);
        fins(12, 1.71, .65, .43, 1.26);
        for (const dz of [-.49, .49]) p(copper, 0, .89, dz, 1.86, .09, .11);
        height = .98;
        break;
      case 7: // Flash package
        p(black, 0, .42, 0, 1.31, .37, 1.2);
        p(dark, 0, .63, 0, 1.12, .09, 1);
        range(8, j => {
          p(gold, (j - 3.5) * .135, .275, .66, .058, .06, .31);
          p(gold, (j - 3.5) * .135, .275, -.66, .058, .06, .31);
        });
        p(glow, -.35, .69, .32, .14, .025, .14);
        break;
      case 8: // I/O stack
        for (const dx of [-.55, .55]) {
          p(alloy, dx, .56, 0, .84, .64, 1.3);
          for (const y of [.43, .68]) {
            p(black, dx, y, .664, .69, .16, .045);
            p(glow, dx, y - .025, .692, .49, .04, .026);
          }
        }
        height = .93;
        break;
      case 9: // Wi-Fi module and antennas
        p(alloy, 0, .43, 0, 1.56, .35, 1.21);
        for (const dx of [-.64, .64]) {
          cap(gold, dx, .66, -.42, .23, .14);
          cap(dark, dx, .98, -.42, .14, .7);
          cap(glow, dx, 1.35, -.42, .14, .055);
        }
        p(glow, 0, .62, .28, .75, .035, .055);
        height = 1.42;
        break;
      case 10: // POST diagnostic readout
        p(black, 0, .42, 0, 2.19, .34, 1.23);
        for (const dx of [-.46, .46]) {
          for (const dz of [-.29, 0, .29]) p(glow, dx, .61, dz, .34, .03, .047);
          for (const side of [-1, 1]) for (const dz of [-.15, .15])
            p(glow, dx + side * .19, .61, dz, .046, .03, .23);
        }
        break;
      case 11: // CMOS coin cell
        cap(black, 0, .36, 0, 1.39, .26);
        cap(alloy, 0, .54, 0, 1.22, .16);
        halo(gold, 0, .63, 0, 1.19);
        p(dark, 0, .642, 0, .32, .015, .063);
        p(dark, 0, .642, 0, .063, .015, .32);
        break;
      case 12: // Edge connector
        p(black, 0, .39, 0, 2.27, .28, .72);
        for (const dz of [-.29, .29]) {
          p(dark, 0, .56, dz, 2.25, .25, .15);
          range(14, j => p(gold, (j - 6.5) * .145, .5, dz * .56, .049, .20, .058));
        }
        p(glow, .98, .695, 0, .13, .04, .68);
        break;
      case 13: // Voltage regulator and capacitors
        range(3, j => {
          const dx = (j - 1) * .6;
          p(dark, dx, .43, -.25, .47, .38, .65);
          cap(dark, dx, .52, .48, .33, .55);
          cap(alloy, dx, .805, .48, .31, .035);
          p(glow, dx, .64, -.25, .19, .04, .18);
        });
        height = .9;
        break;
      case 14: // Dual-fan graphics card
        p(alloy, 0, .36, 0, 2.37, .24, 1.49);
        p(dark, 0, .53, 0, 2.28, .18, 1.39);
        fan(-.56, 0, .69, 1.02);
        fan(.56, 0, .69, 1.02);
        break;
      case 15: // Stacked storage ports
        for (const y of [.37, .66]) {
          p(dark, 0, y, 0, 2.08, .27, 1.17);
          for (const dx of [-.51, .51]) {
            p(black, dx, y, .6, .88, .18, .055);
            p(gold, dx, y - .04, .632, .55, .04, .04);
          }
        }
        p(glow, 0, .817, -.46, 1.78, .025, .036);
        height = .91;
        break;
      case 16: // Liquid cooling pump
        cap(dark, 0, .48, 0, 1.33, .47);
        cap(alloy, 0, .75, 0, 1.19, .1);
        halo(glow, 0, .815, 0, 1.09);
        cap(black, 0, .823, 0, .76, .05);
        for (const dx of [-.35, .35]) {
          cap(copper, dx, .55, -.64, .19, .34);
          p(dark, dx, .7, -.78, .12, .13, .36);
        }
        height = .94;
        break;
    }

    const hit = new T.Mesh(box, socket);
    hit.visible = false;
    hit.position.set(x, height / 2, z);
    hit.scale.set(w + .18, height, d + .18);
    hit.userData.index = i;
    hit.updateMatrixWorld();
    hits.push(hit);
    anchors.push(new T.Vector3(x, .11, z + d / 2 + .12));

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
    fans.forEach((fan, i) => { fan.rotation.y = time * (5 + i); });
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
    const hit = raycaster.intersectObjects(hits, false)[0];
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
    if (status) status.textContent = '3D motherboard interrupted. Select a building below.';
    labels?.forEach(label => { label.hidden = false; });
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
    attach(next, skins) {
      detach();
      viewport = next;
      labels = [...next.querySelectorAll('[data-building]')];
      accent.forEach((material, i) => {
        const skin = Number(skins[i]) || 0;
        const defaultColor = i % 2 ? 0x9aff32 : 0x00eeeb;
        material.color.setHex(skin ? skinColors[(skin + i * 2) % skinColors.length] : defaultColor);
      });
      next.prepend(canvas);
      if (!lost) next.classList.add('motherboardReady');
      else next.querySelector('.motherboardStatus').textContent =
        '3D motherboard interrupted. Select a building below.';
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
      for (const geometry of [box, cylinder, ring]) geometry.dispose();
      for (const material of [...batches.keys(), pulses.material]) material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
