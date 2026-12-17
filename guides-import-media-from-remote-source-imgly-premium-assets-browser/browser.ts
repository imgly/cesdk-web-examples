import type { EditorPlugin, EditorPluginContext } from '@cesdk/cesdk-js';
import packageJson from './package.json';

import {
  BlurAssetSource,
  ImageColorsAssetSource,
  ColorPaletteAssetSource,
  CropPresetsAssetSource,
  DemoAssetSources,
  EffectsAssetSource,
  FiltersAssetSource,
  PagePresetsAssetSource,
  PremiumTemplatesAssetSource,
  StickerAssetSource,
  TextAssetSource,
  TextComponentAssetSource,
  TypefaceAssetSource,
  UploadAssetSources,
  VectorShapeAssetSource
} from '@cesdk/cesdk-js/plugins';
import { DesignEditorConfig } from './design-editor/plugin';

/**
 * CE.SDK Plugin: IMG.LY Premium Assets
 *
 * Demonstrates adding and customizing the IMG.LY premium templates:
 * - Registering the templates with the PremiumTemplatesAssetSource plugin
 * - Listing the templates of one category
 * - Applying a template from code
 * - Renaming the labels of the source and its categories
 * - Showing the templates in their own asset library and dock entry
 */
class Example implements EditorPlugin {
  name = packageJson.name;
  version = packageJson.version;

  async initialize({ cesdk }: EditorPluginContext): Promise<void> {
    if (!cesdk) {
      throw new Error('CE.SDK instance is required for this plugin');
    }

    const engine = cesdk.engine;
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

    // Register the premium templates from the asset bundle
    await cesdk.addPlugin(
      new PremiumTemplatesAssetSource({
        include: ['ly.img.templates.premium.*']
      })
    );

    // Rename the source and one of its categories
    cesdk.i18n.setTranslations({
      en: {
        'libraries.ly.img.templates.premium.label': 'Brand Templates',
        'libraries.ly.img.templates.premium.socials.label': 'Social Media'
      }
    });

    // Show the premium templates in an asset library entry of their own
    cesdk.ui.addAssetLibraryEntry({
      id: 'my.premium.templates',
      sourceIds: ['ly.img.templates.premium'],
      previewLength: 3,
      gridColumns: 3,
      gridItemHeight: 'auto',
      gridBackgroundType: 'contain',
      promptBeforeApply: true
    });
    // The panel title of an entry comes from `libraries.<entry id>.label`
    cesdk.i18n.setTranslations({
      en: { 'libraries.my.premium.templates.label': 'Premium Templates' }
    });

    // Add the entry as the first button in the dock, followed by a separator
    cesdk.ui.setComponentOrder({ in: 'ly.img.dock' }, [
      {
        id: 'ly.img.assetLibrary.dock',
        key: 'my.premium.templates',
        label: 'Premium Templates',
        entries: ['my.premium.templates']
      },
      { id: 'ly.img.separator' },
      ...cesdk.ui.getComponentOrder({ in: 'ly.img.dock' })
    ]);

    await cesdk.actions.run('scene.create', {
      page: {
        sourceId: 'ly.img.page.presets',
        assetId: 'ly.img.page.presets.print.iso.a6.landscape'
      }
    });

    // Open the Premium Templates panel before the template loads, so the editor
    // UI does not change again after it shows
    cesdk.panels.open('ly.img.panel.assetLibrary', {
      payload: { entries: ['my.premium.templates'] }
    });

    // List the templates of one category
    const socials = await engine.asset.findAssets('ly.img.templates.premium', {
      groups: ['socials'],
      page: 0,
      perPage: 10
    });
    // eslint-disable-next-line no-console
    console.log(`Found ${socials.total} premium templates for socials`);

    // Apply a template, which replaces the current scene
    if (socials.assets.length > 0) {
      await engine.asset.apply('ly.img.templates.premium', socials.assets[0]);
    }
  }
}

export default Example;
