import type {
  CreativeEngine,
  CustomShaderProgramDefinition
} from '@cesdk/cesdk-js';
import { createGlassScene } from './glass-scene';
import frostedGlass from './shaders/frosted-glass-y.glsl?raw';

export const FROSTED_GLASS = {
  programId: 'showcase/frosted-glass',
  pageWidth: 512,
  pageHeight: 320,
  width: 320,
  height: 192,
  padding: 24,
  maxPadding: 48,
  blur: 1,
  tint: 0.12,
  refraction: 0,
  maxRefraction: 12,
  x: 96,
  y: 64,
  cornerRadius: 24
} as const;

export type GlassStyle = { blur: number; tint: number; refraction: number };

export function setGlassPaddingAnimation(
  engine: CreativeEngine,
  effect: number,
  enabled: boolean
): void {
  const property = 'effect/custom_shader/backdropPadding';
  if (enabled) {
    engine.block.setKeyframes(effect, property, [
      { time: 0, value: { type: 'Float', value: 0 } },
      { time: 1, value: { type: 'Float', value: FROSTED_GLASS.maxPadding } }
    ]);
  } else {
    engine.block.removeKeyframes(effect, property);
  }
}

// Blur and refraction use design units while Image follows the native output resolution.
export function frostedGlassDefinition(
  style: GlassStyle = FROSTED_GLASS
): CustomShaderProgramDefinition {
  if (
    !Number.isFinite(style.blur) ||
    style.blur < 0 ||
    style.blur > 4 ||
    !Number.isFinite(style.tint) ||
    style.tint < 0 ||
    style.tint > 1
  )
    throw new Error(
      'Glass blur must be between 0 and 4; tint between 0 and 1.'
    );
  if (
    !Number.isFinite(style.refraction) ||
    style.refraction < 0 ||
    style.refraction > FROSTED_GLASS.maxRefraction
  ) {
    throw new Error(
      `Glass refraction must be between 0 and ${FROSTED_GLASS.maxRefraction} design units.`
    );
  }
  return {
    commonSource: [
      `#define GLASS_BLUR_SCALE ${style.blur.toFixed(4)}`,
      `#define GLASS_TINT ${style.tint.toFixed(4)}`,
      `#define GLASS_REFRACTION ${style.refraction.toFixed(4)}`
    ].join('\n'),
    passes: [
      {
        name: 'Image',
        source: frostedGlass,
        format: 'rgba16f',
        channels: [{ source: 'backdrop', filter: 'linear', wrap: 'clamp' }]
      }
    ]
  };
}

export function createFrostedGlassScene(
  engine: CreativeEngine,
  pageDuration = 1,
  clipDuration = pageDuration
): {
  scene: number;
  page: number;
  owner: number;
  effect: number;
} {
  const { scene, page, owner } = createGlassScene(
    engine,
    FROSTED_GLASS,
    pageDuration,
    clipDuration
  );

  // A block mask clips the final opaque effect output, rather than only its input.
  const mask = engine.block.createMask();
  const shape = engine.block.createShape('rect');
  for (const corner of ['TL', 'TR', 'BL', 'BR']) {
    engine.block.setFloat(
      shape,
      `shape/rect/cornerRadius${corner}`,
      FROSTED_GLASS.cornerRadius
    );
  }
  engine.block.setShape(mask, shape);
  engine.block.setEnum(mask, 'mask/mode', 'Add');
  engine.block.appendMask(owner, mask);

  engine.block.registerCustomShaderProgram(
    FROSTED_GLASS.programId,
    frostedGlassDefinition()
  );
  const effect = engine.block.createEffect('custom_shader');
  engine.block.setCustomShaderProgram(effect, FROSTED_GLASS.programId);
  engine.block.setInt(effect, 'effect/custom_shader/simulationRate', 60);
  engine.block.setInt(effect, 'effect/custom_shader/simulationSeed', 42);
  engine.block.setFloat(
    effect,
    'effect/custom_shader/backdropPadding',
    FROSTED_GLASS.padding
  );
  engine.block.appendEffect(owner, effect);
  return { scene, page, owner, effect };
}
