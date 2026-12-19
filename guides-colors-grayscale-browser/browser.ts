import type {
  EditorPlugin,
  EditorPluginContext,
  GrayColor
} from '@cesdk/cesdk-js';
import {
  BlurAssetSource,
  ImageColorsAssetSource,
  ColorPaletteAssetSource,
  CropPresetsAssetSource,
  DemoAssetSources,
  EffectsAssetSource,
  FiltersAssetSource,
  PagePresetsAssetSource,
  StickerAssetSource,
  TextAssetSource,
  TextComponentAssetSource,
  TypefaceAssetSource,
  UploadAssetSources,
  VectorShapeAssetSource
} from '@cesdk/cesdk-js/plugins';
import { DesignEditorConfig } from './design-editor/plugin';
import packageJson from './package.json';

// A black-and-white LUT from the CE.SDK filter assets.
const BW_LUT_URL =
  'https://cdn.img.ly/packages/imgly/cesdk-js/latest/assets/extensions/ly.img.cesdk.filters.lut/LUTs/imgly_lut_bw_5_5_128.png';

// A Gray ICC profile (sGrey, CC0) for the Output Gray slot.
const GRAY_PROFILE_URL =
  'https://cdn.jsdelivr.net/gh/saucecontrol/Compact-ICC-Profiles@bdd84663061bc4ae95ca70decff54f581e27f702/profiles/sGrey-v4.icc';

/**
 * CE.SDK Plugin: Grayscale Guide
 *
 * This example demonstrates:
 * - Turning an image block black and white with the adjustments effect
 * - Using Gray colors and converting to and from Gray
 * - Showing the canvas in gray with the Gray soft proof
 * - Exporting a gray PDF and PNG with a Gray output profile
 */
class Example implements EditorPlugin {
  name = packageJson.name;

  version = packageJson.version;

  async initialize({ cesdk }: EditorPluginContext): Promise<void> {
    if (!cesdk) {
      throw new Error('CE.SDK instance is required for this plugin');
    }

    await cesdk.addPlugin(new DesignEditorConfig());

    // Add asset source plugins
    await cesdk.addPlugin(new BlurAssetSource());
    await cesdk.addPlugin(new ImageColorsAssetSource());
    await cesdk.addPlugin(new ColorPaletteAssetSource());
    await cesdk.addPlugin(new CropPresetsAssetSource());
    await cesdk.addPlugin(
      new UploadAssetSources({ include: ['ly.img.image.upload'] })
    );
    await cesdk.addPlugin(
      new DemoAssetSources({
        // No template sources: a template load replaces the scene, its page and its Output Gray profile.
        include: ['ly.img.image.*']
      })
    );
    await cesdk.addPlugin(new EffectsAssetSource());
    await cesdk.addPlugin(new FiltersAssetSource());
    await cesdk.addPlugin(new PagePresetsAssetSource());
    await cesdk.addPlugin(new StickerAssetSource());
    await cesdk.addPlugin(new TextAssetSource());
    await cesdk.addPlugin(new TextComponentAssetSource());
    await cesdk.addPlugin(new TypefaceAssetSource());
    await cesdk.addPlugin(new VectorShapeAssetSource());
    // The design editor docks a Templates library, which has no source here.
    cesdk.ui.removeOrderComponent({
      in: 'ly.img.dock',
      match: { key: 'ly.img.templates' }
    });

    await cesdk.actions.run('scene.create', {
      page: { width: 800, height: 600, unit: 'Pixel' }
    });

    const engine = cesdk.engine;
    const page = engine.block.findByType('page')[0];
    if (page === undefined) {
      throw new Error('The scene has no page');
    }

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
    engine.block.setString(
      lutFilter,
      'effect/lut_filter/lutFileURI',
      BW_LUT_URL
    );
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
    engine.editor.setSoftProofEnabled(false);

    // A Gray export converts into the profile of the Output Gray slot.
    await engine.scene.setDocumentColorProfile(
      { role: 'Output', space: 'Gray' },
      GRAY_PROFILE_URL
    );

    const downloadBlob = (blob: Blob, filename: string) => {
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      anchor.click();
      URL.revokeObjectURL(url);
    };

    const exportGrayPdf = async () => {
      const pdf = await engine.block.export(page, {
        mimeType: 'application/pdf',
        outputColorSpace: 'Gray',
        outputProfileMode: 'Convert',
        embedProfiles: true
      });
      downloadBlob(pdf, 'grayscale.pdf');
    };

    const exportGrayPng = async () => {
      const png = await engine.block.export(page, {
        mimeType: 'image/png',
        outputColorSpace: 'Gray',
        outputProfileMode: 'Assign'
      });
      downloadBlob(png, 'grayscale.png');
    };

    cesdk.ui.setComponentOrder({ in: 'ly.img.navigation.bar' }, [
      'ly.img.undoRedo.navigationBar',
      'ly.img.spacer',
      {
        id: 'ly.img.action.navigationBar',
        onClick: exportGrayPng,
        key: 'export-gray-png',
        label: 'Gray PNG',
        icon: '@imgly/Save',
        variant: 'plain'
      },
      {
        id: 'ly.img.action.navigationBar',
        onClick: exportGrayPdf,
        key: 'export-gray-pdf',
        label: 'Gray PDF',
        icon: '@imgly/Save',
        variant: 'plain',
        color: 'accent'
      }
    ]);

    await engine.scene.zoomToBlock(page, {
      padding: { left: 40, top: 40, right: 40, bottom: 40 }
    });
  }
}

export default Example;
