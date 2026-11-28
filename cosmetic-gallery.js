import * as T from 'https://cdn.jsdelivr.net/npm/three@0.162.0/build/three.module.js';
import { createCosmeticModels } from './cosmetic-models.js';
import { buildStructure, buildingTheme } from './district-models.js';
import { buildInventoryModel } from './inventory-models.js';
import { buildRewardChest } from './reward-models.js';

export function createCosmeticGallery(app) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true,
    powerPreference: 'low-power' });
  renderer.setSize(224, 180, false);
  const models = createCosmeticModels();
  const stage = new T.Scene();
  const camera = new T.PerspectiveCamera(35, 224 / 180, .1, 50);
  stage.add(new T.HemisphereLight(0xd7f1ff, 0x43536c, 2.5));
  for (const [color, intensity, x, y, z] of [
    [0xeaf5ff, 3.1, -3, 5, 4], [0x6dcaff, 1.8, 4, 2, -4],
  ]) {
    const source = new T.DirectionalLight(color, intensity);
    source.position.set(x, y, z);
    stage.add(source);
  }
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const entries = new Map();
  let slots = [], active = [], cursor = 0, tick = 0, previous = -Infinity, lost = false;

  function createEntry(key) {
    const [kind, first, second] = key.split(':');
    const i = Number(first), j = Number(second);
    let model;
    if (kind === 'building') {
      const [glow, cladding, glass] = buildingTheme(i, j);
      const materials = {
        base: models.material(0x1c2b38), trim: models.material(cladding),
        shell: models.material(cladding, .04), glass: models.material(glass, .33),
        light: models.material(glow, 2),
      };
      model = new T.Group();
      buildStructure(i, j, (shape, material, x, y, z, w, h, d, yaw) =>
        models.put(model, shape, materials[material], x, y, z, w, h, d, yaw,
          shape === 'ring' ? Math.PI / 2 : 0));
    } else if (kind === 'item') model = buildInventoryModel(models, first);
    else if (kind === 'march') model = models.march(i);
    else if (kind === 'chest') model = buildRewardChest(models, i, j);
    else model = models.portrait(i, j, kind === 'specialist');
    const canvas = document.createElement('canvas');
    canvas.className = 'cosmeticPreviewCanvas';
    canvas.width = 224;
    canvas.height = 180;
    canvas.setAttribute('aria-hidden', 'true');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Cosmetic thumbnail rendering is unavailable');
    return { model, kind, canvas, context, drawn: false, animated: !['item', 'chest'].includes(kind) || !!model.userData.animate,
      opening: kind === 'chest' && j > 0 ? j : 0 };
  }

  function paint(time) {
    const entry = active[cursor++ % active.length];
    const { model, kind, context } = entry;
    if (kind === 'building') {
      camera.position.set(3.3, 2.8, 4.1);
      camera.lookAt(0, .91, 0);
      model.rotation.y = Math.sin(time * .72) * .5;
    } else if (kind === 'march') {
      camera.position.set(.5, 2.3, 3.9);
      camera.lookAt(-.55, -.01, 0);
      model.rotation.y = -.16 + Math.sin(time * .57) * .39;
      model.position.y = Math.sin(time * 1.6) * .1;
    } else if (kind === 'chest') {
      camera.position.set(1.6, entry.opening ? 1.42 : 1.05, entry.opening ? 4.25 : 3.41);
      camera.lookAt(0, entry.opening ? .47 : .02, 0);
      if (entry.opening && time && time * 1000 - entry.opening >= 1450) entry.animated = false;
    } else if (kind === 'item') {
      camera.position.set(.83, .62, 3.49);
      camera.lookAt(0, 0, 0);
      model.rotation.y = -.32 + Math.sin(time * .65) * .28;
    } else {
      camera.position.set(.36, .23, 3.82);
      camera.lookAt(0, -.15, 0);
    }
    model.userData.animate?.(time);
    stage.add(model);
    renderer.render(stage, camera);
    stage.remove(model);
    context.clearRect(0, 0, 224, 180);
    context.drawImage(renderer.domElement, 0, 0);
    entry.drawn = true;
    for (const slot of slots) if (slot.entry === entry) {
      if (slot.canvas !== entry.canvas) {
        const copy = slot.canvas.getContext('2d');
        if (copy) {
          copy.clearRect(0, 0, 224, 180);
          copy.drawImage(entry.canvas, 0, 0);
        }
      }
      slot.node.classList.add('cosmeticPreviewReady');
    }
  }

  function frame(now) {
    tick = requestAnimationFrame(frame);
    if (lost || document.hidden || now - previous < 52) return;
    const rect = app.getBoundingClientRect();
    active = [...new Set(slots.filter(({ node, entry }) => {
      const box = node.getBoundingClientRect();
      return box.width && (node.closest('#rewardReveal') || box.bottom >= rect.top && box.top <= rect.bottom) &&
        (!entry.drawn || (!motion.matches && entry.animated));
    }).map(slot => slot.entry))];
    if (!active.length) return;
    previous = now;
    try {
      for (let count = 0; count < Math.min(3, active.length); count++) paint(motion.matches ? 0 : now / 1000);
    } catch (error) {
      lost = true;
      slots.forEach(({ node }) => node.classList.remove('cosmeticPreviewReady'));
      console.warn('Could not render 3D cosmetic previews', error);
    }
  }
  renderer.domElement.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    lost = true;
    slots.forEach(({ node }) => node.classList.remove('cosmeticPreviewReady'));
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    lost = false;
    entries.forEach(entry => { entry.drawn = false; });
  });

  return {
    attach(nodes) {
      const used = new Set();
      slots = [...nodes].map(node => {
        const key = node.dataset.preview;
        if (!entries.has(key)) entries.set(key, createEntry(key));
        const entry = entries.get(key);
        const canvas = used.has(entry) ? entry.canvas.cloneNode() : entry.canvas;
        used.add(entry);
        node.append(canvas);
        if (entry.drawn && !lost) {
          if (canvas !== entry.canvas) canvas.getContext('2d')?.drawImage(entry.canvas, 0, 0);
          node.classList.add('cosmeticPreviewReady');
        }
        return { node, entry, canvas };
      });
      for (const [key, entry] of entries) if (!used.has(entry)) entries.delete(key);
      if (!tick) tick = requestAnimationFrame(frame);
    },
    dispose() {
      cancelAnimationFrame(tick);
      slots.forEach(({ node, canvas }) => {
        node.classList.remove('cosmeticPreviewReady');
        canvas.remove();
      });
      models.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
