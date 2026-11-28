import * as T from 'https://cdn.jsdelivr.net/npm/three@0.162.0/build/three.module.js';

const chestColors = [
  0x82c8a4, 0x62d9ef, 0xa49cff, 0xe6bc61, 0xff9470, 0xf3d775, 0x88ffc5,
  0xffdb84, 0x9ca5ff, 0xfc9ed3, 0xe1a1ff, 0xff757f, 0xffb86d, 0x6affdf,
  0xff9d80, 0xff8eae, 0xffaaa1, 0xb7ef83, 0xa8daff, 0xffc789, 0xa7c8ff,
  0x83d5ff, 0xcbb0ff, 0x67ffb3, 0xffa6cd, 0xffbf77, 0xc8b2ff,
];

export function buildRewardChest(models, index, opening) {
  const color = chestColors[index] ?? chestColors[0];
  const body = models.material(0x25394b);
  const shadow = models.material(0x0d1c28);
  const steel = models.material(index >= 3 && index <= 5 ? 0xa08b57 : 0x839da8);
  const glow = models.material(color, 2);
  const alloy = models.material(color, .19);
  const root = new T.Group(), hinge = new T.Group(), contents = new T.Group(), particles = new T.Group();
  const width = 1.34 + ((index * 3) % 5) * .13;
  const height = .62 + (index % 4) * .09;
  const depth = .86 + ((index * 7) % 4) * .09;
  const top = -.48 + height;
  const style = Math.floor(index / 3) % 7;
  const box = (group, material, x, y, z, w, h, d, yaw = 0) =>
    models.put(group, 'box', material, x, y, z, w, h, d, yaw);
  root.add(hinge, contents, particles);
  hinge.position.set(0, top, -depth / 2);
  box(root, shadow, 0, -.49, 0, width + .12, .19, depth + .1);
  for (const side of [-1, 1]) {
    box(root, body, side * (width / 2 - .065), top - height / 2, 0, .13, height, depth);
    box(root, body, 0, top - height / 2, side * (depth / 2 - .065), width, height, .13);
    box(root, steel, side * (width / 2 - .13), top - height / 2, depth / 2 + .023, .16, height + .07, .09);
    box(root, alloy, side * (width / 2 - .13), top - height * .66, depth / 2 + .078, .061, .22, .032);
  }
  box(root, steel, 0, top - .038, 0, width + .035, .07, depth + .035);
  box(root, shadow, 0, top + .004, 0, width - .27, .027, depth - .27);
  box(root, glow, 0, top - .04, depth / 2 + .02, width * .64, .038, .025);
  box(hinge, body, 0, .12, depth / 2, width + .12, .23, depth + .11);
  box(hinge, alloy, 0, .26, depth / 2, width * .76, .084, depth * .71);
  box(hinge, steel, 0, .013, depth + .075, .22, .25, .1);
  box(hinge, glow, 0, .013, depth + .136, .105, .092, .025);
  for (const side of [-1, 1]) box(hinge, steel, side * width * .34, .256, depth / 2, .105, .09, depth * .91);

  if (style === 0 || style === 5) {
    for (let i = 0; i < 3 + index % 3; i++)
      box(hinge, glow, (i - (2 + index % 3) / 2) * .17, .32, depth / 2, .10, .038, .27, .3 + style * .11);
  } else if (style === 1 || style === 4) {
    for (const side of [-1, 1]) models.put(hinge, 'gem', alloy, side * .51, .34, depth / 2,
      .39, .30 + index % 3 * .10, .45, side * .48);
    models.put(hinge, 'gem', glow, 0, .37, depth / 2, .27, .21, .27);
  } else if (style === 2 || style === 6) {
    models.put(hinge, 'ring', glow, 0, .345, depth / 2, .76, .76, .66, 0, Math.PI / 2);
    models.put(hinge, 'hex', steel, 0, .35, depth / 2, .4, .17, .4, index * .3);
  } else {
    for (const side of [-1, 1]) box(hinge, glow, side * .35, .318, depth / 2, .30, .028, .24, side * .65);
    models.put(hinge, 'gem', steel, 0, .32, depth / 2, .51, .23, .39);
  }

  const token = models.put(contents, style % 2 ? 'hex' : 'gem', alloy, 0, 0, 0,
    .45, style % 2 ? .18 : .68, .45, 0, style % 2 ? Math.PI / 2 : 0);
  models.put(contents, 'thin', glow, 0, 0, 0, .86, .86, .86, .42, .33);
  const sparkles = Array.from({ length: 12 }, (_, i) => models.put(particles, i % 2 ? 'gem' : 'box',
    glow, 0, 0, 0, .036, .056, .036));
  function setOpening(seconds) {
    const p = T.MathUtils.clamp(seconds, 0, 1.45);
    const lift = 1 - Math.pow(1 - T.MathUtils.clamp((p - .06) / .66, 0, 1), 3);
    hinge.rotation.x = -(style === 3 ? 1.09 : 1.53) * lift;
    hinge.position.y = top + (style === 2 || style === 6 ? .18 * lift : 0);
    hinge.position.z = -depth / 2 - (style === 4 ? .16 * lift : 0);
    root.rotation.y = -.34 + (style % 2 ? .37 : -.29) * lift;
    const rise = T.MathUtils.clamp((p - .21) / .64, 0, 1);
    contents.visible = rise > 0;
    contents.position.y = top + rise * (.63 + (index % 3) * .10);
    contents.rotation.y = p * (style % 2 ? 2.4 : -1.7);
    token.rotation.z = rise * .4;
    const flight = T.MathUtils.clamp((p - .27) / .79, 0, 1);
    particles.visible = flight > 0 && flight < 1;
    sparkles.forEach((spark, i) => {
      const a = i * 2.399 + style * flight * .55;
      spark.position.set(Math.cos(a) * flight * 1.26, top + .1 + flight * (1.19 + (i % 3) * .2),
        Math.sin(a) * flight * .83);
      spark.scale.setScalar(.06 * (1 - flight) + .012);
    });
  }
  setOpening(opening < 0 ? 2 : 0);
  if (opening > 0) root.userData.animate = time => setOpening(time ? time - opening / 1000 : 2);
  return root;
}
