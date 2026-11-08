const fs = require('fs');
const path = require('path');
const assert = require('assert');

// Minimal browser globals for inject.js
global.window = {};
global.localStorage = {
  _s: {},
  getItem(k) { return Object.prototype.hasOwnProperty.call(this._s, k) ? this._s[k] : null; },
  setItem(k, v) { this._s[k] = String(v); },
  removeItem(k) { delete this._s[k]; }
};
global.XMLHttpRequest = function () {};
global.HTMLMediaElement = function () {};
global.MediaSource = { isTypeSupported: () => true };

const mod = require(path.join(__dirname, '..', 'inject.js'));
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'player-response.fixture.json'), 'utf8'));

function clone(o) { return JSON.parse(JSON.stringify(o)); }

function itags(resp) {
  return (resp.streamingData.adaptiveFormats || []).map(f => f.itag).sort((a,b)=>a-b);
}

// Auto: unchanged
{
  const r = clone(fixture);
  mod.setPreference('auto');
  mod.filterResponse(r);
  assert.deepStrictEqual(itags(r), [140,141,251,774], 'auto keeps all');
  assert.strictEqual(r.streamingData.serverAbrStreamingUrl, fixture.streamingData.serverAbrStreamingUrl, 'sabr intact (auto)');
}

// Exact tier available
{
  const r = clone(fixture);
  mod.setPreference('aac-high');
  mod.filterResponse(r);
  assert.deepStrictEqual(itags(r), [141], 'aac-high exact');
  assert.strictEqual(r.streamingData.serverAbrStreamingUrl, fixture.streamingData.serverAbrStreamingUrl, 'sabr intact');
}

// Selected tier unavailable -> same family
{
  const r = clone(fixture);
  // remove 141
  r.streamingData.adaptiveFormats = r.streamingData.adaptiveFormats.filter(f => f.itag !== 141);
  const origSabr = r.streamingData.serverAbrStreamingUrl;
  mod.setPreference('aac-high');
  mod.filterResponse(r);
  assert.deepStrictEqual(itags(r), [140], 'aac-high fallback to aac family');
  assert.strictEqual(r.streamingData.serverAbrStreamingUrl, origSabr);
}

// Selected codec family unavailable -> all
{
  const r = clone(fixture);
  r.streamingData.adaptiveFormats = r.streamingData.adaptiveFormats.filter(f => f.itag === 251 || f.itag === 774); // only opus
  mod.setPreference('aac-std'); // aac family absent
  mod.filterResponse(r);
  assert.deepStrictEqual(itags(r), [251, 774], 'no aac family -> all unchanged');
}

// Opus standard exact
{
  const r = clone(fixture);
  mod.setPreference('opus-std');
  mod.filterResponse(r);
  assert.deepStrictEqual(itags(r), [251], 'opus-std exact');
}

// Opus high fallback to family
{
  const r = clone(fixture);
  r.streamingData.adaptiveFormats = r.streamingData.adaptiveFormats.filter(f => f.itag !== 774);
  mod.setPreference('opus-high');
  mod.filterResponse(r);
  assert.deepStrictEqual(itags(r), [251], 'opus-high fallback to opus family');
}

// Capability override fallback safety single family
{
  mod.setPreference('aac-std');
  // simulate only opus available
  const r = clone(fixture);
  r.streamingData.adaptiveFormats = r.streamingData.adaptiveFormats.filter(f => f.itag === 251);
  mod.filterResponse(r); // updates availableFamilies to {opus}
  // should not block opus (only family)
  assert.strictEqual(mod.shouldBlockType('audio/webm; codecs="opus"'), false, 'single family not blocked');
}

// Capability override blocks non-selected when both available
{
  const r = clone(fixture);
  mod.setPreference('aac-std');
  mod.filterResponse(r); // available {aac, opus}
  assert.strictEqual(mod.shouldBlockType('audio/webm; codecs="opus"'), true, 'opus blocked when aac selected');
  assert.strictEqual(mod.shouldBlockType('audio/mp4; codecs="mp4a.40.2"'), false, 'aac not blocked');
}

console.log('All filter tests passed.');
