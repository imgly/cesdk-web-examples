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

const PARAGRAPH = [
  'Linked text blocks let one text run through several text blocks.',
  'When a block is full, the text continues in the next linked block.',
  'Edit the text in any block, and the whole text flows again.',
  'Linked blocks suit magazines, brochures, reports and books.',
  'A layout can have columns, sidebars and pages, and it still holds one text.',
  'Delete a block, and its text moves into the blocks that stay.'
].join(' ');
const STORY = Array.from({ length: 11 }, () => PARAGRAPH).join('\n');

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

    const engine = cesdk.engine;

    await cesdk.actions.run('scene.create', {
      page: { width: 800, height: 600, unit: 'Pixel' }
    });
    const page = engine.block.findByType('page')[0];

    const addBlock = (x: number, y: number, width: number, height: number) => {
      const block = engine.block.create('text');
      engine.block.appendChild(page, block);
      engine.block.setWidthMode(block, 'Absolute');
      engine.block.setHeightMode(block, 'Absolute');
      engine.block.setWidth(block, width);
      engine.block.setHeight(block, height);
      engine.block.setPositionX(block, x);
      engine.block.setPositionY(block, y);
      engine.block.replaceText(block, '');
      return block;
    };

    const first = addBlock(40, 40, 340, 250);
    engine.block.replaceText(first, STORY);
    engine.block.setTextFontSize(first, 12);

    const second = addBlock(420, 40, 340, 250);
    engine.block.linkTextBlocks(first, second);

    const third = addBlock(40, 330, 340, 220);
    const fourth = addBlock(420, 330, 340, 220);
    engine.block.linkTextBlocks(second, third);
    engine.block.linkTextBlocks(third, fourth);

    const chain = engine.block.getLinkedTextBlocks(fourth);
    const storyBlock = chain[0];
    console.log('Blocks in reading order:', chain);
    console.log('Whole text:', engine.block.getString(storyBlock, 'text/text'));

    const overset = engine.block.getTextOversetLength(fourth);
    console.log('Characters that do not fit:', overset);

    const unlinkAfter = (block: number) => {
      engine.block.unlinkTextBlockAfter(block);
    };
    console.log('Remove a link with:', unlinkAfter.name);

    const lockChain = (block: number) => {
      engine.block.setScopeEnabled(block, 'text/link', false);
    };
    console.log('Lock the links with:', lockChain.name);

    engine.editor.setSetting('linkedText/showControls', true);

    const selector = { keys: 'Mod+Alt+Enter', scopes: 'ly.img.scope.canvas' };
    const addLinkedBlock = cesdk.shortcuts.get(selector);
    if (addLinkedBlock) {
      cesdk.shortcuts.remove(selector);
      cesdk.shortcuts.set({ ...addLinkedBlock, keys: 'Mod+Shift+Enter' });
    }

    const canTurnOffClipping = (block: number) => {
      const linked = engine.block.getLinkedTextBlocks(block);
      return linked[linked.length - 1] === block;
    };
    console.log('Clipping can change:', canTurnOffClipping(fourth));

    const cursorLabel = (): string => {
      const cursor = engine.editor.getCursorType();
      switch (cursor) {
        case 'Link':
          return 'link';
        case 'Pointer':
          return 'button';
        default:
          return cursor.toLowerCase();
      }
    };
    console.log('Cursor:', cursorLabel());

    engine.block.select(second);
  }
}

export default Example;
