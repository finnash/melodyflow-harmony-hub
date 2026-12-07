import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDuration, hexToRgba, resolveCadenceTheme } from './themeEngine';

test('hexToRgba converts valid 6-digit hex codes and clamps alpha', () => {
  assert.equal(hexToRgba('#8E2028', 0.32), 'rgba(142, 32, 40, 0.32)');
  assert.equal(hexToRgba('#5194EE', 2), 'rgba(81, 148, 238, 1)');
  assert.equal(hexToRgba('invalid', 0.5), 'rgba(81, 148, 238, 0.5)');
});

test('resolveCadenceTheme returns theme tokens and respects dynamicTheme toggle', () => {
  const dynamicOn = resolveCadenceTheme('neutral', 'ocean', true, '#8E2028');
  assert.equal(dynamicOn.theme.id, 'neutral');
  assert.equal(dynamicOn.accent.id, 'ocean');
  assert.ok(dynamicOn.dynamicGlowOverlay.includes('rgba(142, 32, 40, 0.32)'));

  const dynamicOff = resolveCadenceTheme('aura', 'sage', false, '#8E2028');
  assert.equal(dynamicOff.theme.id, 'aura');
  assert.equal(dynamicOff.accent.id, 'sage');
  assert.equal(dynamicOff.dynamicGlowOverlay, 'none');
  assert.equal(dynamicOff.activeChipBg, '#B4D6C9');
});

test('formatDuration formats seconds as M:SS safely', () => {
  assert.equal(formatDuration(102), '1:42');
  assert.equal(formatDuration(200), '3:20');
  assert.equal(formatDuration(361), '6:01');
  assert.equal(formatDuration(-5), '0:00');
});
