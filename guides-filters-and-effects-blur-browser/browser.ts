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

class BlurPlugin implements EditorPlugin {
  name = 'BlurPlugin';

  version = '1.0.0';

  async initialize({ cesdk }: EditorPluginContext): Promise<void> {
    if (!cesdk) {
      throw new Error('CE.SDK instance is required for this plugin');
    }

    const engine = cesdk.engine;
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
      page: {
        sourceId: 'ly.img.page.presets',
        assetId: 'ly.img.page.presets.print.iso.a6.landscape'
      }
    });

    const page = engine.block.findByType('page')[0];

    // Get page dimensions to position content correctly
    const pageWidth = engine.block.getWidth(page);
    const pageHeight = engine.block.getHeight(page);

    if (!engine.block.supportsBlur(page)) {
      console.log('Block does not support blur');
      return;
    }

    // Create an image block
    const imageBlock = engine.block.create('graphic');
    engine.block.setShape(imageBlock, engine.block.createShape('rect'));
    const imageFill = engine.block.createFill('image');
    engine.block.setFill(imageBlock, imageFill);
    engine.block.setString(
      imageFill,
      'fill/image/imageFileURI',
      'https://img.ly/static/ubq_samples/sample_1.jpg'
    );

    // Position image to fill the page
    engine.block.setWidth(imageBlock, pageWidth);
    engine.block.setHeight(imageBlock, pageHeight);
    engine.block.setPositionX(imageBlock, 0);
    engine.block.setPositionY(imageBlock, 0);

    engine.block.appendChild(page, imageBlock);

    const blur = engine.block.createBlur('//ly.img.ubq/blur/radial');

    engine.block.setFloat(blur, 'blur/radial/blurRadius', 40);
    engine.block.setFloat(blur, 'blur/radial/radius', 100);
    engine.block.setFloat(blur, 'blur/radial/gradientRadius', 80);
    engine.block.setFloat(blur, 'blur/radial/x', 0.5);
    engine.block.setFloat(blur, 'blur/radial/y', 0.5);

    engine.block.setBlur(imageBlock, blur);
    engine.block.setBlurEnabled(imageBlock, true);

    const appliedBlur = engine.block.getBlur(imageBlock);
    if (appliedBlur != null) {
      const isEnabled = engine.block.isBlurEnabled(imageBlock);
      const blurType = engine.block.getType(appliedBlur);
      console.log('Blur type:', blurType, 'Enabled:', isEnabled);
    }

    engine.block.setBlurEnabled(imageBlock, false);
    const nowEnabled = engine.block.isBlurEnabled(imageBlock);
    console.log('Blur now enabled:', nowEnabled);
    engine.block.setBlurEnabled(imageBlock, true);

    // The handles edit the blur of the one selected block.
    engine.block.select(imageBlock);
    engine.editor.setEditHandleTarget(blur);
    console.log(engine.editor.getEditMode()); // 'Handles'

    // A uniform blur in Block mode blurs the whole block, its stroke included,
    // and spreads past its frame
    const badge = engine.block.create('graphic');
    engine.block.setShape(badge, engine.block.createShape('rect'));
    engine.block.setFill(badge, engine.block.createFill('color'));
    engine.block.setWidth(badge, 160);
    engine.block.setHeight(badge, 100);
    engine.block.setPositionX(badge, 40);
    engine.block.setPositionY(badge, 40);
    engine.block.setStrokeEnabled(badge, true);
    engine.block.setStrokeWidth(badge, 8);
    engine.block.appendChild(page, badge);

    const badgeBlur = engine.block.createBlur('//ly.img.ubq/blur/uniform');
    engine.block.setFloat(badgeBlur, 'blur/uniform/intensity', 0.3);
    engine.block.setEnum(badgeBlur, 'blur/uniform/mode', 'Block');
    engine.block.setBlur(badge, badgeBlur);
    engine.block.setBlurEnabled(badge, true);

    // A text accepts every blur type, which blurs its glyphs
    const headline = engine.block.create('text');
    engine.block.replaceText(headline, 'Out of focus');
    engine.block.setTextFontSize(headline, 48);
    engine.block.setPositionX(headline, 40);
    engine.block.setPositionY(headline, 180);
    engine.block.appendChild(page, headline);

    if (engine.block.supportsBlurType(headline, 'uniform')) {
      const headlineBlur = engine.block.createBlur('uniform');
      engine.block.setFloat(headlineBlur, 'blur/uniform/intensity', 0.1);
      engine.block.setBlur(headline, headlineBlur);
      engine.block.setBlurEnabled(headline, true);
    }
    console.log(engine.block.supportsBlurType(headline, 'radial')); // true
  }
}

export default BlurPlugin;
