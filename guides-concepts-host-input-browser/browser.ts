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
 * CE.SDK Plugin: Host Input and Interactions Guide
 *
 * Demonstrates driving canvas interactions from your own input handling:
 * - Picking blocks at a screen point and showing hover
 * - Moving, resizing and cropping through interactions
 * - Marquee selection in a screen rectangle
 * - Placing the text cursor, selecting text and inserting text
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

    const imageBlock = engine.block.create('graphic');
    engine.block.appendChild(page, imageBlock);
    engine.block.setShape(imageBlock, engine.block.createShape('rect'));
    engine.block.setWidth(imageBlock, 350);
    engine.block.setHeight(imageBlock, 250);
    engine.block.setPositionX(imageBlock, 50);
    engine.block.setPositionY(imageBlock, 175);
    const imageFill = engine.block.createFill('image');
    engine.block.setString(
      imageFill,
      'fill/image/imageFileURI',
      'https://img.ly/static/ubq_samples/sample_1.jpg'
    );
    engine.block.setFill(imageBlock, imageFill);

    const textBlock = engine.block.create('text');
    engine.block.appendChild(page, textBlock);
    engine.block.replaceText(textBlock, 'Hello world');
    engine.block.setTextFontSize(textBlock, 48);
    engine.block.setWidthMode(textBlock, 'Auto');
    engine.block.setHeightMode(textBlock, 'Auto');
    engine.block.setPositionX(textBlock, 450);
    engine.block.setPositionY(textBlock, 275);

    await engine.scene.zoomToBlock(page, { padding: 40 });

    // Screen points are CSS pixels from the top left of the canvas.
    const [imageX, imageY, imageWidth, imageHeight] =
      engine.block.getScreenSpaceBoundingBoxXYWH([imageBlock]);
    const imageCenterX = imageX + imageWidth / 2;
    const imageCenterY = imageY + imageHeight / 2;

    // The front-most block comes first, and the page is part of the list.
    const hits = engine.block.findBlocksAtScreenPoint(
      imageCenterX,
      imageCenterY
    );
    console.log('Blocks under the point:', hits);

    engine.block.setHovered(imageBlock, true);
    console.log('Image hovered:', engine.block.isHovered(imageBlock));
    engine.block.setHovered(imageBlock, false);

    // Interactions act on the selection, so select the block first.
    engine.block.select(imageBlock);
    engine.editor.beginInteraction('Move', 0, 0, imageCenterX, imageCenterY);
    engine.editor.updateInteraction(imageCenterX + 40, imageCenterY + 20);
    engine.editor.commitInteraction();

    // The handle position (1, 1) is the bottom-right handle.
    const [boxX, boxY, boxWidth, boxHeight] =
      engine.block.getScreenSpaceBoundingBoxXYWH([imageBlock]);
    const cornerX = boxX + boxWidth;
    const cornerY = boxY + boxHeight;
    engine.editor.beginInteraction('Resize', 1, 1, cornerX, cornerY);
    engine.editor.updateInteraction(cornerX - 50, cornerY - 30);
    engine.editor.commitInteraction();

    engine.editor.beginInteraction('Rotate', 0, 0, cornerX, boxY);
    engine.editor.updateInteraction(cornerX + 30, boxY + 60);
    if (engine.editor.isInteractionActive()) {
      // Reverts the rotation and adds no undo step.
      engine.editor.cancelInteraction();
    }

    // Control turns snapping off for this update, as the held key does.
    engine.editor.beginInteraction('Move', 0, 0, boxX + 10, boxY + 10);
    engine.editor.updateInteraction(boxX + 13, boxY + 10, { control: true });
    engine.editor.commitInteraction();

    engine.editor.setEditMode('Crop');
    const [cropX, cropY, cropWidth, cropHeight] =
      engine.block.getScreenSpaceBoundingBoxXYWH([imageBlock]);
    engine.editor.beginInteraction(
      'CropResize',
      1,
      0.5,
      cropX + cropWidth,
      cropY + cropHeight / 2
    );
    engine.editor.updateInteraction(
      cropX + cropWidth - 60,
      cropY + cropHeight / 2
    );
    engine.editor.commitInteraction();
    engine.editor.setEditMode('Transform');

    const [pageX, pageY, pageWidth, pageHeight] =
      engine.block.getScreenSpaceBoundingBoxXYWH([page]);
    const selected = engine.block.selectBlocksInScreenRect(
      pageX + 10,
      pageY + 10,
      pageWidth - 20,
      pageHeight - 20
    );
    console.log('Selected by the rectangle:', selected);

    engine.block.select(textBlock);
    engine.editor.setEditMode('Text');
    const [textX, textY, textWidth, textHeight] =
      engine.block.getScreenSpaceBoundingBoxXYWH([textBlock]);
    const textCenterY = textY + textHeight / 2;
    // Places the cursor as a press on the text does.
    engine.block.setTextCursorAtScreenPoint(textX + textWidth - 2, textCenterY);

    // A double click selects the word, a triple click the line.
    engine.block.selectTextWordAtScreenPoint(textX + 10, textCenterY);
    engine.block.selectTextLineAtScreenPoint(textX + 10, textCenterY);

    // Replaces the selected line, as typing does.
    engine.block.insertTextAtCursor('Hello CE.SDK');
    engine.editor.setEditMode('Transform');
    console.log('Text:', engine.block.getString(textBlock, 'text/text'));

    try {
      // No interaction runs, so this fails with EDITOR.INTERACTION_NOT_ACTIVE.
      engine.editor.commitInteraction();
    } catch (error) {
      console.log('Expected error:', error);
    }

    engine.block.select(imageBlock);
  }
}

export default Example;
