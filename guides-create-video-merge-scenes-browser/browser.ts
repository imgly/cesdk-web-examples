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
 * CE.SDK Plugin: Merge Scenes Guide
 *
 * Demonstrates merging other scenes into a video scene:
 * - Adding an intro at the start
 * - Adding an outro after the end
 * - Splicing a title card in at a time
 * - Handling a merge error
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

    const engine = cesdk.engine;

    // Each call builds a one-page video scene and saves it to a string.
    const buildScene = async (
      videoUrl: string,
      duration: number,
      title: string
    ): Promise<string> => {
      await cesdk.actions.run('scene.create', {
        layout: 'DepthStack',
        page: { width: 1920, height: 1080, unit: 'Pixel' }
      });
      const clip = await engine.block.addVideo(videoUrl, 1920, 1080, {
        timeline: { duration }
      });
      engine.block.moveToBackgroundTrack(clip);

      const text = engine.block.create('text');
      engine.block.replaceText(text, title);
      engine.block.setTextFontSize(text, 120);
      engine.block.setWidthMode(text, 'Auto');
      engine.block.setHeightMode(text, 'Auto');
      engine.block.setPositionX(text, 160);
      engine.block.setPositionY(text, 120);
      engine.block.setDuration(text, duration);
      engine.block.appendChild(engine.scene.getCurrentPage()!, text);

      return engine.scene.saveToString();
    };

    const intro = await buildScene(WAVE_URL, 3, 'Intro');
    const outro = await buildScene(WAVE_URL, 3, 'Outro');
    const titleCard = await buildScene(TITLE_URL, 2, 'Chapter 2');

    // The main scene stays loaded, and the other scenes merge into it.
    await buildScene(MAIN_URL, 8, 'Main');
    const page = engine.scene.getCurrentPage()!;

    // Time 0 puts the intro first. The main clip moves 3 seconds later.
    const introBlocks = await engine.scene.mergeSceneFromString(intro, {
      time: 0
    });

    // Without options, the outro goes after the end.
    await engine.scene.mergeSceneFromString(outro);

    // At 7 seconds, the main clip splits and the title card plays between its parts.
    const titleBlocks = await engine.scene.mergeSceneFromString(titleCard, {
      time: 7
    });

    // eslint-disable-next-line no-console
    console.log('Intro blocks:', introBlocks, 'Title blocks:', titleBlocks);
    // 3 s intro + 8 s main + 2 s title card + 3 s outro
    // eslint-disable-next-line no-console
    console.log('Page duration:', engine.block.getDuration(page));

    // A time after the end of the page fails, and the scene stays unchanged.
    try {
      await engine.scene.mergeSceneFromString(outro, { time: 1000 });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.log('Merge failed:', (error as Error).message);
    }

    engine.block.setPlaybackTime(page, 1);
  }
}

const WAVE_URL =
  'https://cdn.img.ly/assets/demo/v3/ly.img.video/videos/pexels-drone-footage-of-a-surfer-barrelling-a-wave-12715991.mp4';
const MAIN_URL =
  'https://cdn.img.ly/assets/demo/v3/ly.img.video/videos/pexels-tony-schnagl-5528015.mp4';
const TITLE_URL =
  'https://cdn.img.ly/assets/demo/v3/ly.img.video/videos/pexels-taryn-elliott-8713114.mp4';

export default Example;
