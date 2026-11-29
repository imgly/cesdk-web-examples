import type { CustomShaderProgramDefinition } from '@cesdk/cesdk-js';
import ripple from './shaders/showcase-ripple.glsl?raw';
import rain from './shaders/showcase-rain.glsl?raw';
import heat from './shaders/showcase-heat.glsl?raw';
import hologram from './shaders/showcase-hologram.glsl?raw';
import lens from './shaders/showcase-lens.glsl?raw';
import pixel_melt from './shaders/showcase-pixel-melt.glsl?raw';
import ascii from './shaders/showcase-ascii.glsl?raw';
import halftone from './shaders/showcase-halftone.glsl?raw';
import crt from './shaders/showcase-crt.glsl?raw';

export type ShowcaseInput = 'effect-input' | 'backdrop';
export type RainStyle = { scale: number; refraction: number; speed: number };
export const RAIN_STYLE: Readonly<RainStyle> = {
  scale: 1,
  refraction: 1,
  speed: 1
};
export const ASCII_SCALE = 1;

function rainConstants(style: RainStyle): string {
  for (const [name, minimum, maximum] of [
    ['scale', 0.5, 2.5],
    ['refraction', 0, 2],
    ['speed', 0, 2]
  ] as const) {
    if (
      !Number.isFinite(style[name]) ||
      style[name] < minimum ||
      style[name] > maximum
    ) {
      throw new RangeError(
        `Rain ${name} must be between ${minimum} and ${maximum}.`
      );
    }
  }
  return `const float RAIN_SCALE = ${style.scale.toFixed(4)};
const float RAIN_REFRACTION = ${style.refraction.toFixed(4)};
const float RAIN_SPEED = ${style.speed.toFixed(4)};`;
}

function asciiConstants(scale: number): string {
  if (!Number.isFinite(scale) || scale < 0.5 || scale > 8) {
    throw new RangeError('ASCII scale must be between 0.5 and 8.');
  }
  return `const float ASCII_SCALE = ${scale.toFixed(4)};`;
}

export const SHOWCASE_EFFECTS = {
  ripple: {
    label: 'Ripple / Shockwave',
    input: 'backdrop',
    source: ripple,
    description:
      'Expanding radial refraction. Play or seek the timeline to move the ring.'
  },
  rain: {
    label: 'Rain on Glass',
    input: 'backdrop',
    source: rain,
    description:
      'Rounded droplets and fine trails on a night-time window. Adjust their size, refraction and fall speed below.'
  },
  heat: {
    label: 'Heat Haze',
    input: 'backdrop',
    source: heat,
    description: 'Smooth noise displaces the background like rising hot air.'
  },
  hologram: {
    label: 'Holographic Scanner',
    input: 'backdrop',
    source: hologram,
    description:
      'Cyan scan lines, a moving scanner and deterministic glitch bands.'
  },
  lens: {
    label: 'Magnifying Lens',
    input: 'backdrop',
    source: lens,
    description:
      'A radial lens magnifies content behind it. Drag and resize the block.'
  },
  'pixel-melt': {
    label: 'Pixel Sorting / Melt',
    input: 'backdrop',
    source: pixel_melt,
    description:
      'A luminance-gated column smear: a cheap pseudo-sort, not a full image sort.'
  },
  ascii: {
    label: 'ASCII / Terminal Vision',
    input: 'backdrop',
    source: ascii,
    description:
      'Image luminance selects original procedural dot, colon, plus and hash glyphs.'
  },
  halftone: {
    label: 'CMYK Halftone',
    input: 'effect-input',
    source: halftone,
    description:
      'Analytic cyan, magenta, yellow and black print dots; no pattern texture.'
  },
  crt: {
    label: 'CRT / Retro Display',
    input: 'effect-input',
    source: crt,
    description: 'Tube curvature, scan lines, RGB phosphors and a vignette.'
  }
} as const;
export type ShowcaseEffect = keyof typeof SHOWCASE_EFFECTS;
export function isShowcaseEffect(value: string): value is ShowcaseEffect {
  return Object.prototype.hasOwnProperty.call(SHOWCASE_EFFECTS, value);
}

// Coordinates stay in owner space so moving, resizing and group capture keep the effect attached.
// Effect input spans iOutputDomain; Backdrop spans the independently padded iBackdropDomain.
const COMMON_SOURCE = `
vec2 showcaseOwnerUV(vec2 fragCoord) {
  return iOutputDomain.xy + (fragCoord / iResolution.xy) * iOutputDomain.zw;
}
vec2 showcaseChannelUV(vec2 ownerUV) {
#if SHOWCASE_BACKDROP
  return (ownerUV - iBackdropDomain.xy) / iBackdropDomain.zw;
#else
  return (ownerUV - iOutputDomain.xy) / iOutputDomain.zw;
#endif
}
vec4 showcaseSample(vec2 ownerUV) {
  return texture(iChannel0, showcaseChannelUV(ownerUV));
}
// Runtime channels have only level zero. Approximate the focus footprint explicitly,
// rather than requesting nonexistent mip levels with textureLod.
vec4 showcaseSampleFocus(vec2 ownerUV, float focus) {
  vec2 uv = showcaseChannelUV(ownerUV);
  vec2 stepUV = vec2(max(exp2(clamp(focus, 0.0, 5.0)) - 1.0, 0.0) * 0.5) /
                max(iChannelResolution[0].xy, vec2(1.0));
  vec4 color = texture(iChannel0, uv) * 4.0;
  color += (texture(iChannel0, uv + vec2(stepUV.x, 0.0)) +
            texture(iChannel0, uv - vec2(stepUV.x, 0.0)) +
            texture(iChannel0, uv + vec2(0.0, stepUV.y)) +
            texture(iChannel0, uv - vec2(0.0, stepUV.y))) * 2.0;
  color += texture(iChannel0, uv + stepUV) + texture(iChannel0, uv - stepUV) +
           texture(iChannel0, uv + vec2(stepUV.x, -stepUV.y)) +
           texture(iChannel0, uv + vec2(-stepUV.x, stepUV.y));
  return color / 16.0;
}
vec3 showcaseStraight(vec4 color) {
  return color.a > 0.00001 ? color.rgb / color.a : vec3(0.0);
}
vec4 showcasePremultiply(vec3 rgb, float alpha) {
  return vec4(clamp(rgb, 0.0, 1.0) * alpha, alpha);
}
float showcaseHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float showcaseNoise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(showcaseHash(cell), showcaseHash(cell + vec2(1.0, 0.0)), f.x),
             mix(showcaseHash(cell + vec2(0.0, 1.0)), showcaseHash(cell + vec2(1.0)), f.x), f.y);
}`;

export function showcaseEffectDefinition(
  kind: ShowcaseEffect,
  input: ShowcaseInput = SHOWCASE_EFFECTS[kind].input,
  rainStyle: RainStyle = RAIN_STYLE,
  asciiScale: number = ASCII_SCALE
): CustomShaderProgramDefinition {
  return {
    commonSource: `#define SHOWCASE_BACKDROP ${
      input === 'backdrop' ? 1 : 0
    }\n${COMMON_SOURCE}\n${
      kind === 'rain'
        ? rainConstants(rainStyle)
        : kind === 'ascii'
          ? asciiConstants(asciiScale)
          : ''
    }`,
    passes: [
      {
        name: 'Image',
        source: SHOWCASE_EFFECTS[kind].source,
        format: 'rgba16f',
        channels: [{ source: input, filter: 'linear', wrap: 'clamp' }]
      }
    ]
  };
}
