import CreativeEngine from '@cesdk/node';
import { config } from 'dotenv';

// Load environment variables from .env file
config();

async function main(): Promise<void> {
  const engine = await CreativeEngine.init({
    // license: process.env.CESDK_LICENSE,
  });

  try {
    const scene = engine.scene.create();
    const page = engine.block.create('page');
    engine.block.setWidth(page, 800);
    engine.block.setHeight(page, 600);
    engine.block.appendChild(scene, page);

    const colors = [
      { r: 0.9, g: 0.3, b: 0.3, a: 1 },
      { r: 0.9, g: 0.6, b: 0.2, a: 1 },
      { r: 0.3, g: 0.7, b: 0.4, a: 1 },
      { r: 0.2, g: 0.5, b: 0.9, a: 1 },
      { r: 0.6, g: 0.3, b: 0.8, a: 1 }
    ];
    const blocks = engine.batch((batch) =>
      colors.map((color, index) => {
        const block = batch.block.create('graphic');
        batch.block.setShape(block, batch.block.createShape('rect'));
        const fill = batch.block.createFill('color');
        batch.block.setColor(fill, 'fill/color/value', color);
        batch.block.setFill(block, fill);
        batch.block.setWidth(block, 120);
        batch.block.setHeight(block, 120);
        batch.block.setPositionX(block, 40 + index * 150);
        batch.block.setPositionY(block, 240);
        batch.block.appendChild(page, block);
        return block;
      })
    );

    const positions = engine.batch((batch) => ({
      x: blocks.map((block) => batch.block.getPositionX(block)),
      y: batch.block.getPositionY(blocks[0])
    }));
    console.log(
      'x positions:',
      positions.x,
      'y of the first block:',
      positions.y
    );

    const removed = engine.block.create('graphic');
    engine.block.destroy(removed);
    const [opacity, removedOpacity] = engine.batchSettled((batch) => [
      batch.block.getOpacity(blocks[0]),
      batch.block.getOpacity(removed)
    ]);
    if (opacity.status === 'fulfilled') {
      console.log('Opacity:', opacity.value);
    }
    if (removedOpacity.status === 'rejected') {
      console.log(
        'The read of a destroyed block failed:',
        removedOpacity.reason
      );
    }

    try {
      engine.batch((batch) => [
        batch.block.setOpacity(blocks[0], 0.5),
        batch.block.getOpacity(removed),
        batch.block.setOpacity(blocks[1], 0.5)
      ]);
    } catch (error) {
      // The first call ran, the third did not.
      console.log('The batch stopped:', (error as Error).message);
    }

    // The engine records an undo step at its next update, so wait for it.
    const stepRecorded = () =>
      new Promise<void>((resolve) => {
        const unsubscribe = engine.editor.onHistoryUpdatedWithKind(() => {
          unsubscribe();
          resolve();
        });
      });
    engine.editor.addUndoStep();
    await stepRecorded();
    engine.batch(
      (batch) => {
        blocks.forEach((block) => batch.block.setPositionY(block, 80));
      },
      { oneUndoStep: true }
    );
    await stepRecorded();
    // One undo moves every block back.
    engine.editor.undo();
    console.log(
      'y after the undo:',
      engine.batch((batch) =>
        blocks.map((block) => batch.block.getPositionY(block))
      )
    );
  } finally {
    engine.dispose();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
