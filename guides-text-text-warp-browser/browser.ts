import type { EditorPlugin, EditorPluginContext } from '@cesdk/cesdk-js';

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

/**
 * CE.SDK Plugin: Text Warp Guide
 *
 * Demonstrates warping a text block into a shape:
 * - Listing the warp styles
 * - Applying a warp style
 * - Adjusting the bend and the perspective distortion
 * - Removing the warp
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
        include: [
          'ly.img.templates.blank.*',
          'ly.img.templates.presentation.*',
          'ly.img.templates.print.*',
          'ly.img.templates.social.*',
          'ly.img.image.*'
        ]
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

    await cesdk.actions.run('scene.create', {
      page: { width: 800, height: 600, unit: 'Pixel' }
    });

    const engine = cesdk.engine;
    const page = engine.block.findByType('page')[0];

    const text = engine.block.create('text');
    engine.block.appendChild(page, text);
    engine.block.replaceText(text, 'TEXT WARP');
    engine.block.setTextFontSize(text, 96);

    const styles = engine.block.getEnumValues('text/warpStyle');
    console.log('Warp styles:', styles);

    engine.block.setEnum(text, 'text/warpStyle', 'Arch');

    // The bend is in [-1, 1]. A negative value bends the other way.
    engine.block.setFloat(text, 'text/warpBend', 0.6);

    // A positive value makes the right side taller.
    engine.block.setFloat(text, 'text/warpHorizontalDistortion', 0.2);
    engine.block.setFloat(text, 'text/warpVerticalDistortion', 0);

    // To draw the text without a warp again, set the style to None:
    // engine.block.setEnum(text, 'text/warpStyle', 'None');

    const width = engine.block.getFrameWidth(text);
    const height = engine.block.getFrameHeight(text);
    engine.block.setPositionX(text, (800 - width) / 2);
    engine.block.setPositionY(text, (600 - height) / 2);

    engine.block.select(text);
  }
}

export default Example;
