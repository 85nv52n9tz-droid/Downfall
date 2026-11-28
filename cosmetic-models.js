import * as T from 'https://cdn.jsdelivr.net/npm/three@0.162.0/build/three.module.js';

export const marchColors = [0x64e9f2, 0xb59aff, 0xffab45, 0x78ff9d];

export function createCosmeticModels() {
  const geometry = {
    box: new T.BoxGeometry(1, 1, 1),
    hex: new T.CylinderGeometry(.5, .5, 1, 6),
    gem: new T.OctahedronGeometry(.5),
    ball: new T.IcosahedronGeometry(.5, 1),
    ring: new T.TorusGeometry(.48, .024, 6, 28),
    thin: new T.TorusGeometry(.48, .009, 5, 28),
  };
  const cache = new Map();
  function material(color, strength = 0) {
    const key = color + ':' + strength;
    if (!cache.has(key)) cache.set(key, strength === 2 ? new T.MeshBasicMaterial({ color }) :
      new T.MeshStandardMaterial({ color, metalness: .4, roughness: .34,
        emissive: strength ? color : 0, emissiveIntensity: strength }));
    return cache.get(key);
  }
  const gunmetal = material(0x344655);
  const carbon = material(0x141e2c);
  const steel = material(0x899ea7);
  function put(group, shape, mat, x, y, z, a, b, c, yaw = 0, pitch = 0, roll = 0) {
    const mesh = new T.Mesh(geometry[shape], mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(a, b, c);
    mesh.rotation.set(pitch, yaw, roll);
    group.add(mesh);
    return mesh;
  }
  function march(skin) {
    const index = marchColors[skin] ? skin : 0;
    const color = marchColors[index], neon = material(color, 2), body = material(color, .23);
    const group = new T.Group(), moving = new T.Group();
    group.add(moving);
    put(group, index === 1 ? 'gem' : 'box', gunmetal, 0, .02, 0, .87, .24, .4, 0, 0, .13);
    put(group, 'gem', body, .42, .02, 0, .64, .28, .43);
    put(group, 'box', neon, .07, .16, 0, .31, .027, .18);
    for (const n of [-1, 1]) {
      put(group, index === 3 ? 'gem' : 'box', index === 0 ? steel : body,
        -.16, .04, n * .27, .53, .11, .23, n * (.3 + index * .17));
      put(group, 'box', neon, -.29, .11, n * .34, .18, .025, .05);
    }
    const particles = [];
    for (let i = 0; i < (index === 2 ? 9 : 6); i++) {
      const shape = ['box', 'thin', 'gem', 'ball'][index];
      particles.push(put(moving, shape, neon, 0, 0, 0, .12, .1, .1));
    }
    group.userData.animate = time => {
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i], phase = (time * (index === 2 ? .81 : .59) + i / particles.length) % 1;
        p.position.x = -.45 - phase * (index === 3 ? 1.9 : 1.22);
        const angle = i * 2.4 + phase * (index === 3 ? 9.5 : 2.4) + time * .8;
        p.position.z = Math.sin(angle) * phase * (index === 0 ? .07 : .31);
        p.position.y = Math.cos(angle) * phase * (index === 0 ? .05 : .24);
        const size = .24 * (1 - phase) + .027;
        p.scale.set(index === 0 ? size * 2.5 : size, index === 1 ? size * 2 : size, size);
        p.rotation.y = index === 1 ? Math.PI / 2 : phase * 2;
      }
    };
    return group;
  }

  function portrait(index, frame, specialist = false) {
    const colors = specialist ? [0xee8aff, 0x60f4ff, 0xa5ffbd, 0xc08bff, 0x75c7ff, 0xafffc7] :
      [0x64e9f2, 0xe96cff, 0x78ff9d, 0xffab45, 0xb59aff, 0xf4d66b];
    const color = colors[index], neon = material(color, 2), enamel = material(color, .14);
    const group = new T.Group(), figure = new T.Group(), accents = new T.Group();
    group.add(figure);
    put(figure, 'hex', carbon, 0, -.9, 0, 1.53, .16, .77);
    put(figure, 'box', gunmetal, 0, -.68, -.04, .87, .31, .43);
    put(figure, 'hex', steel, 0, -.37, 0, .39, .38, .35);
    put(figure, 'ball', gunmetal, 0, .11, 0, index === 3 ? .92 : .76, .98, .64);
    put(figure, 'box', carbon, 0, -.12, .21, .57, .32, .28);
    put(figure, 'box', enamel, 0, .17, .32, .68, index === 1 ? .22 : .136, .15);
    put(figure, 'box', neon, 0, .19, .406, .51, .033, .022);
    put(figure, 'box', neon, 0, -.18, .36, .21, .023, .022);
    for (const side of [-1, 1]) {
      put(figure, 'gem', enamel, side * .49, -.53, 0, .46, .58, .53, side * .22);
      put(figure, 'box', gunmetal, side * .38, .075, -.03, .16, .48, .38, side * .16);
      put(figure, 'box', neon, side * .42, .03, .14, .073, .26, .03, 0, 0, side * .09);
      if (index === 2 || index === 5) put(figure, 'gem', steel, side * .42, .42, -.05, .19, .44, .26, 0, 0, side * .2);
      if (index === 3 || index === 4) put(figure, 'box', enamel, side * .39, .29, .09, .18, .52, .19, 0, .22, side * .26);
    }
    if (index === 0 || index === 1) put(figure, 'box', index === 0 ? steel : enamel,
      0, .49, -.08, .16, .20, .4);
    if (specialist) {
      if (index % 3 === 0) {
        put(figure, 'hex', steel, -.61, -.48, .24, .51, .12, .55, 0, Math.PI / 2);
        put(figure, 'hex', neon, -.61, -.48, .32, .29, .04, .29, 0, Math.PI / 2);
      } else if (index % 3 === 1) {
        put(figure, 'box', steel, .54, -.38, .18, .15, .67, .22, .21, .31, -.48);
      } else {
        for (const side of [-1, 1]) put(figure, 'gem', enamel, side * .61, -.14, -.3, .26, .66, .35, .1, .3, side * .51);
      }
    } else {
      const border = new T.Group();
      group.add(border, accents);
      const rim = material(marchColors[frame] ?? marchColors[0], 2);
      const trim = material([0x9ba8b6, 0x4d3c8e, 0x9e6635, 0x5c9583][frame] ?? 0x9ba8b6);
      if (frame === 2 || frame === 3) {
        put(border, 'ring', trim, 0, -.16, -.17, 2.14, 1.97, 2.2);
        put(border, 'thin', rim, 0, -.16, -.10, 2.14, 1.97, 2.2);
        const count = frame === 3 ? 6 : 4;
        for (let k = 0; k < count; k++) {
          const a = k * Math.PI * 2 / count;
          put(accents, 'gem', rim, Math.sin(a) * 1.02, Math.cos(a) * .95 - .15, -.03, .15, .23, .12, 0, 0, -a);
        }
      } else {
        for (const side of [-1, 1]) {
          put(border, 'box', trim, side * .89, -.15, -.15, frame ? .11 : .071, 1.72, .12);
          put(border, 'box', trim, 0, -.15 + side * .84, -.15, 1.82, .11, .12);
          if (frame === 1) {
            put(border, 'box', rim, side * .86, .31, -.065, .034, .59, .021);
            put(border, 'box', rim, side * .53, -.95, -.065, .36, .029, .021);
            put(accents, 'box', rim, side * .86, -.18, -.064, .04, .17, .042);
          }
        }
      }
      if (frame === 3) put(accents, 'thin', rim, 0, -.15, -.09, 2.37, 1.96, .45, .29, .12);
    }
    group.userData.animate = time => {
      figure.rotation.y = Math.sin(time * .72 + index * .25) * .25;
      figure.position.y = Math.sin(time * (1.21 + index * .08)) * .037;
      if (frame >= 2) accents.rotation.z = time * (frame === 3 ? .76 : .25);
      else if (frame) accents.position.y = Math.sin(time * 2.1) * .51;
    };
    return group;
  }

  return {
    march, portrait, geometry, material, put,
    dispose() {
      for (const shape of Object.values(geometry)) shape.dispose();
      for (const mat of cache.values()) mat.dispose();
    },
  };
}
