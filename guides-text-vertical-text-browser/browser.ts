import type { EditorPlugin, EditorPluginContext } from '@cesdk/cesdk-js';

import {
  ColorPaletteAssetSource,
  DemoAssetSources,
  PagePresetsAssetSource,
  TextAssetSource,
  TextComponentAssetSource,
  TypefaceAssetSource
} from '@cesdk/cesdk-js/plugins';
import { DesignEditorConfig } from './design-editor/plugin';
import packageJson from './package.json';

// Noto Sans JP has vertical metrics and vertical punctuation forms.
const NOTO_SANS_JP = {
  name: 'Noto Sans JP',
  fonts: [
    {
      uri: 'https://cdn.jsdelivr.net/gh/notofonts/noto-cjk@Sans2.004/Sans/SubsetOTF/JP/NotoSansJP-Regular.otf',
      subFamily: 'Regular',
      weight: 'normal' as const,
      style: 'normal' as const
    }
  ]
};

/**
 * CE.SDK Plugin: Vertical Text Guide
 *
 * Demonstrates the writing mode of a text block:
 * - Vertical columns from right to left
 * - Columns that wrap at the block height
 * - A horizontal copy of the same text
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
    await cesdk.addPlugin(
      new DemoAssetSources({ include: ['ly.img.templates.blank.*'] })
    );
    await cesdk.addPlugin(new PagePresetsAssetSource());
    await cesdk.addPlugin(new TextAssetSource());
    await cesdk.addPlugin(new TextComponentAssetSource());
    await cesdk.addPlugin(new TypefaceAssetSource());

    await cesdk.actions.run('scene.create', {
      page: { width: 800, height: 600, unit: 'Pixel' }
    });

    const engine = cesdk.engine;
    const page = engine.block.findByType('page')[0];

    // Japanese text with a Latin name and a year.
    const text = engine.block.create('text');
    engine.block.appendChild(page, text);
    engine.block.replaceText(text, '縦書きの文章です。CE.SDK 2026年');
    engine.block.setPositionX(text, 300);
    engine.block.setPositionY(text, 40);
    engine.block.setFloat(text, 'text/fontSize', 48);
    engine.block.setTypeface(text, NOTO_SANS_JP);

    const modes = engine.block.getEnumValues('text/writingMode');
    // ['Horizontal', 'VerticalRightToLeft', 'VerticalLeftToRight']

    engine.block.setEnum(text, 'text/writingMode', 'VerticalRightToLeft');
    const mode = engine.block.getEnum(text, 'text/writingMode');
    // 'VerticalRightToLeft'

    // The height sets the column length. The width grows by columns.
    engine.block.setHeightMode(text, 'Absolute');
    engine.block.setHeight(text, 360);
    engine.block.setWidthMode(text, 'Auto');

    // Columns start at the left edge and follow to the right.
    const leftToRightText = engine.block.duplicate(text);
    engine.block.setEnum(
      leftToRightText,
      'text/writingMode',
      'VerticalLeftToRight'
    );
    engine.block.setPositionX(leftToRightText, 560);
    engine.block.setPositionY(leftToRightText, 40);

    const horizontalText = engine.block.duplicate(text);
    engine.block.setEnum(horizontalText, 'text/writingMode', 'Horizontal');
    engine.block.setHeightMode(horizontalText, 'Auto');
    engine.block.setPositionX(horizontalText, 40);
    engine.block.setPositionY(horizontalText, 480);
    engine.block.setFloat(horizontalText, 'text/fontSize', 36);

    // Select the vertical block to show its controls in the inspector
    engine.block.setSelected(text, true);

    // Suppress unused variable warnings
    void modes;
    void mode;
  }
}

export default Example;
