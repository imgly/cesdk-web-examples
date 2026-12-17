import type { EditorPlugin, EditorPluginContext } from '@cesdk/cesdk-js';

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

    const fills: number[] = [];
    const createRect = (x: number, r: number, g: number, b: number) => {
      const block = engine.block.create('graphic');
      engine.block.setShape(block, engine.block.createShape('rect'));
      const fill = engine.block.createFill('color');
      engine.block.setColor(fill, 'fill/color/value', { r, g, b, a: 1 });
      engine.block.setFill(block, fill);
      fills.push(fill);
      engine.block.setWidth(block, 180);
      engine.block.setHeight(block, 180);
      engine.block.setPositionX(block, x);
      engine.block.setPositionY(block, 150);
      engine.block.appendChild(page, block);
      return block;
    };
    const rects = [
      createRect(80, 0.95, 0.3, 0.3),
      createRect(310, 0.3, 0.75, 0.45),
      createRect(540, 0.3, 0.45, 0.95)
    ];

    const text = engine.block.create('text');
    engine.block.replaceText(text, 'Edit them all at once');
    engine.block.setTextFontSize(text, 32);
    engine.block.setWidthMode(text, 'Auto');
    engine.block.setHeightMode(text, 'Auto');
    engine.block.setPositionX(text, 80);
    engine.block.setPositionY(text, 420);
    engine.block.appendChild(page, text);

    // Pass an array of ids to change every block in one call.
    // select() clears the selection, such as the page, then setSelected() adds.
    engine.block.select(rects[0]);
    rects.forEach((block) => engine.block.setSelected(block, true));
    const selected = engine.block.findAllSelected();
    engine.block.setOpacity(selected, 0.8);
    engine.block.setFloat(selected, 'rotation', Math.PI / 16);

    // An empty list changes nothing, and a repeated id changes once.
    engine.block.setOpacity([], 0.2);
    engine.block.setPositionY([rects[0], rects[0]], 160);

    // Show a mixed state when the blocks hold different values.
    console.log('Same opacity:', engine.block.hasSameValue(rects, 'opacity')); // true
    console.log(
      'Same fill color:',
      engine.block.hasSameValue(fills, 'fill/color/value')
    ); // false

    // A list call checks every block first: one block that fails changes none.
    try {
      engine.block.setTextColor([text, rects[0]], { r: 1, g: 0, b: 0, a: 1 });
    } catch (error) {
      console.log('Refused:', (error as { code?: string }).code);
    }

    // Keep only the blocks that accept the change, then change them.
    // API calls check scopes only with this setting.
    engine.editor.setSettingBool('debug/enforceScopesInAPIs', true);
    engine.editor.setGlobalScope('layer/opacity', 'Defer');
    engine.block.setScopeEnabled(rects, 'layer/opacity', true);
    engine.block.setScopeEnabled(rects[1], 'layer/opacity', false);
    const editable = engine.block.findBlocksWithProperty(rects, 'opacity');
    console.log('Editable:', editable.length); // 2
    engine.block.setFloat(editable, 'opacity', 1);

    // Duplicate and destroy several blocks in one call.
    const copies = engine.block.duplicate([rects[0], rects[2]]);
    engine.block.destroy(copies);

    // Some properties cannot be set on a list, such as playback state.
    try {
      engine.block.findBlocksWithProperty(rects, 'playback/playing');
    } catch (error) {
      console.log('Refused:', (error as { code?: string }).code);
    }

    await engine.scene.zoomToBlock(page, { padding: 40 });
  }
}

export default Example;
