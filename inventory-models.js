import * as T from 'https://cdn.jsdelivr.net/npm/three@0.162.0/build/three.module.js';

const palette = {
  accelerator: 0x6af7ee, alloy: 0x9fbdf5, fragments: 0xf199db, core: 0xbd9aff,
  alliance: 0xffcb73, supply: 0x85f5aa, credits: 0xa5ff69, data: 0x6ef7ff, intel: 0xffe189,
  'dark-data': 0xceacff, 'season-0': 0x83d5ff, 'season-1': 0xcbb0ff, 'season-2': 0x67ffb3,
  'season-3': 0xffa6cd, 'season-4': 0xffbf77, 'season-5': 0xc8b2ff,
  'specialist-0': 0xee8aff, 'specialist-1': 0x60f4ff, 'specialist-2': 0xa5ffbd,
  'specialist-3': 0xc08bff, 'specialist-4': 0x75c7ff, 'specialist-5': 0xafffc7,
};

export function buildInventoryModel(models, key) {
  const color = palette[key] ?? 0x83d5ff;
  const dark = models.material(0x263949);
  const silver = models.material(0xa8bcc7);
  const tinted = models.material(color, .19);
  const neon = models.material(color, 2);
  const model = new T.Group(), effect = new T.Group();
  model.add(effect);
  const shape = (geometry, material, x, y, z, w, h, d, yaw = 0, pitch = 0, roll = 0, layer = model) =>
    models.put(layer, geometry, material, x, y, z, w, h, d, yaw, pitch, roll);
  const box = (material, x, y, z, w, h, d, yaw, pitch, roll) =>
    shape('box', material, x, y, z, w, h, d, yaw, pitch, roll);
  const gem = (material, x, y, z, w, h, d, yaw, pitch, roll) =>
    shape('gem', material, x, y, z, w, h, d, yaw, pitch, roll);
  const ring = (material, x, y, z, size, yaw, pitch, layer = model) =>
    shape('ring', material, x, y, z, size, size, size, yaw, pitch, 0, layer);
  const drum = (material, x, y, z, diameter, depth, pitch = 0) =>
    shape('hex', material, x, y, z, diameter, depth, diameter, 0, pitch);
  const sides = [-1, 1];
  switch (key) {
    case 'accelerator':
      for (const y of [-.58, .58]) {
        drum(silver, 0, y, 0, 1.11, .16);
        ring(neon, 0, y * .88, 0, .91, 0, Math.PI / 2);
      }
      for (const side of sides) box(dark, side * .4, 0, 0, .095, 1.14, .22);
      gem(tinted, 0, 0, 0, .62, 1.04, .61);
      shape('gem', neon, 0, 0, .31, .16, .34, .11, 0, 0, .25, effect);
      model.userData.animate = time => { effect.position.y = Math.sin(time * 2.4) * .23; };
      break;
    case 'alloy':
      for (let i = 0; i < 3; i++) {
        const x = i % 2 ? .28 : -.22, y = -.39 + i * .23;
        box(i === 2 ? silver : tinted, x, y, 0, 1.21 - i * .16, .19, .72, i * .36);
        box(neon, x, y - .06, .363, .48, .028, .023, i * .36);
      }
      break;
    case 'fragments':
      gem(tinted, -.21, .04, .01, .63, 1.28, .54, .28, .1, -.22);
      gem(silver, .36, -.19, .13, .41, .77, .36, -.27, .12, .33);
      gem(neon, .31, .43, -.19, .24, .44, .23, -.1, .16, -.27);
      box(dark, -.17, -.31, .19, .28, .09, .1, .12, 0, -.22);
      break;
    case 'core':
      shape('ball', tinted, 0, 0, 0, .9, .9, .9);
      ring(neon, 0, 0, 0, 1.41, .49, .74, effect);
      ring(neon, 0, 0, 0, 1.28, -.64, 1.24, effect);
      for (const side of sides) gem(silver, 0, side * .53, 0, .33, .44, .38);
      model.userData.animate = time => { effect.rotation.y = time * .68; };
      break;
    case 'alliance':
      drum(tinted, 0, 0, 0, 1.36, .24, Math.PI / 2);
      drum(dark, 0, 0, .145, 1.08, .087, Math.PI / 2);
      for (let i = 0; i < 3; i++) {
        const a = i * Math.PI * 2 / 3;
        gem(neon, Math.sin(a) * .31, Math.cos(a) * .31, .211, .25, .4, .13, 0, 0, -a);
      }
      break;
    case 'supply':
      box(dark, 0, -.04, 0, 1.49, .85, 1.03);
      box(tinted, 0, .42, 0, 1.55, .16, 1.08);
      for (const side of sides) {
        box(silver, side * .53, -.025, .53, .16, .83, .068);
        box(silver, side * .53, .518, 0, .16, .045, 1.04);
      }
      box(dark, 0, .13, .561, .36, .31, .095);
      box(neon, 0, .13, .618, .22, .09, .025);
      break;
    case 'credits':
      for (let stack = 0; stack < 3; stack++) {
        const x = -.46 + stack * .46, z = (stack % 2) * .31 - .15;
        for (let i = 0; i < stack + 3; i++) drum(i % 2 ? tinted : silver, x, -.38 + i * .13, z, .46, .1);
        ring(neon, x, -.31 + (stack + 2) * .13, z, .39, 0, Math.PI / 2);
      }
      break;
    case 'data':
      box(dark, 0, 0, 0, .88, 1.32, .27);
      box(silver, 0, .62, 0, .77, .13, .25);
      box(tinted, 0, .13, .15, .66, .57, .04);
      for (let i = 0; i < 5; i++) box(neon, (i - 2) * .126, -.62, .14, .064, .27, .04);
      shape('box', neon, 0, 0, .19, .55, .048, .02, 0, 0, 0, effect);
      model.userData.animate = time => { effect.position.y = .13 + Math.sin(time * 2.05) * .21; };
      break;
    case 'intel':
      drum(dark, 0, -.58, 0, 1.02, .19);
      box(silver, 0, -.23, 0, .13, .61, .16);
      ring(silver, 0, .27, 0, 1.26, -.36, -.38);
      drum(tinted, 0, .27, -.09, .97, .18, 1.25);
      gem(neon, .12, .44, .16, .23, .32, .3);
      break;
    case 'dark-data':
      gem(dark, 0, 0, 0, .94, 1.35, .99, .31);
      gem(tinted, 0, .04, .17, .56, 1.05, .62, -.18);
      ring(neon, 0, 0, 0, 1.27, .67, .62, effect);
      model.userData.animate = time => { effect.rotation.y = -time * .54; };
      break;
    case 'specialist-0':
      drum(dark, 0, 0, 0, 1.16, .2, Math.PI / 2);
      drum(tinted, 0, 0, .14, .92, .14, Math.PI / 2);
      box(neon, 0, 0, .217, .65, .075, .026);
      box(neon, 0, 0, .217, .075, .65, .026);
      break;
    case 'specialist-1':
      box(dark, 0, 0, 0, .61, 1.19, .22, .22, 0, -.18);
      gem(tinted, .1, .04, .15, .35, 1.22, .2, 0, 0, -.37);
      box(neon, -.11, -.31, .156, .58, .065, .034, 0, 0, -.18);
      break;
    case 'specialist-2':
      gem(tinted, 0, .07, 0, .56, .87, .58);
      for (const side of sides) gem(silver, side * .4, 0, -.05, .29, 1.21, .24, 0, 0, side * .57);
      break;
    case 'specialist-3':
      for (const x of [-.29, .29]) for (const y of [-.29, .29]) {
        box(tinted, x, y, 0, .41, .41, .34, x, 0, .16);
        box(neon, x, y, .2, .13, .13, .03);
      }
      break;
    case 'specialist-4':
      drum(silver, 0, 0, 0, 1.14, .17, Math.PI / 2);
      ring(tinted, 0, 0, .12, .86, 0, .31);
      gem(neon, 0, 0, .22, .32, .53, .2, .22);
      break;
    case 'specialist-5':
      gem(tinted, 0, .14, 0, 1.02, .81, .51, .17, .3);
      gem(silver, -.38, -.24, -.04, .33, .69, .24, 0, 0, .42);
      gem(neon, .35, -.24, .12, .23, .55, .17, 0, 0, -.46);
      break;
    case 'season-0':
      gem(silver, 0, 0, 0, .56, 1.39, .58, .24);
      for (const side of sides) gem(tinted, side * .37, -.23, 0, .39, .67, .44, 0, 0, side * .31);
      break;
    case 'season-1':
      drum(dark, 0, 0, 0, 1.24, .29, Math.PI / 2);
      ring(tinted, 0, 0, .18, .98, .04, .16);
      gem(neon, 0, 0, .22, .42, .65, .21);
      break;
    case 'season-2':
      gem(tinted, 0, 0, 0, 1.03, 1.27, .64, .43);
      gem(neon, 0, 0, .21, .43, .65, .34, -.28);
      for (const side of sides) box(silver, side * .42, -.36, 0, .14, .22, .56, 0, 0, side * .49);
      break;
    case 'season-3':
      shape('ball', tinted, 0, 0, 0, .98, 1.41, .94, .1, 0, .12);
      for (const y of [-.26, .18]) ring(neon, 0, y, 0, .83, 0, 1.31);
      break;
    case 'season-4':
      drum(tinted, 0, 0, 0, .82, .26, Math.PI / 2);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        gem(i % 2 ? silver : neon, Math.sin(a) * .59, Math.cos(a) * .59, 0, .16, .33, .15, 0, 0, -a);
      }
      break;
    default:
      ring(dark, 0, 0, 0, 1.26, -.47, .21);
      for (let i = 0; i < 4; i++) gem(i === 1 ? neon : tinted, -.37 + i * .15,
        -.39 + Math.sin(i / 3 * Math.PI) * .64, .14, .27, .49, .21, 0, 0, -.4 + i * .41);
  }
  model.rotation.y = -.32;
  return model;
}
