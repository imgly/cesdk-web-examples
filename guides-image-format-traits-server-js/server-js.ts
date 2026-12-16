import CreativeEngine from '@cesdk/node';
import { config } from 'dotenv';
import { existsSync, mkdirSync, writeFileSync } from 'fs';

config();

console.log('⏳ Initializing engine...');

// Enable only the formats this script uses: TIFF (decode and encode).
// Leave `traits` out to enable every trait except HEIC; pass [] for none.
const engine = await CreativeEngine.init({
  license: process.env.CESDK_LICENSE,
  traits: ['image_tiff']
});

try {
  const scene = engine.scene.create();
  const page = engine.block.create('page');
  engine.block.setWidth(page, 800);
  engine.block.setHeight(page, 600);
  engine.block.appendChild(scene, page);
  const fill = engine.block.createFill('color');
  engine.block.setColor(fill, 'fill/color/value', {
    r: 0.2,
    g: 0.4,
    b: 0.9,
    a: 1
  });
  engine.block.setFill(page, fill);

  const outputDir = './output';
  if (!existsSync(outputDir)) {
    mkdirSync(outputDir, { recursive: true });
  }

  console.log('⏳ Exporting...');

  const tiff = await engine.block.export(page, {
    mimeType: 'image/tiff',
    encoderOptions: { compression: 'deflate' }
  });

  writeFileSync(
    `${outputDir}/design.tiff`,
    Buffer.from(await tiff.arrayBuffer())
  );
  console.log(`✓ TIFF: ${outputDir}/design.tiff (${tiff.size} bytes)`);
} finally {
  engine.dispose();
}
