const inventorySections = [
  ['speed', 'Speed-ups'], ['resources', 'Resources'], ['items', 'Items'], ['collectibles', 'Collectibles'],
];
const inventoryMaterials = [
  { key: 'alloy', name: 'Tech alloy', count: () => s.alloy, glyph: '▰', color: '#9fbdf5',
    description: 'Craft and upgrade equipment. Earn from contracts, battles and events.',
    use: "go('Specialists')", source: 'openAlloy()' },
  { key: 'fragments', name: 'Universal fragments', count: () => s.fragments, glyph: '◈', color: '#f199db',
    description: 'Recruit specialists and upgrade their skills. Earn from daily supply and Quantum Decoder.',
    use: "go('Specialists')", source: 'openMaterial(0)' },
  { key: 'accelerator', name: 'Time compression chips', count: () => s.inventory.accelerators, glyph: '⌛', color: '#6af7ee',
    description: 'Reduce an active construction, research or military timer by 60 seconds. Earn from campaign and contracts.',
    use: "openInventory('speed')", source: 'openMaterial(1)' },
  { key: 'core', name: 'Quantum cores', count: () => s.cores, glyph: '⬡', color: '#bd9aff',
    description: 'Advance HQ after level 30. Earn from successful Network battles at HQ 30.',
    use: "go('HQ')", source: 'openMaterial(2)' },
  { key: 'alliance', name: 'Alliance credits', count: () => s.allianceCredits, glyph: '◇', color: '#ffcb73',
    description: 'Spend on alliance research, buildings and shop items. Earn through donations and help.',
    use: "go('Alliance')", source: 'openMaterial(3)' },
  { key: 'supply', name: 'Supply crates', count: () => s.inventory.supply, glyph: '▣', color: '#85f5aa',
    description: 'Open for 500 of each basic resource. Earn from VIP and alliance gifts.',
    use: "openInventory('items')", source: 'openMaterial(4)' },
];
const inventoryResources = [
  ['credits', '▱', '#a5ff69'], ['data', '▤', '#6ef7ff'],
  ['intel', '⌖', '#ffe189'], ['dark-data', '◆', '#ceacff'],
];
const seasonalInventoryArt = [
  ['✦', '#83d5ff'], ['⬢', '#cbb0ff'], ['◇', '#67ffb3'],
  ['⬭', '#ffa6cd'], ['☀', '#ffbf77'], ['☾', '#c8b2ff'],
];
const specialistInventoryArt = [
  ['⬢', '#ee8aff'], ['ϟ', '#60f4ff'], ['◈', '#a5ffbd'],
  ['⊞', '#c08bff'], ['⬡', '#75c7ff'], ['△', '#afffc7'],
];
let inventorySection = 'items';

function selectInventory(section) {
  if (!inventorySections.some(([key]) => key === section)) return;
  inventorySection = section;
  render();
  document.querySelector('.inventoryFilters [aria-pressed="true"]')?.focus({ preventScroll: true });
}

function openInventory(section) {
  inventorySection = section;
  go('Inventory');
}

function inventoryPreview(key, glyph, color) {
  return '<div class="cosmeticPreview inventoryPreview" data-preview="item:' + key +
    '" style="--item-color:' + color + '"><span class="inventoryGlyph" aria-hidden="true">' + glyph + '</span></div>';
}

function inventoryCard({ key, name, count, glyph, color, description }, actions) {
  return '<section class="inventoryCard" style="--item-color:' + color + '">' +
    inventoryPreview(key, glyph, color) + '<div class="inventoryCardTitle"><h3>' + name + '</h3><b>' +
    fmt(count() || 0) + '</b></div>' + (description ? '<p>' + description + '</p>' : '') +
    (actions ? '<div class="inventoryActions">' + actions + '</div>' : '') + '</section>';
}

function inventoryMaterial(key, guide = false) {
  const material = inventoryMaterials.find(item => item.key === key);
  const action = key === 'supply' && !guide ? btn('Open crate', 'useSupply()', !s.inventory.supply) :
    key === 'accelerator' && !guide ? '' : btn('Go to use', material.use);
  return inventoryCard(material, action + btn('Get more', material.source));
}

function inventorySpeedUps() {
  const jobs = [];
  if (s.queue) jobs.push([s.queue.type, -1]);
  for (const [i, order] of Object.entries(s.military)) jobs.push([classes[i] + ' · ' + order.kind, Number(i)]);
  return inventoryMaterial('accelerator') + '<section class="inventoryJobs"><h3>Active timers</h3>' +
    (jobs.length ? jobs.map(([name, id]) => '<div><span>' + name + '</span>' +
      btn('Accelerate', 'accelerate(' + id + ')', !s.inventory.accelerators) + '</div>').join('') :
      '<p>No active timers to accelerate.</p>') + '</section>';
}

function inventoryCollectibles() {
  const active = seasonActive();
  const cards = Object.entries(s.seasonal).sort(([a], [b]) => b.localeCompare(a)).flatMap(([date, record]) => {
    const [year, index] = date.split(':').map(Number);
    if (!seasons[index] || !(record.tokens > 0)) return [];
    const [glyph, color] = seasonalInventoryArt[index];
    return [inventoryCard({ key: 'season-' + index, name: seasons[index][1], count: () => record.tokens,
      glyph, color, description: date === active?.key ? 'Current season' : 'Archived balance · ' + year },
    date === active?.key ? btn('Seasonal event', "go('Seasonal')") : '')];
  });
  for (const season of s.seasonSkins) {
    if (!seasons[season]) continue;
    const skin = seasonalBuildingSkins[season];
    cards.push('<section class="inventoryCard inventorySkin">' + buildingSkinArt(0, skin) +
      '<h3>' + buildingSkinNames[0][skin] + '</h3><p>' + seasons[season][0] + ' · HQ skin</p>' +
      btn('View skin', 'openBuildingSkins(0)') + '</section>');
  }
  return cards.join('') || '<section class="inventoryEmpty"><h3>Seasonal collection</h3><p>No seasonal collectibles yet.</p>' +
    btn('View seasonal events', "go('Seasonal')") + '</section>';
}

function inventorySpecialistFragments() {
  return '<h2 class="inventorySubheading">Specialist fragments</h2>' +
    specialistInventoryArt.map(([glyph, color], i) => inventoryCard({
      key: 'specialist-' + i, name: heroName(i) + ' fragments', count: () => s.personalFragments[i], glyph, color,
    }, btn('View specialist', 'openHero(' + i + ')'))).join('');
}

function inventoryHTML() {
  const filters = inventorySections.map(([key, label]) =>
    '<button type="button" ' + submenuTileTheme(label) + ' aria-pressed="' + (key === inventorySection) +
    '" onclick="selectInventory(\'' + key + '\')">' + submenuMark(label) + '<span>' + label + '</span></button>').join('');
  let contents;
  if (inventorySection === 'speed') contents = inventorySpeedUps();
  else if (inventorySection === 'resources') contents = inventoryResources.map(([key, glyph, color], i) =>
    inventoryCard({ key, name: names[i], count: () => s.r[i], glyph, color }, '')).join('') +
    ['alloy', 'core', 'alliance'].map(key => inventoryMaterial(key)).join('');
  else if (inventorySection === 'collectibles') contents = inventoryCollectibles();
  else contents = ['supply', 'fragments'].map(key => inventoryMaterial(key)).join('') + inventorySpecialistFragments();
  return '<div class="inventoryFilters" aria-label="Inventory categories">' + filters + '</div>' +
    '<div class="inventoryGrid">' + contents + '</div><div class="allianceMenu inventoryGuide">' +
    submenuRow('Material Database') + '</div>';
}

function itemGuideHTML() {
  return '<div class="inventoryGrid materialGuide">' +
    inventoryMaterials.map(({ key }) => inventoryMaterial(key, true)).join('') + inventorySpecialistFragments() + '</div>';
}

const seasonalBuildingSkins = [1, 6, 5, 8, 3, 2];
