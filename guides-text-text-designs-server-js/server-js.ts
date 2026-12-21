import CreativeEngine, {
  defineTextDesign,
  registerTextDesign
} from '@cesdk/node';
import { writeFileSync } from 'fs';
import { config } from 'dotenv';

// Load environment variables from .env file
config();

async function main(): Promise<void> {
  const engine = await CreativeEngine.init({
    license: process.env.CESDK_LICENSE
  });

  try {
    // Create a scene with a page to hold an editable headline
    const scene = engine.scene.create();
    const page = engine.block.create('page');
    engine.block.appendChild(scene, page);
    engine.block.setWidth(page, 600);
    engine.block.setHeight(page, 280);

    const headline = defineTextDesign(
      {
        id: 'my.fit-headline',
        sample: { text: 'Each line\nfills its own width', color: '#315349' }
      },
      (rules) => {
        rules.lineBreaks('newlines');
        rules.font({
          uri: 'bundle://ly.img.cesdk/fonts/imgly_font_inter_semibold.otf'
        });
      }
    );
    registerTextDesign(engine, headline);


    const sourceId = 'ly.img.text.designs.custom';
    const { assets } = await engine.asset.findAssets(sourceId, {
      page: 0,
      perPage: 10
    });
    const asset = assets.find(({ id }) => id === headline.id);
    if (asset == null) throw new Error('The headline preset is unavailable.');
    const headlineBlock = await engine.asset.apply(sourceId, asset, {
      placement: { parent: page }
    });
    if (headlineBlock == null)
      throw new Error('The headline could not be inserted.');
    engine.block.setWidth(headlineBlock, 500);
    engine.block.setPositionX(headlineBlock, 50);
    engine.block.setPositionY(headlineBlock, 55);

    const png = await engine.block.export(page, { mimeType: 'image/png' });
    writeFileSync('headline.png', Buffer.from(await png.arrayBuffer()));
  } finally {
    engine.dispose();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
