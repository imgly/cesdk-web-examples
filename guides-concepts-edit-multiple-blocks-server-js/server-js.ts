import CreativeEngine from '@cesdk/node';
import { config } from 'dotenv';

config();

async function main() {
  const engine = await CreativeEngine.init({
    // license: process.env.CESDK_LICENSE,
  });

  try {
    engine.scene.create('VerticalStack', {
      page: { size: { width: 800, height: 600 } }
    });
    const page = engine.block.findByType('page')[0];

    const fills: number[] = [];
    const createRect = (x: number, r: number, g: number, b: number) => {
      const block = engine.block.create('graphic');
      engine.block.setShape(block, engine.block.createShape('rect'));
      const fill = engine.block.createFill('color');
      engine.block.setColor(fill, 'fill/color/value', { r, g, b, a: 1 });
      engine.block.setFill(block, fill);
      fills.push(fill);
      engine.block.setWidth(block, 150);
      engine.block.setHeight(block, 150);
      engine.block.setPositionX(block, x);
      engine.block.setPositionY(block, 100);
      engine.block.appendChild(page, block);
      return block;
    };
    const red = createRect(50, 1, 0, 0);
    const green = createRect(250, 0, 1, 0);
    const blue = createRect(450, 0, 0, 1);

    const text = engine.block.create('text');
    engine.block.replaceText(text, 'Hello');
    engine.block.setPositionY(text, 350);
    engine.block.appendChild(page, text);

    // Pass an array of ids to change every block in one call.
    const rects = [red, green, blue];
    engine.block.setOpacity(rects, 0.5);
    engine.block.setFloat([...rects, text], 'rotation', Math.PI / 8);
    console.log(
      'Opacity:',
      rects.map((block) => engine.block.getOpacity(block))
    ); // [0.5, 0.5, 0.5]

    // An empty list changes nothing, and a repeated id changes once.
    engine.block.setOpacity([], 0.2);
    engine.block.setPositionX([red, red], 60);
    console.log('Red x:', engine.block.getPositionX(red)); // 60

    // Show a mixed state when the blocks hold different values.
    console.log('Same opacity:', engine.block.hasSameValue(rects, 'opacity')); // true
    console.log(
      'Same fill color:',
      engine.block.hasSameValue(fills, 'fill/color/value')
    ); // false

    // A list call checks every block first: one block that fails changes none.
    try {
      engine.block.setTextColor([text, red], { r: 1, g: 0, b: 0, a: 1 });
    } catch (error) {
      console.log('Refused:', (error as { code?: string }).code);
    }
    console.log('Text color unchanged:', engine.block.getTextColors(text));

    // Keep only the blocks that accept the change, then change them.
    // API calls check scopes only with this setting.
    engine.editor.setSettingBool('debug/enforceScopesInAPIs', true);
    engine.editor.setGlobalScope('layer/opacity', 'Defer');
    engine.block.setScopeEnabled(rects, 'layer/opacity', true);
    engine.block.setScopeEnabled(green, 'layer/opacity', false);
    const editable = engine.block.findBlocksWithProperty(rects, 'opacity');
    console.log('Editable:', editable.length); // 2: red and blue
    engine.block.setFloat(editable, 'opacity', 1);
    console.log(
      'Opacity after filter:',
      rects.map((block) => engine.block.getOpacity(block))
    ); // [1, 0.5, 1]

    // Duplicate and destroy several blocks in one call.
    const copies = engine.block.duplicate([red, blue]);
    console.log('Children with copies:', engine.block.getChildren(page).length); // 6
    engine.block.destroy(copies);
    console.log(
      'Children after destroy:',
      engine.block.getChildren(page).length
    ); // 4

    // Some properties cannot be set on a list, such as playback state.
    try {
      engine.block.findBlocksWithProperty(rects, 'playback/playing');
    } catch (error) {
      console.log('Refused:', (error as { code?: string }).code);
    }
  } finally {
    engine.dispose();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
