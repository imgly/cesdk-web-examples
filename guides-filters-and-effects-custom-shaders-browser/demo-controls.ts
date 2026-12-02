import type CreativeEditorSDK from '@cesdk/cesdk-js';
import {
  DemoAssetSources,
  StickerAssetSource,
  TextAssetSource,
  TextComponentAssetSource,
  TypefaceAssetSource,
  VectorShapeAssetSource
} from '@cesdk/cesdk-js/plugins';
import {
  createDemo,
  SCENE_LABELS,
  type DemoKind,
  type DemoScene
} from './demo-scenes';
import clocksThumbnail from './thumbnails/clocks.webp?inline';
import fluidThumbnail from './thumbnails/fluid.webp?inline';
import grayScottThumbnail from './thumbnails/gray-scott.webp?inline';
import groupThumbnail from './thumbnails/group.webp?inline';
import liquidGlassThumbnail from './thumbnails/liquid-glass.webp?inline';
import { PODCAST_HOST_PORTRAIT } from './podcast-scene';
import { SHOWCASE_MOTIFS } from './motifs';
import {
  SHOWCASE_EFFECTS,
  isShowcaseEffect,
  RAIN_STYLE,
  showcaseEffectDefinition,
  type RainStyle
} from './showcase-effects';
import { liquidGlassDefinition, type LiquidGlassStyle } from './liquid-glass';

const THUMBNAILS: Record<DemoKind, string> = {
  ...SHOWCASE_MOTIFS,
  'gray-scott': grayScottThumbnail,
  fluid: fluidThumbnail,
  group: groupThumbnail,
  clocks: clocksThumbnail,
  audio:
    'https://cdn.img.ly/assets/demo/v4/ly.img.audio/thumbnails/elsewhere.jpg',
  podcast: PODCAST_HOST_PORTRAIT,
  'liquid-glass': liquidGlassThumbnail,
  'liquid-glass-ui': liquidGlassThumbnail,
  'scratch-transition': SHOWCASE_MOTIFS.halftone
};
const SCENE_KINDS = Object.keys(SCENE_LABELS) as DemoKind[];
const GALLERY = 'shader-showcase-scenes';

export async function installDemoAssetSources(
  cesdk: CreativeEditorSDK
): Promise<void> {
  for (const plugin of [
    new TypefaceAssetSource(),
    new TextAssetSource(),
    new TextComponentAssetSource(),
    new StickerAssetSource(),
    new VectorShapeAssetSource(),
    new DemoAssetSources({
      baseURL: 'https://cdn.img.ly/assets/demo/v4',
      include: [
        'ly.img.templates.video.*',
        'ly.img.image.*',
        'ly.img.video.*',
        'ly.img.audio.*'
      ]
    })
  ]) {
    await cesdk.addPlugin(plugin);
  }
}

export async function installDemoControls(
  cesdk: CreativeEditorSDK
): Promise<void> {
  const engine = cesdk.engine;
  let demo: DemoScene | undefined = await createDemo(engine, SCENE_KINDS[0]);
  let switching = false;
  let abort: AbortController | undefined;
  let operation: Promise<void> | undefined;
  const runOperation = async (task: () => Promise<void>) => {
    if (operation) {
      throw new Error('Wait for the current shader operation to finish.');
    }
    operation = task();
    try {
      await operation;
    } finally {
      operation = undefined;
    }
  };
  const switchScene = async (
    kind: DemoKind,
    onProgress?: (message: string) => void
  ) => {
    // The new scene replaces the blocks of the old one while it loads, so the panel must not read the old IDs then.
    demo = undefined;
    switching = true;
    try {
      demo = await createDemo(engine, kind, onProgress);
    } finally {
      switching = false;
    }
    if (kind !== 'fluid' && kind !== 'gray-scott') {
      engine.block.setPlaybackTime(demo.page, demo.startTime ?? 0.75);
    }
    engine.block.select(demo.owner);
    await cesdk.actions.run('zoom.toPage', { autoFit: true });
  };
  engine.asset.addLocalSource(GALLERY, undefined, async ({ id }) => {
    const kind = SCENE_KINDS.find((candidate) => candidate === id);
    if (kind) await runOperation(() => switchScene(kind));
    return undefined;
  });
  for (const kind of SCENE_KINDS) {
    engine.asset.addAssetToSource(GALLERY, {
      id: kind,
      label: { en: SCENE_LABELS[kind] },
      meta: { thumbUri: THUMBNAILS[kind] }
    });
  }
  window.addEventListener('pagehide', () => abort?.abort(), { once: true });
  cesdk.i18n.setTranslations({
    en: {
      'panel.shader-demo': 'Runtime shaders',
      'libraries.shader-showcase-scenes.label': 'Shader Gallery'
    }
  });
  cesdk.ui.addAssetLibraryEntry({
    id: GALLERY,
    sourceIds: [GALLERY],
    gridColumns: 2,
    gridBackgroundType: 'cover',
    cardLabelPosition: () => 'below'
  });
  cesdk.ui.registerPanel('shader-demo', ({ builder, state }) => {
    const busy = state('busy', false);
    const status = state(
      'status',
      'Ready. Choose a scene; use the timeline to play.'
    );
    const run = (label: string, task: () => Promise<void>) => {
      if (busy.value) return;
      busy.setValue(true);
      status.setValue(label);
      void runOperation(task)
        .then(() => status.setValue(`${label}: complete`))
        .catch((error: unknown) =>
          status.setValue(
            error instanceof Error ? error.message : String(error)
          )
        )
        .finally(() => busy.setValue(false));
    };
    const updateProgram = (label: string, task: () => void) => {
      if (busy.value || operation) return;
      try {
        task();
        status.setValue(`${label}: complete`);
      } catch (error: unknown) {
        status.setValue(error instanceof Error ? error.message : String(error));
      }
    };
    builder.Section('scenes', {
      title: 'Scenes',
      children: () => {
        for (const kind of SCENE_KINDS)
          builder.Button(`scene-${kind}`, {
            label: SCENE_LABELS[kind],
            isDisabled: busy.value,
            isActive: demo?.kind === kind,
            onClick: () =>
              run('Changing scene', () =>
                switchScene(kind, (message) => status.setValue(message))
              )
          });
      }
    });
    builder.Text('status', { content: status.value });
    builder.Text('settings', {
      content: 'Fixed 60 Hz; simulation size stays fixed.'
    });
    if (demo?.kind === 'gray-scott') {
      builder.Text('reaction-diffusion-description', {
        content:
          'Play the full minute to watch chemical patterns grow and spread.'
      });
    }
    builder.Button('cancel', {
      label: 'Cancel video export',
      isDisabled: !abort,
      onClick: () => abort?.abort()
    });
    if (switching) {
      builder.Text('switching', { content: 'Loading the scene…' });
      return;
    }
    if (
      !demo ||
      !engine.block.isValid(demo.scene) ||
      !engine.block.isValid(demo.page) ||
      !engine.block.isValid(demo.owner) ||
      !engine.block.isValid(demo.effect)
    ) {
      builder.Text('recover', {
        content:
          'The demo scene, object or effect was removed. Choose a scene above to restore the demo.'
      });
      return;
    }
    const current = demo;
    if (isShowcaseEffect(current.kind)) {
      builder.Text('effect-description', {
        content: SHOWCASE_EFFECTS[current.kind].description
      });
    }
    const pageTime = engine.block.getPlaybackTime(current.page);
    builder.Slider('time', {
      inputLabel: 'Page frame (60 Hz)',
      min: 0,
      max: Math.floor(engine.block.getDuration(current.page) * 60),
      step: 1,
      value: Math.floor(pageTime * 60 + 1e-9),
      isDisabled: busy.value,
      setValue: (frame) =>
        engine.block.setPlaybackTime(current.page, frame / 60)
    });
    builder.Text('time-seconds', {
      content: `Page time: ${pageTime.toFixed(3)} seconds`
    });
    if (current.kind === 'scratch-transition') {
      builder.Text('transition-description', {
        content:
          'A custom-shader transition joins the two clips. Its program reads the outgoing and incoming clips and the eased progress in iProgress. Play or scrub through 1.8 to 3 seconds to watch the claw scratches open.'
      });
    } else {
      builder.Checkbox('enabled', {
        inputLabel: 'Shader enabled',
        value: engine.block.isEffectEnabled(current.effect),
        isDisabled: busy.value,
        setValue: (value) =>
          engine.block.setEffectEnabled(current.effect, value)
      });
    }
    builder.Slider('opacity', {
      inputLabel: 'Output opacity',
      min: 0,
      max: 1,
      step: 0.05,
      value: engine.block.getOpacity(current.owner),
      isDisabled: busy.value,
      setValue: (value) => engine.block.setOpacity(current.owner, value)
    });
    if (current.kind === 'rain' && current.rainStyle) {
      const style = current.rainStyle;
      const replaceRain = (next: RainStyle) =>
        updateProgram(
          `Rain: size ${next.scale.toFixed(
            2
          )}, refraction ${next.refraction.toFixed(
            2
          )}, speed ${next.speed.toFixed(2)}`,
          () => {
            engine.block.replaceCustomShaderProgram(
              current.programId,
              showcaseEffectDefinition('rain', 'backdrop', next)
            );
            current.rainStyle = next;
          }
        );
      for (const [property, label, min, max] of [
        ['scale', 'Droplet size / scale', 0.5, 2.5],
        ['refraction', 'Refraction strength', 0, 2],
        ['speed', 'Fall speed', 0, 2]
      ] as const) {
        builder.Slider(`rain-${property}`, {
          inputLabel: label,
          min,
          max,
          step: 0.05,
          value: style[property],
          isDisabled: busy.value,
          setValue: (value) =>
            replaceRain({ ...(current.rainStyle ?? style), [property]: value })
        });
      }
      builder.Button('rain-reset', {
        label: 'Reset rain settings',
        isDisabled: busy.value,
        onClick: () => replaceRain({ ...RAIN_STYLE })
      });
      builder.Text('rain-help', {
        content:
          'Larger droplets also spread farther apart. Refraction at 0 leaves the scene unchanged. Fall speed at 0 freezes the rain; the timeline remains seekable. Controls update this demo program without changing the page clock.'
      });
    }
    if (current.kind === 'ascii') {
      builder.Slider('ascii-scale', {
        inputLabel: 'Character scale',
        min: 0.5,
        max: 8,
        step: 0.25,
        value: current.asciiScale ?? 1,
        isDisabled: busy.value,
        setValue: (scale) =>
          updateProgram(`Character scale: ${scale}`, () => {
            engine.block.replaceCustomShaderProgram(
              current.programId,
              showcaseEffectDefinition('ascii', 'backdrop', RAIN_STYLE, scale)
            );
            current.asciiScale = scale;
          })
      });
    }
    if (current.liquidGlassStyle) {
      const style = current.liquidGlassStyle;
      const replaceLiquidGlass = (next: LiquidGlassStyle) =>
        updateProgram(
          `Liquid Glass: blur ${next.blur}, refraction ${next.refraction}, lighting ${next.lighting}`,
          () => {
            engine.block.replaceCustomShaderProgram(
              current.programId,
              liquidGlassDefinition(next)
            );
            current.liquidGlassStyle = next;
          }
        );
      for (const [property, label, max] of [
        ['blur', 'Lens blur (design units)', 2],
        ['refraction', 'Lens refraction', 1],
        ['lighting', 'Glass lighting', 1]
      ] as const) {
        builder.Slider(`liquid-glass-${property}`, {
          inputLabel: label,
          min: 0,
          max,
          step: 0.05,
          value: style[property],
          isDisabled: busy.value,
          setValue: (value) =>
            replaceLiquidGlass({ ...style, [property]: value })
        });
      }
      builder.Text('liquid-glass-help', {
        content:
          'Drag or resize the glass on the canvas, or animate it with SDK keyframes. The lens follows the block size. Blur, refraction, and lighting update the shader at runtime.'
      });
    }
    if (current.kind === 'clocks')
      builder.Text('clocks', {
        content:
          'Upper blue: iTime, page seconds. Lower orange: iLocalTime, owner seconds. Bars cycle every 8 seconds. Group speed 2; inactive local time is zero.'
      });
    builder.Text('replay-help', {
      content:
        'Replay pauses playback and restores it afterwards. Leave the editor timeline untouched while verification runs.'
    });
    builder.Button('replay', {
      label: 'Verify .75 → .25 → .75 PNG replay',
      isDisabled: busy.value,
      onClick: () =>
        run('Verifying replay', async () => {
          const previousTime = engine.block.getPlaybackTime(current.page);
          const wasPlaying = engine.block.isPlaying(current.page);
          engine.block.setPlaying(current.page, false);
          try {
            const capture = async (time: number) => {
              engine.block.setPlaybackTime(current.page, time);
              const blob = await engine.block.export(current.page, {
                mimeType: 'image/png'
              });
              return new Uint8Array(await blob.arrayBuffer());
            };
            const first = await capture(0.75);
            await capture(0.25);
            const repeated = await capture(0.75);
            if (
              first.length !== repeated.length ||
              first.some((byte, index) => byte !== repeated[index])
            ) {
              throw new Error('Replay PNG bytes differ');
            }
          } finally {
            try {
              engine.block.setPlaybackTime(current.page, previousTime);
            } finally {
              engine.block.setPlaying(current.page, wasPlaying);
            }
          }
        })
    });
    builder.Button('png', {
      label: 'Download PNG',
      isDisabled: busy.value,
      onClick: () =>
        run('Exporting PNG', async () => {
          const blob = await engine.block.export(current.page, {
            mimeType: 'image/png'
          });
          await cesdk.utils.downloadFile(blob, 'image/png');
        })
    });
    builder.Button('mp4', {
      label: 'Download full MP4',
      isDisabled: busy.value,
      onClick: () =>
        run('Exporting MP4', async () => {
          abort = new AbortController();
          try {
            const blob = await engine.block.exportVideo(current.page, {
              mimeType: 'video/mp4',
              framerate: 30,
              videoBitrate: 'Auto',
              timeOffset: 0,
              duration: engine.block.getDuration(current.page),
              coverTimeOffset: 0,
              abortSignal: abort.signal,
              onProgress: (_, encoded, total) =>
                status.setValue(`Exporting ${encoded}/${total} frames`)
            });
            await cesdk.utils.downloadFile(blob, 'video/mp4');
          } finally {
            abort = undefined;
          }
        })
    });
  });
  cesdk.ui.registerComponent('shader-demo-button', ({ builder }) =>
    builder.Button('open', {
      label: 'Runtime shaders',
      isActive: cesdk.panels.getState('shader-demo').status !== 'closed',
      onClick: () => {
        cesdk.panels.close('//ly.img.panel/assetLibrary');
        cesdk.panels.close('shader-editor');
        cesdk.panels.open('shader-demo');
      }
    })
  );
  cesdk.ui.setComponentOrder({ in: 'ly.img.dock' }, [
    {
      id: 'ly.img.assetLibrary.dock',
      key: GALLERY,
      label: 'libraries.shader-showcase-scenes.label',
      icon: '@imgly/Library',
      entries: [GALLERY]
    },
    ...cesdk.ui.getComponentOrder({ in: 'ly.img.dock' }),
    'shader-demo-button'
  ]);
  cesdk.panels.open('shader-demo');
  engine.block.select(demo.owner);
  await cesdk.actions.run('zoom.toPage', { autoFit: true });
}
