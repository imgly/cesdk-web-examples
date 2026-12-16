import CreativeEngine from '@cesdk/node';
import { config } from 'dotenv';
import { existsSync, mkdirSync, writeFileSync } from 'fs';

config();

const PARAGRAPH = [
  'Linked text blocks let one text run through several text blocks.',
  'When a block is full, the text continues in the next linked block.',
  'Edit the text in any block, and the whole text flows again.',
  'Linked blocks suit magazines, brochures, reports and books.',
  'A layout can have columns, sidebars and pages, and it still holds one text.',
  'Delete a block, and its text moves into the blocks that stay.'
].join(' ');
const STORY = Array.from({ length: 11 }, () => PARAGRAPH).join('\n');

const engine = await CreativeEngine.init({
  // license: process.env.CESDK_LICENSE,
});

try {
  engine.scene.create('VerticalStack', {
    page: { size: { width: 800, height: 600 } }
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

  const blob = await engine.block.export(page, { mimeType: 'image/png' });
  if (!existsSync('output')) {
    mkdirSync('output');
  }
  writeFileSync(
    'output/text-chains.png',
    Buffer.from(await blob.arrayBuffer())
  );
  console.log('Exported the linked blocks to output/text-chains.png');

  const chain = engine.block.getLinkedTextBlocks(fourth);
  const storyBlock = chain[0];
  console.log('Blocks in reading order:', chain);
  console.log('Whole text:', engine.block.getString(storyBlock, 'text/text'));

  const overset = engine.block.getTextOversetLength(fourth);
  console.log('Characters that do not fit:', overset);

  engine.block.unlinkTextBlockAfter(third);
  console.log('After the unlink:', engine.block.getLinkedTextBlocks(first));

  engine.block.unlinkTextBlockAfter(first);
  console.log(
    'Without the first block:',
    engine.block.getLinkedTextBlocks(second)
  );
  console.log(
    'The last block alone:',
    engine.block.getLinkedTextBlocks(fourth)
  );

  engine.block.setScopeEnabled(fourth, 'text/link', false);
  console.log(
    'The last block can be linked or unlinked:',
    engine.block.isScopeEnabled(fourth, 'text/link')
  );
  engine.block.setScopeEnabled(fourth, 'text/link', true);

  const canTurnOffClipping = (block: number) => {
    const linked = engine.block.getLinkedTextBlocks(block);
    return linked[linked.length - 1] === block;
  };
  console.log(
    'Clipping can change on the last block:',
    canTurnOffClipping(fourth)
  );
  console.log(
    'Clipping can change on the third block:',
    canTurnOffClipping(third)
  );
} finally {
  engine.dispose();
}
