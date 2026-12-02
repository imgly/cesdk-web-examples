import CreativeEngine from '@cesdk/engine';

async function upscaleConstraints() {
  const engine = await CreativeEngine.init({
    // license: 'YOUR_CESDK_LICENSE_KEY'
  });

  try {
    const scene = engine.scene.create();

    const page = engine.block.create('page');
    engine.block.setWidth(page, 800);
    engine.block.setHeight(page, 600);
    engine.block.appendChild(scene, page);

    const sticker = engine.block.create('graphic');
    engine.block.setShape(sticker, engine.block.createShape('rect'));
    const fill = engine.block.createFill('image');
    engine.block.setString(
      fill,
      'fill/image/imageFileURI',
      'https://img.ly/static/ubq_samples/sample_1.jpg'
    );
    engine.block.setFill(sticker, fill);
    engine.block.appendChild(page, sticker);

    // Let every image in the scene grow to twice its source resolution.
    engine.editor.setUpscaleConstraint({ maxUpscale: 2 });

    // Stop this sticker at its source resolution.
    engine.editor.setUpscaleConstraint({ maxUpscale: 1, block: sticker });

    // Read the rule that holds for the block: its own, else the scene-wide
    // default. It is null when no rule holds.
    const active = engine.editor.getUpscaleConstraint(sticker);

    // Remove the rule of the block, so it falls back to the scene-wide
    // default. Use no argument to remove the scene-wide default.
    engine.editor.removeUpscaleConstraint({ block: sticker });
    engine.editor.removeUpscaleConstraint();

    return active;
  } finally {
    engine.dispose();
  }
}

upscaleConstraints();

