import type {
  CreativeEngine,
  CustomShaderProgramDefinition
} from '@cesdk/cesdk-js';
import liquidGlassScene from './liquid-glass.scene?raw';
import liquidGlass from './shaders/liquid-glass.glsl?raw';

export const LIQUID_GLASS = {
  programId: 'showcase/liquid-glass',
  pageWidth: 512,
  pageHeight: 320,
  width: 224,
  height: 224,
  x: 144,
  y: 48,
  referenceHeight: 320,
  padding: 24,
  blur: 0.5,
  refraction: 1,
  lighting: 1
} as const;

export type LiquidGlassStyle = {
  blur: number;
  refraction: number;
  lighting: number;
};

export function liquidGlassDefinition(
  style: LiquidGlassStyle = LIQUID_GLASS
): CustomShaderProgramDefinition {
  if (!Number.isFinite(style.blur) || style.blur < 0 || style.blur > 2) {
    throw new Error('Liquid Glass blur must be between 0 and 2 design units.');
  }
  for (const value of [style.refraction, style.lighting]) {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new Error(
        'Liquid Glass refraction and lighting must be between 0 and 1.'
      );
    }
  }
  return {
    commonSource: [
      `#define GLASS_REFERENCE_HEIGHT ${LIQUID_GLASS.referenceHeight.toFixed(
        1
      )}`,
      `#define GLASS_REFERENCE_SIZE vec2(${LIQUID_GLASS.width.toFixed(
        1
      )}, ${LIQUID_GLASS.height.toFixed(1)})`,
      `#define GLASS_BLUR ${style.blur.toFixed(4)}`,
      `#define GLASS_REFRACTION ${style.refraction.toFixed(4)}`,
      `#define GLASS_LIGHTING ${style.lighting.toFixed(4)}`
    ].join('\n'),
    passes: [
      {
        name: 'Image',
        source: liquidGlass,
        format: 'rgba16f',
        channels: [{ source: 'backdrop', filter: 'linear', wrap: 'clamp' }]
      }
    ]
  };
}

export async function createLiquidGlassScene(engine: CreativeEngine) {
  const scene = await engine.scene.loadFromString(liquidGlassScene);
  const page = engine.scene.getCurrentPage();
  if (page === null) throw new Error('Liquid Glass template has no page.');
  // Resolve the editable lens from the loaded tree: saved block IDs are remapped.
  const pending = [page];
  while (pending.length > 0) {
    const owner = pending.pop()!;
    pending.push(...engine.block.getChildren(owner));
    if (!engine.block.supportsEffects(owner)) continue;
    const effect = engine.block
      .getEffects(owner)
      .find(
        (candidate) =>
          engine.block.getType(candidate) ===
            '//ly.img.ubq/effect/custom_shader' &&
          engine.block.getCustomShaderProgramId(candidate) ===
            LIQUID_GLASS.programId
      );
    if (effect !== undefined) return { scene, page, owner, effect };
  }
  throw new Error('Liquid Glass template has no editable lens.');
}
