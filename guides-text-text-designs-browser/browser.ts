import {
  defineTextDesign,
  registerTextDesign,
  type EditorPlugin,
  type EditorPluginContext
} from '@cesdk/cesdk-js';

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
      page: { width: 800, height: 380, unit: 'Pixel' }
    });

    const engine = cesdk.engine;


    await engine.asset.addLocalAssetSourceFromJSONURI(
      new URL('ly.img.text.designs/content.json', cesdk.getBaseURL()).href
    );

    const headline = defineTextDesign(
      {
        id: 'my.headline',
        label: { en: 'Fit Headline' },
        sample: {
          text: 'Each line\nfills the box\nat its own size',
          color: '#18385B'
        }
      },
      (design) => {
        design.lineBreaks('newlines');
        design.font({
          uri: 'https://cdn.img.ly/assets/v3/ly.img.typeface/fonts/Caveat/Caveat-Bold.ttf'
        });
        design.stack({ gapByWidth: 0.045 });
      }
    );
    registerTextDesign(engine, headline);

    const { assets } = await engine.asset.findAssets('ly.img.typeface', {
      query: 'Outfit',
      page: 0,
      perPage: 10
    });
    const outfit = assets.find(({ id }) => id === 'ly.img.typeface.outfit');
    const bold = outfit?.payload?.typeface?.fonts.find(
      ({ weight }) => weight === 'bold'
    );
    if (!bold)
      throw new Error('Outfit Bold is missing from the typeface source');

    const blocks = defineTextDesign(
      {
        id: 'my.blocks',
        label: { en: 'My Blocks' },
        sample: {
          text: 'Make every little moment count today',
          color: '#A03925'
        }
      },
      (design) => {
        design.font({ uri: bold.uri });
        design.textCase('uppercase');
        design.lineBreaks('hybrid');
        design.stack({ gapByWidth: 0.025 / 3 });
        design.forEachLine((line) =>
          line.compose({
            shortRows: [
              { use: 'banderole', weight: 1 },
              { use: 'single', weight: 2 }
            ],
            longRows: [
              { use: 'tripleLeft', weight: 1 },
              { use: 'tripleRight', weight: 1 },
              { use: 'banderole', weight: 1 },
              { use: 'single', weight: 1 }
            ],
            banderoles: [
              { use: 'solid', weight: 1 },
              { use: 'ribbon', weight: 1 }
            ]
          })
        );
      }
    );

    registerTextDesign(engine, blocks);

    const sourceId = 'ly.img.text.designs.custom';
    const { assets: designs } = await engine.asset.findAssets(sourceId, {
      page: 0,
      perPage: 10
    });

    for (const [definition, x, seed] of [
      [headline, 50, 1],
      [blocks, 430, 65]
    ] as const) {
      const asset = designs.find(({ id }) => id === definition.id);
      if (!asset) throw new Error('Missing preset ' + definition.id);
      const block = await engine.asset.apply(sourceId, asset);
      if (block == null) throw new Error('Cannot place ' + definition.id);

      if (engine.block.getBool(block, 'text/designHasVariations')) {
        engine.block.setInt(block, 'text/designSeed', seed);
      }
      engine.block.setWidth(block, 320);
      engine.block.setPositionX(block, x);
      engine.block.setPositionY(block, 50);
      engine.block.setSelected(block, false);
    }
  }
}

export default Example;
