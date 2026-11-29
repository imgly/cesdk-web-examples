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
 * CE.SDK Plugin: Play Video and Audio in Reverse Guide
 *
 * Demonstrates reverse playback in CE.SDK:
 * - Checking which blocks support `playback/reversed`
 * - Reversing a trimmed video clip
 * - Combining reverse with speed and looping
 * - Splitting a reversed clip
 * - Reversing an audio clip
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
      page: { width: 1920, height: 1080, unit: 'Pixel' }
    });

    const engine = cesdk.engine;
    const page = engine.block.findByType('page')[0];

    // The clips play one after another in a track
    const track = engine.block.create('track');
    engine.block.appendChild(page, track);

    const videoUri = 'https://img.ly/static/ubq_video_samples/bbb.mp4';

    // A reversed clip starts at its trim end, so each clip gets a trim and a
    // duration that matches the trim length
    const addTrimmedClip = async (trimOffset: number, trimLength: number) => {
      const block = await engine.block.addVideo(videoUri, 1920, 1080);
      engine.block.appendChild(track, block);
      const fill = engine.block.getFill(block)!;
      await engine.block.forceLoadAVResource(fill);
      engine.block.setTrimOffset(fill, trimOffset);
      engine.block.setTrimLength(fill, trimLength);
      engine.block.setDuration(block, trimLength);
      return { block, fill };
    };

    const firstClip = await addTrimmedClip(2, 5);

    // The property lives on the video fill, not on the graphic block
    const fillSupportsReverse = engine.block
      .findAllProperties(firstClip.fill)
      .includes('playback/reversed');
    const blockSupportsReverse = engine.block
      .findAllProperties(firstClip.block)
      .includes('playback/reversed');
    console.log('Video fill supports reverse:', fillSupportsReverse);
    console.log('Graphic block supports reverse:', blockSupportsReverse);

    // Play the trimmed range from its end to its start
    engine.block.setBool(firstClip.fill, 'playback/reversed', true);
    const isReversed = engine.block.getBool(
      firstClip.fill,
      'playback/reversed'
    );
    console.log('First clip reversed:', isReversed);

    const fastClip = await addTrimmedClip(2, 5);
    engine.block.setBool(fastClip.fill, 'playback/reversed', true);

    // Speed stays positive and shortens the reversed clip as it does a forward one
    engine.block.setPlaybackSpeed(fastClip.fill, 2.0);
    console.log(
      'Reversed clip at 2x, duration:',
      engine.block.getDuration(fastClip.block)
    );

    const loopingClip = await addTrimmedClip(1, 2);
    engine.block.setLooping(loopingClip.fill, true);
    engine.block.setBool(loopingClip.fill, 'playback/reversed', true);

    // Three trim lengths play the reversed range three times
    engine.block.setDuration(loopingClip.block, 6);

    const splitClip = await addTrimmedClip(0, 6);
    engine.block.setBool(splitClip.fill, 'playback/reversed', true);

    const secondHalf = engine.block.split(splitClip.block, 2, {
      selectNewBlock: false
    });
    const secondHalfFill = engine.block.getFill(secondHalf)!;

    // The first half shows the later part of the source, so its offset is larger
    console.log(
      'First half trim offset:',
      engine.block.getTrimOffset(splitClip.fill)
    );
    console.log(
      'Second half trim offset:',
      engine.block.getTrimOffset(secondHalfFill)
    );
    console.log(
      'Second half reversed:',
      engine.block.getBool(secondHalfFill, 'playback/reversed')
    );

    // Fit the clips to the page and the page to the clips
    engine.block.fillParent(track);
    const trackDuration = engine.block
      .getChildren(track)
      .reduce((sum, clip) => sum + engine.block.getDuration(clip), 0);
    engine.block.setDuration(page, trackDuration);

    const audioUri =
      'https://cdn.img.ly/assets/demo/v3/ly.img.audio/audios/dance_harder.m4a';
    const audioBlock = engine.block.create('audio');
    engine.block.appendChild(page, audioBlock);
    engine.block.setString(audioBlock, 'audio/fileURI', audioUri);
    await engine.block.forceLoadAVResource(audioBlock);

    // Trim the audio to the length of the page, then reverse it
    const audioLength = Math.min(
      engine.block.getAVResourceTotalDuration(audioBlock),
      trackDuration
    );
    engine.block.setTrimOffset(audioBlock, 0);
    engine.block.setTrimLength(audioBlock, audioLength);
    engine.block.setDuration(audioBlock, audioLength);
    engine.block.setBool(audioBlock, 'playback/reversed', true);

    // Select the first clip so the timeline shows its speed controls
    engine.block.select(firstClip.block);
    engine.block.setPlaybackTime(page, 0);
  }
}

export default Example;
