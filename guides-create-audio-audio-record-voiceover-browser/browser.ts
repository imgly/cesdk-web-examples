import type { EditorPlugin, EditorPluginContext } from '@cesdk/cesdk-js';

import {
  BlurAssetSource,
  CaptionPresetsAssetSource,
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
import { VideoEditorConfig } from './video-editor/plugin';
import packageJson from './package.json';

/**
 * CE.SDK Plugin: Record Voiceover Guide
 *
 * Demonstrates the built-in voiceover recorder of the web editor:
 * - Turning the recorder on with the `ly.img.video.voiceover` feature
 * - Placing the dock and inspector bar buttons
 * - Storing recordings through the `uploadFile` action
 * - Finding the recorded voiceover clips
 */
class Example implements EditorPlugin {
  name = packageJson.name;

  version = packageJson.version;

  async initialize({ cesdk }: EditorPluginContext): Promise<void> {
    if (!cesdk) {
      throw new Error('CE.SDK instance is required for this plugin');
    }

    await cesdk.addPlugin(new VideoEditorConfig());

    // Add asset source plugins
    await cesdk.addPlugin(new BlurAssetSource());
    await cesdk.addPlugin(new CaptionPresetsAssetSource());
    await cesdk.addPlugin(new ImageColorsAssetSource());
    await cesdk.addPlugin(new ColorPaletteAssetSource());
    await cesdk.addPlugin(new CropPresetsAssetSource());
    await cesdk.addPlugin(
      new UploadAssetSources({
        include: [
          'ly.img.image.upload',
          'ly.img.video.upload',
          'ly.img.audio.upload'
        ]
      })
    );
    await cesdk.addPlugin(
      new DemoAssetSources({
        include: [
          'ly.img.templates.video.*',
          'ly.img.image.*',
          'ly.img.audio.*',
          'ly.img.video.*'
        ]
      })
    );
    await cesdk.addPlugin(new EffectsAssetSource());
    await cesdk.addPlugin(new FiltersAssetSource());
    await cesdk.addPlugin(
      new PagePresetsAssetSource({
        include: [
          'ly.img.page.presets.instagram.*',
          'ly.img.page.presets.facebook.*',
          'ly.img.page.presets.x.*',
          'ly.img.page.presets.linkedin.*',
          'ly.img.page.presets.pinterest.*',
          'ly.img.page.presets.tiktok.*',
          'ly.img.page.presets.youtube.*',
          'ly.img.page.presets.video.*'
        ]
      })
    );
    await cesdk.addPlugin(new StickerAssetSource());
    await cesdk.addPlugin(new TextAssetSource());
    await cesdk.addPlugin(new TextComponentAssetSource());
    await cesdk.addPlugin(new TypefaceAssetSource());
    await cesdk.addPlugin(new VectorShapeAssetSource());

    // The video editor configuration turns the recorder on already.
    // Other configurations turn it on with the feature.
    cesdk.features.configure({
      'ly.img.video.voiceover': { enabled: true }
    });

    // Add the Voiceover button to the dock, after the audio library. The video
    // editor configuration has it already, so add it only where it is missing.
    const has = (area: 'ly.img.dock' | 'ly.img.inspector.bar', id: string) =>
      cesdk.ui.getComponentOrder({ in: area }).some((c) => c.id === id);
    if (!has('ly.img.dock', 'ly.img.voiceover.dock')) {
      cesdk.ui.insertOrderComponent(
        { in: 'ly.img.dock', after: { key: 'ly.img.audio' } },
        { id: 'ly.img.voiceover.dock', key: 'ly.img.voiceover' }
      );
    }

    // A selected voiceover clip shows "Add Recording" in the inspector bar.
    if (!has('ly.img.inspector.bar', 'ly.img.voiceover.inspectorBar')) {
      cesdk.ui.insertOrderComponent(
        {
          in: 'ly.img.inspector.bar',
          after: 'ly.img.audio.replace.inspectorBar'
        },
        'ly.img.voiceover.inspectorBar'
      );
    }

    // Each take is stored through the `uploadFile` action, with the source ID
    // `ly.img.voiceover`. Register your own action to keep the recordings on
    // your server; the built-in action keeps them in the browser only.
    const localUpload = cesdk.actions.get('uploadFile');
    cesdk.actions.register('uploadFile', async (file, onProgress, context) => {
      if (context?.sourceId === 'ly.img.voiceover') {
        // eslint-disable-next-line no-console
        console.log(`Storing voiceover take ${file.name} (${file.type})`);
      }
      return localUpload!(file, onProgress, context);
    });

    await cesdk.actions.run('scene.create', {
      layout: 'DepthStack',
      page: {
        sourceId: 'ly.img.page.presets',
        assetId: 'ly.img.page.presets.instagram.story',
        color: { r: 0, g: 0, b: 0, a: 1 }
      }
    });

    const engine = cesdk.engine;

    // A recorded take is an audio block of kind `voiceover`.
    engine.block.onSelectionChanged(() => {
      const voiceovers = engine.block
        .findByType('audio')
        .filter((block) => engine.block.getKind(block) === 'voiceover');
      // eslint-disable-next-line no-console
      console.log(`The scene holds ${voiceovers.length} voiceover clips`);
    });
  }
}

export default Example;
