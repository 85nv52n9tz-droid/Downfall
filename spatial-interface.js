import * as T from 'https://cdn.jsdelivr.net/npm/three@0.162.0/build/three.module.js';

const metal = color => new T.MeshStandardMaterial({ color, roughness: .34, metalness: .68 });
const coreColors = [0xa8dbb4, 0x75e7ff, 0xffad68, 0xd1a0ff, 0x91f6c4, 0xf7cf75,
  0xa7bdff, 0xff9ec1, 0x64efff, 0xffa084, 0xe4a7ff, 0xf8f6ba];

export function createSpatialInterface() {
  const canvas = document.createElement('canvas');
  canvas.className = 'spatialCanvas';
  canvas.setAttribute('aria-hidden', 'true');
  const mobile = matchMedia('(pointer: coarse)').matches;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: !mobile, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.45 : 1.8));
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(33, 1, .1, 45);
  const fill = new T.HemisphereLight(0xe1f4ff, 0x364558, 2.4);
  const key = new T.DirectionalLight(0xcce5ff, 3.6);
  key.position.set(-4, 7, 6);
  const edge = new T.DirectionalLight(0x49fcca, 2);
  edge.position.set(3, 2, -2);
  scene.add(fill, key, edge);

  const bevel = new T.Shape();
  for (const [index, [x, y]] of [[-.38, -.51], [.38, -.51], [.51, -.38], [.51, .38],
    [.38, .51], [-.38, .51], [-.51, .38], [-.51, -.38]].entries()) {
    if (index === 0) bevel.moveTo(x, y);
    else bevel.lineTo(x, y);
  }
  bevel.closePath();
  const armor = new T.ExtrudeGeometry(bevel, { depth: .8, bevelEnabled: true, bevelThickness: .075,
    bevelSize: .06, bevelSegments: 2, steps: 1, curveSegments: 1 }).center();
  const box = new T.BoxGeometry(1, 1, 1);
  const jewel = new T.OctahedronGeometry(.54);
  const hex = new T.CylinderGeometry(.52, .52, 1, 6);
  const sphere = new T.IcosahedronGeometry(.53, 0);
  const wire = new T.IcosahedronGeometry(.63, 1);
  const ring = new T.TorusGeometry(.52, .022, 5, 32);
  const thinRing = new T.TorusGeometry(.52, .008, 4, 32);
  const silver = metal(0x9eb4c0);
  const dark = metal(0x2a4554);
  const black = metal(0x152530);
  const bronze = metal(0x937b54);
  const energy = new T.MeshBasicMaterial({ color: 0x8affc0 });
  const outline = new T.MeshBasicMaterial({ color: 0x8affc0, wireframe: true, transparent: true, opacity: .37 });
  const trace = new T.MeshBasicMaterial({ color: 0x8affc0, transparent: true, opacity: .32 });
  const frame = new T.Group();
  const model = new T.Group();
  scene.add(frame, model);
  let body, attachment, styleKey, stage, timer = 0, last = -Infinity, lost = false, dirty = true;
  let tier = 0, profile = 'terminal';

  function part(group, geometry, material, x, y, z, w, h = w, d = w, yaw = 0, pitch = 0, roll = 0) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.rotation.set(pitch, yaw, roll);
    group.add(mesh);
    return mesh;
  }

  function platform(bot) {
    const y = bot ? -1.11 : -.82;
    part(frame, hex, black, 0, y, 0, 2.7, .2, 2.23);
    part(frame, hex, dark, 0, y + .12, 0, 2.51, .09, 2.05);
    part(frame, ring, trace, 0, y + .185, 0, 2.22, 2.22, 1, 0, Math.PI / 2);
    part(frame, thinRing, trace, 0, y + .189, 0, 2.58, 2.58, 1, 0, Math.PI / 2);
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        part(frame, box, trace, sign * (1.16 + i * .20), y + .1, -.48 + i * .32, .29, .013, .02);
      }
    }
  }

  function buildArtifact(seed) {
    const turn = seed % 7 * .16;
    switch (profile) {
      case 'factory':
      case 'circuit':
        for (let i = 0; i < 3; i++) {
          part(body, armor, i === 2 ? silver : dark, 0, -.51 + i * .28, 0, 1.53 - i * .16, .19, 1.13 - i * .10, turn);
          part(attachment, armor, energy, 0, -.41 + i * .28, 0, 1.24 - i * .13, .026, .92 - i * .1, turn);
        }
        part(attachment, jewel, outline, 0, .33, 0, .86);
        break;
      case 'radar':
        part(body, sphere, dark, 0, .02, 0, 1.45);
        part(body, wire, outline, 0, .02, 0, 1.62);
        part(attachment, ring, energy, 0, 0, 0, 1.8, 1.8, 1.1, turn, .62, .28);
        part(attachment, thinRing, energy, 0, 0, 0, 2.25, 2.25, 1.4, -.85, 1.1, .1);
        break;
      case 'hex':
        part(body, jewel, silver, 0, -.03, 0, 1.23, 1.49, 1.12, turn);
        part(body, jewel, outline, 0, -.03, 0, 1.57, 1.86, 1.48, turn + .34);
        for (const x of [-.78, .78]) part(attachment, jewel, energy, x, .16, 0, .38, .68, .36);
        break;
      case 'alert':
        part(body, armor, dark, 0, -.06, 0, 1.31, .89, .52, turn);
        part(attachment, jewel, energy, 0, .14, .24, .67, .85, .42, turn, 0, .3);
        for (const x of [-.7, .7]) part(body, armor, bronze, x, -.2, 0, .26, .93, .62, turn, 0, x * .36);
        break;
      default:
        for (let i = 0; i < 5; i++) {
          const height = .42 + ((seed + i * 7) % 6) * .16;
          const x = (i % 3 - 1) * .48, z = i < 3 ? .21 : -.36;
          part(body, armor, i % 2 ? silver : dark, x, -.67 + height / 2, z, .41, height, .47);
          part(attachment, armor, energy, x, height - .65, z, .28, .039, .3);
        }
        part(attachment, thinRing, energy, 0, .29, 0, 1.62, 1.62, 1, turn, 1.14);
    }
  }

  function buildBot(role) {
    const agile = [2, 5, 7, 9, 10, 11, 12].includes(tier);
    const wide = [1, 4, 6, 8].includes(tier);
    const w = wide ? .95 : .74;
    const hull = tier >= 9 ? jewel : armor;
    part(body, hull, tier % 3 ? dark : silver, 0, -.13, 0, w, .91, .62);
    part(body, armor, silver, 0, .5, .02, wide ? .68 : .55, .42, .53, tier % 2 ? .02 : Math.PI / 8);
    part(body, armor, black, 0, .49, .276, .46, .16, .08);
    part(body, box, energy, 0, .5, .32, .32, .045, .024);
    part(attachment, jewel, energy, 0, -.12, .334, .32, .34, .25);
    for (const sign of [-1, 1]) {
      if (agile) {
        part(body, armor, silver, sign * (.5 + tier % 3 * .06), .21, -.05, .19, .83, .41, 0, .19, -sign * .59);
        part(attachment, jewel, energy, sign * .62, -.4, -.05, .19, .51, .27);
      } else {
        part(body, armor, dark, sign * .25, -.7, .04, .3, .51, .41, 0, 0, sign * .09);
        part(body, armor, black, sign * .26, -.88, .13, .35, .15, .54);
        part(body, armor, silver, sign * .63, -.14, 0, .25, .5, .36, 0, 0, sign * .27);
      }
    }
    if (tier === 1) {
      for (const sign of [-1, 1]) part(body, armor, bronze, sign * .42, -.77, .02, .33, .32, .73);
    }
    if (tier === 4 || tier === 6) {
      for (const sign of [-1, 1]) {
        part(body, armor, bronze, sign * .54, .24, -.27, .41, .45, .53);
        part(attachment, box, energy, sign * .54, .24, .003, .2, .043, .025);
      }
    }
    if ([7, 9, 10, 11, 12].includes(tier)) {
      part(attachment, tier === 11 ? wire : thinRing, outline, 0, .19, -.36, 1.89, 1.89, 1.15, 0, .16);
      if (tier === 12) part(attachment, ring, energy, 0, .84, -.06, 1.24, 1.24, 1, 0, 1.15);
    }
    switch (tier) {
      case 2:
        part(attachment, ring, energy, 0, .78, -.1, .91, .59, 1, 0, 1.05);
        part(body, armor, dark, 0, .66, -.17, .31, .14, .43);
        break;
      case 3:
        for (const sign of [-1, 1])
          part(body, armor, bronze, sign * .53, -.37, .3, .19, .32, .5, 0, -.24);
        break;
      case 5:
        for (const sign of [-1, 1])
          part(body, armor, black, sign * .66, .19, -.34, .29, .78, .24, 0, .3, sign * .53);
        break;
      case 7:
        for (const sign of [-1, 1])
          part(attachment, jewel, outline, sign * .4, -.58, -.13, .47, .52, .43);
        break;
      case 8:
        for (const sign of [-1, 1])
          part(body, jewel, bronze, sign * .26, .82, 0, .25, .46, .33);
        break;
      case 9:
        for (const sign of [-1, 1])
          part(attachment, jewel, energy, sign * .85, -.21, 0, .32, .45, .28);
        break;
      case 10:
        part(attachment, ring, trace, 0, .26, -.33, 2.06, 1.25, 1, .18, .35);
        break;
      case 12:
        for (const sign of [-1, 1])
          part(body, jewel, silver, sign * .73, .54, -.16, .27, .83, .34, 0, .2, -sign * .52);
        break;
    }
    if (role === 0) {
      part(body, hex, silver, -.62, -.25, .29, .51, .13, .51, 0, Math.PI / 2);
      part(body, hex, energy, -.62, -.25, .365, .32, .03, .32, 0, Math.PI / 2);
    } else if (role === 1) {
      part(body, armor, bronze, .66, -.22, .36, .18, .22, .83, -.23, -.32);
    } else {
      for (const sign of [-1, 1]) part(attachment, box, energy, sign * .74, .17, -.1, .05, .53, .06, 0, .14, sign * .5);
    }
  }

  function resize() {
    if (!stage?.clientWidth || !stage?.clientHeight) return;
    const width = stage.clientWidth, height = stage.clientHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.set(tier ? 2.45 : 2.8, tier ? 1.55 : 2.2, Math.max(5.2, 5.4 / Math.min(camera.aspect, 1)));
    camera.lookAt(0, -.08, 0);
    camera.updateProjectionMatrix();
    dirty = true;
  }

  function draw(time) {
    timer = requestAnimationFrame(draw);
    if (lost || document.hidden || !stage?.isConnected || time - last < (mobile ? 33 : 20)) return;
    if (motion.matches && !dirty) return;
    last = time;
    const phase = motion.matches ? 0 : time / 1000;
    model.rotation.y = -.24 + Math.sin(phase * (tier ? .56 + tier * .06 : .7)) * (tier ? .48 : .85);
    model.position.y = tier ? Math.sin(phase * (.56 + tier * .26)) * (.04 + (tier % 4) * .045) : Math.sin(phase * 1.3) * .077;
    body.rotation.z = tier ? Math.sin(phase * (.8 + tier * .09)) * (tier % 3) * .035 : 0;
    attachment.rotation.y = tier >= 9 ? phase * (.48 + tier * .02) : Math.sin(phase * 1.6) * .14;
    attachment.scale.setScalar(1 + Math.sin(phase * 2.4) * .026);
    renderer.render(scene, camera);
    dirty = false;
  }

  const observer = new ResizeObserver(resize);
  const motionChanged = () => { dirty = true; };
  motion.addEventListener('change', motionChanged);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    lost = true;
    stage?.classList.remove('spatialReady');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    dirty = true;
    stage?.classList.add('spatialReady');
  });

  return {
    attach(next, config) {
      const key = JSON.stringify(config);
      if (styleKey !== key) {
        styleKey = key;
        model.clear();
        frame.clear();
        body = new T.Group();
        attachment = new T.Group();
        model.add(body, attachment);
        tier = config.tier;
        profile = config.motif;
        const color = tier ? coreColors[tier - 1] : config.color;
        for (const material of [energy, outline, trace]) material.color.set(color);
        edge.color.set(color);
        platform(tier);
        if (tier) buildBot(config.role);
        else buildArtifact(config.seed);
      }
      if (stage !== next) {
        observer.disconnect();
        stage?.classList.remove('spatialReady');
        stage = next;
        stage.append(canvas);
        if (!lost) stage.classList.add('spatialReady');
        observer.observe(stage);
      }
      resize();
      if (!timer) timer = requestAnimationFrame(draw);
    },
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(timer);
      motion.removeEventListener('change', motionChanged);
      stage?.classList.remove('spatialReady');
      canvas.remove();
      for (const geometry of [armor, box, jewel, hex, sphere, wire, ring, thinRing]) geometry.dispose();
      for (const material of [silver, dark, black, bronze, energy, outline, trace]) material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
