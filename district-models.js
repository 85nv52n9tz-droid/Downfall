// Dimensions are shared by the district and the cosmetic previews.
export const buildingThemes = [
  [0x38f5da, 0x516474, 0x213a48], [0x95dfff, 0x9eb9d0, 0x265079],
  [0xeb82fb, 0x715688, 0x3c235c], [0xffb669, 0x957054, 0x432d31],
  [0xac9bff, 0x3f465e, 0x181f33], [0x77ffac, 0x599e83, 0x214947],
  [0xffdf8d, 0xa28f64, 0x494144], [0xa1acff, 0x6872a9, 0x242e58],
  [0xffa1c1, 0x96757f, 0x472b47], [0xeafff9, 0xb3c9c9, 0x385460],
];
export const districtSizes = [
  [2.35, 2.2], [2.9, 1.25], [2.1, 1.7], [2.05, 1.8], [2.2, 1.9], [2.4, 1.8],
  [2.35, 1.8], [2.05, 1.8], [2.2, 1.8], [2.15, 1.8], [2.65, 1.6], [2.2, 1.55],
  [2.5, 1.75], [2.1, 1.65], [2.5, 1.8], [2.35, 1.6], [2.2, 1.75],
];
export function buildingTheme(building, skin) {
  return buildingThemes[building === 0 ? skin : (skin * 3 + building * 2) % buildingThemes.length] ?? buildingThemes[0];
}

export function buildStructure(building, skin, part) {
  const [w, d] = districtSizes[building];
  const cube = (material, x, y, z, a, b, c, yaw = 0) => part('box', material, x, y, z, a, b, c, yaw);
  const drum = (material, x, y, z, a, b, c = a, yaw = 0) => part('hex', material, x, y, z, a, b, c, yaw);
  const gem = (material, x, y, z, a, b, c, yaw = 0) => part('gem', material, x, y, z, a, b, c, yaw);
  const halo = (x, y, z, diameter) => part('ring', 'light', x, y, z, diameter, diameter, diameter, 0);
  const slab = (y, a, b, c) => cube('trim', 0, y, 0, a, b, c);
  const wall = (x, y, z, a, b, c, yaw = 0) => cube('shell', x, y, z, a, b, c, yaw);
  const windows = (y, z, a, count = 5) => {
    for (let i = 0; i < count; i++) cube('light', (i / (count - 1) - .5) * a, y, z, .095, .047, .031);
  };
  function block(y, a, b, c, levels = 2) {
    wall(0, y + b / 2, 0, a, b, c);
    slab(y + b, a + .07, .06, c + .06);
    for (let i = 1; i <= levels; i++) {
      const floor = y + b * i / (levels + 1);
      windows(floor, c / 2 + .021, a * .72);
      cube('glass', a / 2 + .008, floor, 0, .018, .063, c * .8);
    }
    return y + b;
  }

  cube('base', 0, .12, 0, w + .05, .23, d + .05);
  cube('trim', 0, .24, 0, w * .94, .05, d * .94);
  cube('light', 0, .142, d / 2 + .028, w * .52, .03, .02);
  if (building === 0) {
    switch (skin) {
      case 1: // Frost Spire
        drum('glass', 0, .48, 0, 1.63, .44);
        gem('shell', 0, 1.24, 0, 1.16, 2.04, 1.12);
        for (const side of [-1, 1]) gem('trim', side * .59, .88, .18, .48, 1.1, .56);
        halo(0, .83, 0, 1.9); return 2.33;
      case 2: // Ghost Fortress
        block(.28, 1.34, 1.03, 1.24, 3);
        for (const side of [-1, 1]) {
          drum('shell', side * .7, .87, -.2, .57, 1.16);
          gem('light', side * .7, 1.55, -.2, .28, .56, .28);
        }
        gem('trim', 0, 1.68, -.18, .53, .77, .53); return 2.1;
      case 3: // Solar Bastion
        drum('shell', 0, .75, 0, 1.57, .91);
        drum('trim', 0, 1.23, 0, 1.82, .14);
        halo(0, 1.57, 0, 1.98);
        gem('light', 0, 1.51, 0, .45, .61, .45);
        for (const x of [-.64, .64]) cube('glass', x, .87, .49, .47, .06, .63, x); return 1.89;
      case 4: // Obsidian Keep
        block(.28, 1.66, .57, 1.5);
        block(.85, .99, .99, .96, 3);
        gem('trim', 0, 1.91, 0, .77, .39, .77);
        return 2.12;
      case 5: // Neon Cathedral
        for (const x of [-.65, 0, .65]) {
          const h = x ? .84 : 1.49;
          wall(x, .28 + h / 2, -.11, .44, h, 1.25);
          gem('trim', x, .3 + h, -.12, .48, .64, .62);
          cube('light', x, .36 + h * .51, .53, .11, h * .53, .033);
        }
        return 2.15;
      case 6: // Quantum Crown
        drum('shell', 0, .52, 0, 1.72, .48);
        for (let i = 0; i < 6; i++) {
          const a = i * Math.PI / 3;
          gem('trim', Math.cos(a) * .64, 1.12, Math.sin(a) * .64, .46, 1.03, .47, a);
        }
        gem('light', 0, 1.39, 0, .52, .72, .52);
        halo(0, 1.58, 0, 1.91); return 1.97;
      case 7: // Void Palace
        for (const x of [-.49, .49]) {
          drum('trim', x, .93, -.19, .69, 1.31);
          halo(x, 1.6, -.19, .74);
        }
        wall(0, .64, .16, 1.58, .52, .94);
        cube('light', 0, .97, -.19, .68, .09, .31);
        return 1.78;
      case 8: // Genesis Ark
        wall(0, .61, 0, 1.82, .62, .77, .15);
        cube('trim', 0, .99, -.32, 1.45, .14, .98, .15);
        for (const x of [-.72, .72]) gem('glass', x, 1.13, -.18, .51, .71, 1.07, x);
        gem('light', 0, 1.15, .36, .32, .38, .51);
        return 1.55;
      case 9: // Eternal Nexus
        for (let i = 0; i < 4; i++) {
          drum(i % 2 ? 'trim' : 'shell', 0, .45 + i * .35, 0, 1.8 - i * .3, .32, 1.8 - i * .3, i * .24);
        }
        halo(0, 1.8, 0, 1.69);
        gem('light', 0, 2, 0, .42, .62, .42); return 2.36;
      default: // Nexus Citadel
        block(.28, 1.83, .46, 1.57);
        block(.76, 1.29, .74, 1.14, 3);
        block(1.51, .72, .51, .73);
        for (const x of [-.64, .64]) wall(x, .94, -.42, .29, .91, .36);
        cube('light', 0, 2.16, 0, .058, .24, .058);
        return 2.32;
    }
  }

  let height;
  switch (building) {
    case 1: // Data archive, three parallel vaults
      height = .94 + skin * .08;
      for (let i = -1; i <= 1; i++) {
        const h = height - Math.abs(i) * (.16 + skin * .06);
        wall(i * .74, .28 + h / 2, 0, .59, h, .82);
        cube('trim', i * .74, .28 + h, 0, .63, .055, .87);
        for (let floor = 0; floor < 3; floor++) cube('light', i * .74, .44 + floor * .16, .429, .33, .035, .026);
      }
      break;
    case 2: // Cyber laboratory and scanning gantry
      height = 1.12 + skin * .13;
      block(.28, 1.32, .51, 1.13);
      for (const x of [-.66, .66]) wall(x, .28 + height / 2, -.23, .16, height, .29);
      cube('trim', 0, .27 + height, -.23, 1.51, .2, .32);
      gem('light', 0, .28 + height * .65, -.10, .31, .38, .32); break;
    case 3: // AI core
      height = 1.01 + skin * .15;
      drum('shell', 0, .53, 0, 1.43, .47);
      gem('glass', 0, .58 + height * .42, 0, .82, height * .92, .84, skin * .42);
      halo(0, .72 + height * .39, 0, 1.35 + skin * .08); break;
    case 4: // Reactor containment stacks
      height = .92 + skin * .12;
      for (const x of [-.47, .47]) {
        drum('shell', x, .3 + height / 2, -.12, .77, height);
        drum('glass', x, .51 + height * .61, -.12, .61, .22);
        halo(x, .3 + height, -.12, .81 + skin * .045);
      }
      wall(0, .44, .52, 1.36, .31, .31); break;
    case 5: // Foundry production hall
      height = block(.28, 1.9, .67, 1.16, 1);
      for (const x of [-.62, .62]) { drum('trim', x, 1.21, -.31, .25, .56); halo(x, 1.5, -.31, .31); }
      height = 1.55; break;
    case 6: // Repair hangar
      height = block(.28, 1.77, .62, 1.13);
      cube('base', 0, .55, .586, 1.32, .41, .043);
      cube('light', 0, .78, .615, 1.26, .041, .028);
      cube('trim', 0, .29, .73, 1.27, .06, .29); break;
    case 7: // Research accelerator
      height = block(.28, 1.16, .66, .87);
      drum('trim', 0, 1.07, 0, 1.42, .25);
      gem('glass', 0, 1.34, 0, .52, .42, .52); height = 1.62; break;
    case 8: // Operative tower
      height = block(.28, 1.05, 1.44, 1.08, 5);
      for (const x of [-.52, .52]) cube('trim', x, 1, -.45, .16, 1.47, .22);
      halo(0, 1.76, 0, 1.13); break;
    case 9: // Field command radio array
      height = block(.28, 1.46, .48, 1.19);
      for (const x of [-.44, .44]) {
        cube('trim', x, 1.06, -.25, .06, .59, .06);
        cube('glass', x, 1.35, -.25, .49, .12, .29, .5);
      }
      height = 1.52; break;
    case 10: // Nexus communications terminal
      height = block(.28, 1.93, .49, .87);
      for (const x of [-.53, 0, .53]) cube('glass', x, .94, -.13, .4, .37, .19, x);
      break;
    case 11: // Signal bureau observatory
      height = .99;
      drum('shell', 0, .54, 0, 1.27, .53);
      drum('trim', 0, .85, 0, .94, .18);
      halo(0, .98, 0, 1.08);
      break;
    case 12: // Transit gateway
      height = 1.37;
      for (const x of [-.7, .7]) wall(x, .81, 0, .27, 1.04, .69);
      cube('trim', 0, 1.38, 0, 1.7, .19, .69);
      cube('light', 0, 1.267, .18, 1.19, .045, .05);
      cube('glass', 0, .33, 0, 1.31, .09, .87); break;
    case 13: // Cyberware forge
      height = block(.28, 1.52, .58, 1.03);
      for (const x of [-.45, .45]) { drum('trim', x, .95, -.17, .41, .22); halo(x, 1.08, -.17, .47); }
      break;
    case 14: // Duelling arena
      height = .93;
      drum('shell', 0, .5, 0, 1.82, .43, 1.37);
      drum('glass', 0, .75, 0, 1.49, .09, 1.11);
      halo(0, .81, 0, 1.47);
      for (const x of [-.72, .72]) wall(x, .73, -.31, .22, .42, .27);
      break;
    case 15: // Embassy twin towers and bridge
      height = 1.22;
      for (const x of [-.51, .51]) {
        wall(x, .74, -.08, .62, .92, .91);
        cube('trim', x, 1.22, -.08, .68, .08, .96);
        cube('light', x, .94, .39, .37, .04, .025);
      }
      cube('glass', 0, .91, -.12, .77, .23, .51); break;
    default: // Event nexus
      height = 1.48;
      drum('shell', 0, .49, 0, 1.35, .43);
      gem('trim', 0, 1.01, 0, .59, .83, .59);
      halo(0, 1.04, 0, 1.73);
  }
  if (building <= 4) {
    const y = .28 + height;
    if (skin === 1) {
      cube('trim', 0, y + .11, -.14, .84, .16, .46);
      cube('light', 0, y + .21, -.14, .46, .05, .04);
    } else if (skin === 2) {
      for (const x of [-w * .27, w * .27]) gem('trim', x, y + .16, -.16, .29, .53, .34, x);
    } else if (skin === 3) {
      halo(0, y + .27, 0, Math.min(w, d) * 1.04);
      gem('light', 0, y + .24, 0, .25, .4, .25);
    } else if (skin === 4) {
      for (const x of [-.48, .48]) wall(x, y + .22, -.14, .21, .51, .28, x);
      slab(y + .47, 1.28, .11, .53);
    }
  }
  return height + (building <= 4 ? (skin ? .81 : .32) : .16);
}
