import type {
  EditorPlugin,
  EditorPluginContext,
  Keyframe
} from '@cesdk/cesdk-js';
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
 * CE.SDK Plugin: Keyframes Guide
 *
 * Demonstrates how to animate block properties with keyframes:
 * - Checking which properties accept keyframes
 * - Number, color and discrete keyframe values
 * - Preset, bezier and hold easing
 * - Absolute and relative tracks
 * - Motion paths and scale
 * - Anchor, skew, auto-orient and transform parents
 * - Reading tracks back and removing them
 * - Keyframes that follow the video, and a crop that pans with a subject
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
    const page = engine.block.findByType('page')[0]!;

    // A 5 second rectangle with a color fill and a rect shape
    const block = engine.block.create('graphic');
    engine.block.setShape(block, engine.block.createShape('rect'));
    engine.block.setFill(block, engine.block.createFill('color'));
    engine.block.setWidth(block, 600);
    engine.block.setHeight(block, 400);
    engine.block.setPositionX(block, 360);
    engine.block.setPositionY(block, 340);
    engine.block.appendChild(page, block);
    engine.block.setDuration(block, 5);

    // The fill and the shape own their properties and their keyframes
    const fill = engine.block.getFill(block)!;
    const shape = engine.block.getShape(block)!;

    console.log(engine.block.isPropertyAnimatable(block, 'opacity')); // true
    console.log(engine.block.isPropertyAnimatable(fill, 'fill/color/value')); // true
    console.log(engine.block.isPropertyAnimatable(block, 'visible')); // false

    // Fade in during the first 40% of the block's duration (2 seconds)
    engine.block.setKeyframes(block, 'opacity', [
      {
        time: 0,
        value: { type: 'Float', value: 0 },
        easing: { type: 'Preset', preset: 'EaseOut' }
      },
      { time: 0.4, value: { type: 'Float', value: 1 } }
    ]);

    // Orange, then a hold on purple, then a fade to teal
    engine.block.setKeyframes(fill, 'fill/color/value', [
      {
        time: 0,
        value: { type: 'Color', value: { r: 1, g: 0.5, b: 0, a: 1 } }
      },
      {
        time: 0.5,
        value: { type: 'Color', value: { r: 0.5, g: 0.2, b: 0.9, a: 1 } },
        easing: { type: 'Hold' }
      },
      {
        time: 0.75,
        value: { type: 'Color', value: { r: 0.4, g: 0.8, b: 0.8, a: 1 } }
      },
      {
        time: 1,
        value: { type: 'Color', value: { r: 0, g: 0.6, b: 0.6, a: 1 } }
      }
    ]);

    // Grow every corner radius with a CSS-style cubic bezier
    const corners = ['TL', 'TR', 'BL', 'BR'];
    for (const corner of corners) {
      engine.block.setKeyframes(shape, `shape/rect/cornerRadius${corner}`, [
        {
          time: 0,
          value: { type: 'Float', value: 0 },
          easing: {
            type: 'Bezier',
            out: { x: 0.7, y: 0 },
            in: { x: 0.3, y: 1 }
          }
        },
        { time: 1, value: { type: 'Float', value: 200 } }
      ]);
    }

    // Slide 600 units to the right of the block's static x position
    engine.block.setKeyframes(
      block,
      'position/x',
      [
        { time: 0, value: { type: 'Float', value: 0 } },
        { time: 1, value: { type: 'Float', value: 600 } }
      ],
      'Relative'
    );

    // Switch the stroke on halfway; discrete values never interpolate
    engine.block.setStrokeWidth(block, 12);
    engine.block.setStrokeColor(block, { r: 0, g: 0, b: 0, a: 1 });
    engine.block.setKeyframes(block, 'stroke/enabled', [
      { time: 0, value: { type: 'Discrete', value: false } },
      { time: 0.5, value: { type: 'Discrete', value: true } }
    ]);

    // A dot follows a curved path. Vec2 keyframes animate `position/x` and
    // `position/y` together, and the tangents bend the path upward.
    const dot = engine.block.create('graphic');
    engine.block.setShape(dot, engine.block.createShape('ellipse'));
    const dotFill = engine.block.createFill('color');
    engine.block.setColor(dotFill, 'fill/color/value', {
      r: 0.9,
      g: 0.2,
      b: 0.4,
      a: 1
    });
    engine.block.setFill(dot, dotFill);
    engine.block.setWidth(dot, 120);
    engine.block.setHeight(dot, 120);
    engine.block.appendChild(page, dot);
    engine.block.setDuration(dot, 5);
    // The static position is the start of the path.
    engine.block.setVec2(dot, 'position', { x: 200, y: 900 });

    engine.block.setKeyframes(dot, 'position', [
      {
        time: 0,
        value: { type: 'Vec2', value: { x: 200, y: 900 } },
        spatialOut: { x: 300, y: -600 },
        spatialIn: { x: -300, y: -600 }
      },
      { time: 1, value: { type: 'Vec2', value: { x: 1600, y: 900 } } }
    ]);

    // Pulse the dot to 1.5 times its size and back. Its frame does not change.
    for (const axis of ['x', 'y']) {
      engine.block.setKeyframes(dot, `transform/scale/${axis}`, [
        { time: 0, value: { type: 'Float', value: 1 } },
        { time: 0.5, value: { type: 'Float', value: 1.5 } },
        { time: 1, value: { type: 'Float', value: 1 } }
      ]);
    }

    // A bar that leans by 20 degrees and turns half a turn about its center.
    // The anchor is in design units from the top-left corner of the frame.
    const bar = engine.block.create('graphic');
    engine.block.setShape(bar, engine.block.createShape('rect'));
    engine.block.setFill(bar, engine.block.createFill('color'));
    engine.block.setWidth(bar, 320);
    engine.block.setHeight(bar, 80);
    engine.block.setPositionX(bar, 120);
    engine.block.setPositionY(bar, 120);
    engine.block.appendChild(page, bar);
    engine.block.setDuration(bar, 5);
    engine.block.setFloat(bar, 'transform/anchor/x', 160);
    engine.block.setFloat(bar, 'transform/anchor/y', 40);
    engine.block.setFloat(bar, 'transform/skew', Math.PI / 9);
    engine.block.setKeyframes(bar, 'rotation', [
      { time: 0, value: { type: 'Float', value: 0 } },
      { time: 1, value: { type: 'Float', value: Math.PI } }
    ]);

    // The bar has an anchor, so its rotation track turns it about the anchor.
    // A graphic or text without an anchor turns about its frame center.
    console.log(engine.block.hasTransformAnchor(bar)); // true

    // A bar on a wavy path turns to follow the direction of its motion
    const arrow = engine.block.create('graphic');
    engine.block.setShape(arrow, engine.block.createShape('rect'));
    const arrowFill = engine.block.createFill('color');
    engine.block.setColor(arrowFill, 'fill/color/value', {
      r: 0.1,
      g: 0.6,
      b: 0.3,
      a: 1
    });
    engine.block.setFill(arrow, arrowFill);
    engine.block.setWidth(arrow, 160);
    engine.block.setHeight(arrow, 40);
    engine.block.appendChild(page, arrow);
    engine.block.setDuration(arrow, 5);
    engine.block.setFloat(arrow, 'transform/anchor/x', 80);
    engine.block.setFloat(arrow, 'transform/anchor/y', 20);
    engine.block.setVec2(arrow, 'position', { x: 700, y: 140 });
    engine.block.setKeyframes(arrow, 'position', [
      {
        time: 0,
        value: { type: 'Vec2', value: { x: 700, y: 140 } },
        spatialOut: { x: 300, y: 150 },
        spatialIn: { x: -300, y: -150 }
      },
      { time: 1, value: { type: 'Vec2', value: { x: 1600, y: 140 } } }
    ]);
    engine.block.setBool(arrow, 'transform/autoOrient', true);

    // A square rides in front of the arrow. Its position is read in the
    // arrow's local space, so it moves and turns with the arrow.
    const rider = engine.block.create('graphic');
    engine.block.setShape(rider, engine.block.createShape('rect'));
    const riderFill = engine.block.createFill('color');
    engine.block.setColor(riderFill, 'fill/color/value', {
      r: 0.95,
      g: 0.7,
      b: 0.1,
      a: 1
    });
    engine.block.setFill(rider, riderFill);
    engine.block.setWidth(rider, 40);
    engine.block.setHeight(rider, 40);
    engine.block.setPositionX(rider, 170);
    engine.block.setPositionY(rider, 0);
    engine.block.appendChild(page, rider);
    engine.block.setTransformParent(rider, arrow);
    console.log(engine.block.getTransformParent(rider) === arrow); // true

    try {
      // The arrow cannot follow a block that follows the arrow
      engine.block.setTransformParent(arrow, rider);
    } catch (error) {
      if (isEngineError(error)) {
        console.log(error.code); // 'BLOCK.TRANSFORM_PARENT_CYCLE'
      }
    }

    console.log(engine.block.getAnimatedProperties(block));
    // ['opacity', 'position/x', 'stroke/enabled']

    const opacityKeyframes = engine.block.getKeyframes(block, 'opacity');
    console.log(opacityKeyframes[1].easing);
    // { type: 'Preset', preset: 'Linear' }, the default

    console.log(engine.block.getKeyframeMode(block, 'position/x')); // 'Relative'

    // At 50% of the duration, after the fade-in ends at 40%
    console.log(engine.block.getAnimatedValue(block, 'opacity', 0.5));
    // { type: 'Float', value: 1 }

    // Changes the static value only. The absolute opacity track still replaces it.
    engine.block.setOpacity(block, 0.5);
    console.log(engine.block.getKeyframes(block, 'opacity').length); // 2

    // The bottom corners return to their static radius of 0
    engine.block.removeKeyframes(shape, 'shape/rect/cornerRadiusBL');
    engine.block.removeKeyframes(shape, 'shape/rect/cornerRadiusBR');
    console.log(engine.block.getAnimatedProperties(shape));
    // ['shape/rect/cornerRadiusTL', 'shape/rect/cornerRadiusTR']

    try {
      engine.block.setKeyframes(block, 'visible', [
        { time: 0, value: { type: 'Discrete', value: true } }
      ]);
    } catch (error) {
      if (isEngineError(error)) {
        console.log(error.code); // 'BLOCK.KEYFRAMES_PROPERTY_NOT_ANIMATABLE'
      }
    }

    // A 9:16 clip that shows a 16:9 video
    const clip = engine.block.create('graphic');
    engine.block.setShape(clip, engine.block.createShape('rect'));
    const videoFill = engine.block.createFill('video');
    engine.block.setString(
      videoFill,
      'fill/video/fileURI',
      'https://img.ly/static/ubq_video_samples/bbb.mp4'
    );
    engine.block.setFill(clip, videoFill);
    engine.block.setWidth(clip, 270);
    engine.block.setHeight(clip, 480);
    engine.block.setPositionX(clip, 1620);
    engine.block.setPositionY(clip, 300);
    engine.block.appendChild(page, clip);
    engine.block.setDuration(clip, 5);

    // The keyframes can follow the video only once it is loaded
    await engine.block.forceLoadAVResource(videoFill);
    // Crop keeps the crop that Cover gave the video, so keyframes can move it
    engine.block.setContentFillMode(clip, 'Crop');

    // The clock switches only on a block with keyframes, so start the crop
    // track with one keyframe that holds the current crop
    engine.block.setKeyframes(clip, 'crop/translationX', [
      {
        time: 0,
        value: { type: 'Float', value: engine.block.getCropTranslationX(clip) }
      }
    ]);
    engine.block.setKeyframeTimeBase(clip, 'Media');
    console.log(engine.block.getKeyframeTimeBase(clip)); // 'Media'

    // The keyframe time that the clip shows halfway through its playback
    const keyframeTime = engine.block.getKeyframeTimeAt(clip, 0.5);
    const videoDuration = engine.block.getAVResourceTotalDuration(videoFill);
    console.log(keyframeTime * videoDuration); // About 2.5, a second of the video

    // The playback time, from 0 to 1, that shows this keyframe time
    console.log(engine.block.getTimeOfKeyframe(clip, keyframeTime)); // 0.5

    // Cover fits the video to the frame's height, so crop/scaleY is 1 and
    // crop/scaleX is about 3.16: the video is 3.16 frames wide
    const scaleX = engine.block.getCropScaleX(clip);

    // The crop translation that puts `focus`, from 0 to 1 across the video,
    // in the center of the frame. The clamp keeps the frame covered.
    const centerOn = (focus: number, scale: number): number =>
      Math.min(0, Math.max(1 - scale, 0.5 - focus * scale));

    // Tracking data: one focus point per video frame at 30 fps. Here, a
    // subject crosses the video from left to right in its first 5 seconds.
    const tracking = Array.from({ length: 151 }, (_, frame) => ({
      second: frame / 30,
      x: 0.1 + (0.8 * frame) / 150
    }));

    // Keep every 10th point, which gives 3 keyframes per second
    const panKeyframes = tracking
      .filter((_, frame) => frame % 10 === 0)
      .map(({ second, x }): Keyframe => ({
        time: second / videoDuration,
        value: { type: 'Float', value: centerOn(x, scaleX) }
      }));
    engine.block.setKeyframes(clip, 'crop/translationX', panKeyframes);
    console.log(engine.block.getKeyframes(clip, 'crop/translationX').length); // 16

    // Show a frame in the middle of the animation
    engine.block.setPlaybackTime(page, 2.5);
  }
}

export default Example;
