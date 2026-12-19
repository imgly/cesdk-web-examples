import type {
  EditorPlugin,
  EditorPluginContext,
  CreativeEngine
} from '@cesdk/cesdk-js';
import { VideoEditorConfig } from './video-editor/plugin';
import { attach, definition, type Showcase } from './runtime';
import packageJson from './package.json';

export async function bindVideoInput(
  engine: CreativeEngine,
  effect: number,
  uri: string
): Promise<number> {
  const fill = engine.block.createFill('video');
  engine.block.setString(fill, 'fill/video/fileURI', uri);
  await engine.block.forceLoadAVResource(fill);
  engine.block.setCustomShaderInputs(effect, [{ name: 'video', source: fill }]);
  const program = definition('blur');
  program.passes[0].channels = [
    { source: 'input', name: 'video', filter: 'linear', wrap: 'clamp' }
  ];
  engine.block.replaceCustomShaderProgram(
    engine.block.getCustomShaderProgramId(effect),
    program
  );
  return fill;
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
        label: { en: 'Strength', de: 'Stärke' },
        defaultValue: 0.5,
        minimum: 0,
        maximum: 1
      },
      {
        name: 'mode',
        type: 'enum',
        label: { en: 'Mode', de: 'Modus' },
        options: [
          {
            value: 'multiply',
            label: { en: 'Multiply', de: 'Multiplizieren' }
          },
          { value: 'mix', label: { en: 'Mix', de: 'Mischen' } }
        ],
        defaultValue: 'multiply'
      },
      {
        name: 'tint',
        type: 'color',
        label: { en: 'Tint', de: 'Farbton' },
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

export async function renderAt(
  engine: CreativeEngine,
  page: number,
  seconds: number
): Promise<Blob> {
  engine.block.setPlaybackTime(page, seconds);
  return engine.block.export(page, { mimeType: 'image/png' });
}

export default class Example implements EditorPlugin {
  name = packageJson.name;
  version = packageJson.version;

  async initialize({ cesdk }: EditorPluginContext): Promise<void> {
    if (!cesdk) throw new Error('CE.SDK instance is required');
    await cesdk.addPlugin(new VideoEditorConfig());
    const engine = cesdk.engine;
    const scene = engine.scene.create('Free');
    const page = engine.block.create('page');
    engine.block.appendChild(scene, page);
    engine.block.setWidth(page, 512);
    engine.block.setHeight(page, 512);
    engine.block.setDuration(page, 4);
    const graphic = engine.block.create('graphic');
    engine.block.setShape(graphic, engine.block.createShape('rect'));
    engine.block.setWidth(graphic, 512);
    engine.block.setHeight(graphic, 512);
    engine.block.setDuration(graphic, 4);
    engine.block.appendChild(page, graphic);
    const fill = engine.block.createFill('image');
    engine.block.setString(
      fill,
      'fill/image/imageFileURI',
      'https://img.ly/static/ubq_samples/sample_1.jpg'
    );
    engine.block.setFill(graphic, fill);
    const kind: Showcase = 'blur';
    const effect = attach(engine, graphic, kind);

    const programId = engine.block.getCustomShaderProgramId(effect);
    const savedDefinition = engine.block.getCustomShaderProgram(programId);
    // The query returns source/settings, not native textures or feedback.
    engine.block.findAllCustomShaderPrograms();
    engine.block.getCustomShaderInputs(effect);

    const updated = savedDefinition;
    engine.block.replaceCustomShaderProgram(`showcase/${kind}`, updated);
    engine.block.select(graphic);
    await engine.scene.zoomToBlock(page);
  }
}
