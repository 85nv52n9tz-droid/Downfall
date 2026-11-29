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
  size: 5000,
  pixels: 13500,
  unitScale: .2,
  hives: { NEXUS: [-4000, -1050], VOID: [4200, -1050], SPECTRE: [0, 4200] },
};

// Both the map and the march planner use these seeded road segments.
const regionalRoads = (() => {
  const columns = 53, spacing = 95, boundary = (columns - 1) * spacing / 2;
  let seed = 731931;
  const random = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
  const nodes = Array.from({length:columns*columns}, (_,i) => [
    i%columns*spacing-boundary+(random()-.5)*54,
    Math.floor(i/columns)*spacing-boundary+(random()-.5)*54,
  ]);
  const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
  const adjacency = nodes.map(() => []), edges = [];
  function link(a,b,major) {
    const length=distance(nodes[a],nodes[b]), rate=major?.70:1;
    const edge={a,b,length,rate,major}; edges.push(edge);
    adjacency[a].push([b,length*rate]); adjacency[b].push([a,length*rate]);
  }
  for(let z=0;z<columns;z++) for(let x=0;x<columns;x++) {
    const i=z*columns+x;
    if(x+1<columns) link(i,i+1,z%5===2);
    if(z+1<columns&&(x%5===2||random()>.20)) link(i,i+columns,x%5===2);
  }
  const marks = nodes.filter((_,i)=>i%4===0&&random()>.27).map(([x,z]) =>
    `<ellipse cx="${x}" cy="${z}" rx="${21+random()*23}" ry="${13+random()*20}"/>`).join('');
  function roadPaths(major) {
    return edges.filter(e=>e.major===major).map(({a,b})=>`M${nodes[a].join(' ')}L${nodes[b].join(' ')}`).join('');
  }
  const local=roadPaths(false), main=roadPaths(true);
  const artwork=`<g class="regionalParks">${marks}</g><g class="regionalRoads">
    <path class="regionalLocal" d="${local}"/><path class="regionalMainEdge" d="${main}"/><path class="regionalMain" d="${main}"/></g>`;
  function snap(point) {
    let best;
    for(const edge of edges) {
      const a=nodes[edge.a],b=nodes[edge.b], dx=b[0]-a[0], dz=b[1]-a[1];
      const t=Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dz)/(edge.length**2)));
      const position=[a[0]+dx*t,a[1]+dz*t], gap=distance(point,position);
      if(!best||gap<best.gap) best={edge,t,position,gap};
    }
    return best;
  }
  const cache=new Map();
  function route(from,to) {
    const key=from.join(',')+'|'+to.join(',');
    if(cache.has(key)) return cache.get(key);
    const start=snap(from), end=snap(to);
    const cost=new Float64Array(nodes.length).fill(Infinity), parent=new Int16Array(nodes.length).fill(-1);
    const queue=new Set([start.edge.a,start.edge.b]);
    cost[start.edge.a]=start.t*start.edge.length*start.edge.rate;
    cost[start.edge.b]=(1-start.t)*start.edge.length*start.edge.rate;
    const exit=new Map([[end.edge.a,end.t*end.edge.length*end.edge.rate],[end.edge.b,(1-end.t)*end.edge.length*end.edge.rate]]);
    let best=start.edge===end.edge?Math.abs(start.t-end.t)*start.edge.length*start.edge.rate:Infinity, goal=-1;
    while(queue.size) {
      let current=-1, estimate=Infinity;
      for(const index of queue) {
        const score=cost[index]+distance(nodes[index],end.position)*.70;
        if(score<estimate){current=index;estimate=score;}
      }
      if(estimate>=best) break;
      queue.delete(current);
      if(exit.has(current)&&cost[current]+exit.get(current)<best){goal=current;best=cost[current]+exit.get(current);}
      for(const [next,weight] of adjacency[current]) {
        if(cost[current]+weight>=cost[next]) continue;
        cost[next]=cost[current]+weight; parent[next]=current; queue.add(next);
      }
    }
    const chain=[];
    for(let i=goal;i!==-1;i=parent[i]) chain.push(nodes[i]);
    const points=[from,start.position,...chain.reverse(),end.position,to].filter((p,i,all)=>!i||distance(p,all[i-1])>0.000001);
    const stops=[0];
    for(let i=1;i<points.length;i++) stops.push(stops[i-1]+distance(points[i-1],points[i]));
    const result={points,stops,length:stops.at(-1),weight:best+start.gap+end.gap,
      d:points.map(([x,z],i)=>`${i?'L':'M'}${x.toFixed(2)} ${z.toFixed(2)}`).join('')};
    if(cache.size>=256) cache.delete(cache.keys().next().value);
    cache.set(key,result);
    return result;
  }
  function sample(path,progress) {
    const distance=path.length*Math.max(0,Math.min(1,progress));
    const i=path.stops.findIndex((stop,index)=>index>0&&stop>=distance);
    if(i<1) return path.points.at(-1);
    const a=path.points[i-1],b=path.points[i], fraction=(distance-path.stops[i-1])/(path.stops[i]-path.stops[i-1]||1);
    return [a[0]+(b[0]-a[0])*fraction,a[1]+(b[1]-a[1])*fraction];
  }
  return {artwork,route,sample};
})();

const atlasFactionColors = { NEXUS:'#16d9a5', VOID:'#ff8b51', SPECTRE:'#bf8aff', independent:'#53c6fa' };

function atlasTrailMarkup(path,skin) {
  const d=path.d;
  return `<g class="atlasTrail" data-skin="${skin}"><path class="atlasTrailCasing" d="${d}"/>
    <path class="atlasTrailBase" d="${d}"/><path class="atlasTrailEffect" d="${d}"/>
    <circle class="atlasTrailHalo" r="7"/><circle class="atlasTrailHead" r="4"/></g>`;
}

const marchChassis = new Map();
function atlasMarchVehicle(bots) {
  if (!bots?.length) return '<g class="atlasConvoy"><g class="atlasMarchSprite"><circle r="7" fill="var(--march-color)" opacity=".35"/><circle r="3.5" fill="var(--march-color)"/></g></g>';
  const figures = bots.map(({role,tier},index) => {
    const key=role+':'+tier;
    if(!marchChassis.has(key)) {
      const source=tierArt(role,tier);
      marchChassis.set(key,{art:source.match(/<svg[^>]*>([\s\S]*?)<\/svg>/)?.[1]||'',
        color:source.match(/--glow:(#[a-f\d]+)/i)?.[1]||'#91eaff'});
    }
    const {art,color}=marchChassis.get(key);
    const x=index===0?0:index===1?-20:20, y=index===0?0:-3;
    const size=index===0?36:28;
    return `<g class="chassis atlasMarchBot" data-role="${role}" data-tier="${tier}" style="--glow:${color}" transform="translate(${x} ${y})">
      <svg x="${-size/2}" y="${-size*1.12}" width="${size}" height="${size*1.25}" viewBox="0 0 120 150">${art}</svg>
      <text class="atlasMarchTier" y="-1">T${tier}</text></g>`;
  });
  return '<g class="atlasConvoy"><g class="atlasMarchSprite"><ellipse rx="12" ry="4" fill="var(--march-color)" opacity=".5"/>'+
    [...figures.slice(1),figures[0]].join('')+'</g></g>';
}

function atlasTrailPreview(skin) {
  return `<svg class="atlasTrailPreview" viewBox="0 0 180 74" aria-hidden="true">${atlasTrailMarkup({d:'M12 59H55L83 23H123L148 40H166'},skin).replaceAll('<circle','<circle cx="166" cy="40"')}</svg>`;
}

const atlasProjection = 'matrix(.49 .28 -.49 .28 0 0)';
function atlasProject(x,z) { return [(.49*(x-z)),(.28*(x+z))]; }

function atlasSkyline() {
  let seed=77281;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const towers=[];
  for(let x=-2440;x<=2440;x+=62) for(let z=-2440;z<=2440;z+=62) {
    const density=(Math.sin(x/155)*Math.cos(z/180)+1)/2;
    if(random()>.24+.45*density||Math.hypot(x,z)<72) continue;
    towers.push({x:x+random()*22,z:z+random()*22,w:10+random()*19,d:10+random()*17,
      h:6+Math.pow(random(),1.9)*43,lit:random()<.17});
  }
  towers.sort((a,b)=>a.x+a.z-b.x-b.z);
  const chart=[];
  const path=(points)=>'M'+points.map(point=>point.map(value=>value.toFixed(1)).join(' ')).join('L')+'Z';
  for(let i=0;i<towers.length;i+=125) {
    const faces=['','','',''];
    for(const {x,z,w,d,h,lit} of towers.slice(i,i+125)) {
      const a=atlasProject(x,z),b=atlasProject(x+w,z),c=atlasProject(x+w,z+d),e=atlasProject(x,z+d);
      const roof=([x,y])=>[x,y-h];
      faces[0]+=path([b,c,roof(c),roof(b)]);
      faces[1]+=path([c,e,roof(e),roof(c)]);
      faces[2]+=path([roof(a),roof(b),roof(c),roof(e)]);
      if(lit) faces[3]+=path([roof(b),roof(c),[c[0],c[1]-h*.46],[b[0],b[1]-h*.46]]);
    }
    chart.push(faces.map((d,i)=>`<path class="isoFace${i}" d="${d}"/>`).join(''));
  }
  return '<g class="isoSkyline">'+chart.join('')+'</g>';
}
let isoAtlasMarkup;
function atlasRegion(){return '<defs><pattern id="industrialMesh" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M0 20H30L50 40H100 M20 100V70L40 50V0" fill="none" stroke="#18313c" stroke-width="1.2"/><circle cx="50" cy="40" r="2" fill="#34606a"/></pattern></defs><rect x="-2500" y="-2500" width="5000" height="5000" fill="#0d1923"/><rect x="-2500" y="-2500" width="5000" height="5000" fill="url(#industrialMesh)"/>';}

// The atlas uses original, fictional geography and scales as vectors at every zoom.
function cityAtlas() {
  if(isoAtlasMarkup) return isoAtlasMarkup;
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
  return isoAtlasMarkup='<svg class="cityAtlas" viewBox="-2500 -2500 5000 5000" aria-hidden="true">' +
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
    '<g transform="'+atlasProjection+'">'+atlasRegion() + '<svg x="-250" y="-250" width="500" height="500" viewBox="0 0 500 500">' +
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
    '</svg>' + regionalRoads.artwork + '</g>' + atlasSkyline() + '</svg>';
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
  let pinch = 0, zoom = layout.offsetWidth / regionalAtlas.pixels;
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
    zoom = Math.max(.025, Math.min(2.5, value));
    viewport.style.setProperty('--plan-size', regionalAtlas.pixels * zoom + 'px');
    viewport.classList.toggle('atlasOverview', zoom < .32);
    viewport.classList.toggle('atlasShowNames', zoom >= .85);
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
    const points=path.points.map(p=>atlasProject(p.x,p.z));
    const xs=points.map(p=>p[0]), zs=points.map(p=>p[1]);
    const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...zs), bottom = Math.max(...zs);
    const factor = Math.min((viewport.clientWidth - 56) / Math.max(12, right - left),
      (viewport.clientHeight - 52) / Math.max(12, bottom - top));
    setZoom(Math.min(1.34, factor * regionalAtlas.size / regionalAtlas.pixels));
    viewport.scrollTo(((left + right) / 2 / regionalAtlas.size + .5) * layout.offsetWidth - viewport.clientWidth / 2,
      ((top + bottom) / 2 / regionalAtlas.size + .5) * layout.offsetHeight - viewport.clientHeight / 2);
  }
  const trailLayer=layout.querySelector('.atlasRouteLayer g');
  // Keep translating artwork out of the large road SVG so moving a marker
  // does not invalidate the route paint on mobile.
  const markerLayer=document.createElement('div');
  markerLayer.className='atlasMarchMarkers';
  markerLayer.setAttribute('aria-hidden','true');
  trailLayer.ownerSVGElement.after(markerLayer);
  const clockOffset=Date.now()-performance.now();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const trails=new Map();
  let frame=0, previewPath;
  function animate(time) {
    frame=0;
    const now=clockOffset+time;
    const mapScale=regionalAtlas.pixels*zoom/regionalAtlas.size;
    const half=regionalAtlas.size/2;
    for(const entry of trails.values()){
      const {trail,path,marker}=entry;
      const progress=Math.max(0,Math.min(1,(now-trail.start)/Math.max(1,trail.end-trail.start)));
      const p=trail.idle?1:trail.reverse?trail.fraction*(1-progress):progress;
      const [x,z]=atlasProject(...regionalRoads.sample(path,p));
      const left=(x+half)*mapScale, top=(z+half)*mapScale;
      if(left===entry.left&&top===entry.top) continue;
      marker.style.transform=`translate3d(${left}px,${top}px,0)`;
      entry.left=left; entry.top=top;
    }
    if(trails.size&&!reduced) frame=requestAnimationFrame(animate);
  }
  function setTrails(next,preview) {
    if(preview?.d!==previewPath?.d){
      trailLayer.querySelector('.atlasRoutePreview')?.remove();
      if(preview) trailLayer.insertAdjacentHTML('afterbegin',`<path class="atlasRoutePreview" d="${preview.d}"/>`);
      previewPath=preview;
    }
    const keys=new Set(next.map(trail=>trail.key));
    for(const [key,entry] of trails) if(!keys.has(key)){entry.node.remove();entry.marker.remove();trails.delete(key);}
    for(const trail of next){
      if(trails.has(trail.key)){trails.get(trail.key).trail=trail;continue;}
      const path=regionalRoads.route(trail.from.map(v=>v*regionalAtlas.unitScale),trail.to.map(v=>v*regionalAtlas.unitScale));
      trailLayer.insertAdjacentHTML('beforeend',atlasTrailMarkup(path,trail.skin));
      const node=trailLayer.lastElementChild;
      const marker=document.createElement('div');
      marker.className='atlasMarchMarker';
      marker.dataset.skin=trail.skin;
      marker.innerHTML='<svg viewBox="-40 -44 80 50" width="80" height="50">'+atlasMarchVehicle(trail.bots)+'</svg>';
      markerLayer.append(marker);
      node.querySelectorAll('.atlasTrailHead,.atlasTrailHalo').forEach(el=>el.style.display='none');
      node.style.setProperty('--march-color',({attack:'#ff626d',scout:'#bd8cff',gather:'#56e5a0',collect:'#56e5a0',gatherReturn:'#56e5a0',reinforce:'#63cfff',building:'#ff626d',reclaim:'#ffb65d'})[trail.activity]||atlasFactionColors[trail.faction]||atlasFactionColors.independent);
      node.dataset.faction=marker.dataset.faction=trail.faction;
      marker.style.setProperty('--march-color',node.style.getPropertyValue('--march-color'));
      trails.set(trail.key,{trail,path,node,marker});
    }
    viewport.dataset.light=(new Date().getHours()>=19||new Date().getHours()<6)?'night':'day';
    if(!frame && trails.size) animate(performance.now());
  }

  return {
    zoom: zoomPlan,
    setTrails,
    overview() {
      setZoom(Math.max(viewport.clientWidth, viewport.clientHeight) / regionalAtlas.pixels);
      viewport.scrollTo((layout.offsetWidth - viewport.clientWidth) / 2, (layout.offsetHeight - viewport.clientHeight) / 2);
    },
    focus(x, z) {
      if (zoom < .5) setZoom(1);
      [x,z]=atlasProject(x,z);
      viewport.scrollTo((x / regionalAtlas.size + .5) * layout.offsetWidth - viewport.clientWidth / 2,
        (z / regionalAtlas.size + .5) * layout.offsetHeight - viewport.clientHeight / 2);
    },
    fit,
    layer(value) { viewport.dataset.layer = value; },
    dispose() { events.abort(); cancelAnimationFrame(frame); markerLayer.remove(); },
  };
}
