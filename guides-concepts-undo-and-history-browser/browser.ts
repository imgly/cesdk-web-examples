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
    const page = engine.block.findByType('page')[0]!;


    // Subscribe to history updates.
    const unsubscribe = engine.editor.onHistoryUpdatedWithKind((kind) => {
      if (kind === 'Activated') {
        console.log('Active history switched, scene unchanged.');
        return;
      }
      const canUndo = engine.editor.canUndo();
      const canRedo = engine.editor.canRedo();
      console.log('History updated:', { canUndo, canRedo });
    });

    // Create a triangle shape and add an undo step to record it in history
    const block = engine.block.create('graphic');
    engine.block.setPositionX(block, 140);
    engine.block.setPositionY(block, 95);
    engine.block.setWidth(block, 265);
    engine.block.setHeight(block, 265);
    const triangleShape = engine.block.createShape('polygon');
    engine.block.setInt(triangleShape, 'shape/polygon/sides', 3);
    engine.block.setShape(block, triangleShape);
    const triangleFill = engine.block.createFill('color');
    engine.block.setColor(triangleFill, 'fill/color/value', {
      r: 0.2,
      g: 0.5,
      b: 0.9,
      a: 1
    });
    engine.block.setFill(block, triangleFill);
    engine.block.appendChild(page, block);
    // Commit the block creation to history so it can be undone
    engine.editor.addUndoStep();

    // Log current state - canUndo should now be true
    console.log('Block created. canUndo:', engine.editor.canUndo());

    // Undo the block creation
    if (engine.editor.canUndo()) {
      engine.editor.undo();
      console.log(
        'After undo - canUndo:',
        engine.editor.canUndo(),
        'canRedo:',
        engine.editor.canRedo()
      );
    }

    // Redo to restore the block
    if (engine.editor.canRedo()) {
      engine.editor.redo();
      console.log(
        'After redo - canUndo:',
        engine.editor.canUndo(),
        'canRedo:',
        engine.editor.canRedo()
      );
    }

    // Create a second history stack for isolated operations
    const secondaryHistory = engine.editor.createHistory();
    const primaryHistory = engine.editor.getActiveHistory();
    console.log(
      'Created secondary history. Primary:',
      primaryHistory,
      'Secondary:',
      secondaryHistory
    );

    // Switch to the secondary history
    engine.editor.setActiveHistory(secondaryHistory);
    console.log(
      'Switched to secondary history. Active:',
      engine.editor.getActiveHistory()
    );

    // Operations in secondary history are isolated from the primary history
    const secondBlock = engine.block.create('graphic');
    engine.block.setPositionX(secondBlock, 440);
    engine.block.setPositionY(secondBlock, 95);
    engine.block.setWidth(secondBlock, 220);
    engine.block.setHeight(secondBlock, 220);
    const circleShape = engine.block.createShape('ellipse');
    engine.block.setShape(secondBlock, circleShape);
    const circleFill = engine.block.createFill('color');
    engine.block.setColor(circleFill, 'fill/color/value', {
      r: 0.9,
      g: 0.3,
      b: 0.3,
      a: 1
    });
    engine.block.setFill(secondBlock, circleFill);
    engine.block.appendChild(page, secondBlock);
    // Commit changes to the secondary history
    engine.editor.addUndoStep();
    console.log(
      'Block added in secondary history. canUndo:',
      engine.editor.canUndo()
    );

    // Switch back to primary history
    engine.editor.setActiveHistory(primaryHistory);
    console.log(
      'Switched back to primary history. canUndo:',
      engine.editor.canUndo()
    );

    // Clean up the secondary history when no longer needed
    engine.editor.destroyHistory(secondaryHistory);
    console.log('Secondary history destroyed');

    // Manually add an undo step after custom operations
    engine.block.setPositionX(block, 190);
    engine.editor.addUndoStep();
    console.log('Manual undo step added. canUndo:', engine.editor.canUndo());

    // Remove the most recent undo step if needed
    if (engine.editor.canUndo()) {
      engine.editor.removeUndoStep();
      console.log('Most recent undo step removed');
    }
    // Reset block position to its original location
    engine.block.setPositionX(block, 140);

    // Group several edits into one undo step
    engine.editor.beginUndoTransaction();
    try {
      engine.block.setPositionX(block, 190);
      engine.block.setWidth(block, 300);
      engine.editor.addUndoStep();
    } finally {
      // Always close the transaction, also when an edit throws
      engine.editor.endUndoTransaction();
    }

    // One undo reverts both edits
    engine.editor.undo();
    console.log(
      'After undoing the transaction - x:',
      engine.block.getPositionX(block),
      'width:',
      engine.block.getWidth(block)
    );

    // Add instruction text at the end (after all demo operations)
    const instructionText = engine.block.create('text');
    engine.block.setPositionX(instructionText, 50);
    engine.block.setPositionY(instructionText, 430);
    engine.block.setWidth(instructionText, 700);
    engine.block.setHeight(instructionText, 120);
    engine.block.replaceText(
      instructionText,
      'Open the browser console to see logs of the undo and redo operations in this example.'
    );
    engine.block.setFloat(instructionText, 'text/fontSize', 90);
    engine.block.setEnum(instructionText, 'text/horizontalAlignment', 'Center');
    engine.block.appendChild(page, instructionText);

    // Clean up subscription when done (in a real app, call this on cleanup)
    // unsubscribe();
    void unsubscribe;
  }
}

export default Example;
