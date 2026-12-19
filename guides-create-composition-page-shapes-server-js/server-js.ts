import CreativeEngine, { type DesignBlockId } from '@cesdk/node';
import { mkdirSync, writeFileSync } from 'fs';
import { config } from 'dotenv';

config(); // Load .env file

/**
 * CE.SDK Server Example: Page Shapes Guide
 *
 * Builds three die-cut stickers, each a page with its own outline:
 * - A round page from an ellipse shape
 * - A hexagonal page from a polygon shape
 * - A heart-shaped page from SVG path data, with a bleed that follows the contour
 */
async function main(): Promise<void> {
  const engine = await CreativeEngine.init({
    // license: process.env.CESDK_LICENSE,
  });

  try {
    const scene = engine.scene.create();
    engine.scene.setAutoLayout('Horizontal');

    engine.editor.setSetting('page/allowShapeChange', true);

    // Each sticker is a square page with a photo that covers it.
    const pageSize = 600;
    const createStickerPage = async (
      imageUri: string
    ): Promise<DesignBlockId> => {
      const page = engine.block.create('page');
      engine.block.setWidth(page, pageSize);
      engine.block.setHeight(page, pageSize);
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

    mkdirSync('output', { recursive: true });
    const exportPage = async (
      page: DesignBlockId,
      mimeType: 'image/png' | 'application/pdf',
      fileName: string
    ): Promise<void> => {
      const blob = await engine.block.export(page, { mimeType });
      writeFileSync(
        `output/${fileName}`,
        Buffer.from(await blob.arrayBuffer())
      );
      console.log(`Exported output/${fileName}`);
    };

    await exportPage(roundPage, 'image/png', 'round.png');
    await exportPage(hexagonPage, 'image/png', 'hexagon.png');
    await exportPage(heartPage, 'image/png', 'heart.png');

    // A scale of 1.1 offsets the outline by 5 % of the shorter page side, 30 px here.
    engine.block.setBool(heartPage, 'page/marginEnabled', true);
    engine.block.setFloat(heartPage, 'page/marginScale', 1.1);

    await exportPage(heartPage, 'image/png', 'heart-with-bleed.png');
    await exportPage(heartPage, 'application/pdf', 'heart-with-bleed.pdf');
  } finally {
    engine.dispose();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
