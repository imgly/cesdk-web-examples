import CreativeEngine from '@cesdk/node';
import type { GrayColor } from '@cesdk/node';
import { config } from 'dotenv';
import { existsSync, mkdirSync, writeFileSync } from 'fs';

// Load environment variables
config();

/**
 * CE.SDK Server Guide: Grayscale
 *
 * This example demonstrates:
 * - Turning an image block black and white with the adjustments effect
 * - Using Gray colors and converting to and from Gray
 * - Turning on the Gray soft proof and saving the scene
 * - Exporting a gray PDF, PNG and JPEG with a Gray output profile
 */

// A black-and-white LUT from the CE.SDK filter assets.
const BW_LUT_URL =
  'https://cdn.img.ly/packages/imgly/cesdk-js/latest/assets/extensions/ly.img.cesdk.filters.lut/LUTs/imgly_lut_bw_5_5_128.png';

// A Gray ICC profile (sGrey, CC0) for the Output Gray slot.
const GRAY_PROFILE_URL =
  'https://cdn.jsdelivr.net/gh/saucecontrol/Compact-ICC-Profiles@bdd84663061bc4ae95ca70decff54f581e27f702/profiles/sGrey-v4.icc';

const engine = await CreativeEngine.init({
  // license: process.env.CESDK_LICENSE,
});

try {
  const scene = engine.scene.create();
  const page = engine.block.create('page');
  engine.block.setWidth(page, 800);
  engine.block.setHeight(page, 600);
  engine.block.appendChild(scene, page);

  const imageBlock = engine.block.create('graphic');
  engine.block.setShape(imageBlock, engine.block.createShape('rect'));
  const imageFill = engine.block.createFill('image');
  engine.block.setString(
    imageFill,
    'fill/image/imageFileURI',
    'https://img.ly/static/ubq_samples/sample_1.jpg'
  );
  engine.block.setFill(imageBlock, imageFill);
  engine.block.setWidth(imageBlock, 240);
  engine.block.setHeight(imageBlock, 240);
  engine.block.setPositionX(imageBlock, 20);
  engine.block.setPositionY(imageBlock, 20);
  engine.block.appendChild(page, imageBlock);

  // Remove the color of the image. The rest of the design keeps its colors.
  if (engine.block.supportsEffects(imageBlock)) {
    const adjustments = engine.block.createEffect('adjustments');
    engine.block.setFloat(adjustments, 'effect/adjustments/saturation', -1);
    engine.block.appendEffect(imageBlock, adjustments);
  }

  // Map the shadows and highlights of a second image to two colors.
  const duotoneBlock = engine.block.duplicate(imageBlock);
  engine.block.setPositionX(duotoneBlock, 280);
  // removeEffect detaches the copied effect, so destroy it too.
  const [duotoneCopiedAdjustments] = engine.block.getEffects(duotoneBlock);
  engine.block.removeEffect(duotoneBlock, 0);
  engine.block.destroy(duotoneCopiedAdjustments);
  const duotone = engine.block.createEffect('duotone_filter');
  engine.block.setColor(duotone, 'effect/duotone_filter/darkColor', {
    r: 0.1,
    g: 0.1,
    b: 0.2,
    a: 1
  });
  engine.block.setColor(duotone, 'effect/duotone_filter/lightColor', {
    r: 0.95,
    g: 0.9,
    b: 0.8,
    a: 1
  });
  engine.block.setFloat(duotone, 'effect/duotone_filter/intensity', 1);
  engine.block.appendEffect(duotoneBlock, duotone);

  // Or apply a black-and-white LUT to a third image.
  const lutBlock = engine.block.duplicate(imageBlock);
  engine.block.setPositionX(lutBlock, 540);
  // removeEffect detaches the copied effect, so destroy it too.
  const [lutCopiedAdjustments] = engine.block.getEffects(lutBlock);
  engine.block.removeEffect(lutBlock, 0);
  engine.block.destroy(lutCopiedAdjustments);
  const lutFilter = engine.block.createEffect('lut_filter');
  engine.block.setString(lutFilter, 'effect/lut_filter/lutFileURI', BW_LUT_URL);
  engine.block.setInt(lutFilter, 'effect/lut_filter/horizontalTileCount', 5);
  engine.block.setInt(lutFilter, 'effect/lut_filter/verticalTileCount', 5);
  engine.block.setFloat(lutFilter, 'effect/lut_filter/intensity', 1);
  engine.block.appendEffect(lutBlock, lutFilter);

  // A Gray color has a gray value from 0 (black) to 1 (white) and a tint.
  const darkGray: GrayColor = { gray: 0.2, tint: 1 };
  const rect = engine.block.create('graphic');
  engine.block.setShape(rect, engine.block.createShape('rect'));
  const rectFill = engine.block.createFill('color');
  engine.block.setColor(rectFill, 'fill/color/value', darkGray);
  engine.block.setFill(rect, rectFill);
  engine.block.setWidth(rect, 760);
  engine.block.setHeight(rect, 280);
  engine.block.setPositionX(rect, 20);
  engine.block.setPositionY(rect, 300);
  engine.block.appendChild(page, rect);

  // The stroke uses the same black ink at half strength.
  engine.block.setStrokeEnabled(rect, true);
  engine.block.setStrokeWidth(rect, 8);
  engine.block.setStrokeColor(rect, { gray: 0, tint: 0.5 });

  // Convert any color to Gray, and a Gray color to sRGB.
  const fromRgb = engine.editor.convertColorToColorSpace(
    { r: 0.2, g: 0.4, b: 0.8, a: 1 },
    'Gray'
  );
  console.log('sRGB blue as Gray:', fromRgb);
  const asRgb = engine.editor.convertColorToColorSpace(darkGray, 'sRGB');
  console.log('Gray 0.2 as sRGB:', asRgb);

  const color = engine.block.getColor(rectFill, 'fill/color/value');
  if ('gray' in color) {
    console.log(`Gray ${color.gray}, tint ${color.tint}`);
  }

  // Turn on the editor soft proof with the Gray target.
  engine.editor.setSoftProofColorSpace('Gray');
  engine.editor.setSoftProofEnabled(true);

  const outputDir = './output';
  if (!existsSync(outputDir)) {
    mkdirSync(outputDir, { recursive: true });
  }

  const sceneString = await engine.scene.saveToString();
  writeFileSync(`${outputDir}/gray-colors.scene`, sceneString);

  // A Gray export converts into the profile of the Output Gray slot.
  await engine.scene.setDocumentColorProfile(
    { role: 'Output', space: 'Gray' },
    GRAY_PROFILE_URL
  );

  const pdf = await engine.block.export(page, {
    mimeType: 'application/pdf',
    outputColorSpace: 'Gray',
    outputProfileMode: 'Convert',
    embedProfiles: true
  });
  writeFileSync(
    `${outputDir}/grayscale.pdf`,
    Buffer.from(await pdf.arrayBuffer())
  );

  const png = await engine.block.export(page, {
    mimeType: 'image/png',
    outputColorSpace: 'Gray',
    outputProfileMode: 'Assign'
  });
  writeFileSync(
    `${outputDir}/grayscale.png`,
    Buffer.from(await png.arrayBuffer())
  );
  const jpeg = await engine.block.export(page, {
    mimeType: 'image/jpeg',
    outputColorSpace: 'Gray',
    outputProfileMode: 'Convert'
  });
  writeFileSync(
    `${outputDir}/grayscale.jpg`,
    Buffer.from(await jpeg.arrayBuffer())
  );

  console.log(`Exported the gray PDF, PNG, JPEG and scene to ${outputDir}`);
} finally {
  engine.dispose();
}
