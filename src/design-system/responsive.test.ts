import test from 'node:test';
import assert from 'node:assert/strict';
import { computeResponsiveLayout } from './responsive';

test('computeResponsiveLayout adapts cleanly to compact Android emulator screens (360x640)', () => {
  const layout = computeResponsiveLayout(360, 640, 2.75);
  assert.equal(layout.tier, 'compact');
  assert.ok(layout.touchTargetPx >= 44);
  assert.ok(layout.artworkSizePx <= 225, 'artwork shrinks so controls never clip vertically');
  assert.ok(layout.lyricArtworkSizePx <= 190);
  assert.ok(layout.playButtonPx >= 48 && layout.playButtonPx <= 56);
});

test('computeResponsiveLayout handles Pixel Pro / large phones (412x915) and tablets cleanly', () => {
  const pixelPro = computeResponsiveLayout(412, 915, 3.5);
  assert.equal(pixelPro.tier, 'large');
  assert.equal(pixelPro.touchTargetPx, 48);
  assert.ok(pixelPro.artworkSizePx >= 260 && pixelPro.artworkSizePx <= 312);

  const tablet = computeResponsiveLayout(820, 1180, 2);
  assert.equal(tablet.tier, 'tablet');
  assert.equal(tablet.horizontalPaddingPx, 24);
  assert.ok(tablet.cssVars['--cadence-play-btn']?.endsWith('px'));
});
