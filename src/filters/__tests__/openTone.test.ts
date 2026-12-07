import { expect, test } from 'vitest';

import { Image } from '../../Image.ts';
import { Mask } from '../../Mask.ts';

test('grey step wedge is spread evenly by step order', () => {
  const wedge = testUtils.createGreyImage([[0, 64, 128, 255]]);

  expect(wedge.openTone()).toMatchImageData([[0, 85, 170, 255]]);
});

test('grey two-step strip keeps the endpoints', () => {
  const pileA = testUtils.createGreyImage([[0, 255]]);

  expect(pileA.openTone()).toMatchImageData([[0, 255]]);
});

test('grey three-step strip lands the middle on 127', () => {
  const pileB = testUtils.createGreyImage([[0, 128, 255]]);

  expect(pileB.openTone()).toMatchImageData([[0, 127, 255]]);
});

test('16-bit strip is spread over the full 16-bit range', () => {
  const scan = new Image(3, 1, {
    colorModel: 'GREY',
    bitDepth: 16,
    data: new Uint16Array([0, 1000, 65535]),
  });

  expect(scan.openTone()).toMatchImageData([[0, 32767, 65535]]);
});

test('color chip stretches varying channels and keeps constant and alpha values', () => {
  const chip = testUtils.createRgbaImage([
    [10, 20, 30, 200],
    [10, 200, 30, 10],
  ]);

  expect(chip.openTone()).toMatchImageData([
    [10, 0, 30, 200],
    [10, 255, 30, 10],
  ]);
});

test('masked tape exposes only selected cells and leaves the covered cell untouched', () => {
  const tape = testUtils.createGreyImage([[0, 10, 20, 255]]);
  const tapeMask = new Mask(4, 1, { data: new Uint8Array([1, 1, 0, 1]) });

  expect(tape.openTone({ mask: tapeMask })).toMatchImageData([
    [0, 127, 20, 255],
  ]);
});

test('masked-out cells do not influence the mapping of selected cells', () => {
  const strip = testUtils.createGreyImage([[0, 100, 255]]);
  const mask = new Mask(3, 1, { data: new Uint8Array([1, 0, 1]) });

  expect(strip.openTone({ mask })).toMatchImageData([[0, 100, 255]]);
});

test('single-tone channel is left unchanged', () => {
  const grey = testUtils.createGreyImage([[128]]);

  expect(grey.openTone()).toMatchImageData([[128]]);
});

test('does not mutate the source image', () => {
  const wedge = testUtils.createGreyImage([[0, 64, 128, 255]]);
  const result = wedge.openTone();

  expect(result).not.toBe(wedge);
  expect(wedge).toMatchImageData([[0, 64, 128, 255]]);
});

test('supports an out image and returns it', () => {
  const wedge = testUtils.createGreyImage([[0, 64, 128, 255]]);
  const out = new Image(4, 1, { colorModel: 'GREY' });

  const result = wedge.openTone({ out });

  expect(result).toBe(out);
  expect(out).toMatchImageData([[0, 85, 170, 255]]);
});

test('supports output bounds', () => {
  const wedge = testUtils.createGreyImage([[0, 64, 128, 255]]);

  expect(wedge.openTone({ outputMin: 10, outputMax: 20 })).toMatchImageData([
    [10, 13, 16, 20],
  ]);
});

test('throws when the mask dimensions do not match the image', () => {
  const wedge = testUtils.createGreyImage([[0, 64, 128, 255]]);
  const mask = new Mask(2, 1, { data: new Uint8Array([1, 1]) });

  expect(() => wedge.openTone({ mask })).toThrow(
    'openTone: mask dimensions (2x1) must match image dimensions (4x1)',
  );
});
