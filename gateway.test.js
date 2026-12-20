const test = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizeScene,
  extractJsonArray,
  getTotalDuration,
  formatTime,
} = require('../lib/sceneUtils');
const { buildFallbackScenes } = require('../server');

test('normalizeScene sanitizes invalid duration and transition', () => {
  const s = normalizeScene({ title: 'Test', duration: -5, transition: 'explode', bgStart: 'bad' }, 0);
  assert.equal(s.duration, 5);
  assert.equal(s.transition, 'kenburns');
  assert.equal(s.bgStart, '#141726');
});

test('extractJsonArray parses fenced JSON from LLM output', () => {
  const raw = 'Here is your plan:\n```json\n[{"title":"A","duration":4}]\n```';
  const arr = extractJsonArray(raw);
  assert.equal(Array.isArray(arr), true);
  assert.equal(arr.length, 1);
  assert.equal(arr[0].title, 'A');
});

test('getTotalDuration and formatTime compute expected values', () => {
  const total = getTotalDuration([{ duration: 5 }, { duration: 7.5 }]);
  assert.equal(total, 12.5);
  assert.equal(formatTime(65.4), '01:05.4');
});

test('buildFallbackScenes returns requested count in Hindi', () => {
  const scenes = buildFallbackScenes('Patliputra', 'Hindi', 3);
  assert.equal(scenes.length, 3);
  assert.ok(scenes[0].narration.includes('Patliputra'));
});
