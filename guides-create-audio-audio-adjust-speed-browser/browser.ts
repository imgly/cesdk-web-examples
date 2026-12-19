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
 * CE.SDK Plugin: Adjust Audio Speed Guide
 *
 * Demonstrates audio playback speed adjustment in CE.SDK:
 * - Loading audio files
 * - Adjusting playback speed with setPlaybackSpeed
 * - Three speed presets: slow-motion (0.5x), normal (1.0x), and maximum (10.0x)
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

    await cesdk.actions.run('scene.create', {
      layout: 'DepthStack',
      page: {
        sourceId: 'ly.img.page.presets',
        assetId: 'ly.img.page.presets.instagram.story',
        color: { r: 0, g: 0, b: 0, a: 1 }
      }
    });

    const engine = cesdk.engine;
    const scene = engine.scene.get();
    const pages = engine.block.findByType('page');
    const page = pages.length > 0 ? pages[0] : scene;

    // Use a sample audio file
    const audioUri =
      'https://cdn.img.ly/assets/demo/v3/ly.img.audio/audios/dance_harder.m4a';

    // Create an audio block and load the audio file
    const audioBlock = engine.block.create('audio');
    engine.block.setString(audioBlock, 'audio/fileURI', audioUri);

    // Wait for audio resource to load
    await engine.block.forceLoadAVResource(audioBlock);

    // Slow Motion Audio (0.5x - half speed)
    const slowAudioBlock = engine.block.duplicate(audioBlock);
    engine.block.appendChild(page, slowAudioBlock);
    engine.block.setPositionX(slowAudioBlock, 100);
    engine.block.setPositionY(slowAudioBlock, 200);
    engine.block.setPlaybackSpeed(slowAudioBlock, 0.5);

    // Normal Speed Audio (1.0x)
    const normalAudioBlock = engine.block.duplicate(audioBlock);
    engine.block.appendChild(page, normalAudioBlock);
    engine.block.setPositionX(normalAudioBlock, 100);
    engine.block.setPositionY(normalAudioBlock, 400);
    engine.block.setPlaybackSpeed(normalAudioBlock, 1.0);

    // Maximum Speed Audio (10.0x - ten times the speed)
    const maxSpeedAudioBlock = engine.block.duplicate(audioBlock);
    engine.block.appendChild(page, maxSpeedAudioBlock);
    engine.block.setPositionX(maxSpeedAudioBlock, 100);
    engine.block.setPositionY(maxSpeedAudioBlock, 600);
    engine.block.setPlaybackSpeed(maxSpeedAudioBlock, 10.0);

    // Log duration changes for demonstration
    const slowDuration = engine.block.getDuration(slowAudioBlock);
    const normalDuration = engine.block.getDuration(normalAudioBlock);
    const maxDuration = engine.block.getDuration(maxSpeedAudioBlock);

    // eslint-disable-next-line no-console
    console.log(`Slow motion (0.5x) duration: ${slowDuration.toFixed(2)}s`);
    // eslint-disable-next-line no-console
    console.log(`Normal speed (1.0x) duration: ${normalDuration.toFixed(2)}s`);
    // eslint-disable-next-line no-console
    console.log(`Maximum speed (10.0x) duration: ${maxDuration.toFixed(2)}s`);

    // Play an 8-second clip at normal speed, then twice as fast from 4 s on.
    // Keyframe times are normalized over the block duration: 4 / 8 = 0.5.
    const rampAudioBlock = engine.block.duplicate(audioBlock);
    engine.block.appendChild(page, rampAudioBlock);
    engine.block.setDuration(rampAudioBlock, 8);
    engine.block.setKeyframes(rampAudioBlock, 'playback/speed', [
      { time: 0, value: { type: 'Float', value: 1 }, easing: { type: 'Hold' } },
      {
        time: 0.5,
        value: { type: 'Float', value: 2 },
        easing: { type: 'Hold' }
      }
    ]);

    // Remove the original audio block (we only need the duplicates)
    engine.block.destroy(audioBlock);

    // Zoom to fit all audio blocks and labels
    engine.scene.zoomToBlock(page, 40, 40, 40, 40);
  }
}

export default Example;
