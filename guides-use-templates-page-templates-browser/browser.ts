import type { EditorPlugin, EditorPluginContext } from '@cesdk/cesdk-js';

import {
  ColorPaletteAssetSource,
  PagePresetsAssetSource,
  TextAssetSource,
  TypefaceAssetSource,
  VectorShapeAssetSource
} from '@cesdk/cesdk-js/plugins';
import { DesignEditorConfig } from './design-editor/plugin';
import packageJson from './package.json';

const TEMPLATE_1 =
  'https://cdn.img.ly/assets/demo/v3/ly.img.template/templates/cesdk_postcard_1.scene';
const TEMPLATE_2 =
  'https://cdn.img.ly/assets/demo/v3/ly.img.template/templates/cesdk_postcard_2.scene';

/**
 * CE.SDK Plugin: Page Templates
 *
 * This example shows how to work with designed pages:
 * 1. Registering an asset source with page templates for the page menus
 * 2. Inserting a page template as a new page
 * 3. Applying a page template to an existing page
 * 4. Saving a page as a reusable page template
 */
class Example implements EditorPlugin {
  name = packageJson.name;
  version = packageJson.version;

  async initialize({ cesdk }: EditorPluginContext): Promise<void> {
    if (!cesdk) {
      throw new Error('CE.SDK instance is required for this plugin');
    }
    await cesdk.addPlugin(new DesignEditorConfig());
    await cesdk.addPlugin(new ColorPaletteAssetSource());
    await cesdk.addPlugin(new PagePresetsAssetSource());
    await cesdk.addPlugin(new TextAssetSource());
    await cesdk.addPlugin(new TypefaceAssetSource());
    await cesdk.addPlugin(new VectorShapeAssetSource());

    await cesdk.actions.run('scene.create', {
      page: { width: 1200, height: 800, unit: 'Pixel' }
    });
    const engine = cesdk.engine;

    // The page menus offer page templates from every source that supports this mime type.
    const pageTemplateMimeType = 'application/ubq-page-template';
    engine.asset.addLocalSource('ly.img.page.templates', [
      pageTemplateMimeType
    ]);
    engine.asset.addAssetToSource('ly.img.page.templates', {
      id: 'postcard-1',
      label: { en: 'Postcard 1' },
      meta: {
        uri: TEMPLATE_1,
        thumbUri:
          'https://cdn.img.ly/assets/demo/v3/ly.img.template/thumbnails/cesdk_postcard_1.jpg',
        mimeType: pageTemplateMimeType
      }
    });
    engine.asset.addAssetToSource('ly.img.page.templates', {
      id: 'postcard-2',
      label: { en: 'Postcard 2' },
      meta: {
        uri: TEMPLATE_2,
        thumbUri:
          'https://cdn.img.ly/assets/demo/v3/ly.img.template/thumbnails/cesdk_postcard_2.jpg',
        mimeType: pageTemplateMimeType
      }
    });

    // Adds "From template" to the page menus.
    cesdk.features.configure({
      'ly.img.page': {
        enabled: true,
        options: { add: { options: { template: { enabled: true } } } }
      }
    });

    // Without an index, the new page follows the last page.
    const secondPage = await engine.scene.insertPageTemplateFromURL(TEMPLATE_1);

    // Index 0 makes the new page the first page.
    await engine.scene.insertPageTemplateFromURL(TEMPLATE_2, { index: 0 });

    // The page keeps its id, position and size. Its content is replaced.
    await engine.scene.applyPageTemplateFromURL(secondPage, TEMPLATE_2);

    // A saved page is a page template that the insert and apply calls accept.
    const pageTemplate = await engine.block.saveToString([secondPage]);
    await engine.scene.insertPageTemplateFromString(pageTemplate);

    // The default apply of a page template asset inserts it after the current page.
    const asset = await engine.asset.fetchAsset(
      'ly.img.page.templates',
      'postcard-1'
    );
    if (asset != null) {
      await engine.asset.apply('ly.img.page.templates', asset);
    }

    try {
      await engine.scene.insertPageTemplateFromURL(TEMPLATE_1, {
        index: 99
      });
    } catch (error) {
      // An index past the number of pages fails, and the scene stays unchanged.
      console.warn('Page template not inserted:', error);
    }

    // Show the first page, which a page template filled.
    const firstPage = engine.scene.getPages()[0];
    engine.block.findAllSelected().forEach((block) => {
      engine.block.setSelected(block, false);
    });
    await engine.scene.zoomToBlock(firstPage, { padding: 40 });
  }
}

export default Example;
