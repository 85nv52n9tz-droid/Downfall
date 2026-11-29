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
    let length = 0, travelWeight = 0;
    const legs = clean.slice(1).map((to, i) => {
      const from = clean[i], distance = Math.hypot(to.x - from.x, to.z - from.z);
      const street = streets.indexOf(to.x === from.x ? to.x : to.z);
      const weight = distance * (street >= 0 && arterial(street) ? .62 : 1);
      const leg = { from, to, distance, start: length, weight, travelStart: travelWeight };
      length += distance;
      travelWeight += weight;
      return leg;
    });
    return { points: clean, legs, length, travelWeight };
  }

  function sampleTravel(path, progress, out) {
    const travelled = Math.max(0, Math.min(1, progress)) * path.travelWeight;
    const leg = path.legs.find(step => travelled <= step.travelStart + step.weight);
    if (!leg) { Object.assign(out, path.points.at(-1)); return out; }
    const t = (travelled - leg.travelStart) / leg.weight;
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

  return { size, half, streets, arterial, entrance, route, sampleTravel, blocks };
})();

const regionalAtlas = {
  size: 2500,
  pixels: 6750,
  unitScale: .2,
  hives: { NEXUS: [-4000, -1050], VOID: [4200, -1050], SPECTRE: [0, 4200] },
};

function atlasRegion() {
  const corridors = 'M-1150 -320Q-830 -320 -800 -210T-830 0Q-700 105 -250 42M250 -65Q550 -125 690 -202T1150 -235M-36 250Q-160 530 -80 678T0 840V1100';
  const hills = 'M-1250 -1100Q-940 -1245 -715 -1002T-460 -700Q-435 -566 -670 -546T-1250 -400ZM520 -820Q700 -980 900 -850T1250 -580V-430Q985 -465 840 -400T535 -510ZM-1250 700Q-890 550 -641 730T-455 1250H-1250ZM430 540Q674 374 920 532T1250 825V1250H715Q505 1004 430 540Z';
  const water = 'M-290 -1250Q-600 -900 -422 -526T-198 -290L-160 -250M230 250Q490 382 550 620T1050 1250';
  const neighborhoods = Object.values(regionalAtlas.hives).map(([worldX,worldZ]) => {
    const streets = [-156,-117,-78,-39,0,39,78,117,156]
      .map(offset => `M-176 ${offset}H176 M${offset} -176V176`).join(' ');
    return `<g transform="translate(${worldX * regionalAtlas.unitScale} ${worldZ * regionalAtlas.unitScale})">
      <rect class="atlasHiveGround" x="-190" y="-190" width="380" height="380" rx="60"/>
      <path class="atlasLocalRoads" d="${streets}"/>
      <path class="atlasHiveRoad" d="M-135 -180H135Q180 -180 180 -135V135Q180 180 135 180H-135Q-180 180 -180 135V-135Q-180 -180 -135 -180Z M-180 0H180M0 -180V180"/>
    </g>`;
  }).join('');
  return `<rect class="atlasLand" x="-1250" y="-1250" width="2500" height="2500"/>
    <path class="atlasGreen" d="${hills}"/>
    <rect class="atlasContours" x="-1250" y="-1250" width="2500" height="2500" fill="url(#atlasContours)"/>
    <rect class="atlasSatelliteTexture" x="-1250" y="-1250" width="2500" height="2500" fill="url(#atlasGrain)"/>
    <path class="atlasRiver" d="${water}"/>
    ${neighborhoods}<g class="atlasAvenues"><path d="${corridors}"/><path d="${corridors}"/></g>`;
}

// The atlas uses original, fictional geography and scales as vectors at every zoom.
function cityAtlas() {
  const river = 'M350 -15 C311 46 347 64 308 104 S252 165 280 220 S322 273 291 311 S252 365 275 403 S337 462 308 520';
  const parks = [
    'M130 118L166 105 193 118 201 149 188 179 154 189 128 167Z',
    'M318 295Q356 284 379 303L398 336 380 370 342 367 319 344Z',
    'M63 315L110 299 132 328 116 371 76 388 48 359Z',
    'M371 72L429 51 457 85 442 124 398 136 365 104Z',
    'M70 42Q100 28 132 53L118 93 88 108 57 85Z',
  ];
  const avenues = 'M-8 200H134Q162 200 182 213L239 247Q257 258 290 258H510 M-8 285H153Q185 285 202 269L248 213Q258 200 285 200H510 M-8 389H196Q218 389 243 374L284 350Q305 337 339 338H510 M220 -8V111Q220 138 233 164L250 200 M166 510V347Q166 311 182 287L205 259 M351 510V397Q351 380 365 361L404 308V-8 M-8 104H98Q115 104 133 96L190 69Q215 57 252 57H510';
  const express = 'M-12 337C65 287 96 255 123 207S186 122 233 115 352 144 405 142 470 120 515 93 M320 -10C306 82 266 112 238 149S202 225 208 272 230 336 219 402 197 480 183 515';
  const shore = 'M500 390Q466 380 441 398T384 417Q349 422 354 448T323 501H500Z';
  const grid = cityStreets.streets
    .map(n => 'M' + (n + 250) + ' 0V500 M0 ' + (n + 250) + 'H500').join(' ');
  const labels = [
    [171,232,'NORTH LOOP','district'], [347,233,'SIGNAL QUARTER','district'],
    [119,267,'WEST GRID','district'], [260,304,'CENTRAL EXCHANGE','district'],
    [429,289,'EAST BANK','district'], [126,420,'SOUTH TERMINAL','district'],
    [166,146,'Relay Park','park'], [357,323,'Glass Gardens','park'],
    [87,348,'Switchback Park','park'], [407,96,'North Reserve','park'],
    [304,185,'Cipher River','water',-65], [292,390,'Cipher River','water',57],
    [427,455,'Blackglass Bay','water'], [330,255,'Relay Avenue','street'],
    [126,198,'Meridian Road','street'], [452,335,'Harbour Way','street'],
    [223,208,'N1','shield'], [392,141,'N4','shield'], [216,386,'N1','shield'],
  ];
  return '<svg class="cityAtlas" viewBox="-1250 -1250 2500 2500" aria-hidden="true">' +
    '<defs><mask id="atlasLand"><rect width="500" height="500" fill="white"/>' +
    '<path d="' + river + '" fill="none" stroke="black" stroke-width="16"/>' +
    '<path d="' + shore + '" fill="black"/>' +
    parks.map(path => '<path d="' + path + '" fill="black"/>').join('') + '</mask>' +
    '<pattern id="atlasContours" width="53" height="38" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">' +
    '<path d="M0 6Q24 18 53 6M0 20Q24 32 53 20M0 34Q24 46 53 34" fill="none"/></pattern>' +
    '<pattern id="atlasCanopy" width="27" height="23" patternUnits="userSpaceOnUse">' +
    '<rect width="27" height="23" fill="#40573a"/>' + atlasCanopy() + '</pattern>' +
    '<pattern id="atlasGrain" width="19" height="17" patternUnits="userSpaceOnUse">' +
    '<path d="M0 3l7 -2 4 5 8 -2v4l-8 3 -5 -4 -6 2zM2 13l5 -1 4 3 6 -1 -3 3H4z" fill="#ded0a9" opacity=".12"/>' +
    '<path d="M1 10l8 -2 9 2 -5 4 -3 -3 -8 2z" fill="#283923" opacity=".19"/></pattern></defs>' +
    atlasRegion() + '<svg x="-250" y="-250" width="500" height="500" viewBox="0 0 500 500">' +
    '<rect class="atlasLand" width="500" height="500"/>' +
    '<g class="atlasDistricts"><path d="M0 0H237L208 134 141 201 0 244Z"/><path d="M0 286L163 266 208 304 228 500H0Z"/><path d="M299 0H500V145L410 172 305 141Z"/><path d="M315 276L500 243V500H337L302 404Z"/></g>' +
    '<g class="atlasGreen">' + parks.map(path => '<path d="' + path + '"/>').join('') + '</g>' +
    '<rect class="atlasContours" width="500" height="500" fill="url(#atlasContours)"/>' +
    '<path class="atlasWater" d="' + shore + '"/><path class="atlasRiver" d="' + river + '"/>' +
    '<rect class="atlasSatelliteTexture" width="500" height="500" mask="url(#atlasLand)" fill="url(#atlasGrain)"/>' +
    '<path class="atlasRiver atlasRiverDetail" d="' + river + '"/>' +
    '<g class="atlasLocalRoads" mask="url(#atlasLand)"><path d="' + grid + '"/></g>' +
    '<path class="atlasParkTrail" d="M139 130Q181 108 190 139T153 176Q134 158 139 130 M331 335Q349 298 369 315T372 354Q351 360 331 335 M64 349Q85 310 112 328T82 374"/>' +
    '<g class="atlasAvenues"><path d="' + avenues + '"/><path d="' + avenues + '"/></g>' +
    '<g class="atlasExpress"><path d="' + express + '"/><path d="' + express + '"/></g>' +
    labels.map(([x,z,name,type,rotation=0]) => '<g class="atlasLabel atlas-' + type + '" transform="translate(' + x + ' ' + z + ') rotate(' + rotation + ')">' +
      (type === 'shield' ? '<rect x="-4.3" y="-3.4" width="8.6" height="6.8" rx="1.6"/>' : '') + '<text dy=".34em">' + name + '</text></g>').join('') +
    '</svg></svg>';
}

function atlasCanopy() {
  const colors = ['#2c432e', '#536c42', '#687b4d', '#375032', '#4b623d'];
  return Array.from({length: 89}, (_, i) => {
    const x = ((i * 137 + i * i * 11) % 270) / 10;
    const y = ((i * 83 + i * i * 7) % 230) / 10;
    const r = .55 + (i * 19 % 13) / 10;
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + colors[i % colors.length] + '"/>';
  }).join('');
}

function createCityPlan(viewport, view) {
  const layout = viewport.querySelector('.worldLabels');
  const events = new AbortController();
  const touchDistance = touches => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
  let pinch = 0, zoom = 1;
  viewport.addEventListener('touchstart', event => {
    view.follow = false;
    if (event.touches.length === 2) pinch = touchDistance(event.touches);
  }, { signal: events.signal, passive: true });
  viewport.addEventListener('touchmove', event => {
    if (event.touches.length !== 2) return;
    event.preventDefault();
    const distance = touchDistance(event.touches);
    if (pinch > 0 && distance > 0) zoomPlan(distance / pinch);
    pinch = distance;
  }, { signal: events.signal, passive: false });
  function zoomPlan(ratio) {
      const anchorX = (viewport.scrollLeft + viewport.clientWidth / 2) / layout.offsetWidth;
      const anchorZ = (viewport.scrollTop + viewport.clientHeight / 2) / layout.offsetHeight;
      setZoom(zoom * ratio);
      viewport.scrollTo(anchorX * layout.offsetWidth - viewport.clientWidth / 2,
        anchorZ * layout.offsetHeight - viewport.clientHeight / 2);
  }
  function setZoom(value) {
    zoom = Math.max(.065, Math.min(2.5, value));
    viewport.style.setProperty('--plan-size', regionalAtlas.pixels * zoom + 'px');
    viewport.classList.toggle('atlasOverview', zoom < .32);
  }
  let drag;
  viewport.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    view.follow = false;
    drag = { id: event.pointerId, x: event.clientX, z: event.clientY, left: viewport.scrollLeft, top: viewport.scrollTop, moved: false };
  }, { signal: events.signal });
  viewport.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x, dz = event.clientY - drag.z;
    if (!drag.moved && Math.hypot(dx, dz) < 5) return;
    if (!drag.moved) viewport.setPointerCapture(event.pointerId);
    drag.moved = true;
    viewport.scrollTo(drag.left - dx, drag.top - dz);
  }, { signal: events.signal });
  for (const type of ['pointerup', 'pointercancel'])
    window.addEventListener(type, () => { drag = undefined; }, { signal: events.signal });
  viewport.addEventListener('wheel', event => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    zoomPlan(Math.exp(-event.deltaY * .008));
  }, { passive: false, signal: events.signal });
  function fit(path) {
    if (!path?.points.length || !viewport.clientHeight) return;
    const xs = path.points.map(p => p.x), zs = path.points.map(p => p.z);
    const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...zs), bottom = Math.max(...zs);
    const factor = Math.min((viewport.clientWidth - 56) / Math.max(12, right - left),
      (viewport.clientHeight - 52) / Math.max(12, bottom - top));
    setZoom(Math.min(1.34, factor * regionalAtlas.size / regionalAtlas.pixels));
    viewport.scrollTo(((left + right) / 2 / cityStreets.size + .5) * layout.offsetWidth - viewport.clientWidth / 2,
      ((top + bottom) / 2 / cityStreets.size + .5) * layout.offsetHeight - viewport.clientHeight / 2);
  }
  return {
    zoom: zoomPlan,
    overview() {
      setZoom(Math.max(viewport.clientWidth, viewport.clientHeight) / regionalAtlas.pixels);
      viewport.scrollTo((layout.offsetWidth - viewport.clientWidth) / 2, (layout.offsetHeight - viewport.clientHeight) / 2);
    },
    focus(x, z) {
      if (zoom < .5) setZoom(1);
      viewport.scrollTo((x / regionalAtlas.size + .5) * layout.offsetWidth - viewport.clientWidth / 2,
        (z / regionalAtlas.size + .5) * layout.offsetHeight - viewport.clientHeight / 2);
    },
    fit,
    layer(value) { viewport.dataset.layer = value; },
    dispose() { events.abort(); },
  };
}
