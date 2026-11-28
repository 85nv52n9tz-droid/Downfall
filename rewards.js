const eventRewardThemes = {
  'Events Hub': ['#88ffc5', 6],
  Events: ['#88ffc5', 6],
  Competitions: ['#ffdb84', 7],
  'Quantum Decoder': ['#9ca5ff', 8],
  'Alliance Competition': ['#fc9ed3', 9],
  Dominion: ['#e1a1ff', 10],
  'Rogue AI Hunt': ['#ff757f', 11],
  'Industrial Sabotage': ['#ffb86d', 12],
  'Neon Frontline': ['#6affdf', 13],
  'Firewall Defense': ['#ff9d80', 14],
  'Boss Rallies': ['#ff8eae', 15],
  'Alliance Assault': ['#ffaaa1', 16],
  Mobilisation: ['#b7ef83', 17],
  Seasonal: ['#a8daff', 18],
  'Global Network War': ['#ffc789', 19],
  Calendar: ['#a7c8ff', 20],
};
const giftChestColors = ['#82c8a4', '#62d9ef', '#a49cff', '#e6bc61', '#ff9470', '#f3d775'];
const rewardActions = new Set([
  'guildGiftClaim', 'giftMilestoneClaim', 'claimDaily', 'claimMission', 'claimComp', 'decoderClaim',
  'decoderSpin', 'acClaim', 'huntClaim', 'sabotageClaim', 'frontClaim', 'bossClaim', 'guildWarClaim',
  'mobilClaim', 'seasonClaim', 'seasonDaily', 'seasonBuy', 'globalWarClaim',
]);

function chestPreview(style, opening = 0) {
  return '<div class="cosmeticPreview rewardChest" data-preview="chest:' + style + ':' + opening +
    '"><span class="chestFallback" aria-hidden="true"><i></i><b></b></span></div>';
}

function activeAllianceGifts(g) {
  return g.gifts.filter(gift => !gift.claimed && gift.expires > Date.now());
}

function allianceGiftPanel(g, detailed) {
  guildGiftSync();
  const gifts = activeAllianceGifts(g);
  const milestones = g.milestoneClaims || [];
  const ready = giftMilestones.filter((xp, i) => g.giftXP >= xp && !milestones.includes(i)).length;
  const bundleStyle = gifts.reduce((style, gift) => Math.max(style, giftValue(gift) * 2 - 2), 0);
  const label = gifts.length ? gifts.length + (gifts.length === 1 ? ' cache ready' : ' caches ready') : 'No supply caches ready';
  const cards = giftMilestones.map((xp, i) => {
    const claimed = milestones.includes(i);
    const available = !claimed && g.giftXP >= xp;
    return '<button type="button" class="rewardCache' + (available ? ' rewardReady' : '') + '" style="--reward-accent:' +
      giftChestColors[i] + '" onclick="giftMilestoneClaim(' + i + ')" aria-label="' +
      (claimed ? 'Claimed' : available ? 'Open' : 'Locked') + ' milestone chest · ' + fmt(xp) + ' XP"' +
      (available ? '' : ' disabled') + '>' + chestPreview(i, claimed ? -1 : 0) + '<strong>' + fmt(xp) +
      ' XP</strong><small>' + (claimed ? 'Opened' : available ? 'Open' : 'Locked') + '</small></button>';
  }).join('');
  return '<section class="allianceGiftPanel" aria-label="Alliance gift chests"><div class="rewardPanelHeading">' +
    '<h2>Gift chests</h2><small>' + fmt(g.giftXP) + ' lifetime XP · Lv ' + g.giftLevel + '</small></div>' +
    '<div class="giftSupplyRow' + (gifts.length ? ' rewardReady' : '') + '" style="--reward-accent:' +
    giftChestColors[bundleStyle] + '">' + chestPreview(bundleStyle) +
    '<div><strong>Supply caches</strong><small>' + label + '</small></div>' +
    (detailed ? '' : btn('Details', "go('Alliance Gifts')")) +
    btn('Claim ' + gifts.length, 'guildGiftClaim()', !gifts.length) + '</div>' +
    '<div class="rewardPanelHeading"><h3>Milestone chests</h3><small>' + (ready ? ready + ' ready' : 'Lifetime rewards') +
    '</small></div><div class="rewardChestGrid">' + cards + '</div></section>';
}

function guildGiftHTML() {
  const g = guild();
  if (!g) return '<section>Join an alliance first.</section>';
  return allianceGiftPanel(g, true) + activeAllianceGifts(g).map(gift => {
    const quantity = giftValue(gift);
    const style = quantity * 2 - 2;
    return '<section class="giftDetail" style="--reward-accent:' + giftChestColors[style] + '">' +
      chestPreview(style) + '<div><h3>' + guildEscape(gift.source) + '</h3><small>' +
      guildEscape(gift.rarity || 'Common') + ' · From ' + guildEscape(gift.donor || 'Alliance') + '</small><p>' +
      quantity + ' supply ' + (quantity === 1 ? 'crate' : 'crates') + ' · ' + 25 * quantity +
      ' credits · ' + 10 * quantity + ' gift XP</p></div></section>';
  }).join('');
}

function rewardAction(button) {
  const name = button.getAttribute('onclick')?.match(/^([A-Za-z]+)\(/)?.[1];
  return rewardActions.has(name) ? name : '';
}

function eventRewardTheme(currentPage) {
  const season = currentPage === 'Seasonal' ? seasonActive() : null;
  return season ? [seasonalInventoryArt[season.i][1], 21 + season.i] : eventRewardThemes[currentPage];
}

function styleRewardButtons(app, currentPage) {
  const theme = eventRewardTheme(currentPage);
  app.classList.toggle('eventRewardScreen', Boolean(theme));
  if (theme) {
    app.style.setProperty('--reward-accent', theme[0]);
    app.style.setProperty('--reward-icon', JSON.stringify(terminalScreens[currentPage]?.[0] || '◇'));
  } else {
    app.style.removeProperty('--reward-accent');
    app.style.removeProperty('--reward-icon');
  }
  for (const button of app.querySelectorAll('button[onclick]')) {
    if (!rewardAction(button) || button.classList.contains('rewardCache')) continue;
    button.classList.add('rewardClaim');
    button.setAttribute('aria-label', button.textContent.trim());
  }
}

function rewardQuantities() {
  const g = guild(), activeSeason = seasonActive();
  return [
    ...s.r.slice(0, 4).map((quantity, i) => [names[i], Math.floor(quantity)]),
    ['Tech alloy', s.alloy], ['Universal fragments', s.fragments], ['Alliance credits', s.allianceCredits],
    ['Supply crates', s.inventory.supply], ['Compression chips', s.inventory.accelerators],
    ['VIP XP', s.vipXP], ['Gift XP', g?.giftXP],
    ['Alliance gift caches', g?.gifts.length],
    [activeSeason?.a[1] || 'Season tokens', activeSeason ? s.seasonal[activeSeason.key]?.tokens : 0],
    ['Seasonal HQ skins', s.seasonSkins.length],
  ];
}

function showRewardReveal(style, color, title, lines) {
  let dialog = document.querySelector('#rewardReveal');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'rewardReveal';
    dialog.setAttribute('aria-labelledby', 'rewardRevealTitle');
    document.body.append(dialog);
    dialog.addEventListener('close', () => syncCosmeticGallery(document.querySelector('#app')));
  }
  dialog.style.setProperty('--reward-accent', color);
  const opened = Math.round(performance.now());
  dialog.innerHTML = '<header><h2 id="rewardRevealTitle">' + guildEscape(title) +
    '</h2><form method="dialog"><button aria-label="Close reward">×</button></form></header>' +
    chestPreview(style, opened) + '<ul>' + lines.map(([label, amount]) =>
      '<li><span>' + guildEscape(label) + '</span><strong>+' + fmt(amount) + '</strong></li>').join('') + '</ul>' +
    '<form method="dialog"><button>Done</button></form>';
  if (!dialog.open) dialog.showModal();
  syncCosmeticGallery(document.querySelector('#app'));
}

function showFirewallReward(wave, bonusCache) {
  if (page !== 'Firewall Defense') return;
  const [color, style] = eventRewardThemes['Firewall Defense'];
  const reward = [['Alliance credits', 50], ['Tech alloy', 10]];
  if (bonusCache) reward.push(['Alliance gift caches', 1]);
  showRewardReveal(style, color, 'Firewall wave ' + wave + ' repelled', reward);
}

const pendingRewardClicks = new WeakMap();
document.addEventListener('click', event => {
  const button = event.target.closest('#app button[onclick]');
  if (!button || button.disabled) return;
  const action = rewardAction(button);
  if (!action) return;
  const g = guild();
  const before = rewardQuantities();
  let [color, style] = eventRewardTheme(page) ?? ['#88ffc5', 6];
  let title = page === 'Events' ? (action === 'claimDaily' ? 'Daily supply' : 'Mission reward') : page + ' reward';
  if (action === 'guildGiftClaim' && g) {
    style = activeAllianceGifts(g).reduce((rank, gift) => Math.max(rank, giftValue(gift) * 2 - 2), 0);
    color = giftChestColors[style];
    title = 'Supply caches opened';
  } else if (action === 'giftMilestoneClaim') {
    style = Number(button.getAttribute('onclick').match(/\d+/)?.[0]) || 0;
    color = giftChestColors[style];
    title = fmt(giftMilestones[style]) + ' XP milestone opened';
  }
  pendingRewardClicks.set(event, { before, style, color, title });
}, true);

document.addEventListener('click', event => {
  const pending = pendingRewardClicks.get(event);
  if (!pending) return;
  const { before, style, color, title } = pending;
  const reward = rewardQuantities().flatMap(([label, quantity], i) => {
    const delta = (quantity || 0) - (before[i][1] || 0);
    return delta > 0 ? [[label, delta]] : [];
  });
  if (reward.length) showRewardReveal(style, color, title, reward);
});
