import CreativeEngine from '@cesdk/engine';

async function sizeConstraints() {
  const engine = await CreativeEngine.init({
    // license: 'YOUR_CESDK_LICENSE_KEY'
  });

  try {
    const scene = engine.scene.create();

    const page = engine.block.create('page');
    engine.block.setWidth(page, 800);
    engine.block.setHeight(page, 600);
    engine.block.appendChild(scene, page);

    const logo = engine.block.create('graphic');
    engine.block.setShape(logo, engine.block.createShape('rect'));
    engine.block.setFill(logo, engine.block.createFill('color'));
    engine.block.setWidth(logo, 200);
    engine.block.setHeight(logo, 100);
    engine.block.appendChild(page, logo);

    // Keep the logo between 100 and 400 units wide, and at least 50 units high.
    engine.editor.setSizeConstraint(logo, {
      minWidth: 100,
      maxWidth: 400,
      minHeight: 50
    });

    // Read the range of the block. It is null when the block has none.
    const constraint = engine.editor.getSizeConstraint(logo);

    // Remove the range, so user interactions can give the block any size.
    engine.editor.removeSizeConstraint(logo);

    return constraint;
  } finally {
    engine.dispose();
  }
}

sizeConstraints();

