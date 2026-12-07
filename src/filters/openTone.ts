import type { Image } from '../Image.ts';
import type { Mask } from '../Mask.ts';
import { getOutputImage } from '../utils/getOutputImage.ts';
import { assert } from '../utils/validators/assert.ts';
import checkProcessable from '../utils/validators/checkProcessable.ts';

export interface OpenToneOptions {
  /**
   * Mask selecting the cells (pixels) that take part in the tone spread.
   * Non-zero pixels are selected. Pixels outside the mask keep their original
   * value and do not contribute to the mapping.
   * @default All pixels are selected.
   */
  mask?: Mask;
  /**
   * Lower bound of the opened tone range.
   * @default `0`
   */
  outputMin?: number;
  /**
   * Upper bound of the opened tone range.
   * @default `image.maxValue`
   */
  outputMax?: number;
  /**
   * Image to which to output. The image must have compatible properties.
   */
  out?: Image;
}

/**
 * Open the tones of a step strip by sorting the distinct tonal levels found
 * in the selected cells of each color channel and redistributing them at equal
 * intervals over the output range, following the order of the steps. For
 * example a 4-step grey strip `[0, 64, 128, 255]` is opened to
 * `[0, 85, 170, 255]` on an 8-bit image, and a 3-step 16-bit strip
 * `[0, 1000, 65535]` to `[0, 32767, 65535]`. A channel that only contains a
 * single tonal level is left unchanged (a constant red or blue patch keeps
 * its value). Alpha channels are never processed, and cells excluded by the
 * mask are copied through untouched and do not enter the mapping.
 * @param image - Image containing the tone strip to open.
 * @param options - Open tone options.
 * @returns A new image with the tones spread evenly.
 */
export function openTone(image: Image, options: OpenToneOptions = {}): Image {
  const { mask, outputMin = 0, outputMax = image.maxValue } = options;

  checkProcessable(image, {
    bitDepth: [8, 16],
  });

  if (mask !== undefined) {
    assert(
      mask.width === image.width && mask.height === image.height,
      `openTone: mask dimensions (${mask.width}x${mask.height}) must match image dimensions (${image.width}x${image.height})`,
    );
  }

  const newImage = getOutputImage(image, options, { clone: true });

  // Only the color components are spread; the alpha channel is preserved.
  for (let channel = 0; channel < image.components; channel++) {
    const levels = collectLevels(image, mask, channel);

    // A single tone has no interval to spread: keep the channel as is.
    if (levels.length <= 1) {
      continue;
    }

    const lastRank = levels.length - 1;
    const mapping = new Map<number, number>();
    for (const [rank, level] of levels.entries()) {
      const target = Math.floor(
        outputMin + (rank * (outputMax - outputMin)) / lastRank,
      );
      mapping.set(level, target);
    }

    for (let pixelIndex = 0; pixelIndex < image.size; pixelIndex++) {
      if (!isSelected(mask, pixelIndex)) {
        continue;
      }
      const value = image.getValueByIndex(pixelIndex, channel);
      const target = mapping.get(value);
      if (target !== undefined) {
        newImage.setValueByIndex(pixelIndex, channel, target);
      }
    }
  }

  return newImage;
}

/**
 * Collect the sorted distinct values of one channel over the selected pixels.
 * @param image - Source image.
 * @param mask - Optional selection mask.
 * @param channel - Channel index.
 * @returns Sorted distinct tonal levels.
 */
function collectLevels(
  image: Image,
  mask: Mask | undefined,
  channel: number,
): number[] {
  const levels = new Set<number>();
  for (let pixelIndex = 0; pixelIndex < image.size; pixelIndex++) {
    if (!isSelected(mask, pixelIndex)) {
      continue;
    }
    levels.add(image.getValueByIndex(pixelIndex, channel));
  }
  return [...levels].toSorted((a, b) => a - b);
}

/**
 * Whether a pixel is selected by the mask (all pixels when no mask is given).
 * @param mask - Optional selection mask.
 * @param pixelIndex - Pixel index in row-major order.
 * @returns `true` if the pixel participates in the spread.
 */
function isSelected(mask: Mask | undefined, pixelIndex: number): boolean {
  return mask?.getBitByIndex(pixelIndex) !== 0;
}
