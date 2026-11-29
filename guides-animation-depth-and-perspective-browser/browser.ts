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
 * CE.SDK Plugin: Depth and Perspective Guide
 *
 * Demonstrates how to show depth through the page camera:
 * - Placing blocks at a depth, and the perspective of the camera
 * - A push-in on camera/z and a pan that shows parallax
 * - A tilted card in perspective, a rack focus, and sorting by depth
 * - The camera view and a video export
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
    engine.block.setDuration(page, 8);

    // An image block of the given size and position that lasts as long as
    // the page
    const addImage = (
      uri: string,
      x: number,
      y: number,
      width: number,
      height: number
    ) => {
      const block = engine.block.create('graphic');
      engine.block.setShape(block, engine.block.createShape('rect'));
      const fill = engine.block.createFill('image');
      engine.block.setString(fill, 'fill/image/imageFileURI', uri);
      engine.block.setFill(block, fill);
      engine.block.setPositionX(block, x);
      engine.block.setPositionY(block, y);
      engine.block.setWidth(block, width);
      engine.block.setHeight(block, height);
      engine.block.setContentFillMode(block, 'Cover');
      engine.block.setDuration(block, 8);
      return block;
    };

    // The title is added first, so without sorting the other layers would
    // cover it.
    const title = engine.block.create('text');
    engine.block.replaceText(title, 'Depth and Perspective');
    engine.block.setTextFontSize(title, 80);
    engine.block.setPositionX(title, 760);
    engine.block.setPositionY(title, 560);
    engine.block.setWidth(title, 700);
    engine.block.setHeightMode(title, 'Auto');
    engine.block.setDuration(title, 8);
    engine.block.appendChild(page, title);

    // The background is far away, so it shrinks. It is 2.2 times the page
    // size, so it still covers the page.
    const background = addImage(
      'https://img.ly/static/ubq_samples/sample_1.jpg',
      -1152,
      -648,
      4224,
      2376
    );
    engine.block.appendChild(page, background);

    const card = addImage(
      'https://img.ly/static/ubq_samples/sample_2.jpg',
      510,
      190,
      900,
      600
    );
    engine.block.appendChild(page, card);

    // Positive depth is farther from the camera, negative depth nearer.
    engine.block.setFloat(background, 'transform/z', 600);
    engine.block.setFloat(card, 'transform/z', 200);
    engine.block.setFloat(title, 'transform/z', -150);

    // A block at depth z scales by perspective / (perspective + z - camera/z)
    // about the page centre: the background by 1000 / 1600, the title by
    // 1000 / 850.
    engine.block.setFloat(page, 'camera/perspective', 1000);

    // Draw the page's children from the farthest to the nearest
    engine.block.setBool(page, 'camera/sortByDepth', true);

    // The camera moves 300 units towards the page in the first 4 seconds.
    // The near title grows faster than the far background.
    engine.block.setKeyframes(page, 'camera/z', [
      { time: 0, value: { type: 'Float', value: 0 } },
      { time: 0.5, value: { type: 'Float', value: 300 } }
    ]);

    // In the last 4 seconds the camera pans 300 units to the right. Deeper
    // layers move less, which gives parallax.
    engine.block.setKeyframes(page, 'camera/offset/x', [
      { time: 0.5, value: { type: 'Float', value: 0 } },
      { time: 1, value: { type: 'Float', value: 300 } }
    ]);

    // The tilt turns about the anchor, so the card swings about its centre.
    // Angles are in radians, the default angle unit of the scene.
    engine.block.setFloat(card, 'transform/anchor/x', 450);
    engine.block.setFloat(card, 'transform/anchor/y', 300);
    engine.block.setKeyframes(card, 'transform/rotation/y', [
      { time: 0, value: { type: 'Float', value: -0.5 } },
      { time: 1, value: { type: 'Float', value: 0.5 } }
    ]);

    // The aperture is the diameter of the lens. The focus moves from the
    // title to the card and then to the background.
    engine.block.setFloat(page, 'camera/aperture', 40);
    engine.block.setKeyframes(page, 'camera/focusZ', [
      { time: 0, value: { type: 'Float', value: -150 } },
      { time: 0.5, value: { type: 'Float', value: 200 } },
      { time: 1, value: { type: 'Float', value: 600 } }
    ]);

    // The canvas draws depth, tilt and depth of field. The camera view also
    // applies camera/z and the camera moves, as the export does.
    engine.editor.setSettingBool('page/showCameraView', true);

    const logErrorCode = (change: () => void) => {
      try {
        change();
      } catch (error) {
        if (isEngineError(error)) {
          console.log(error.code);
        }
      }
    };
    // 'BLOCK.PAGE_CAMERA_VALUE_INVALID': the perspective is at least 1
    logErrorCode(() => engine.block.setFloat(page, 'camera/perspective', 0));
    // 'BLOCK.TYPE_CANNOT_HAVE_DEPTH': pages and groups have no depth
    logErrorCode(() => engine.block.setFloat(page, 'transform/z', 100));
    // 'BLOCK.TRANSFORM_LOCKED_DEPTH': a locked transform keeps its depth
    engine.block.setTransformLocked(card, true);
    logErrorCode(() => engine.block.setFloat(card, 'transform/z', 0));
    engine.block.setTransformLocked(card, false);

    // An export always draws the page through its camera, with depth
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

    // Show the scene halfway through the push-in
    engine.block.setPlaybackTime(page, 2);
  }
}

export default Example;
