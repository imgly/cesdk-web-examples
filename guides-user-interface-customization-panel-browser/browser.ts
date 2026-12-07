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
  StickerAssetSource,
  TextAssetSource,
  TextComponentAssetSource,
  TypefaceAssetSource,
  UploadAssetSources,
  VectorShapeAssetSource
} from '@cesdk/cesdk-js/plugins';
import { DesignEditorConfig } from './design-editor/plugin';

/**
 * Panel Customization Example
 *
 * This example demonstrates how to use CE.SDK's Panels API to:
 * - Show and hide panels
 * - Open a panel from another panel
 * - Set default sides and panel rules
 * - Let users move, detach and resize panels, and save what they arranged
 * - Read panel state
 * - Pass payloads to panels
 */
class Example implements EditorPlugin {
  name = packageJson.name;
  version = packageJson.version;

  async initialize({ cesdk }: EditorPluginContext): Promise<void> {
    if (!cesdk) {
      throw new Error('CE.SDK instance is required for this plugin');
    }

    await cesdk.addPlugin(new DesignEditorConfig());

    cesdk.features.configure({
      'ly.img.inspector': { enabled: true },
      'ly.img.library': { enabled: true }
    });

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
      page: {
        sourceId: 'ly.img.page.presets',
        assetId: 'ly.img.page.presets.print.iso.a6.landscape'
      }
    });

    const engine = cesdk.engine;
    const page = engine.block.findByType('page')[0];

    cesdk.panels.configure('ly.img.panel.inspector', {
      // A function picks the slot per layout; 'compact' is a phone-sized editor
      slot: ({ layout }) =>
        layout === 'compact' ? 'ly.img.panels.bottom' : 'ly.img.panels.start'
    });
    cesdk.panels.configure('ly.img.panel.assetLibrary', {
      // A function picks the slot per layout; 'compact' is a phone-sized editor
      slot: ({ layout }) =>
        layout === 'compact' ? 'ly.img.panels.bottom' : 'ly.img.panels.start'
    });

    cesdk.panels.configure('ly.img.panel.inspector', {
      size: { width: 320 },
      // How far users can resize it, and where they can move it
      minSize: { width: 280 },
      maxSize: { width: 480 },
      allowedSlots: ['ly.img.panels.start', 'ly.img.panels.end']
    });
    // A pattern also covers panels registered later
    cesdk.panels.configure('ly.img.panel.assetLibrary*', {
      size: { width: 400 },
      pinned: true
    });

    // Start the settings panel as a window, 80 pixels from the top and 24 from the end edge
    cesdk.panels.configure('ly.img.panel.settings', {
      detached: { top: 80, end: 24, width: 320 }
    });

    cesdk.features.configure({
      'ly.img.panels': {
        enabled: true,
        options: {
          move: { enabled: true },
          resize: { when: { extend: () => true } },
          detach: { enabled: true }
        }
      }
    });

    if (cesdk.panels.getState('ly.img.panel.inspector').status === 'closed') {
      console.log('Inspector is not open yet');
    }

    cesdk.panels.open('ly.img.panel.inspector');

    // Add an image and select it
    const image = await engine.asset.defaultApplyAsset({
      id: 'ly.img.cesdk.images.samples/sample.1',
      meta: {
        uri: 'https://cdn.img.ly/assets/demo/v3/ly.img.image/images/sample_1.jpg',
        width: 2500,
        height: 1667
      }
    });

    if (image) {
      // Position the image in the center of the page
      const pageWidth = engine.block.getWidth(page);
      const pageHeight = engine.block.getHeight(page);
      const imageWidth = engine.block.getWidth(image);
      const imageHeight = engine.block.getHeight(image);

      engine.block.setPositionX(image, (pageWidth - imageWidth) / 2);
      engine.block.setPositionY(image, (pageHeight - imageHeight) / 2);

      // Select the image
      engine.block.setSelected(image, true);

      cesdk.i18n.setTranslations({
        en: { 'panel.guide.imageNotes': 'Image Notes' }
      });
      cesdk.ui.registerPanel('guide.imageNotes', ({ builder, payload }) => {
        builder.Section('guide.imageNotes.section', {
          title: 'Notes',
          children: () => {
            builder.Text('guide.imageNotes.text', {
              content: String(payload?.note ?? 'No notes yet')
            });
          }
        });
      });

      cesdk.panels.open('guide.imageNotes', {
        parent: 'ly.img.panel.inspector',
        payload: { note: 'Sample image' }
      });

      const { slot, parent, status, payload, closable, pinned } =
        cesdk.panels.getState('guide.imageNotes');
      console.log(
        `Notes panel: ${status} in ${slot}, opened from ${parent}, closable: ${closable}, pinned: ${pinned}`,
        payload
      );

      // The panels users see now
      console.log('Visible panels:', cesdk.panels.list({ status: 'visible' }));
      // The panels in one slot
      console.log(
        'In the start slot:',
        cesdk.panels.list({ slot: 'ly.img.panels.start' })
      );
      // The panels opened from the inspector
      console.log(
        'Details of the inspector:',
        cesdk.panels.list({ parent: 'ly.img.panel.inspector' })
      );

      // A setting function runs again when the editor's layout or width changes
      cesdk.panels.configure('ly.img.panel.assetLibrary', {
        slot: ({ width }) =>
          width > 1200 ? 'ly.img.panels.end' : 'ly.img.panels.start'
      });

      // The slot is drawn at this width while the panel is on top
      cesdk.panels.configure('ly.img.panel.inspector', {
        size: { width: 360 }
      });

      cesdk.panels.close('guide.imageNotes');

      cesdk.panels.open('ly.img.panel.assetLibrary', {
        payload: {
          title: 'Custom Media Library',
          entries: ['ly.img.image', 'ly.img.video', 'ly.img.upload']
        }
      });

      // Example: close panels in bulk
      // Uncomment to test:
      // setTimeout(() => {
      //   cesdk.panels.close('ly.img.panel.*');
      //   cesdk.panels.close('*', { slot: 'ly.img.panels.start' });
      // }, 10000);
    }

    // Put panels back where users arranged them in an earlier session. Do this
    // last, so the sizes and sides set above don't replace what users arranged.
    const savedArrangement = localStorage.getItem('panel-arrangement');
    if (savedArrangement != null) {
      try {
        cesdk.panels.setArrangement(JSON.parse(savedArrangement));
      } catch (error) {
        console.warn(
          'Ignoring a saved arrangement that is not valid JSON',
          error
        );
      }
    }
    // Save the arrangement when users leave the page. Resizes and window
    // moves send no change to onChange, so a listener there would miss them.
    window.addEventListener('pagehide', () => {
      localStorage.setItem(
        'panel-arrangement',
        JSON.stringify(cesdk.panels.getArrangement())
      );
    });
  }
}

export default Example;
