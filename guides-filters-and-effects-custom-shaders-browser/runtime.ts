import type {
  CreativeEngine,
  CustomShaderChannelDefinition,
  CustomShaderPassDefinition,
  CustomShaderProgramDefinition
} from '@cesdk/cesdk-js';

import blurX from './shaders/blur-x.glsl?raw';
import blurY from './shaders/blur-y.glsl?raw';
import fluidAdvectDye from './shaders/fluid-advect-dye.glsl?raw';
import fluidAdvectVelocity from './shaders/fluid-advect-velocity.glsl?raw';
import fluidCurl from './shaders/fluid-curl.glsl?raw';
import fluidDisplay from './shaders/fluid-display.glsl?raw';
import fluidDivergence from './shaders/fluid-divergence.glsl?raw';
import fluidGradient from './shaders/fluid-gradient.glsl?raw';
import fluidJacobi from './shaders/fluid-jacobi.glsl?raw';
import fluidPressureDecay from './shaders/fluid-pressure-decay.glsl?raw';
import fluidSplatDye from './shaders/fluid-splat-dye.glsl?raw';
import fluidSplatVelocity from './shaders/fluid-splat-velocity.glsl?raw';
import fluidVorticity from './shaders/fluid-vorticity.glsl?raw';
import grayScottDisplay from './shaders/gray-scott-display.glsl?raw';
import grayScott from './shaders/gray-scott.glsl?raw';

export type Showcase = 'blur' | 'gray-scott' | 'fluid';
type Channels = CustomShaderPassDefinition['channels'];
const pass = (
  name: string,
  source: string,
  channels: Channels
): CustomShaderPassDefinition => ({
  name,
  source,
  channels,
  format: 'rgba16f'
});
const current = (
  name: string,
  filter: 'nearest' | 'linear' = 'linear'
): CustomShaderChannelDefinition => ({
  source: 'currentPass',
  name,
  filter,
  wrap: 'clamp'
});
const previous = (name: string): CustomShaderChannelDefinition => ({
  source: 'previousPass',
  name,
  filter: 'linear',
  wrap: 'clamp'
});
export function definition(kind: Showcase): CustomShaderProgramDefinition {
  if (kind === 'blur')
    return {
      passes: [
        pass('blurX', blurX, [
          { source: 'effect-input', filter: 'linear', wrap: 'clamp' }
        ]),
        pass('Image', blurY, [current('blurX')])
      ]
    };
  if (kind === 'gray-scott') {
    const passes: CustomShaderPassDefinition[] = [];
    for (let i = 0; i < 10; i++)
      passes.push(
        pass(`sim${i}`, grayScott, [
          i === 0 ? previous('sim9') : current(`sim${i - 1}`)
        ])
      );
    passes.push(pass('Image', grayScottDisplay, [current('sim9')]));
    return { passes };
  }
  const passes: CustomShaderPassDefinition[] = [
    pass('splatVelocity', fluidSplatVelocity, [previous('advectVelocity')]),
    pass('splatDye', fluidSplatDye, [previous('advectDye')]),
    pass('curl', fluidCurl, [current('splatVelocity')]),
    pass('vorticity', fluidVorticity, [
      current('splatVelocity'),
      current('curl')
    ]),
    pass('divergence', fluidDivergence, [current('vorticity')]),
    pass('pressureDecay', fluidPressureDecay, [previous('pressure19')])
  ];
  for (let i = 0; i < 20; i++)
    passes.push(
      pass(`pressure${i}`, fluidJacobi, [
        current(i === 0 ? 'pressureDecay' : `pressure${i - 1}`, 'nearest'),
        current('divergence', 'nearest')
      ])
    );
  passes.push(
    pass('subtractGradient', fluidGradient, [
      current('pressure19', 'nearest'),
      current('vorticity')
    ]),
    pass('advectVelocity', fluidAdvectVelocity, [current('subtractGradient')]),
    pass('advectDye', fluidAdvectDye, [
      current('advectVelocity'),
      current('splatDye')
    ]),
    pass('Image', fluidDisplay, [current('advectDye')])
  );
  return { passes };
}
export function attach(
  engine: CreativeEngine,
  graphic: number,
  kind: Showcase
): number {
  const id = `showcase/${kind}`;
  engine.block.registerCustomShaderProgram(id, definition(kind));
  const effect = engine.block.createEffect('custom_shader');
  engine.block.setCustomShaderProgram(effect, id);
  for (const [property, value] of Object.entries({
    simulationWidth: 256,
    simulationHeight: 256,
    simulationRate: 60,
    simulationSeed: 42
  }))
    engine.block.setInt(effect, `effect/custom_shader/${property}`, value);
  engine.block.appendEffect(graphic, effect);
  return effect;
}
export function replace(engine: CreativeEngine, kind: Showcase): void {
  // Compilation and validation complete before publication. Failure leaves the old program usable.
  engine.block.replaceCustomShaderProgram(`showcase/${kind}`, definition(kind));
}
