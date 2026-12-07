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
 * CE.SDK Plugin: Hyphenation Guide
 *
 * Demonstrates where text breaks inside words:
 * - Automatic hyphenation by the dictionary of a language
 * - Manual break points with soft hyphens
 * - Text that breaks only between words
 * - Listing the languages that have a dictionary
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
      page: { width: 900, height: 600, unit: 'Pixel' }
    });

    const engine = cesdk.engine;
    const page = engine.block.findByType('page')[0];

    // Three narrow columns with a fixed width, so the text wraps.
    const words =
      'Die Donaudampfschifffahrtsgesellschaft veröffentlicht Fahrplanänderungen.';
    const createColumn = (x: number, content: string) => {
      const column = engine.block.create('text');
      engine.block.appendChild(page, column);
      engine.block.setPositionX(column, x);
      engine.block.setPositionY(column, 80);
      engine.block.setWidthMode(column, 'Absolute');
      engine.block.setWidth(column, 240);
      engine.block.setHeightMode(column, 'Auto');
      engine.block.setFloat(column, 'text/fontSize', 40);
      engine.block.replaceText(column, content);
      return column;
    };
    const autoColumn = createColumn(40, words);

    // The tags that have a dictionary, lowercase and sorted.
    const languages = engine.editor.getHyphenationLanguages();
    // e.g. ['af', ..., 'de', 'de-1901', ..., 'en-us', ...]

    // Break long words at the dictionary points of the language.
    // 'de-DE' has no dictionary of its own, so it uses the 'de' dictionary.
    if (languages.includes('de')) {
      engine.block.setString(autoColumn, 'text/languageTag', 'de-DE');
      engine.block.setEnum(autoColumn, 'text/hyphens', 'Auto');
    }

    // A soft hyphen (U+00AD) marks a break point. New text blocks use
    // 'Manual', which draws a hyphen when a line breaks there.
    const manualColumn = createColumn(
      330,
      'Die Donau\u00ADdampf\u00ADschiff\u00ADfahrts\u00ADgesellschaft veröffentlicht Fahrplan\u00ADänderungen.'
    );
    const defaultMode = engine.block.getEnum(manualColumn, 'text/hyphens');
    // 'Manual'

    // Break only between words. Soft hyphens still allow a break, but no
    // hyphen is drawn there.
    const noneColumn = createColumn(620, words);
    engine.block.setEnum(noneColumn, 'text/hyphens', 'None');

    // The Hyphenation switch and Language picker in the advanced text
    // panel are the 'hyphenation' option of the 'ly.img.text' feature.
    // Uncomment to hide them:
    // cesdk.features.configure({
    //   'ly.img.text': { options: { hyphenation: { enabled: false } } }
    // });

    // Select the hyphenated column to show its controls in the inspector
    engine.block.setSelected(autoColumn, true);

    // Suppress unused variable warnings
    void defaultMode;
  }
}

export default Example;
