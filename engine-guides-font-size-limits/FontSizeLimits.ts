import CreativeEngine from '@cesdk/engine';

async function fontSizeLimits() {
  const engine = await CreativeEngine.init({
    // license: 'YOUR_CESDK_LICENSE_KEY'
  });

  try {
    const scene = engine.scene.create();

    const page = engine.block.create('page');
    engine.block.setWidth(page, 800);
    engine.block.setHeight(page, 600);
    engine.block.appendChild(scene, page);

    const text = engine.block.create('text');
    engine.block.replaceText(text, 'Hello World');
    engine.block.appendChild(page, text);

    // Keep every font size between 12 and 72 points.
    engine.editor.setSettingFloat('text/minFontSize', 12);
    engine.editor.setSettingFloat('text/maxFontSize', 72);

    // A size above the maximum becomes 72.
    engine.block.setTextFontSize(text, 200);
    const fontSizes = engine.block.getTextFontSizes(text);

    // 0 removes the limit.
    engine.editor.setSettingFloat('text/minFontSize', 0);
    engine.editor.setSettingFloat('text/maxFontSize', 0);

    // Allow only these typefaces in this text block.
    engine.block.setTextAllowedTypefaces(text, ['Roboto', 'Inter']);

    const allowedTypefaces = engine.block.getTextAllowedTypefaces(text);

    // An empty list allows all typefaces again.
    engine.block.setTextAllowedTypefaces(text, []);

    return { fontSizes, allowedTypefaces };
  } finally {
    engine.dispose();
  }
}

fontSizeLimits();

