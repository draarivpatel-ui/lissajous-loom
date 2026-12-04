function makeContext() {
  const target = {};
  return new Proxy(target, {
    get(object, property) {
      if (property in object) {
        return object[property];
      }
      return function noop() {};
    },
    set(object, property, value) {
      object[property] = value;
      return true;
    }
  });
}

class FakeElement {
  constructor(tagName = 'div') {
    this.tagName = tagName.toUpperCase();
    this.children = [];
    this.attributes = {};
    this.dataset = {};
    this.className = '';
    this.id = '';
    this.name = '';
    this.type = '';
    this.value = '';
    this.textContent = '';
    this.disabled = false;
    this.parentElement = null;
    this.width = 320;
    this.height = 220;
  }

  append(...nodes) {
    for (const node of nodes) {
      if (node && typeof node === 'object') {
        node.parentElement = this;
        this.children.push(node);
      }
    }
  }

  replaceChildren(...nodes) {
    this.children = [];
    this.append(...nodes);
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
    if (name.startsWith('data-')) {
      const key = name.slice(5).replace(/-([a-z])/g, (match, letter) => letter.toUpperCase());
      this.dataset[key] = String(value);
    }
  }

  getAttribute(name) {
    return this.attributes[name] || null;
  }

  addEventListener() {}

  remove() {
    if (this.parentElement) {
      this.parentElement.children = this.parentElement.children.filter((child) => child !== this);
      this.parentElement = null;
    }
  }

  click() {}

  closest() {
    return null;
  }

  querySelector(selector) {
    if (selector === 'canvas') {
      return this.children.find((child) => child.tagName === 'CANVAS') || null;
    }
    return null;
  }

  querySelectorAll() {
    return [];
  }

  getContext() {
    if (!this.context) {
      this.context = makeContext();
    }
    return this.context;
  }
}

const ids = [
  'art-canvas',
  'artwork-title',
  'artwork-subtitle',
  'render-status',
  'pause-toggle',
  'instant-render',
  'replay-drawing',
  'demo-run',
  'controls-form',
  'preset-select',
  'mode-select',
  'paper-select',
  'orientation-select',
  'seed-input',
  'palette-select',
  'ink-mode-select',
  'frequency-controls',
  'phase-controls',
  'damping-controls',
  'stroke-controls',
  'guilloche-controls',
  'metric-length',
  'metric-intersections',
  'metric-pen-lifts',
  'metric-svg-bytes',
  'fingerprint-output',
  'export-svg',
  'export-plotter-svg',
  'export-png',
  'copy-bookmark',
  'export-status',
  'gallery-grid',
  'run-self-tests',
  'self-test-list'
];

const byId = new Map();
for (const id of ids) {
  const element = new FakeElement(id === 'art-canvas' ? 'canvas' : 'div');
  element.id = id;
  byId.set(`#${id}`, element);
}

const presetIds = ['cathedral', 'copper', 'astrolabe', 'inkwave', 'starlight', 'botanical'];
const galleryCards = presetIds.map((preset) => {
  const card = new FakeElement('button');
  card.dataset.preset = preset;
  const canvas = new FakeElement('canvas');
  card.append(canvas);
  return card;
});
const galleryGrid = byId.get('#gallery-grid');
galleryGrid.querySelectorAll = (selector) => selector === '[data-preset]' ? galleryCards : [];
galleryGrid.append(...galleryCards);

globalThis.Element = FakeElement;
globalThis.document = {
  body: new FakeElement('body'),
  querySelector(selector) {
    return byId.get(selector) || null;
  },
  createElement(tagName) {
    return new FakeElement(tagName);
  }
};

const mediaQuery = {
  matches: true,
  addEventListener() {}
};

globalThis.window = {
  matchMedia() {
    return mediaQuery;
  },
  requestAnimationFrame() {
    return 0;
  },
  cancelAnimationFrame() {},
  setTimeout() {
    return 0;
  },
  clearTimeout() {},
  setInterval() {
    return 0;
  },
  clearInterval() {},
  location: {
    hash: '',
    href: 'https://offline.local/index.html'
  },
  history: {
    replaceState() {}
  }
};
globalThis.navigator = {
  clipboard: {
    writeText() {
      return Promise.resolve();
    }
  }
};

await import('../src/app.js');

if (!byId.get('#metric-svg-bytes').textContent) {
  throw new Error('Metric output was not populated');
}
if (!byId.get('#fingerprint-output').textContent) {
  throw new Error('Fingerprint output was not populated');
}
print(`JSC DOM smoke passed: ${byId.get('#metric-length').textContent}, ${byId.get('#metric-svg-bytes').textContent} SVG bytes`);
