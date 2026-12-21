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
 * CE.SDK Plugin: Text Wrap Style Guide
 *
 * Demonstrates how each paragraph of a text block picks its line breaks:
 * - Auto fills each line before the next one starts
 * - Balance gives the lines about the same length
 * - Pretty keeps a single word off the last line
 * - Reading the lines of a text block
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
      page: { width: 1200, height: 400, unit: 'Pixel' }
    });

    const engine = cesdk.engine;
    const page = engine.block.findByType('page')[0];

    // Three columns with a fixed width, so the text wraps.
    const headline =
      'Fresh bread and good coffee every morning in the old town';
    const createColumn = (x: number) => {
      const column = engine.block.create('text');
      engine.block.appendChild(page, column);
      engine.block.setPositionX(column, x);
      engine.block.setPositionY(column, 110);
      engine.block.setWidthMode(column, 'Absolute');
      engine.block.setWidth(column, 330);
      engine.block.setHeightMode(column, 'Auto');
      engine.block.setTextFontSize(column, 36);
      engine.block.replaceText(column, headline);
      return column;
    };
    // New text blocks use 'Auto', which leaves 'town' alone on the last line.
    createColumn(45);

    const styles = engine.block.getEnumValues('text/wrapStyle');
    // ['Auto', 'Balance', 'Pretty']

    // Give the lines of each paragraph about the same length.
    const balanceColumn = createColumn(435);
    engine.block.setEnum(balanceColumn, 'text/wrapStyle', 'Balance');

    // Move a word down when the last line would hold one word.
    const prettyColumn = createColumn(825);
    engine.block.setEnum(prettyColumn, 'text/wrapStyle', 'Pretty');
    const prettyStyle = engine.block.getEnum(prettyColumn, 'text/wrapStyle');
    // 'Pretty'

    // Wait for the font, otherwise the lines come from another font.
    await engine.block.forceLoadResources([prettyColumn]);
    const lineCount = engine.block.getTextVisibleLineCount(prettyColumn);
    const prettyLines = Array.from({ length: lineCount }, (_, line) =>
      engine.block.getTextVisibleLineContent(prettyColumn, line)
    );
    // ['Fresh bread and', 'good coffee every', 'morning in the', 'old town']

    // The Line Wrap dropdown in the advanced text panel is the 'wrapStyle'
    // option of the 'ly.img.text' feature. Uncomment to hide it:
    // cesdk.features.configure({
    //   'ly.img.text': { options: { wrapStyle: { enabled: false } } }
    // });

    // Select only the Pretty column to show its controls in the inspector
    engine.block.select(prettyColumn);

    // Suppress unused variable warnings
    void styles;
    void prettyStyle;
    void prettyLines;
  }
}

export default Example;
