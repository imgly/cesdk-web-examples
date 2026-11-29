import type { EditorPlugin, EditorPluginContext } from '@cesdk/cesdk-js';
import { isEngineError } from '@cesdk/cesdk-js';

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
 * CE.SDK Plugin: Page Camera Guide
 *
 * Demonstrates how to move a camera over the content of a page:
 * - Setting the camera offset, zoom and rotation of a page
 * - Animating the camera with keyframes: a push-in and a pan
 * - Showing the canvas through the camera in the editor
 * - Exporting a video that draws the page through its camera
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
      mode: 'Video',
      layout: 'DepthStack',
      page: { width: 1920, height: 1080, unit: 'Pixel' }
    });

    const engine = cesdk.engine;
    const page = engine.block.findByType('page')[0]!;
    engine.block.setDuration(page, 6);

    // An image that fills the page, so the camera has content to show
    const image = engine.block.create('graphic');
    engine.block.setShape(image, engine.block.createShape('rect'));
    const imageFill = engine.block.createFill('image');
    engine.block.setString(
      imageFill,
      'fill/image/imageFileURI',
      'https://img.ly/static/ubq_samples/sample_1.jpg'
    );
    engine.block.setFill(image, imageFill);
    engine.block.setWidth(image, 1920);
    engine.block.setHeight(image, 1080);
    engine.block.setContentFillMode(image, 'Cover');
    engine.block.appendChild(page, image);
    engine.block.setDuration(image, 6);

    // The camera centres on a point 200 units right of the page centre,
    // magnified 1.5 times and turned by 0.1 radians.
    engine.block.setFloat(page, 'camera/offset/x', 200);
    engine.block.setFloat(page, 'camera/offset/y', 0);
    engine.block.setFloat(page, 'camera/zoom', 1.5);
    engine.block.setFloat(page, 'camera/rotation', 0.1);
    console.log(engine.block.getFloat(page, 'camera/zoom')); // 1.5

    // Back to the default camera, which shows the page as it is
    engine.block.setFloat(page, 'camera/offset/x', 0);
    engine.block.setFloat(page, 'camera/zoom', 1);
    engine.block.setFloat(page, 'camera/rotation', 0);

    // Keyframe times run from 0 to 1 over the page duration of 6 seconds,
    // so 0.5 is at 3 seconds. The zoom goes from 1 to 2.
    engine.block.setKeyframes(page, 'camera/zoom', [
      { time: 0, value: { type: 'Float', value: 1 } },
      { time: 0.5, value: { type: 'Float', value: 2 } }
    ]);

    // After the push-in, the camera pans 400 units to the right
    engine.block.setKeyframes(page, 'camera/offset/x', [
      { time: 0.5, value: { type: 'Float', value: 0 } },
      { time: 1, value: { type: 'Float', value: 400 } }
    ]);

    // Draw the canvas through the camera. With false, the canvas shows the
    // content without the camera moves, with a dashed outline of what the camera sees.
    engine.editor.setSettingBool('page/showCameraView', true);

    try {
      engine.block.setFloat(page, 'camera/zoom', 0);
    } catch (error) {
      if (isEngineError(error)) {
        console.log(error.code); // 'BLOCK.PAGE_CAMERA_VALUE_INVALID'
      }
    }

    // An export always draws the page through its camera
    const exportVideo = async () => {
      const video = await engine.block.exportVideo(page, {
        mimeType: 'video/mp4'
      });
      await cesdk.utils.downloadFile(video, 'video/mp4');
    };

    cesdk.ui.setComponentOrder({ in: 'ly.img.navigation.bar' }, [
      'ly.img.undoRedo.navigationBar',
      'ly.img.spacer',
      {
        id: 'ly.img.action.navigationBar',
        onClick: exportVideo,
        key: 'export-video',
        label: 'Export Video',
        icon: '@imgly/Video',
        variant: 'plain',
        color: 'accent'
      }
    ]);

    // Show the camera halfway through the push-in
    engine.block.setPlaybackTime(page, 1.5);
  }
}

export default Example;
