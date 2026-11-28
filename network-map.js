import * as T from 'https://cdn.jsdelivr.net/npm/three@0.162.0/build/three.module.js';
import { createCosmeticModels, marchColors } from './cosmetic-models.js';

const colors = [0xa8ed72, 0x64e9f2, 0xffd66b, 0xb59aff];
const enemyColors = [0xffbd62, 0xc997ff, 0xffbd62, 0xc997ff, 0xffe388];
const allyColor = 0x6bffac;
const memberColor = 0xa6eaff;
const origin = new T.Vector3(0, 0, 0);
const bounds = cityStreets.half - 2;
const standard = (color, metalness = .35) => new T.MeshStandardMaterial({ color, metalness, roughness: .64 });
const luminous = color => new T.MeshBasicMaterial({ color });

export function createNetworkMap(viewport, view, nodes, initial, choose, onMode) {
  const canvas = document.createElement('canvas');
  canvas.className = 'networkCanvas';
  canvas.setAttribute('aria-hidden', 'true');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(pointer: coarse)').matches;
  const renderer = new T.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.35 : 1.75));
  const scene = new T.Scene();
  scene.background = new T.Color(0x060d16);
  scene.fog = new T.FogExp2(0x060d16, .0038);
  const sky = new T.HemisphereLight(0xb5efff, 0x274037, 2.5);
  const key = new T.DirectionalLight(0xb1ffec, 2.1);
  key.position.set(-18, 30, 15);
  scene.add(sky, key);
  const camera = new T.PerspectiveCamera(39, 1, .3, 2200);

  const box = new T.BoxGeometry(1, 1, 1);
  const crystal = new T.OctahedronGeometry(.65);
  const tower = new T.CylinderGeometry(.39, .56, 1, 6);
  const disc = new T.CylinderGeometry(.5, .5, 1, 8);
  const ring = new T.TorusGeometry(1.25, .034, 5, 36).rotateX(-Math.PI / 2);
  const terrain = standard(0x152c38);
  const ridge = standard(0x183942);
  const steel = standard(0x47616d, .58);
  const deck = standard(0x233c49, .53);
  const fort = standard(0x63536b, .32);
  const glass = standard(0x357a91, .36);
  const copper = luminous(0x386675);
  const turquoise = luminous(0x348f91);
  const enemyLights = [...new Set(enemyColors)].map(color => [color, luminous(color)]);
  const enemyMaterials = new Map(enemyLights);
  const allied = luminous(allyColor);
  const memberLight = luminous(memberColor);
  const cyan = luminous(0x76ffdf);
  const resource = colors.map(luminous);
  const batch = new Map();
  const dummy = new T.Object3D();

  function part(material, x, y, z, width, height, depth, angle = 0, geometry = box) {
    let group = batch.get(material);
    if (!group) batch.set(material, group = new Map());
    let matrices = group.get(geometry);
    if (!matrices) group.set(geometry, matrices = []);
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.set(width, height, depth);
    dummy.updateMatrix();
    matrices.push(dummy.matrix.clone());
  }
  const coordinates = new Map(nodes.map(n => [n.id, new T.Vector3(n.x, 0, n.z)]));
  function track(ax, az, bx, bz, material, y = .025, width = .035) {
    part(material, (ax + bx) / 2, y, (az + bz) / 2, Math.hypot(bx - ax, bz - az),
      .018, width, -Math.atan2(bz - az, bx - ax));
  }
  let seed = 90210;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const edge = cityStreets.half;
  const asphalt = standard(0x0f2230, .2);
  const avenue = standard(0x17324a, .32);
  const plaza = standard(0x143641, .21);
  const cityLights = luminous(0x488fa9);
  const serviceLanes = nodes.map(node => [cityStreets.entrance(node).driveway, node]);
  function clearParcel(x, z, radius) {
    return Math.hypot(x, z) > 4.8 && !nodes.some(n => Math.hypot(n.x - x, n.z - z) < 1.6 + radius) &&
      !serviceLanes.some(([a, b]) => {
        const nearX = Math.max(Math.min(a.x, b.x), Math.min(x, Math.max(a.x, b.x)));
        const nearZ = Math.max(Math.min(a.z, b.z), Math.min(z, Math.max(a.z, b.z)));
        return Math.hypot(x - nearX, z - nearZ) < .84 + radius;
      });
  }
  part(terrain, 0, -.76, 0, cityStreets.size, 1.4, cityStreets.size);
  cityStreets.blocks((x, z, w, d, col, row) => {
    const park = (col * 3 + row * 5) % 11 === 0;
    part(park ? plaza : ridge, x, -.026, z, w - 3.7, .075, d - 3.7);
    const downtown = Math.hypot(x, z) < 90 ? 1 : .64;
    for (let i = 0; i < (park ? 3 : 9); i++) {
      const px = x + (i % 3 - 1) * (w - 8) / 2 + (random() - .5) * .64;
      const pz = z + (Math.floor(i / 3) - 1) * (d - 8) / 2 + (random() - .5) * .64;
      const height = (1.4 + random() * (park ? 1.3 : 8.2)) * downtown;
      const width = 1.24 + random() * 2.53;
      if (!clearParcel(px, pz, width / 2)) continue;
      const depth = width * (.62 + random() * .38);
      part(i % 2 ? deck : glass, px, height / 2 + .02, pz, width, height, depth);
      part(steel, px, height + .075, pz, width * .86, .13, depth * .86);
      if (i % 3 === 0) {
        part(cityLights, px, height * .66, pz + depth / 2 + .025, width * .7, .075, .05);
        part(turquoise, px, height + .17, pz, width * .57, .052, .075);
      }
    }
  });
  initial.territories?.forEach(({ x, z, color }) => {
    const border = luminous(color);
    for (const offset of [-4.2, 4.2]) {
      track(x - 4.2, z + offset, x + 4.2, z + offset, border, .057, .075);
      track(x + offset, z - 4.2, x + offset, z + 4.2, border, .057, .075);
    }
  });
  cityStreets.streets.forEach((pos, i) => {
    const main = cityStreets.arterial(i);
    const width = main ? 3.65 : 2.35;
    track(-edge, pos, edge, pos, main ? avenue : asphalt, .015, width);
    track(pos, -edge, pos, edge, main ? avenue : asphalt, .016, width);
    for (const side of [-1, 1]) {
      const offset = width * side * .49;
      track(-edge, pos + offset, edge, pos + offset, main ? cityLights : copper, .033, main ? .055 : .032);
      track(pos + offset, -edge, pos + offset, edge, main ? cityLights : copper, .034, main ? .055 : .032);
    }
  });
  for (const [a, b] of serviceLanes) {
    if (Math.hypot(a.x - b.x, a.z - b.z) < .05) continue;
    track(a.x, a.z, b.x, b.z, avenue, .02, 1.25);
  }
  const anchors = new Map();
  const hits = [];
  const invisible = new T.MeshBasicMaterial({ visible: false });
  function target(id, x, z, h, radius) {
    const hit = new T.Mesh(box, invisible);
    hit.position.set(x, h / 2 - .04, z);
    hit.scale.set(radius * 2, h + .13, radius * 2);
    hit.userData.id = id;
    hit.updateMatrixWorld();
    hits.push(hit);
    anchors.set(id, new T.Vector3(x, h + .17, z));
  }

  const animatedSites = [];
  const hqRise = 1 + Math.min(30, initial.hq || 1) * .033;
  part(deck, 0, .17, 0, 4.9, .32, 4.9, Math.PI / 4);
  part(steel, 0, .45, 0, 3.78, .26, 3.78, Math.PI / 4);
  part(cyan, 0, .59, 0, 2.97, .06, 2.97, Math.PI / 4);
  part(glass, 0, .66 + hqRise / 2, 0, 2.34, hqRise, 2.34, Math.PI / 4);
  part(steel, 0, .69 + hqRise, 0, 1.54, .17, 1.54, Math.PI / 4);
  for (const side of [-1, 1]) {
    part(steel, side * 1.68, .99, 0, .50, 1.16, .56, Math.PI / 4);
    part(cyan, side * 1.68, 1.60, 0, .35, .075, .35, Math.PI / 4);
    part(cyan, 0, .91, side * 1.39, 1.34, .12, .081);
  }
  part(cyan, 0, .36, 0, 1.85, 1.85, 1.85, 0, ring);
  const halo = new T.Mesh(ring, cyan);
  halo.position.set(0, hqRise + 1.08, 0);
  halo.scale.setScalar(.77);
  scene.add(halo);
  animatedSites.push({ x: 0, z: 0, y: hqRise + 1.38, color: 0x76ffdf, size: .81, orbit: .10 });
  target(-1, 0, 0, hqRise + 1.73, 2.5);

  for (const n of nodes) {
    const { id, x, z, level, variant } = n;
    const hostile = n.kind === 'enemy';
    const grade = T.MathUtils.clamp(Math.floor((level - 1) / 6), 0, 4);
    const color = hostile ? enemyColors[grade] : n.kind === 'alliance' ? allyColor :
      n.kind === 'member' ? memberColor : colors[n.resource] ?? 0x76ffdf;
    const glow = hostile ? enemyMaterials.get(color) : n.kind === 'alliance' ? allied :
      n.kind === 'member' ? memberLight : resource[n.resource] ?? cyan;
    const rank = (level - 1) % 6 + 1;
    const architecture = variant % 6;
    const annex = Math.floor(variant / 6);
    const size = 1.12 + grade * .13;
    const height = (hostile ? 1.16 : .87) + grade * .32 + rank * .11;
    const mass = hostile ? fort : glass;
    const build = (material, dx, dy, dz, w, h, d, yaw = 0, shape = box) =>
      part(material, x + dx * size, dy, z + dz * size, w * size, h, d * size, yaw, shape);
    build(deck, 0, .12, 0, 2.27, .24, 2.27, architecture * .24, disc);
    build(glow, 0, .249, 0, .92, 1, .92, 0, ring);
    if (n.kind === 'alliance' || n.kind === 'member') {
      const upgraded = Math.min(level, 10) * .085;
      if (n.kind === 'member') {
        build(glass, 0, .59, 0, 1.31, .67, 1.18, variant * .28, disc);
        build(steel, 0, .91 + upgraded, 0, .78, .36 + upgraded, .78, .29 + variant * .31, crystal);
        build(glow, 0, .91 + upgraded, .42, .44, .12, .10);
        build(steel, -.65, .56, -.31, .22, .56, .26);
      } else if (variant === 0) {
        build(steel, 0, .84, 0, 1.78, 1.02, 1.24, .4);
        build(glass, 0, 1.52 + upgraded / 2, 0, 1.06, .42 + upgraded, 1.04, .4);
      } else if (variant === 1) {
        for (const side of [-1, 1]) {
          build(glass, side * .48, .75 + upgraded / 2, 0, .63, .91 + upgraded, 1.48);
          build(glow, side * .48, .82 + upgraded / 2, .77, .41, .09, .07);
        }
      } else {
        for (const side of [-1, 1]) build(steel, side * .57, .89 + upgraded / 2, 0, .36, 1.23 + upgraded, .62);
        build(glow, 0, 1.37 + upgraded, 0, 1.51, 1.51, 1.51, 0, ring);
      }
      animatedSites.push({ x, z, color, y: (n.kind === 'member' ? 1.48 : 1.78) + upgraded, size: .41, orbit: .20 });
      target(id, x, z, 2.18 + upgraded, 1.47);
      continue;
    }
    if (hostile) {
      switch (architecture) {
        case 0:
          build(mass, 0, .28 + height / 2, 0, .94, height, .94, Math.PI / 4);
          build(steel, 0, height + .3, 0, 1.36, .18, 1.36, Math.PI / 4);
          break;
        case 1:
          for (const side of [-1, 1]) build(mass, side * .44, .27 + height / 2, 0, .59, height, .72, .12, tower);
          build(glow, 0, height * .78, 0, 1.03, .1, .28);
          break;
        case 2:
          build(mass, 0, .52, 0, 1.59, .52, 1.33);
          build(steel, -.12, .68 + height * .32, -.21, .78, height * .63, .86);
          build(glow, -.12, .69 + height * .64, -.21, .48, .10, .56);
          break;
        case 3:
          build(mass, 0, .29 + height / 2, 0, 1.29, height, 1.29, .26, tower);
          build(steel, 0, .29 + height * .58, 0, 1.52, .17, 1.52, .26, disc);
          break;
        case 4:
          for (const side of [-1, 1]) build(mass, side * .51, .29 + height / 2, 0, .3, height, .66);
          build(steel, 0, height + .25, 0, 1.37, .29, .69);
          break;
        default:
          build(mass, 0, .54, 0, 1.27, .59, 1.27, .6, disc);
          build(steel, 0, .62 + height * .38, 0, .97, height * .68, .85, .28, crystal);
      }
    } else {
      switch (n.resource) {
        case 0:
          for (let step = 0; step < 3; step++) build(step === 2 ? glow : steel, step * .12 - .21,
            .34 + height * step * .18, 0, 1.34 - step * .18, .17, .84 - step * .10, architecture * .24);
          break;
        case 1:
          for (let rack = -1; rack < 2; rack++) {
            const shelf = height * (1 - Math.abs(rack) * .18);
            build(mass, rack * .33, .26 + shelf / 2, 0, .19, shelf, .73, architecture * .24);
            build(glow, rack * .33, .26 + shelf * .85, .37, .14, .08, .08);
          }
          break;
        case 2:
          build(steel, 0, .26 + height * .29, 0, .32, height * .58, .34);
          build(glow, 0, .27 + height * .61, 0, 1.35, .17, 1.35, 0, disc);
          build(mass, .21, .28 + height * .70, 0, .66, .23, .66, architecture * .24, crystal);
          break;
        default:
          build(mass, 0, .26 + height * .48, 0, .99, height * .86, 1.01, architecture * .29, crystal);
          build(glow, 0, .32 + height * .27, 0, 1.26, 1.0, 1.26, 0, ring);
      }
    }
    if (hostile) build(glow, 0, .40, .70, 1.01, .082, .09);
    // The side module encodes the site's identity independently of its level.
    const angle = (annex % 4) * Math.PI / 2 + architecture * .19;
    const ax = Math.cos(angle) * .92, az = Math.sin(angle) * .92;
    const module = Math.floor(annex / 4);
    const moduleHeight = .22 + module * .20;
    build(steel, ax, .24 + moduleHeight / 2, az, .36 + module * .035, moduleHeight, .36,
      angle, module % 2 ? disc : box);
    build(glow, ax, .25 + moduleHeight, az, .23 + module * .04, .07, .23);
    // One to six front lights indicate rank within each band of six levels.
    for (let i = 0; i < rank; i++) build(glow, (i - (rank - 1) / 2) * .20, .30, .995, .095, .075, .08);
    for (let band = 0; band < grade; band++) build(glow, -.89, .31, -.65 + band * .23, .13, .085, .10);
    animatedSites.push({ x, z, color, y: .35 + moduleHeight, size: hostile ? .29 : .24, orbit: .21, ax: ax * size, az: az * size });
    target(id, x, z, height + .46, 1.22 * size);
  }

  const materials = new Set([invisible]);
  for (const [material, shapes] of batch) {
    materials.add(material);
    for (const [geometry, matrices] of shapes) {
      const mesh = new T.InstancedMesh(geometry, material, matrices.length);
      matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
      scene.add(mesh);
    }
  }
  const orbitMaterial = luminous(0xffffff);
  const beacons = new T.InstancedMesh(crystal, orbitMaterial, animatedSites.length);
  const beaconColor = new T.Color();
  animatedSites.forEach((site, i) => beacons.setColorAt(i, beaconColor.setHex(site.color)));
  beacons.instanceMatrix.setUsage(T.DynamicDrawUsage);
  beacons.frustumCulled = false;
  scene.add(beacons);
  const wake = new T.InstancedMesh(crystal, orbitMaterial, 24);
  wake.instanceMatrix.setUsage(T.DynamicDrawUsage);
  wake.frustumCulled = false;
  scene.add(wake);
  const selectedMaterial = luminous(0xdfff8f);
  const cursor = new T.Mesh(ring, selectedMaterial);
  cursor.scale.setScalar(1.18);
  scene.add(cursor);
  const routeMaterial = luminous(0xffffff);
  const route = new T.InstancedMesh(box, routeMaterial, 3 * (cityStreets.streets.length * 2 + 2));
  route.instanceMatrix.setUsage(T.DynamicDrawUsage);
  route.frustumCulled = false;
  scene.add(route);
  const paths = new Map();
  const nextPoint = { x: 0, z: 0 }, previousPoint = { x: 0, z: 0 };
  function activePath(march, destination) {
    const key = march.id + ':' + march.kind;
    const cached = paths.get(key);
    if (cached?.x === destination.x && cached.z === destination.z) return cached.path;
    const path = cityStreets.route(destination, march.kind === 'return');
    paths.set(key, { x: destination.x, z: destination.z, path });
    return path;
  }
  const cosmeticModels = createCosmeticModels();
  const vehicles = Array.from({ length: 3 }, () => {
    const vehicle = new T.Group();
    for (let skin = 0; skin < marchColors.length; skin++) vehicle.add(cosmeticModels.march(skin));
    vehicle.scale.setScalar(1.16);
    scene.add(vehicle);
    return vehicle;
  });
  const routeColor = new T.Color();
  const labels = [...viewport.querySelectorAll('[data-world-id]')];
  const overview = viewport.querySelector('.worldOverview');
  const overviewContext = overview.getContext('2d');
  const pointer = new T.Vector2();
  const ray = new T.Raycaster();
  const projection = new T.Vector3();
  const contacts = new Map();
  let state = initial, width = 0, height = 0, base = 24, frame = 0, last = -Infinity;
  let pinch = 0, angle = 0, midpoint = 0, start, moved = false, dirty = true;
  let lost = false, ready = false, failed = false;
  const events = new AbortController();
  const { signal } = events;

  function updateOverview() {
    if (!overviewContext) return;
    const context = overviewContext, size = overview.width;
    const dot = n => (n / cityStreets.size + .5) * size;
    context.fillStyle = '#091720';
    context.fillRect(0, 0, size, size);
    context.strokeStyle = '#254552';
    context.strokeRect(4, 4, size - 8, size - 8);
    const footprint = Math.min(size - 8, base / view.zoom / cityStreets.size * size * .73);
    context.strokeStyle = '#7ee6c3';
    context.strokeRect(dot(view.x) - footprint / 2, dot(view.z) - footprint / 2, footprint, footprint);
    context.fillStyle = '#8effcb';
    context.fillRect(dot(0) - 2, dot(0) - 2, 4, 4);
    for (const n of nodes) {
      context.fillStyle = n.id === state.selected ? '#ffffff' : n.kind === 'enemy' ? (Math.floor((n.level - 1) / 6) % 2 ? '#c997ff' : '#ffbd62') :
        n.kind === 'alliance' ? '#6bffac' : n.kind === 'member' ? '#a6eaff' : '#5fa8b5';
      const s = n.id === state.selected ? 4 : 2;
      context.fillRect(dot(n.x) - s / 2, dot(n.z) - s / 2, s, s);
    }
  }
  function placeCamera() {
    const distance = base / view.zoom;
    const heading = view.heading ?? .34, elevation = view.elevation ?? .92;
    const horizontal = Math.cos(elevation) * distance;
    camera.position.set(view.x + Math.sin(heading) * horizontal, Math.sin(elevation) * distance,
      view.z + Math.cos(heading) * horizontal);
    scene.fog.density = .0038 * Math.sqrt(Math.min(1, view.zoom));
    camera.lookAt(view.x, 0, view.z);
    camera.updateMatrixWorld();
    for (const label of labels) {
      const id = Number(label.dataset.worldId);
      projection.copy(anchors.get(id)).project(camera);
      const x = (projection.x + 1) * width / 2, y = (1 - projection.y) * height / 2;
      label.hidden = projection.z >= 1 || x < 22 || x > width - 22 || y < 9 || y > height - 17;
      if (!label.hidden) label.style.transform = `translate(${x}px,${y}px) translate(-50%,-95%)`;
    }
    const position = coordinates.get(state.selected);
    if (position) cursor.position.set(position.x, .31, position.z);
    cursor.visible = Boolean(position);
    updateOverview();
    dirty = false;
  }
  function resize() {
    if (!viewport.clientWidth || !viewport.clientHeight) return;
    width = viewport.clientWidth;
    height = viewport.clientHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    base = Math.max(22, 23 / Math.min(1, camera.aspect));
    renderer.setSize(width, height, false);
    dirty = true;
  }
  const observer = new ResizeObserver(resize);
  function draw(time) {
    frame = requestAnimationFrame(draw);
    if (!width || !height || lost || failed || document.hidden || time - last < (mobile ? 31 : 16)) return;
    if (!dirty && !state.marches.length && reduced) return;
    last = time;
    const gl = renderer.getContext();
    if (!gl.drawingBufferWidth || !gl.drawingBufferHeight || gl.isContextLost()) return;
    if (dirty) placeCamera();
    if (!reduced) cursor.scale.setScalar(1.17 + Math.sin(time / 285) * .055);
    const now = Date.now();
    const t = reduced ? 0 : time / 1000;
    animatedSites.forEach((site, i) => {
      const phase = t * (i === 0 ? 1.9 : 2.4) + i * .83;
      const scale = site.size * (1 + .14 * Math.sin(phase));
      dummy.position.set(site.x + (site.ax || 0) + Math.cos(phase) * site.orbit,
        site.y + .17 + Math.sin(phase) * .15, site.z + (site.az || 0) + Math.sin(phase) * site.orbit);
      dummy.rotation.set(.27, phase, .20);
      dummy.scale.set(scale, scale * 1.45, scale);
      dummy.updateMatrix();
      beacons.setMatrixAt(i, dummy.matrix);
    });
    beacons.instanceMatrix.needsUpdate = true;
    halo.rotation.set(Math.sin(t * 1.1) * .21, t * .66, Math.cos(t * 1.1) * .24);
    let count = 0, wakeCount = 0, routeCount = 0;
    for (const march of state.marches) {
      const destination = march.destination || coordinates.get(march.id);
      if (!destination || count === vehicles.length) continue;
      const path = activePath(march, destination);
      const vehicle = vehicles[count];
      const skin = marchColors[march.skin] != null ? march.skin : 0;
      vehicle.children.forEach((craft, index) => { craft.visible = index === skin; });
      vehicle.children[skin].userData.animate(reduced ? 0 : time / 1000);
      routeColor.setHex(marchColors[skin]);
      const progress = T.MathUtils.clamp((now - march.start) / Math.max(1, march.end - march.start), 0, 1);
      const length = path.length, travelled = length * progress;
      cityStreets.sample(path, travelled, vehicle.position);
      cityStreets.sample(path, travelled + .8, nextPoint);
      cityStreets.sample(path, travelled - .8, previousPoint);
      vehicle.position.y = .82 + Math.sin(t * 7 + count) * .17;
      vehicle.rotation.y = Math.atan2(previousPoint.z - nextPoint.z, nextPoint.x - previousPoint.x);
      vehicle.rotation.z = Math.sin(t * 5 + count) * .15;
      vehicle.visible = true;
      if (view.follow && count === 0) {
        view.x = vehicle.position.x;
        view.z = vehicle.position.z;
        dirty = true;
      }
      if (!reduced) for (let j = 0; j < 8 && length > 0; j++) {
        const wave = (t * 2 + j / 8) % 1;
        const behind = Math.max(0, progress - (.48 + wave * 3.4) / length);
        if (behind === 0) continue;
        cityStreets.sample(path, behind * length, dummy.position);
        const spread = Math.sin(wave * Math.PI * 4 + j) * wave * .42;
        dummy.position.x += Math.sin(vehicle.rotation.y) * spread;
        dummy.position.z += Math.cos(vehicle.rotation.y) * spread;
        dummy.position.y = .38 + .45 * (1 - wave) + Math.sin(t * 9 + j) * .15;
        dummy.rotation.set(wave * 2, t + j, .2);
        dummy.scale.setScalar((1 - wave) * .36 + .07);
        dummy.updateMatrix();
        wake.setMatrixAt(wakeCount, dummy.matrix);
        wake.setColorAt(wakeCount, routeColor);
        wakeCount++;
      }
      for (const { from, to, distance, start } of path.legs) {
        const progressOnLeg = (travelled - start) / distance;
        routeColor.setHex(marchColors[skin]).multiplyScalar(progressOnLeg > 1 ? .45 : .96);
        dummy.position.set((from.x + to.x) / 2, .072 + count * .012, (from.z + to.z) / 2);
        dummy.rotation.set(0, -Math.atan2(to.z - from.z, to.x - from.x), 0);
        dummy.scale.set(distance + .20, .025, .22);
        dummy.updateMatrix();
        route.setMatrixAt(routeCount, dummy.matrix);
        route.setColorAt(routeCount++, routeColor);
      }
      count++;
    }
    for (let index = count; index < vehicles.length; index++) vehicles[index].visible = false;
    wake.count = wakeCount;
    wake.instanceMatrix.needsUpdate = true;
    if (wake.instanceColor) wake.instanceColor.needsUpdate = true;
    route.count = routeCount;
    route.instanceMatrix.needsUpdate = true;
    if (route.instanceColor) route.instanceColor.needsUpdate = true;
    try {
      renderer.render(scene, camera);
      if (!ready) {
        ready = true;
        viewport.scrollLeft = 0;
        viewport.scrollTop = 0;
        viewport.classList.add('networkReady');
        onMode(true, '3D map. Drag to pan and pinch to zoom.');
      }
    } catch (error) {
      failed = true;
      cancelAnimationFrame(frame);
      showPlan('3D map could not render. Scroll inside the 2D map to explore.');
      console.warn('Network WebGL render failed', error);
    }
  }
  function shift(dx, dz) {
    view.x = T.MathUtils.clamp(view.x + dx, -bounds, bounds);
    view.z = T.MathUtils.clamp(view.z + dz, -bounds, bounds);
    dirty = true;
  }
  function zoom(ratio) {
    view.zoom = T.MathUtils.clamp(view.zoom * ratio, .068, 4.4);
    dirty = true;
  }
  const point = event => ({ x: event.clientX, y: event.clientY });
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const bearing = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const centerY = (a, b) => (a.y + b.y) / 2;
  function rotate(delta, tilt = 0) {
    view.heading = (view.heading ?? .34) + delta;
    view.elevation = T.MathUtils.clamp((view.elevation ?? .92) + tilt, .48, 1.45);
    dirty = true;
  }
  viewport.addEventListener('pointerdown', event => {
    if (!ready || event.button !== 0 || contacts.size === 2 || event.target.closest('.worldOverviewButton')) return;
    const p = point(event);
    if (!contacts.size) { moved = false; start = p; view.follow = false; }
    contacts.set(event.pointerId, p);
    event.target.setPointerCapture(event.pointerId);
    if (contacts.size === 2) {
      pinch = distance(...contacts.values());
      angle = bearing(...contacts.values());
      midpoint = centerY(...contacts.values());
      moved = true;
    }
  }, { signal });
  viewport.addEventListener('pointermove', event => {
    const previous = contacts.get(event.pointerId);
    if (!previous) return;
    const p = point(event);
    if (!moved && distance(p, start) < 5) return;
    const dx = p.x - previous.x, dy = p.y - previous.y;
    moved = true;
    contacts.set(event.pointerId, p);
    if (contacts.size === 2) {
      const next = distance(...contacts.values());
      if (next > 0 && pinch > 0) zoom(next / pinch);
      const nextAngle = bearing(...contacts.values()), nextMiddle = centerY(...contacts.values());
      const change = nextAngle - angle;
      rotate(-Math.atan2(Math.sin(change), Math.cos(change)), (nextMiddle - midpoint) * .0028);
      angle = nextAngle;
      midpoint = nextMiddle;
      pinch = next;
    } else if (event.shiftKey) rotate(-dx * .009, dy * .005);
    else {
      const scale = .82 * base / (view.zoom * height);
      const heading = view.heading ?? .34, cos = Math.cos(heading), sin = Math.sin(heading);
      shift((-dx * cos - dy * sin) * scale, (dx * sin - dy * cos) * scale);
    }
  }, { signal });
  viewport.addEventListener('pointerup', event => {
    if (!contacts.delete(event.pointerId) || moved || event.target !== canvas) return;
    if (dirty) placeCamera();
    const rect = viewport.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / width * 2 - 1, 1 - (event.clientY - rect.top) / height * 2);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(hits, false)[0];
    if (hit) choose(hit.object.userData.id);
  }, { signal });
  for (const type of ['pointercancel', 'lostpointercapture'])
    viewport.addEventListener(type, event => contacts.delete(event.pointerId), { signal });
  viewport.addEventListener('click', event => {
    if (ready && moved && event.detail && !event.target.closest('.worldOverviewButton')) {
      event.stopPropagation();
      event.preventDefault();
    }
  }, { capture: true, signal });
  viewport.addEventListener('wheel', event => {
    if (!ready) return;
    event.preventDefault();
    zoom(Math.exp(-event.deltaY * (event.deltaMode ? .038 : .0015)));
  }, { passive: false, signal });
  viewport.addEventListener('keydown', event => {
    if (event.target !== viewport || !ready) return;
    switch (event.key) {
      case 'ArrowUp': shift(0, -2.5); break;
      case 'ArrowDown': shift(0, 2.5); break;
      case 'ArrowLeft': shift(-2.5, 0); break;
      case 'ArrowRight': shift(2.5, 0); break;
      case '+': case '=': zoom(1.23); break;
      case '-': zoom(1 / 1.23); break;
      case '[': rotate(-Math.PI / 8); break;
      case ']': rotate(Math.PI / 8); break;
      default: return;
    }
    event.preventDefault();
  }, { signal });
  overview.parentElement.addEventListener('click', event => {
    const rect = overview.getBoundingClientRect();
    if (!event.detail) { view.zoom = .64; dirty = true; return; }
    shift(((event.clientX - rect.left) / rect.width - .5) * cityStreets.size - view.x,
      ((event.clientY - rect.top) / rect.height - .5) * cityStreets.size - view.z);
  }, { signal });

  function showPlan(message) {
    ready = false;
    dirty = true;
    contacts.clear();
    viewport.classList.remove('networkReady');
    for (const label of labels) label.hidden = false;
    if (message) onMode(false, message);
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    lost = true;
    showPlan('3D map interrupted. Scroll inside the 2D map to explore.');
  }, { signal });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    dirty = true;
  }, { signal });
  viewport.prepend(canvas);
  observer.observe(viewport);
  resize();
  frame = requestAnimationFrame(draw);

  return {
    update(next) {
      if (state.selected !== next.selected) dirty = true;
      const active = new Set(next.marches.map(march => march.id + ':' + march.kind));
      for (const key of paths.keys()) if (!active.has(key)) paths.delete(key);
      state = next;
    },
    focus(id) {
      const p = coordinates.get(id) ?? origin;
      Object.assign(view, { x: p.x, z: p.z, zoom: id === -1 ? .84 : 1.2 });
      dirty = true;
    },
    zoom,
    rotate,
    dispose() {
      events.abort();
      showPlan();
      canvas.remove();
      observer.disconnect();
      cancelAnimationFrame(frame);
      scene.traverse(object => { if (object.isInstancedMesh) object.dispose(); });
      for (const geometry of [box, crystal, tower, disc, ring]) geometry.dispose();
      for (const material of [...materials, selectedMaterial, routeMaterial, orbitMaterial]) material.dispose();
      cosmeticModels.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
