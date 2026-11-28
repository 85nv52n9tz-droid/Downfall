const terminalScreens = {
  HQ: ['⌘', '#a5ff69', 'circuit'],
  'HQ Skins': ['◈', '#b0a3ff', 'hex'],
  'Ops Hub': ['⌖', '#5affcf', 'grid'],
  Bots: ['▣', '#6ef7ff', 'factory'],
  Research: ['⟐', '#b7a0ff', 'hex'],
  Network: ['⊹', '#4bffe4', 'radar'],
  Campaign: ['➤', '#ffaf69', 'alert'],
  Contracts: ['≡', '#eed479', 'terminal'],
  'Crew Hub': ['✦', '#a6b9ff', 'hex'],
  Specialists: ['✧', '#ff9cdb', 'hex'],
  Gear: ['⚙', '#ffca86', 'factory'],
  'AI Companion': ['⊚', '#9c9aff', 'radar'],
  Formation: ['▦', '#93e6ff', 'grid'],
  Cyberware: ['✚', '#ff89b7', 'circuit'],
  'Cyber Duel': ['ϟ', '#ff8393', 'alert'],
  Alliance: ['◇', '#90ffb3', 'hex'],
  Members: ['∷', '#7de5c6', 'grid'],
  Leadership: ['△', '#ffe294', 'terminal'],
  'Alliance Gifts': ['◫', '#ffbc8e', 'factory'],
  'Alliance Activity': ['≋', '#78d9ff', 'terminal'],
  'Alliance Research': ['⌬', '#83edb5', 'hex'],
  'Alliance Chat': ['»', '#87f6ad', 'terminal'],
  'Alliance Identity': ['◉', '#a4d7ff', 'hex'],
  'Alliance Mail': ['▱', '#b8ffdf', 'terminal'],
  'Resource Vault': ['▣', '#f7d291', 'factory'],
  Mobilisation: ['⇥', '#9be5a2', 'grid'],
  'Alliance Assault': ['⨯', '#ff9a82', 'alert'],
  'Alliance Operations': ['⤢', '#7afbc8', 'radar'],
  'Rally Briefing': ['☷', '#efd3a0', 'terminal'],
  'Boss Rallies': ['✸', '#ffb17c', 'alert'],
  'Firewall Defense': ['▤', '#fb9870', 'factory'],
  'Alliance Shop': ['⊞', '#bce792', 'factory'],
  Territory: ['⌗', '#85e4a0', 'grid'],
  'Alliance Buildings': ['▥', '#a3dab4', 'circuit'],
  'Alliance Rankings': ['↟', '#b8ff97', 'grid'],
  'Events Hub': ['⚑', '#ff9acb', 'alert'],
  Events: ['✹', '#ffb3cf', 'alert'],
  Calendar: ['⊟', '#94c5ff', 'grid'],
  Seasonal: ['✿', '#ffc4ab', 'hex'],
  Dominion: ['◬', '#ee9dff', 'radar'],
  'Rogue AI Hunt': ['⊗', '#ff809f', 'radar'],
  Competitions: ['⇅', '#ffd88c', 'grid'],
  'Alliance Competition': ['⟡', '#ffb0ce', 'alert'],
  'More Hub': ['☰', '#a3d1ec', 'terminal'],
  Profile: ['◎', '#7de3ff', 'radar'],
  Reports: ['☷', '#afc2ee', 'terminal'],
  VIP: ['♢', '#ffd17e', 'hex'],
  'VIP Shop': ['⊠', '#f6b787', 'factory'],
  Inventory: ['▧', '#9eebf1', 'factory'],
  Rankings: ['↑', '#cad5ff', 'grid'],
  Notifications: ['◌', '#bbf2f1', 'terminal'],
};

function applyTerminalTheme(app, currentPage) {
  const [symbol, color, motif] = terminalScreens[currentPage] || ['›', '#8debd3', 'terminal'];
  if (app.dataset.screen !== currentPage) {
    app.dataset.screen = currentPage;
    app.dataset.motif = motif;
    app.style.setProperty('--page', color);
    app.style.setProperty('--signature', JSON.stringify(symbol));
    document.body.style.setProperty('--active-screen', color);
    terminalThemeStart = performance.now();
    if (currentPage !== 'HQ' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      app.animate([{ opacity: .82 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
    }
  }
  return symbol;
}
let terminalThemeStart = 0;

const botBlueprints = [
  ['#a8dbb4', 'M36 29H83V56L73 65H45L36 54Z M29 65H91L100 90 82 108H38L20 90Z M35 105H83V131H35Z', 'M37 114H82M37 122H82M46 45H72 M47 77H73', 'M20 86H34V102H12V94Z'],
  ['#75e7ff', 'M60 24L78 44 70 60 60 68 50 60 42 44Z M10 56L44 66 60 61 76 66 110 56 94 91 71 91 60 106 49 91H26Z', 'M27 73L43 79M93 73L77 79M53 47H67', 'M15 50L28 23 46 61M105 50L92 23 74 61'],
  ['#ffad68', 'M48 25H72L81 38 74 60H46L39 38Z M44 58H76L91 78 75 105H45L29 78Z M39 92L56 103 41 134H26L35 116Z M81 92L64 103 79 134H94L85 116Z', 'M47 40L73 36M43 70L51 91M77 70L69 91', 'M22 60L37 54 44 70 29 91 17 82Z M92 51L102 50 107 68 94 90 82 74Z'],
  ['#d1a0ff', 'M45 23H75L82 44 70 59H50L38 44Z M33 61L46 54H75L91 66 80 103H40Z M43 95H56L52 134H32Z M64 95H77L88 134H68Z', 'M46 39H74M53 67V91M67 67V91', 'M8 59L36 49 47 70 37 104 17 116 7 104Z M93 58H108V99H94Z'],
  ['#91f6c4', 'M60 18L81 39 70 65H50L39 39Z M27 61L60 53 93 61 78 97 60 117 42 97Z M42 94L50 110 40 130 30 112Z M78 94L70 110 80 130 90 112Z', 'M48 40L60 45 72 40M39 70L60 84 81 70', 'M27 58L5 29 12 83 35 106 28 83Z M93 58L115 29 108 83 85 106 92 83Z'],
  ['#f7cf75', 'M42 31H78V59H42Z M25 55H95L108 69V98L80 107H40L12 98V69Z M31 94H55V135H24Z M65 94H89L96 135H65Z', 'M48 44H72M32 67H88M37 92H83M27 122H52M68 122H93', 'M9 39H35V59H9Z M85 39H111V59H85Z M7 74H25V104H7Z M95 74H113V104H95Z'],
  ['#a7bdff', 'M60 16L80 44 70 65H50L40 44Z M40 58L60 68 80 58 91 83 72 103 60 123 48 103 29 83Z', 'M52 42L60 46 68 42M50 101L60 109 70 101', 'M35 62L15 48 7 76 29 101 M85 62L105 48 113 76 91 101 M36 111L28 123 M84 111L92 123'],
  ['#ff9ec1', 'M42 26L60 17 78 26 87 49 72 62H48L33 49Z M27 58L46 57 60 64 74 57 93 58 100 90 78 113H42L20 90Z M43 108H55L48 133H29Z M65 108H77L91 133H72Z', 'M43 42L60 49 77 42M39 88L52 102M81 88L68 102', 'M20 69L5 43 28 48 38 63 M100 69L115 43 92 48 82 63 M48 26L41 8 60 17 79 8 72 26'],
  ['#64efff', 'M60 15L77 36 60 57 43 36Z M60 57L82 70 82 95 60 110 38 95 38 70Z M60 113L73 126 60 138 47 126Z', 'M53 36H67 M48 73L60 65 72 73 M48 94L60 102 72 94', 'M21 49L37 70 21 91 5 70Z M99 49L115 70 99 91 83 70Z'],
  ['#ffa084', 'M60 23A21 21 0 1 1 59.9 23Z M26 74L60 65 94 74 85 101 60 119 35 101Z', 'M49 45H71 M43 83L60 98 77 83', 'M24 25Q2 65 23 105L38 117 29 91 29 47Z M96 25Q118 65 97 105L82 117 91 91 91 47Z'],
  ['#e4a7ff', 'M60 18L85 34V56L60 71 35 56V34Z M60 64L85 82 77 105 60 116 43 105 35 82Z', 'M45 43L60 34 75 43 60 55Z M49 94L60 102 71 94', 'M60 7A53 60 0 1 1 59.9 7Z M60 22A37 46 0 1 1 59.9 22Z'],
  ['#f8f6ba', 'M60 12L81 34 72 57 60 65 48 57 39 34Z M40 62L60 70 80 62 90 87 71 112 60 134 49 112 30 87Z', 'M49 37L60 32 71 37 M42 79L60 99 78 79 M55 108L60 120 65 108', 'M36 63L8 38 17 76 32 98M84 63L112 38 103 76 88 98 M34 53L14 12 39 30 M86 53L106 12 81 30 M45 16L60 3 75 16'],
];

function botChassis(classIndex, tier, modelName) {
  const [color, shell, etching, attachments] = botBlueprints[tier - 1];
  const role = [
    '<path d="M29 70L43 78V98L29 111 15 98V78Z M21 88H37M29 80V96"/>',
    '<path d="M88 96L106 62 110 71 98 101Z M90 92L104 96"/>',
    '<path d="M25 80L12 66M95 80L108 66 M25 88L17 79M95 88L103 79"/>',
  ][classIndex];
  const delay = -((performance.now() - terminalThemeStart) / 1000).toFixed(2);
  return '<div class="unitArt chassis" data-tier="' + tier + '" data-role="' + classIndex + '" style="--glow:' + color +
    ';--phase:' + delay + 's"><svg viewBox="0 0 120 150" role="img" aria-label="' + modelName +
    '"><ellipse class="chassisShadow" cx="60" cy="137" rx="36" ry="5"/>' +
    '<g class="chassisBody"><path class="chassisRig" d="' + attachments + '"/>' +
    '<path class="chassisShell" d="' + shell + '"/><path class="chassisEtching" d="' + etching +
    '"/><g class="chassisRole role' + classIndex + '">' + role + '</g>' +
    '<circle class="chassisCore" cx="60" cy="' + (tier < 3 ? 81 : 83) + '" r="4"/>' +
    '</g></svg></div>';
}

const navigationMarks = {
  HQ: 'M7 7h10v10H7zM10 10h4v4h-4zM9 7V3m6 4V3M9 21v-4m6 4v-4M7 9H3m4 6H3m18-6h-4m4 6h-4',
  Ops: 'M12 3l8 5v8l-8 5-8-5V8zM7 12h3l2-4 2 8 2-4h1',
  Crew: 'M6 6h8l3 4v4l-3 4H6l-3-4v-4zM7 12h1m4 0h1m5-5 3 3v4l-3 3',
  Alliance: 'M12 3l4 4-4 4-4-4zM6 12l4 4-4 4-4-4zM18 12l4 4-4 4-4-4zM8 10l-2 2m10-2 2 2m-8 4h4',
  Events: 'M14 2L5 13h6l-1 9 9-12h-6zM4 5h3m11 14h2',
  Inventory: 'M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5m-9 5v9m-4-12 8-5',
  More: 'M4 5h16v14H4zM7 9l3 3-3 3m5 0h5',
};

function navigationMark(name) {
  return '<svg class="navigationMark" viewBox="0 0 24 24" aria-hidden="true" fill="none" ' +
    'stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="' + navigationMarks[name] + '"/></svg>';
}

let spatialModule;
let spatialInterface;
let spatialRequestFailed = false;

function syncSpatial(app, currentPage) {
  const bot = currentPage === 'Bots' ? app.querySelector('.botUnit .chassis') : null;
  const stage = currentPage === 'HQ' || currentPage === 'Network' ||
    app.querySelector('[data-preview]') ? null :
    bot || app.querySelector('.screenSculpture');
  if (!stage) {
    spatialInterface?.dispose();
    spatialInterface = undefined;
    return;
  }
  if (spatialRequestFailed) return;
  const config = {
    tier: Number(bot?.dataset.tier) || 0,
    role: Number(bot?.dataset.role) || 0,
    color: app.style.getPropertyValue('--page'),
    motif: app.dataset.motif,
    seed: Array.from(currentPage).reduce((value, character) => (value * 31 + character.charCodeAt(0)) >>> 0, 0),
  };
  if (spatialInterface) {
    spatialInterface.attach(stage, config);
    return;
  }
  spatialModule ??= import('./spatial-interface.js?v=1');
  spatialModule.then(({ createSpatialInterface }) => {
    if (!stage.isConnected || spatialRequestFailed) return;
    spatialInterface ??= createSpatialInterface();
    spatialInterface.attach(stage, config);
  }).catch(error => {
    spatialRequestFailed = true;
    console.warn('Spatial interface unavailable', error);
  });
}

let cosmeticGallery;
let cosmeticModule;
let cosmeticGalleryUnavailable = false;

function syncCosmeticGallery(app) {
  const reveal = document.querySelector('#rewardReveal[open] [data-preview]');
  const slots = [...app.querySelectorAll('[data-preview]')];
  if (reveal) slots.unshift(reveal);
  if (!slots.length) {
    cosmeticGallery?.dispose();
    cosmeticGallery = undefined;
    return;
  }
  if (cosmeticGalleryUnavailable) return;
  if (cosmeticGallery) {
    cosmeticGallery.attach(slots);
    return;
  }
  cosmeticModule ??= import('./cosmetic-gallery.js?v=rewards-1');
  cosmeticModule.then(({ createCosmeticGallery }) => {
    if (!slots[0].isConnected || cosmeticGalleryUnavailable) return;
    cosmeticGallery ??= createCosmeticGallery(app);
    cosmeticGallery.attach(slots);
  }).catch(error => {
    cosmeticGallery?.dispose();
    cosmeticGallery = undefined;
    cosmeticGalleryUnavailable = true;
    console.warn('3D cosmetic previews unavailable', error);
  });
}
