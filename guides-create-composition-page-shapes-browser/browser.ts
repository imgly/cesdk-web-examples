import type {
  DesignBlockId,
  EditorPlugin,
  EditorPluginContext
} from '@cesdk/cesdk-js';

import {
  BlurAssetSource,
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
 * CE.SDK Plugin: Page Shapes Guide
 *
 * Builds three die-cut stickers, each a page with its own outline:
 * - A round page from an ellipse shape
 * - A hexagonal page from a polygon shape
 * - A heart-shaped page from SVG path data, with a bleed that follows the contour
 */
class Example implements EditorPlugin {
  name = packageJson.name;

  version = packageJson.version;

  async initialize({ cesdk }: EditorPluginContext): Promise<void> {
    if (!cesdk) {
      throw new Error('CE.SDK instance is required for this plugin');
    }

    await cesdk.addPlugin(new DesignEditorConfig());

    await cesdk.addPlugin(new BlurAssetSource());
    await cesdk.addPlugin(new ColorPaletteAssetSource());
    await cesdk.addPlugin(new CropPresetsAssetSource());
    await cesdk.addPlugin(
      new UploadAssetSources({ include: ['ly.img.image.upload'] })
    );
    await cesdk.addPlugin(
      new DemoAssetSources({ include: ['ly.img.image.*'] })
    );
    await cesdk.addPlugin(new EffectsAssetSource());
    await cesdk.addPlugin(new FiltersAssetSource());
    await cesdk.addPlugin(new PagePresetsAssetSource());
    await cesdk.addPlugin(new StickerAssetSource());
    await cesdk.addPlugin(new TextAssetSource());
    await cesdk.addPlugin(new TextComponentAssetSource());
    await cesdk.addPlugin(new TypefaceAssetSource());
    await cesdk.addPlugin(new VectorShapeAssetSource());

    const engine = cesdk.engine;
    const scene = engine.scene.create();
    engine.scene.setAutoLayout('Horizontal');
    engine.block.setFloat(scene, 'scene/pageSpacing', 40);
    engine.block.setBool(scene, 'scene/pageSpacingInScreenspace', true);

    engine.editor.setSetting('page/allowShapeChange', true);

    // Each sticker is a square page with a photo that covers it.
    const pageSize = 600;
    const createStickerPage = async (
      imageUri: string
    ): Promise<DesignBlockId> => {
      const page = engine.block.create('page');
      engine.block.setWidth(page, pageSize);
      engine.block.setHeight(page, pageSize);
      // Without the clip, the canvas shows content outside the outline dimmed.
      engine.block.setClipped(page, true);
      engine.block.appendChild(scene, page);

      const image = await engine.block.addImage(imageUri, {
        x: 0,
        y: 0,
        size: pageSize
      });
      engine.block.appendChild(page, image);
      return page;
    };

    const roundPage = await createStickerPage(
      'https://img.ly/static/ubq_samples/sample_1.jpg'
    );
    const hexagonPage = await createStickerPage(
      'https://img.ly/static/ubq_samples/sample_2.jpg'
    );
    const heartPage = await createStickerPage(
      'https://img.ly/static/ubq_samples/sample_3.jpg'
    );

    // True while the setting is on, false otherwise.
    const pageTakesShape = engine.block.supportsShape(roundPage);
    // eslint-disable-next-line no-console
    console.log('Page supports shapes:', pageTakesShape);

    // setShape does not destroy the shape it replaces, so we destroy it.
    const setPageShape = (page: DesignBlockId, shape: DesignBlockId): void => {
      const previousShape = engine.block.getShape(page);
      engine.block.setShape(page, shape);
      if (previousShape != null) {
        engine.block.destroy(previousShape);
      }
    };

    setPageShape(roundPage, engine.block.createShape('ellipse'));

    const hexagon = engine.block.createShape('polygon');
    engine.block.setInt(hexagon, 'shape/polygon/sides', 6);
    setPageShape(hexagonPage, hexagon);

    // The heart is drawn in a 100 × 100 coordinate space.
    const heart = engine.block.createShape('vector_path');
    engine.block.setString(
      heart,
      'shape/vector_path/path',
      'M 50 30 A 20 20 0 0 1 90 30 Q 90 60 50 90 Q 10 60 10 30 A 20 20 0 0 1 50 30 Z'
    );
    engine.block.setFloat(heart, 'shape/vector_path/width', 100);
    engine.block.setFloat(heart, 'shape/vector_path/height', 100);
    setPageShape(heartPage, heart);

    // A scale of 1.1 offsets the outline by 5 % of the shorter page side, 30 px here.
    engine.block.setBool(heartPage, 'page/marginEnabled', true);
    engine.block.setFloat(heartPage, 'page/marginScale', 1.1);

    await engine.scene.zoomToBlock(scene, { padding: 60 });
  }
}

export default Example;
