// Road centerlines are also the routing graph, shared by both map views.
const cityStreets = (() => {
  const size = 500, half = size / 2;
  const streets = [-248, -226, -205, -186, -163, -145, -124, -102, -81, -61, -42, -21,
    0, 22, 43, 64, 83, 105, 124, 144, 167, 185, 207, 225, 248];
  const arterial = index => index % 4 === 0;
  const same = (a, b) => a.x === b.x && a.z === b.z;

  function entrance(point) {
    let x = 0, z = 0;
    for (let i = 1; i < streets.length; i++) {
      if (Math.abs(streets[i] - point.x) < Math.abs(streets[x] - point.x)) x = i;
      if (Math.abs(streets[i] - point.z) < Math.abs(streets[z] - point.z)) z = i;
    }
    const intersection = { x: streets[x], z: streets[z] };
    const driveway = Math.abs(point.x - intersection.x) <= Math.abs(point.z - intersection.z) ?
      { x: intersection.x, z: point.z } : { x: point.x, z: intersection.z };
    return { x, z, intersection, driveway };
  }

  function route(destination, returning = false) {
    const origin = entrance({ x: 0, z: 0 }), end = entrance(destination);
    const width = streets.length, count = width * width;
    const start = origin.z * width + origin.x, finish = end.z * width + end.x;
    const parent = new Int16Array(count).fill(-1);
    const cost = new Float64Array(count).fill(Infinity);
    const frontier = new Set([start]);
    const estimate = node => .62 * (Math.abs(streets[node % width] - end.intersection.x) +
      Math.abs(streets[Math.floor(node / width)] - end.intersection.z));
    cost[start] = 0;
    while (frontier.size) {
      let current = -1, best = Infinity;
      for (const node of frontier) {
        const score = cost[node] + estimate(node);
        if (score < best) { current = node; best = score; }
      }
      if (current === finish) break;
      frontier.delete(current);
      const x = current % width, z = Math.floor(current / width);
      for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nx = x + dx, nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= width || nz >= width) continue;
        const next = nz * width + nx;
        const distance = dx ? Math.abs(streets[nx] - streets[x]) : Math.abs(streets[nz] - streets[z]);
        const step = cost[current] + distance * (arterial(dx ? z : x) ? .62 : 1);
        if (step >= cost[next]) continue;
        parent[next] = current;
        cost[next] = step;
        frontier.add(next);
      }
    }
    const points = [];
    for (let node = finish; node !== -1; node = parent[node]) {
      points.push({ x: streets[node % width], z: streets[Math.floor(node / width)] });
    }
    points.reverse();
    points.push(end.driveway, destination);
    const clean = points.filter((point, i) => i === 0 || !same(point, points[i - 1]));
    if (returning) clean.reverse();
    let length = 0;
    const legs = clean.slice(1).map((to, i) => {
      const from = clean[i], distance = Math.hypot(to.x - from.x, to.z - from.z);
      const leg = { from, to, distance, start: length };
      length += distance;
      return leg;
    });
    return { points: clean, legs, length };
  }

  function sample(path, distance, out) {
    const travelled = Math.max(0, Math.min(path.length, distance));
    const leg = path.legs.find(step => travelled <= step.start + step.distance);
    if (!leg) { Object.assign(out, path.points[0]); return out; }
    const t = (travelled - leg.start) / leg.distance;
    out.x = leg.from.x + (leg.to.x - leg.from.x) * t;
    out.z = leg.from.z + (leg.to.z - leg.from.z) * t;
    return out;
  }

  function blocks(visit) {
    for (let z = 0; z < streets.length - 1; z++) for (let x = 0; x < streets.length - 1; x++) {
      const width = streets[x + 1] - streets[x], depth = streets[z + 1] - streets[z];
      visit(streets[x] + width / 2, streets[z] + depth / 2, width, depth, x, z);
    }
  }

  return { size, half, streets, arterial, entrance, route, sample, blocks };
})();

function createCityPlan(viewport, nodes, view) {
  const layout = viewport.querySelector('.worldLabels');
  const canvas = layout.querySelector('canvas');
  const context = canvas.getContext('2d');
  if (!context) return null;
  const atlas = document.createElement('canvas');
  atlas.width = atlas.height = canvas.width;
  const map = atlas.getContext('2d');
  if (!map) return null;
  const pin = x => (x / cityStreets.size + .5) * canvas.width;
  const scale = canvas.width / cityStreets.size;
  const positions = new Map(nodes.map(node => [node.id, node]));
  const planColors = ['#64e9f2', '#b59aff', '#ffab45', '#78ff9d'];
  let marches = [], paths = new Map(), frame = 0, last = -Infinity, zoom = 1, needsPaint = false;
  const point = { x: 0, z: 0 };
  const events = new AbortController();
  const touchDistance = touches => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
  let pinch = 0;
  viewport.addEventListener('touchstart', event => {
    if (viewport.classList.contains('networkReady')) return;
    view.follow = false;
    if (event.touches.length === 2) pinch = touchDistance(event.touches);
  }, { signal: events.signal, passive: true });
  viewport.addEventListener('touchmove', event => {
    if (viewport.classList.contains('networkReady') || event.touches.length !== 2) return;
    event.preventDefault();
    const distance = touchDistance(event.touches);
    if (pinch > 0 && distance > 0) zoomPlan(distance / pinch);
    pinch = distance;
  }, { signal: events.signal, passive: false });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  map.fillStyle = '#0b1726';
  map.fillRect(0, 0, canvas.width, canvas.height);
  cityStreets.blocks((x, z, w, d, col, row) => {
    map.fillStyle = (col + row * 3) % 7 === 0 ? '#132e39' : '#152737';
    map.fillRect(pin(x - w / 2 + 1.8), pin(z - d / 2 + 1.8), (w - 3.6) * scale, (d - 3.6) * scale);
    for (let i = 0; i < 4; i++) {
      map.fillStyle = (col + row + i) % 4 === 0 ? '#2b5064' : '#1c384a';
      map.fillRect(pin(x + (i % 2 ? 1 : -6)), pin(z + (i >= 2 ? 1 : -6)), 4.4 * scale, 4.4 * scale);
    }
  });
  const trace = (target, points) => {
    target.beginPath();
    points.forEach((p, i) => i ? target.lineTo(pin(p.x), pin(p.z)) : target.moveTo(pin(p.x), pin(p.z)));
    target.stroke();
  };
  const edge = cityStreets.half;
  cityStreets.streets.forEach((street, i) => {
    map.strokeStyle = cityStreets.arterial(i) ? '#376975' : '#263f55';
    map.lineWidth = cityStreets.arterial(i) ? 1.6 : 1;
    trace(map, [{ x: -edge, z: street }, { x: edge, z: street }]);
    trace(map, [{ x: street, z: -edge }, { x: street, z: edge }]);
  });
  map.strokeStyle = '#31556b';
  for (const node of nodes) {
    const { driveway } = cityStreets.entrance(node);
    trace(map, [driveway, node]);
  }

  function draw(time) {
    frame = requestAnimationFrame(draw);
    if ((!marches.length && !needsPaint) || document.hidden || viewport.classList.contains('networkReady') || time - last < 75) return;
    last = time;
    needsPaint = false;
    context.drawImage(atlas, 0, 0);
    const now = Date.now();
    context.lineJoin = 'round';
    for (const [index, march] of marches.entries()) {
      const path = paths.get(routeKey(march))?.path;
      if (!path) continue;
      const color = planColors[march.skin] || planColors[0];
      context.strokeStyle = color;
      context.lineWidth = 2.1;
      context.globalAlpha = .56;
      trace(context, path.points);
      const progress = (now - march.start) / Math.max(1, march.end - march.start);
      cityStreets.sample(path, path.length * progress, point);
      if (index === 0 && view.follow) {
        viewport.scrollTo((point.x / cityStreets.size + .5) * layout.offsetWidth - viewport.clientWidth / 2,
          (point.z / cityStreets.size + .5) * layout.offsetHeight - viewport.clientHeight / 2);
      }
      context.globalAlpha = 1;
      context.fillStyle = color;
      context.shadowBlur = reduced ? 0 : 9;
      context.shadowColor = color;
      context.beginPath();
      context.arc(pin(point.x), pin(point.z), 3.8, 0, Math.PI * 2);
      context.fill();
      context.shadowBlur = 0;
    }
  }
  const routeKey = march => march.id + ":" + march.kind;
  function zoomPlan(ratio) {
      const anchorX = (viewport.scrollLeft + viewport.clientWidth / 2) / layout.offsetWidth;
      const anchorZ = (viewport.scrollTop + viewport.clientHeight / 2) / layout.offsetHeight;
      zoom = Math.max(.18, Math.min(2.5, zoom * ratio));
      viewport.style.setProperty('--plan-size', 3950 * zoom + 'px');
      viewport.scrollTo(anchorX * layout.offsetWidth - viewport.clientWidth / 2,
        anchorZ * layout.offsetHeight - viewport.clientHeight / 2);
  }
  context.drawImage(atlas, 0, 0);
  frame = requestAnimationFrame(draw);
  return {
    update(next) {
      needsPaint ||= Boolean(marches.length || next.length);
      marches = next;
      const current = new Map();
      for (const march of marches) {
        const node = march.destination || positions.get(march.id);
        if (!node) continue;
        const key = routeKey(march), cached = paths.get(key);
        current.set(key, cached?.x === node.x && cached.z === node.z ? cached :
          { x: node.x, z: node.z, path: cityStreets.route(node, march.kind === 'return') });
      }
      paths = current;
    },
    zoom: zoomPlan,
    dispose() { events.abort(); cancelAnimationFrame(frame); },
  };
}
