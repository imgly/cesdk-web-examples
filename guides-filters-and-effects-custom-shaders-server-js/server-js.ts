import CreativeEngine, {
  type CustomShaderProgramDefinition
} from '@cesdk/node';
import { config } from 'dotenv';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

config();
const engine = await CreativeEngine.init({
  // license: process.env.CESDK_LICENSE, // Optional (trial mode available)
  engine: 'native',
  device: 'gpu'
});

try {
  const output = resolve(process.env.OUTPUT_DIR ?? 'output');
  await mkdir(output, { recursive: true });
  const source = (name: string) =>
    readFile(new URL(`./shaders/${name}.glsl`, import.meta.url), 'utf8');
  const [blurX, blurY, frostedY] = await Promise.all([
    source('blur-x'),
    source('blur-y'),
    source('frosted-glass-y')
  ]);

  const scene = engine.scene.create('Free');
  const page = engine.block.create('page');
  engine.block.appendChild(scene, page);
  engine.block.setWidth(page, 256);
  engine.block.setHeight(page, 128);
  engine.block.setDuration(page, 1);
  engine.block.setClipped(page, true);
  engine.block.setFill(page, engine.block.createFill('color'));
  engine.block.setFillSolidColor(page, 0.05, 0.08, 0.15, 1);

  const rectangle = (x: number, color: [number, number, number]): number => {
    const block = engine.block.create('graphic');
    engine.block.setShape(block, engine.block.createShape('rect'));
    engine.block.setFill(block, engine.block.createFill('color'));
    engine.block.setFillSolidColor(block, ...color, 1);
    engine.block.setWidth(block, 128);
    engine.block.setHeight(block, 128);
    engine.block.setPositionX(block, x);
    engine.block.setDuration(block, 1);
    engine.block.appendChild(page, block);
    return block;
  };

  const blur: CustomShaderProgramDefinition = {
    passes: [
      {
        name: 'blurX',
        source: blurX,
        format: 'rgba16f',
        channels: [{ source: 'effect-input', filter: 'linear', wrap: 'clamp' }]
      },
      {
        name: 'Image',
        source: blurY,
        format: 'rgba16f',
        channels: [{ source: 'currentPass', name: 'blurX', filter: 'linear' }]
      }
    ]
  };
  engine.block.registerCustomShaderProgram('demo/blur', blur);

  const left = rectangle(0, [0.05, 0.3, 0.95]);
  const right = rectangle(128, [1, 0.35, 0.15]);
  const group = engine.block.group([left, right]);
  engine.block.setBool(group, 'group/effectsEnabled', true);
  const effect = engine.block.createEffect('custom_shader');
  engine.block.setCustomShaderProgram(effect, 'demo/blur');
  engine.block.setInt(effect, 'effect/custom_shader/simulationWidth', 256);
  engine.block.setInt(effect, 'effect/custom_shader/simulationHeight', 128);
  engine.block.setInt(effect, 'effect/custom_shader/simulationRate', 60);
  engine.block.setInt(effect, 'effect/custom_shader/simulationSeed', 42);
  engine.block.appendEffect(group, effect);

  const videoURI = process.env.VIDEO_URI;
  if (videoURI) {
    const fill = engine.block.createFill('video');
    engine.block.setString(fill, 'fill/video/fileURI', videoURI);
    await engine.block.forceLoadAVResource(fill);
    engine.block.setCustomShaderInputs(effect, [
      { name: 'media', source: fill }
    ]);
    blur.passes[0].channels = [
      { source: 'input', name: 'media', filter: 'linear' }
    ];
    engine.block.replaceCustomShaderProgram('demo/blur', blur);
  }
  const blurred = await engine.block.export(page, { mimeType: 'image/png' });
  await writeFile(
    resolve(output, 'blur.png'),
    Buffer.from(await blurred.arrayBuffer())
  );

  const feedback: CustomShaderProgramDefinition = {
    passes: [
      {
        name: 'State',
        source: `void mainImage(out vec4 c, in vec2 p) {
          vec2 uv = p / iResolution.xy;
          vec3 target = vec3(uv.x, 0.5 + 0.5 * sin(iTime),
                             0.5 + 0.5 * cos(iLocalTime));
          vec3 old = texture(iChannel0, uv).rgb;
          c = vec4(mix(old, target, iFrame == 0 ? 1.0 : 0.08), 1.0);
        }`,
        format: 'rgba16f',
        channels: [{ source: 'previousPass', name: 'State', filter: 'nearest' }]
      },
      {
        name: 'Image',
        source: `void mainImage(out vec4 c, in vec2 p) {
          c = texture(iChannel0, p / iResolution.xy);
        }`,
        format: 'rgba16f',
        channels: [{ source: 'currentPass', name: 'State', filter: 'nearest' }]
      }
    ]
  };
  engine.block.registerCustomShaderProgram('demo/feedback', feedback);
  engine.block.setCustomShaderProgram(effect, 'demo/feedback');
  engine.block.setTimeOffset(group, 0.25);

  const glass = rectangle(64, [1, 1, 1]);
  engine.block.setHeight(glass, 64);
  engine.block.setPositionY(glass, 32);
  engine.block.registerCustomShaderProgram('demo/glass', {
    passes: [
      {
        name: 'blurX',
        source: blurX,
        width: 160,
        height: 96,
        format: 'rgba16f',
        channels: [{ source: 'backdrop', filter: 'linear', wrap: 'clamp' }]
      },
      {
        name: 'Image',
        source: frostedY,
        width: 128,
        height: 64,
        format: 'rgba16f',
        channels: [{ source: 'currentPass', name: 'blurX', filter: 'linear' }]
      }
    ]
  });
  const glassEffect = engine.block.createEffect('custom_shader');
  engine.block.setCustomShaderProgram(glassEffect, 'demo/glass');
  engine.block.setInt(glassEffect, 'effect/custom_shader/simulationWidth', 128);
  engine.block.setInt(glassEffect, 'effect/custom_shader/simulationHeight', 64);
  engine.block.setInt(glassEffect, 'effect/custom_shader/simulationRate', 60);
  engine.block.setInt(glassEffect, 'effect/custom_shader/simulationSeed', 42);
  engine.block.setFloat(
    glassEffect,
    'effect/custom_shader/backdropPadding',
    16
  );
  engine.block.appendEffect(glass, glassEffect);

  const renderAt = async (seconds: number): Promise<Buffer> => {
    engine.block.setPlaybackTime(page, seconds);
    const image = await engine.block.export(page, { mimeType: 'image/png' });
    return Buffer.from(await image.arrayBuffer());
  };
  const first = await renderAt(0.75);
  await renderAt(0.25);
  const repeated = await renderAt(0.75);
  assert(first.equals(repeated), 'Seeking must reproduce the same PNG bytes');
  await writeFile(resolve(output, 'feedback-and-backdrop.png'), repeated);

  const movie = await engine.block.exportVideo(page, {
    mimeType: 'video/mp4',
    duration: 1,
    framerate: 30,
    videoBitrate: 2_000_000,
    onProgress: (_rendered, encoded, total) =>
      console.log(`${encoded}/${total}`)
  });
  await writeFile(
    resolve(output, 'feedback-and-backdrop.mp4'),
    Buffer.from(await movie.arrayBuffer())
  );
} finally {
  engine.dispose();
}

export function attachTint(engine: CreativeEngine, effect: number): void {
  engine.block.registerCustomShaderProgram('example/tint', {
    passes: [
      {
        name: 'Image',
        source: `void mainImage(out vec4 color, in vec2 fragCoord) {
  vec4 image = texture(iChannel0, fragCoord / iResolution.xy);
  vec3 tinted = mode == 0 ? image.rgb * tint.rgb : mix(image.rgb, tint.rgb, 0.5);
  color = vec4(mix(image.rgb, tinted, strength), image.a);
}`,
        channels: [{ source: 'effect-input' }]
      }
    ],
    parameters: [
      {
        name: 'strength',
        type: 'float',
        defaultValue: 0.5,
        minimum: 0,
        maximum: 1
      },
      {
        name: 'mode',
        type: 'enum',
        options: [{ value: 'multiply' }, { value: 'mix' }],
        defaultValue: 'multiply'
      },
      {
        name: 'tint',
        type: 'color',
        defaultValue: { r: 1, g: 0.6, b: 0.2, a: 1 }
      }
    ]
  });
  engine.block.setCustomShaderProgram(effect, 'example/tint');
  engine.block.setFloat(
    effect,
    'effect/custom_shader/parameter/float/strength',
    0.8
  );
  engine.block.setEnum(
    effect,
    'effect/custom_shader/parameter/enum/mode',
    'mix'
  );
}
