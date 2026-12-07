import { Image, Mask, Stack } from '../lib/index.js';

function pixels(image) {
  const parts = [];
  for (let row = 0; row < image.height; row++) {
    for (let column = 0; column < image.width; column++) {
      parts.push(image.getPixel(column, row).join(','));
    }
  }
  return parts.join(' ');
}

const ladder = new Image(3, 1, {
  colorModel: 'RGBA',
  data: new Uint8Array([1, 0, 1, 50, 2, 2, 0, 50, 3, 1, 0, 50]),
});
console.log('ladder', pixels(ladder.level()));

const wedge = new Image(4, 1, {
  colorModel: 'GREY',
  data: new Uint8Array([0, 64, 128, 255]),
});
const hist = wedge.histogram();
const bins = [];
for (let i = 0; i < hist.length; i++) {
  if (hist[i]) bins.push(`${i}:${hist[i]}`);
}
console.log('bins', hist.length, bins.join(' '));

const chip = new Image(2, 1, {
  colorModel: 'RGBA',
  data: new Uint8Array([10, 20, 30, 200, 10, 200, 30, 10]),
});
const tape = new Image(4, 1, {
  colorModel: 'GREY',
  data: new Uint8Array([0, 10, 20, 255]),
});
const tapeMask = new Mask(4, 1, { data: new Uint8Array([1, 1, 0, 1]) });
const scan = new Image(3, 1, {
  bitDepth: 16,
  colorModel: 'GREY',
  data: new Uint16Array([0, 1000, 65535]),
});
const pile = new Stack([
  new Image(2, 1, { colorModel: 'GREY', data: new Uint8Array([0, 255]) }),
  new Image(3, 1, { colorModel: 'GREY', data: new Uint8Array([0, 128, 255]) }),
]);
const frames = pile.getImages();

console.log('wedge', pixels(wedge.openTone()));
console.log('chip', pixels(chip.openTone()));
console.log('tape', pixels(tape.openTone({ mask: tapeMask })));
console.log('scan', pixels(scan.openTone()));
console.log('pileA', pixels(frames[0].openTone()));
console.log('pileB', pixels(frames[1].openTone()));
