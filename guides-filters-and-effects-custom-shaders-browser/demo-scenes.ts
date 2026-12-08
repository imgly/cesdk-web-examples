import type { CreativeEngine } from '@cesdk/cesdk-js';
import { attach, type Showcase } from './runtime';
import { SHOWCASE_MOTIFS } from './motifs';
import {
  SHOWCASE_EFFECTS,
  isShowcaseEffect,
  showcaseEffectDefinition,
  type ShowcaseEffect,
  RAIN_STYLE,
  type RainStyle
} from './showcase-effects';
import { createAudioDemo } from './audio-scene';
import { createPodcastDemo } from './podcast-scene';
import { createCRTScene } from './crt-scene';
import {
  createLiquidGlassScene,
  LIQUID_GLASS,
  type LiquidGlassStyle
} from './liquid-glass';
import { createLiquidGlassUIScene } from './liquid-glass-ui';
import { createScratchTransitionScene } from './transition-scene';

export type DemoKind =
  | Exclude<Showcase, 'blur'>
  | ShowcaseEffect
  | 'group'
  | 'clocks'
  | 'audio'
  | 'podcast'
  | 'liquid-glass'
  | 'liquid-glass-ui'
  | 'scratch-transition';
export const SCENE_LABELS: Record<DemoKind, string> = {
  ...(Object.fromEntries(
    Object.entries(SHOWCASE_EFFECTS).map(([id, effect]) => [id, effect.label])
  ) as Record<ShowcaseEffect, string>),
  'gray-scott': 'Reaction-Diffusion',
  fluid: 'Fluid Simulation',
  group: 'Group Blur',
  clocks: 'Absolute and Local Time',
  audio: 'Elsewhere / Music Promo',
  podcast: 'Shader Talk / Podcast',
  'liquid-glass': 'Liquid Glass',
  'liquid-glass-ui': 'Liquid Glass Calculator',
  'scratch-transition': 'Scratch Transition'
};

const PAGE_DURATION = 8;
const CLIP_DURATION = PAGE_DURATION;

export type DemoScene = {
  scene: number;
  page: number;
  owner: number;
  effect: number;
  kind: DemoKind;
  programId: string;
  mediaFills?: number[];
  asciiScale?: number;
  liquidGlassStyle?: LiquidGlassStyle;
  rainStyle?: RainStyle;
  /** The page time a scene switch shows first; 0.75 seconds when absent. */
  startTime?: number;
};

function graphic(
  engine: CreativeEngine,
  parent: number,
  x: number,
  y: number,
  width: number,
  height: number,
  red: number,
  green: number,
  blue: number
): number {
  const id = engine.block.create('graphic');
  engine.block.setShape(id, engine.block.createShape('rect'));
  engine.block.setFill(id, engine.block.createFill('color'));
  engine.block.setFillSolidColor(id, red, green, blue, 1);
  engine.block.setWidth(id, width);
  engine.block.setHeight(id, height);
  engine.block.setPositionX(id, x);
  engine.block.setPositionY(id, y);
  engine.block.setDuration(id, engine.block.getDuration(parent));
  engine.block.appendChild(parent, id);
  return id;
}

function createShowcaseScene(engine: CreativeEngine, kind: ShowcaseEffect) {
  const scene = engine.scene.create('Free');
  const page = engine.block.create('page');
  engine.block.appendChild(scene, page);
  engine.block.setWidth(page, 512);
  engine.block.setHeight(page, 320);
  engine.block.setDuration(page, PAGE_DURATION);
  engine.block.setClipped(page, true);
  const motif = SHOWCASE_MOTIFS[kind];
  const setMotif = (block: number) => {
    const fill = engine.block.createFill('image');
    engine.block.setString(fill, 'fill/image/imageFileURI', motif);
    engine.block.setFill(block, fill);
  };
  const background = graphic(engine, page, 0, 0, 512, 320, 1, 1, 1);
  engine.block.setDuration(background, PAGE_DURATION);
  engine.block.setName(
    background,
    `${SHOWCASE_EFFECTS[kind].label} background`
  );
  setMotif(background);
  const owner = graphic(engine, page, 96, 64, 320, 192, 1, 1, 1);
  if (SHOWCASE_EFFECTS[kind].input === 'effect-input') setMotif(owner);
  return { scene, page, owner };
}

export async function createDemo(
  engine: CreativeEngine,
  kind: DemoKind,
  onProgress?: (message: string) => void
): Promise<DemoScene> {
  if (kind === 'audio') {
    onProgress?.('Loading Elsewhere');
    return { ...(await createAudioDemo(engine)), kind };
  }
  if (kind === 'podcast') {
    onProgress?.('Loading the podcast voices');
    return { ...(await createPodcastDemo(engine)), kind };
  }
  if (kind === 'crt') return { ...(await createCRTScene(engine)), kind };
  if (kind === 'scratch-transition')
    return { ...createScratchTransitionScene(engine), kind };
  if (isShowcaseEffect(kind)) {
    const configuration = SHOWCASE_EFFECTS[kind];
    const result = createShowcaseScene(engine, kind);
    const programId = `showcase/${kind}`;
    engine.block.registerCustomShaderProgram(
      programId,
      showcaseEffectDefinition(kind)
    );
    const effect = engine.block.createEffect('custom_shader');
    engine.block.setCustomShaderProgram(effect, programId);
    engine.block.setFloat(effect, 'effect/custom_shader/backdropPadding', 24);
    engine.block.setName(result.owner, configuration.label);
    engine.block.appendEffect(result.owner, effect);
    return {
      ...result,
      effect,
      kind,
      programId,
      rainStyle: kind === 'rain' ? { ...RAIN_STYLE } : undefined,
      asciiScale: kind === 'ascii' ? 1 : undefined
    };
  }
  // Keep the old root alive: create replaces the document and clears its
  // program registry through the engine's normal scene replacement path.
  if (kind === 'liquid-glass' || kind === 'liquid-glass-ui') {
    const result =
      kind === 'liquid-glass'
        ? await createLiquidGlassScene(engine)
        : await createLiquidGlassUIScene(engine);
    return {
      ...result,
      kind,
      liquidGlassStyle: {
        blur: LIQUID_GLASS.blur,
        refraction: LIQUID_GLASS.refraction,
        lighting: LIQUID_GLASS.lighting
      },
      programId: engine.block.getCustomShaderProgramId(result.effect)
    };
  }
  const scene = engine.scene.create('Free');
  const page = engine.block.create('page');
  engine.block.appendChild(scene, page);
  engine.block.setWidth(page, 512);
  engine.block.setHeight(page, 512);
  engine.block.setDuration(page, kind === 'gray-scott' ? 60 : PAGE_DURATION);
  engine.block.setClipped(page, true);
  const first = graphic(engine, page, 0, 0, 512, 512, 0.1, 0.25, 0.7);
  let owner = first;
  if (kind === 'group' || kind === 'clocks') {
    engine.block.setWidth(first, 320);
    engine.block.setHeight(first, 220);
    const second = graphic(engine, page, 160, 160, 320, 220, 1, 0.25, 0.05);
    const speed = 2;
    for (const child of [first, second]) {
      engine.block.setDuration(child, PAGE_DURATION * speed);
    }
    owner = engine.block.group([first, second]);
    engine.block.setBool(owner, 'group/composition', true);
    engine.block.setBool(owner, 'group/effectsEnabled', true);
    engine.block.setTimeOffset(owner, 0);
    engine.block.setDuration(owner, CLIP_DURATION);
    engine.block.setPlaybackSpeed(owner, speed);
    if (kind === 'group') {
      engine.block.setKeyframes(second, 'opacity', [
        { time: 0, value: { type: 'Float', value: 0.65 } },
        { time: 1, value: { type: 'Float', value: 1 } }
      ]);
    } else {
      engine.block.setKeyframes(second, 'position/x', [
        { time: 0, value: { type: 'Float', value: 160 } },
        { time: 1, value: { type: 'Float', value: 96 } }
      ]);
    }
  }
  engine.block.setName(owner, SCENE_LABELS[kind]);
  const effect = attach(
    engine,
    owner,
    kind === 'group' || kind === 'clocks' ? 'blur' : kind
  );
  const programId = engine.block.getCustomShaderProgramId(effect);
  if (kind === 'clocks') {
    // Upper bar: absolute page seconds. Lower bar: owner-local seconds.
    // This shader only visualizes clocks; it implements no clock rules.
    engine.block.replaceCustomShaderProgram(programId, {
      passes: [
        {
          name: 'Image',
          format: 'rgba16f',
          source: `
void mainImage(out vec4 color, in vec2 fragCoord) {
  vec2 uv = fragCoord / iResolution.xy;
  float seconds = uv.y > 0.5 ? iTime : iLocalTime;
  vec3 ink = uv.y > 0.5 ? vec3(0.1, 0.6, 1.0) : vec3(1.0, 0.4, 0.1);
  color = vec4(uv.x < fract(seconds / 8.0) ? ink : vec3(0.06), 1.0);
}`
        }
      ]
    });
  }
  return { scene, page, owner, effect, kind, programId };
}
