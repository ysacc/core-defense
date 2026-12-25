import assert from 'node:assert/strict';
import test from 'node:test';
import { adsterraFrame } from '../../adsterra.mjs';
import { adsterraConfig, installMonetization, validDisplayPlacement } from '../monetization.mjs';

const compact = 'a'.repeat(32);
const wide = 'b'.repeat(32);
const env = { ADSTERRA_BANNER_300X250: compact, ADSTERRA_BANNER_468X60: wide };

test('Adsterra stays disabled by default and validates both unit keys', () => {
  assert.equal(adsterraConfig(env), null);
  const enabled = { ...env, ADSTERRA_DISPLAY_ENABLED: 'true' };
  assert.deepEqual(adsterraConfig(enabled), { compact, wide });
  assert.equal(adsterraConfig({ ...enabled, ADSTERRA_BANNER_300X250: '<script>' }), null);
  assert.deepEqual(adsterraConfig({ ...enabled, ADSTERRA_BANNER_468X60: '' }), { compact, wide: null });
  assert.equal(validDisplayPlacement('home-feed', 'adsterra', 'banner'), true);
  assert.equal(validDisplayPlacement('game-bottom', 'adsterra', 'banner'), false);
  assert.equal(validDisplayPlacement('home-feed', 'adsterra', 'https://example.org'), false);
});

test('the public placement needs both the server flag and an active admin placement', async () => {
  let getDisplay;
  let row;
  const pool = { query: async () => ({ rows: row ? [row] : [] }) };
  const install = adsterra => installMonetization({
    pool, adsterra, object: value => value, audited: () => {},
    route: (method, path, ...args) => { if (path === '/api/ads/display') getDisplay = args.at(-1); }
  });
  install({ compact, wide });
  assert.deepEqual(await getDisplay(), { placement: null });
  row = { provider: 'adsterra', external_id: 'banner' };
  assert.deepEqual(await getDisplay(), { placement: { name: 'home-feed', provider: 'adsterra', units: { compact, wide } } });
  install(null);
  assert.deepEqual(await getDisplay(), { placement: null });
});

test('a single sandboxed frame is sized for the available space', () => {
  const original = globalThis.document;
  globalThis.document = { createElement: () => ({
    style: {}, setAttribute(name, value) { this[name] = value; }
  }) };
  try {
    assert.equal(adsterraFrame({ compact, wide }, 299), null);
    const mobile = adsterraFrame({ compact, wide }, 320);
    const desktop = adsterraFrame({ compact, wide }, 800);
    assert.deepEqual([mobile.width, mobile.height, desktop.width, desktop.height], [300, 250, 468, 60]);
    assert.equal(desktop.sandbox, 'allow-scripts allow-popups');
    assert.match(mobile.srcdoc, new RegExp('https://bauval.org/22/' + compact));
    assert.match(desktop.srcdoc, new RegExp('https://bauval.org/22/' + wide));
  } finally {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  }
});
