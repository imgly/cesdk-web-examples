import type {
  CreativeEngine,
  CustomShaderProgramDefinition
} from '@cesdk/cesdk-js';
import audioGlow from './shaders/audio-glow.glsl?raw';

export const ELSEWHERE_AUDIO_URI =
  'https://cdn.img.ly/assets/demo/v4/ly.img.audio/audios/elsewhere.m4a';
export const AUDIO_PROGRAM_ID = 'showcase/elsewhere-glowing-lines';

export function audioGlowDefinition(): CustomShaderProgramDefinition {
  return {
    passes: [{ name: 'Image', source: audioGlow, format: 'rgba16f' }]
  };
}

/** The full track. The engine analyses the bound audio block for each frame. */
export async function createAudioDemo(engine: CreativeEngine): Promise<{
  scene: number;
  page: number;
  owner: number;
  effect: number;
  programId: string;
}> {
  const scene = engine.scene.create('Free');
  const page = engine.block.create('page');
  engine.block.appendChild(scene, page);
  engine.block.setWidth(page, 960);
  engine.block.setHeight(page, 540);
  engine.block.setClipped(page, true);

  const audio = engine.block.create('audio');
  engine.block.setName(audio, 'Elsewhere');
  engine.block.setString(audio, 'audio/fileURI', ELSEWHERE_AUDIO_URI);
  engine.block.appendChild(page, audio);
  await engine.block.forceLoadAVResource(audio);
  const duration = engine.block.getAVResourceTotalDuration(audio);
  engine.block.setDuration(audio, duration);
  engine.block.setDuration(page, duration);

  const owner = engine.block.create('graphic');
  engine.block.setName(owner, 'Elsewhere — five glowing lines');
  engine.block.setShape(owner, engine.block.createShape('rect'));
  engine.block.setFill(owner, engine.block.createFill('color'));
  engine.block.setFillSolidColor(owner, 0.006, 0.008, 0.02, 1);
  engine.block.setWidth(owner, 960);
  engine.block.setHeight(owner, 540);
  engine.block.setDuration(owner, duration);
  engine.block.appendChild(page, owner);

  engine.block.registerCustomShaderProgram(
    AUDIO_PROGRAM_ID,
    audioGlowDefinition()
  );
  const effect = engine.block.createEffect('custom_shader');
  engine.block.setCustomShaderProgram(effect, AUDIO_PROGRAM_ID);
  // The shader hears this block even while it is muted. Without a bound audio
  // block, it hears the page as it plays.
  engine.block.setCustomShaderInputs(effect, [
    { name: 'music', source: audio }
  ]);
  engine.block.appendEffect(owner, effect);

  const text = (
    value: string,
    x: number,
    y: number,
    width: number,
    size: number
  ) => {
    const block = engine.block.create('text');
    engine.block.replaceText(block, value);
    engine.block.setTextFontSize(block, size, { unit: 'Pixel' });
    engine.block.setTextColor(block, { r: 0.94, g: 0.97, b: 1, a: 1 });
    engine.block.setWidth(block, width);
    engine.block.setHeightMode(block, 'Auto');
    engine.block.setPositionX(block, x);
    engine.block.setPositionY(block, y);
    engine.block.setDuration(block, duration);
    engine.block.appendChild(page, block);
  };
  text('SOUND IN MOTION  /  01', 56, 42, 848, 13);
  text('ELSEWHERE', 50, 80, 860, 82);
  text('LOSE YOURSELF IN THE FREQUENCY', 58, 182, 844, 15);
  text('ELSEWHERE  /  ORIGINAL AUDIO', 58, 478, 640, 14);
  text('LISTEN NOW', 750, 478, 160, 14);
  return { scene, page, owner, effect, programId: AUDIO_PROGRAM_ID };
}
