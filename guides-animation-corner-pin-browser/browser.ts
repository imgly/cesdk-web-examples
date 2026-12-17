import type { EditorPlugin, EditorPluginContext } from '@cesdk/cesdk-js';
import { isEngineError } from '@cesdk/cesdk-js';

import {
  ColorPaletteAssetSource,
  DemoAssetSources,
  TypefaceAssetSource
} from '@cesdk/cesdk-js/plugins';
import { DesignEditorConfig } from './design-editor/plugin';
import packageJson from './package.json';

/**
 * CE.SDK Plugin: Corner Pin Guide
 *
 * Demonstrates the corner pin of graphic, text and caption blocks:
 * - Pinning a design onto four points of a photo
 * - Reading, checking and resetting the pin
 * - Animating one corner with keyframes
 * - The errors for blocks without a corner pin
 */
class Example implements EditorPlugin {
  name = packageJson.name;

  version = packageJson.version;

  async initialize({ cesdk }: EditorPluginContext): Promise<void> {
    if (!cesdk) {
      throw new Error('CE.SDK instance is required for this plugin');
    }

    await cesdk.addPlugin(new DesignEditorConfig());
    await cesdk.addPlugin(new ColorPaletteAssetSource());
    await cesdk.addPlugin(new TypefaceAssetSource());
    await cesdk.addPlugin(
      new DemoAssetSources({ include: ['ly.img.image.*'] })
    );

    await cesdk.actions.run('scene.create', {
      page: { width: 1200, height: 800, unit: 'Pixel' }
    });

    const engine = cesdk.engine;
    const page = engine.block.findByType('page')[0]!;

    // The photo of the stall fills the page
    const photo = engine.block.create('graphic');
    engine.block.setShape(photo, engine.block.createShape('rect'));
    const photoFill = engine.block.createFill('image');
    engine.block.setString(
      photoFill,
      'fill/image/imageFileURI',
      'https://img.ly/static/ubq_samples/sample_1.jpg'
    );
    engine.block.setFill(photo, photoFill);
    engine.block.setWidth(photo, 1200);
    engine.block.setHeight(photo, 800);
    engine.block.appendChild(page, photo);

    // The menu board is a text block with a color background
    const board = engine.block.create('text');
    engine.block.replaceText(board, 'Coffee 2.50\nTea 2.00\nCake 3.00');
    engine.block.setFloat(board, 'text/fontSize', 48);
    engine.block.setWidth(board, 400);
    engine.block.setHeight(board, 300);
    engine.block.setPositionX(board, 400);
    engine.block.setPositionY(board, 250);
    engine.block.setBackgroundColorEnabled(board, true);
    engine.block.setColor(board, 'backgroundColor/color', {
      r: 1,
      g: 1,
      b: 1,
      a: 0.9
    });
    engine.block.appendChild(page, board);

    // Top left, top right, bottom right, bottom left, as x, y pairs in the
    // page's coordinates
    engine.block.setCornerPin(board, [420, 240, 820, 290, 790, 590, 400, 530]);

    console.log(engine.block.getCornerPin(board));
    // [420, 240, 820, 290, 790, 590, 400, 530]
    console.log(engine.block.hasCornerPin(board)); // true
    // The block keeps its frame
    console.log(engine.block.getPositionX(board)); // 400
    console.log(engine.block.getWidth(board)); // 400

    // Fractions of the frame: 1 is the right edge of the frame
    console.log(engine.block.getFloat(board, 'transform/cornerPin/topRight/x'));
    // 1.05
    engine.block.setFloat(board, 'transform/cornerPin/bottomLeft/y', 0.95);

    engine.block.resetCornerPin(board);
    console.log(engine.block.hasCornerPin(board)); // false
    engine.block.setCornerPin(board, [420, 240, 820, 290, 790, 590, 400, 530]);

    try {
      // The top corners swap sides, so the quad crosses itself
      engine.block.setCornerPin(
        board,
        [820, 290, 420, 240, 790, 590, 400, 530]
      );
    } catch (error) {
      if (isEngineError(error)) {
        console.log(error.code); // 'BLOCK.CORNER_PIN_NOT_CONVEX'
      }
    }
    try {
      // A page has no corner pin
      engine.block.setFloat(page, 'transform/cornerPin/topLeft/x', 0.1);
    } catch (error) {
      if (isEngineError(error)) {
        console.log(error.code); // 'BLOCK.TYPE_CANNOT_HAVE_CORNER_PIN'
      }
    }

    // The top right corner drops from the frame corner to the pinned point
    engine.block.setKeyframes(board, 'transform/cornerPin/topRight/y', [
      { time: 0, value: { type: 'Float', value: 0 } },
      { time: 1, value: { type: 'Float', value: 0.13 } }
    ]);
  }
}

export default Example;
