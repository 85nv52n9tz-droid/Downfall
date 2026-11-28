const submenuArt = {
  Military: ['alert', '#ffa095', 'M3 4l5 1 12 12-3 3L5 8zM14 15l3-3m-5-3 4-4 5-1-1 5-4 4m-7 2-5 5'],
  Exploration: ['radar', '#67ffdc', 'M12 2v5m0 10v5M2 12h5m10 0h5M12 7l5 5-5 5-5-5zM15 9l4-4'],
  Operatives: ['hex', '#c8a0ff', 'M4 6l8-3 8 3v7l-4 4-4 2-4-2-4-4zm3 4 5 2 5-2m-8 5h6'],
  Equipment: ['factory', '#ffd17c', 'M4 7h16v13H4zM8 7V4h8v3M4 12h16m-10 0v3h4v-3'],
  'Solo events': ['grid', '#9affbb', 'M5 21V4h10l4 4-4 4H5m5-4h2'],
  'Alliance events': ['alert', '#ffaf91', 'M12 2l3 5 6 1-4 5 1 7-6-3-6 3 1-7-4-5 6-1z'],
  'World events': ['radar', '#69fbea', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 0c5 5 5 13 0 18m0-18c-5 5-5 13 0 18M4 12h16'],
  'Event calendar': ['grid', '#c8a0ff', 'M4 6h16v14H4zM8 3v6m8-6v6M4 10h16m-12 4h3m2 3h3'],
  Operator: ['hex', '#78ff9d', 'M7 17l-2-6 3-6h8l3 6-2 6-5 4zm1-6h8m-6 4h4'],
  Records: ['terminal', '#c8a0ff', 'M5 4h10l4 4v12H5zm10 0v5h4M8 12h8m-8 4h6'],
  'Alliance members': ['hex', '#78ff9d', 'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21v-3l4-4h8l4 4v3zM2 8l2 2m18-2-2 2'],
  Development: ['circuit', '#37f5df', 'M4 20V9l8-5 8 5v11zm4 0v-7h8v7m-4-16V2M2 20h20'],
  Warfare: ['alert', '#ff907b', 'M3 3l5 2 12 13-2 2L5 8zm10 9 6-7 2-2-1 5-5 6m-7 2-4 4m10-5 4-4'],
  Rewards: ['hex', '#ffd17c', 'M12 3l8 6-8 12L4 9zm-8 6h16m-12 0 4 12 4-12-4-6z'],
  Communications: ['radar', '#c8a0ff', 'M3 5h18v12H10l-5 4v-4H3zm4 6h2m2 0h2m2 0h2'],
  Bots: ['factory', '#6ef7ff', 'M5 8h14v11H5zm7 0V4m-2 0h4M2 11h3m14 0h3M8 12h2m4 0h2m-7 4h6'],
  Research: ['hex', '#b7a0ff', 'M9 3h6m-5 0v7l-5 8 1 3h12l1-3-5-8V3M8 14h8m-4 2v1'],
  Network: ['radar', '#4bffe4', 'M12 10l2 2-2 2-2-2zm-6 3-3 2v4h4l2-3m6 0 2 3h4v-4l-3-2m-3-4 2-3V3h-4m-4 0H7v3l2 3'],
  Campaign: ['alert', '#ffaf69', 'M4 19l6-6 4 3 6-9M15 7h5v5M3 5h7M3 8h4m-4 14h18'],
  Contracts: ['terminal', '#eed479', 'M6 3h12v18H6zm3 5h6m-6 4h6m-6 5 2 1 3-3'],
  'Hacking Missions': ['circuit', '#79ff89', 'M3 6h18v12H3zm4 3 3 3-3 3m6 0h4M2 3h4m12 0h4'],
  Specialists: ['hex', '#ff9cdb', 'M12 2l3 5 5 2-3 5-1 6-4-2-4 2-1-6-3-5 5-2zm-3 9 3 2 3-2'],
  Formation: ['grid', '#93e6ff', 'M12 3l3 3-3 3-3-3zM5 13l3 3-3 3-3-3zm14 0 3 3-3 3-3-3zm-7-4v3m-7 1 3-2m11 2-3-2'],
  'Cyber Duel': ['alert', '#ff8393', 'M4 4h5l2 4-4 4-4-2zm16 0-1 6-4 2-4-4 2-4M6 20l4-7m8 7-4-7m-6 6h8'],
  Gear: ['factory', '#ffca86', 'M12 3l2 3 4-1 1 4 3 3-3 2-1 4-4-1-2 4-2-4-4 1-1-4-3-2 3-3 1-4 4 1zm0 5 4 4-4 4-4-4z'],
  Cyberware: ['circuit', '#ff89b7', 'M7 5h10v14H7zm3 0V2m4 3V2m-4 17v3m4-3v3M4 8h3m10 0h3M4 16h3m10 0h3m-10-4h4m-2-2v4'],
  'AI Companion': ['radar', '#9c9aff', 'M12 4l7 4v8l-7 4-7-4V8zm0 4 4 4-4 4-4-4zm-10 4h3m14 0h3'],
  'Hardware Collection': ['factory', '#84d8f6', 'M3 6h18v13H3zm3 0V3h5v3m2 0V3h5v3M6 9h5v3H6zm7 0h5v7h-5zM6 15h5'],
  Events: ['alert', '#ffb3cf', 'M13 2l-9 12h6l-1 8 11-13h-7zm4 0 3 2m-16 16 3-2'],
  Competitions: ['grid', '#ffd88c', 'M8 3h8v5l-4 5-4-5zm0 2H4v4l5 3m7-7h4v4l-5 3m-3 1v6m-5 2h10'],
  'Quantum Decoder': ['hex', '#a8a9ff', 'M12 2l8 5v10l-8 5-8-5V7zm0 5 4 5-4 5-4-5zm-8 5h4m8 0h4'],
  'Alliance Competition': ['alert', '#ffb0ce', 'M4 18V9l4-3 4 3v9zm8 0V9l4-3 4 3v9zM6 21h12M8 3v3m8-3v3'],
  Dominion: ['radar', '#ee9dff', 'M3 7l9-4 9 4v11l-9 4-9-4zm6 5 3-4 3 4-3 4zM3 7l9 5 9-5'],
  'Rogue AI Hunt': ['radar', '#ff809f', 'M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6M7 12l5-5 5 5-5 5zm4 0h2'],
  'Industrial Sabotage': ['factory', '#ffb36b', 'M3 20V10l5 3V9l5 3V8l5 3V4h3v16zm4-3h2m2 0h2m2 0h2'],
  'Neon Frontline': ['grid', '#72ffe0', 'M3 5h6v6H3zm12 8h6v6h-6zm0-8h6v4h-6zM3 15h6v4H3zm6-4 6 4m-3-7v9'],
  'Firewall Defense': ['factory', '#fb9870', 'M12 3l8 3v6l-3 5-5 4-5-4-3-5V6zm-1 12-2-3 4-4v4h2l-3 5'],
  'Boss Rallies': ['alert', '#ffb17c', 'M4 4l4 4h8l4-4v11l-5 4H9l-5-4zm3 8 3 1m7-1-3 1m-4 3h4'],
  'Alliance Assault': ['alert', '#ff9a82', 'M3 12h5m8 0h5m-9-9v5m0 8v5M6 6l12 12M18 6 6 18m3-6 3-3 3 3-3 3z'],
  Mobilisation: ['grid', '#9be5a2', 'M3 8h10l-3-3m3 3-3 3m1 5h10l-3-3m3 3-3 3M3 16h4m10-8h4'],
  Seasonal: ['hex', '#ffc4ab', 'M12 2v20M3 7l18 10M3 17 21 7M8 4l4 3 4-3M8 20l4-3 4 3'],
  'Global Network War': ['radar', '#ffbc86', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM4 12h16m-8-9 2 4-4 5 4 4-2 5'],
  Calendar: ['grid', '#94c5ff', 'M3 6h18v15H3zm5-3v5m8-5v5M3 10h18m-13 4h2m4 0h2m-8 4h2'],
  Profile: ['radar', '#7de3ff', 'M3 5h18v14H3zm4 10 2-2 2 2v2H7zm2-7a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm5 2h4m-4 4h4'],
  VIP: ['hex', '#ffd17e', 'M3 6l5 4 4-7 4 7 5-4-3 12H6zm4 15h10m-7-6 2-2 2 2'],
  'VIP Shop': ['factory', '#f6b787', 'M4 8h16v13H4zM8 8V6l4-3 4 3v2m-8 5 2 2 2-3 2 3 2-2'],
  Reports: ['terminal', '#afc2ee', 'M6 3h12v18H6zm3 14v-4m3 4V7m3 10v-7'],
  Rankings: ['grid', '#cad5ff', 'M3 20h18M5 20v-5h4v5m1 0V8h4v12m1 0v-8h4v8m-9-16 2-2 2 2'],
  'Alliance Rankings': ['grid', '#b8ff97', 'M3 19h18M5 19v-5h5v5m4 0v-5h5v5M12 3l4 4-4 4-4-4z'],
  Notifications: ['terminal', '#bbf2f1', 'M5 17l2-3V8l5-4 5 4v6l2 3zm5 2 2 2 2-2M3 7l2-2m16 2-2-2'],
  'System Log': ['terminal', '#9be3ae', 'M3 4h18v16H3zm3 4 3 2-3 2m6-4h6m-6 4h6M6 16h12'],
  Members: ['grid', '#7de5c6', 'M9 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm-5 17v-4l5-4 5 4v4zm12-15 3 2-1 3m-2 3 5 3v4'],
  Leadership: ['terminal', '#ffe294', 'M12 3l8 6-8 11L4 9zm0 0v17M4 9h16m-8-2 3 3-3 3-3-3z'],
  'Alliance Identity': ['hex', '#a4d7ff', 'M4 3h16v13l-8 5-8-5zm3 5 5 4 5-4m-7 8h4'],
  'Alliance Research': ['hex', '#83edb5', 'M12 2l8 5v10l-8 5-8-5V7zm-5 9 3 3 6-6m-7 9h6'],
  'Alliance Buildings': ['circuit', '#a3dab4', 'M3 21V9l5-3v15m0-10 5-4v14m0-9 8-8v17zM2 21h20m-6-6h2m-2 3h2'],
  Territory: ['grid', '#85e4a0', 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zm6-2v16m6-14v16m-4-11 2 2-2 2'],
  'Resource Vault': ['factory', '#f7d291', 'M3 5h18v14H3zm3 3h12v8H6zm6 1 3 3-3 3-3-3zm-5 10v2m10-2v2'],
  'Alliance Operations': ['radar', '#7afbc8', 'M4 20V4h16v16zm2-4 5-6 3 3 4-5m-4 0h4v4'],
  'Alliance Gifts': ['factory', '#ffbc8e', 'M4 9h16v4H4zm1 4h14v8H5zm7-4v12m0-12L6 7V4l3-1 3 6 3-6 3 1v3z'],
  'Member Rankings': ['grid', '#dfef86', 'M12 3l3 4-3 4-3-4zM4 20v-4h4v4m2 0v-7h4v7m2 0v-5h4v5M3 20h18'],
  'Alliance Shop': ['factory', '#bce792', 'M4 8l3-5h10l3 5-2 3v9H6v-9zm0 0h16m-10 5h4v7'],
  'Alliance Chat': ['terminal', '#87f6ad', 'M4 5h16v11h-7l-6 4v-4H4zm3 5h10m-10 3h6'],
  'Alliance Mail': ['terminal', '#b8ffdf', 'M3 6h18v13H3zm0 1 9 7 9-7M4 18l5-5m11 5-5-5'],
  'Alliance Activity': ['terminal', '#78d9ff', 'M4 4h16v16H4zm2 9h3l2-5 3 8 2-5h2'],
  'Profile Picture': ['radar', '#8fdfff', 'M3 5h18v14H3zm4 10 4-4 3 3 2-2 3 3m-4-7h2'],
  'Profile Frames': ['hex', '#d2a5ff', 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6m5-7h8v8H8z'],
  'March Effects': ['alert', '#94ffbd', 'M4 12h7m-8 4h5m4-11 9 7-9 7 2-7zm-7 3h4'],
  'Specialist Ascension': ['alert', '#ffda85', 'M12 2l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1zm-6 17h12m-10 3h8'],
  'Specialist Fragments': ['hex', '#f6a2df', 'M3 14l4-5 4 5-4 5zm9-5 4-6 5 6-5 5zm0 11 3-4 3 4z'],
  'Material Database': ['terminal', '#87f9d7', 'M5 6l7-3 7 3v12l-7 3-7-3zm0 0 7 3 7-3M5 12l7 3 7-3'],
  'Alliance Permissions': ['hex', '#ffca79', 'M4 10h16v10H4zm4 0V7a4 4 0 0 1 8 0v3m-4 4v3'],
  'Specialist Profile': ['radar', '#ffb0df', 'M12 3l5 3v5l-5 4-5-4V6zm-8 18 2-5 6-1 6 1 2 5'],
  'Specialist Training': ['grid', '#8fd5ff', 'M4 18h16m-13-4 5-5 5 5m-10-6 5-5 5 5'],
  'Equipment Forge': ['factory', '#ffc17a', 'M3 9h18l-3 4-4 1v5H7v-5L3 12zm9-7v4m-6-3 2 3m10-3-2 3'],
  'Hardware Detail': ['circuit', '#87e7ff', 'M5 4h14v16H5zm3 3h4v4H8zm6 5h2m-8 3h8m-8 2h5'],
  'Rally Briefing': ['terminal', '#efd3a0', 'M5 5h14v16H5zm4 0V3h6v2m-6 6h6m-6 4 2 2 4-4'],
  'Join Rally': ['radar', '#99f9d3', 'M12 3v18M3 12h18m-9-5 5 5-5 5-5-5zm-8-4 3 3m13-3-3 3'],
  'Speed-ups': ['radar', '#6ef7ff', 'M8 3h8m-8 18h8M9 3v4l3 5-3 5v4m6-18v4l-3 5 3 5v4'],
  Resources: ['factory', '#a5ff69', 'M3 8l9-4 9 4-9 4zm0 4 9 4 9-4m-18 4 9 4 9-4'],
  Items: ['circuit', '#ffcb73', 'M5 9l7-4 7 4v8l-7 4-7-4zm0 0 7 4 7-4m-7 4v8'],
  Collectibles: ['hex', '#ff9cdb', 'M12 2l2.5 6 6.5 1-4.6 4.7 1 6.5-5.4-3-5.4 3 1-6.5L3 9l6.5-1z'],
};

function submenuMark(name) {
  const path = submenuArt[name]?.[2];
  if (!path) return '';
  return '<span class="submenuIcon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' + path + '"/></svg></span>';
}

function submenuTileTheme(name) {
  const [motif, color] = submenuArt[name] || ['terminal', '#8debd3'];
  return 'data-menu-motif="' + motif + '" style="--ac:' + color + '"';
}

function submenuRow(destination) {
  const unread = unreadFor(destination);
  return '<button type="button" class="submenuRow" ' + submenuTileTheme(destination) +
    ' data-hub-target="' + destination + '" onclick="go(\'' + destination + '\')">' +
    submenuMark(destination) + '<span class="submenuLabel">' + destination + '</span>' +
    '<b class="hubCount">' + (unread || '') + '</b><span class="submenuArrow" aria-hidden="true">›</span></button>';
}

function submenuCategory(name, key, subtitle, action, unread, categoryIndex) {
  return '<button type="button" class="allianceCard submenuCategory" ' + submenuTileTheme(key) +
    ' onclick="' + action + '">' + submenuMark(key) + '<strong>' + name + '</strong><small>' + subtitle +
    '</small><b class="hubCount"' + (categoryIndex === undefined ? '' : ' data-hub-category="' + categoryIndex + '"') +
    '>' + (unread || '') + '</b></button>';
}
