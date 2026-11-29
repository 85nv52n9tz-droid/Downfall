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
  pixels: 7500,
  unitScale: .2,
  hives: { NEXUS: [-4000, -1050], VOID: [4200, -1050], SPECTRE: [0, 4200] },
};

// The visualization and march planner share the same seeded relay links.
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

function atlasTrailPreview(skin) {
  return `<svg class="atlasTrailPreview" viewBox="0 0 180 74" aria-hidden="true">${atlasTrailMarkup({d:'M12 59H55L83 23H123L148 40H166'},skin).replaceAll('<circle','<circle cx="166" cy="40"')}</svg>`;
}

const atlasProjection = 'matrix(1 0 0 1 0 0)';
function atlasProject(x,z) { return [x,z]; }
let networkBoard;
function cityAtlas() {
  return networkBoard ||= `<svg class="cityAtlas whiteglassTerrain" viewBox="-2500 -2500 5000 5000" aria-hidden="true">
    <defs>
      <linearGradient id="whiteglassSnow" x2="100%" y2="100%">
        <stop stop-color="#8da8ce"/><stop offset=".5" stop-color="#b4ccdd"/><stop offset="1" stop-color="#6a98b9"/>
      </linearGradient>
      <g id="whiteglassPine">
        <ellipse cx="2" cy="0" rx="10" ry="3" fill="#5a7598" opacity=".48"/>
        <path d="M0-34 9-16 0-12-9-16Z M0-26 11-9 0-5-11-9Z M0-18 12-2 0 2-12-2Z" fill="#3e657b"/>
        <path d="M0-34 6-22 0-19-6-22Z M-7-17 0-14 7-17 9-13 0-9-9-13Z M-9-8 0-4 9-8 11-4 0 0-11-4Z" fill="#c6e5ee"/>
      </g>
      <pattern id="whiteglassTiles" width="232" height="164" patternUnits="userSpaceOnUse">
        <path d="M29 0l29 20-29 20L0 20ZM145 0l29 20-29 20-29-20ZM87 41l29 20-29 20-29-20ZM203 41l29 20-29 20-29-20ZM29 82l29 20-29 20-29-20ZM145 82l29 20-29 20-29-20ZM87 123l29 20-29 20-29-20ZM203 123l29 20-29 20-29-20Z" fill="#e1f3fb" opacity=".28"/>
        <use href="#whiteglassPine" x="41" y="65"/>
        <use href="#whiteglassPine" x="169" y="130"/>
        <use href="#whiteglassPine" transform="translate(95 111) scale(.68)"/>
      </pattern>
    </defs>
    <rect x="-2500" y="-2500" width="5000" height="5000" fill="url(#whiteglassSnow)"/>
    <rect x="-2500" y="-2500" width="5000" height="5000" fill="url(#whiteglassTiles)"/>
  </svg>`;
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
      const {trail,path,packets}=entry;
      const progress=trail.loop?(now%trail.loop)/trail.loop:Math.max(0,Math.min(1,(now-trail.start)/Math.max(1,trail.end-trail.start)));
      const p=trail.idle?1:trail.reverse?trail.fraction*(1-progress):progress;
      packets.forEach((packet,index)=>{
        const lag=index*Math.min(.09,42/Math.max(42,path.length));
        const offset=trail.reverse?lag:-lag;
        const position=trail.idle?1:Math.max(0,Math.min(1,p+offset));
        const [x,z]=regionalRoads.sample(path,position);
        packet.style.transform=`translate3d(${(x+half)*mapScale}px,${(z+half)*mapScale}px,0)`;
        packet.style.opacity=index&&(trail.idle||progress<lag)?'0':'';
      });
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
      marker.className='atlasPacketStream';
      marker.dataset.skin=trail.skin;
      marker.innerHTML='<i class="atlasPacket"></i><i class="atlasPacket"></i><i class="atlasPacket"></i><i class="atlasPacket"></i>';
      markerLayer.append(marker);
      node.querySelectorAll('.atlasTrailHead,.atlasTrailHalo').forEach(el=>el.style.display='none');
      node.style.setProperty('--march-color',({uplink:'#53f2ce',attack:'#ff626d',scout:'#bd8cff',gather:'#56e5a0',collect:'#56e5a0',gatherReturn:'#56e5a0',reinforce:'#63cfff',building:'#ff626d',reclaim:'#ffb65d'})[trail.activity]||atlasFactionColors[trail.faction]||atlasFactionColors.independent);
      node.dataset.faction=marker.dataset.faction=trail.faction;
      marker.style.setProperty('--march-color',node.style.getPropertyValue('--march-color'));
      trails.set(trail.key,{trail,path,node,marker,packets:[...marker.children]});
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
