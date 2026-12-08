import type {
  CreativeEngine,
  CustomShaderProgramDefinition
} from '@cesdk/cesdk-js';
import guestPortrait from './podcast/guest.webp?url';
import guestVoice from './podcast/guest.m4a?url';
import hostPortrait from './podcast/host.webp?url';
import hostVoice from './podcast/host.m4a?url';
import podcastGlow from './shaders/podcast-glow.glsl?raw';

export const PODCAST_HOST_PORTRAIT = new URL(hostPortrait, import.meta.url)
  .href;

const PAGE_WIDTH = 960;
const PAGE_HEIGHT = 540;
const PORTRAIT_SIZE = 380;

type Speaker = {
  name: string;
  role: string;
  portrait: string;
  voice: string;
  /** The glow color, as a GLSL vec3. */
  color: string;
  x: number;
};

const SPEAKERS: Speaker[] = [
  {
    name: 'MAYA',
    role: 'HOST',
    portrait: hostPortrait,
    voice: hostVoice,
    color: 'vec3(1.0, 0.58, 0.3)',
    x: 80
  },
  {
    name: 'JONAS',
    role: 'GUEST',
    portrait: guestPortrait,
    voice: guestVoice,
    color: 'vec3(0.32, 0.72, 1.0)',
    x: PAGE_WIDTH - 80 - PORTRAIT_SIZE
  }
];

export function podcastGlowDefinition(
  color: string
): CustomShaderProgramDefinition {
  return {
    commonSource: `#define GLOW_COLOR ${color}`,
    passes: [
      {
        name: 'Image',
        source: podcastGlow,
        format: 'rgba16f',
        channels: [{ source: 'effect-input', filter: 'linear', wrap: 'clamp' }]
      }
    ]
  };
}

/**
 * Two speakers face each other. Each portrait carries a glow that its own voice track drives, because each effect
 * binds that speaker's audio block. Both tracks play, and each is silent while the other speaker talks.
 */
export async function createPodcastDemo(engine: CreativeEngine): Promise<{
  scene: number;
  page: number;
  owner: number;
  effect: number;
  programId: string;
}> {
  const scene = engine.scene.create('Free');
  const page = engine.block.create('page');
  engine.block.appendChild(scene, page);
  engine.block.setWidth(page, PAGE_WIDTH);
  engine.block.setHeight(page, PAGE_HEIGHT);
  engine.block.setClipped(page, true);
  engine.block.setFillSolidColor(page, 0.035, 0.035, 0.05, 1);

  const voices = SPEAKERS.map((speaker) => {
    const audio = engine.block.create('audio');
    engine.block.setName(audio, `${speaker.name} voice`);
    engine.block.setString(
      audio,
      'audio/fileURI',
      new URL(speaker.voice, import.meta.url).href
    );
    engine.block.appendChild(page, audio);
    return audio;
  });
  await Promise.all(
    voices.map((audio) => engine.block.forceLoadAVResource(audio))
  );
  const duration = engine.block.getAVResourceTotalDuration(voices[0]);
  engine.block.setDuration(page, duration);
  for (const audio of voices) engine.block.setDuration(audio, duration);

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
    engine.block.setTextColor(block, { r: 0.94, g: 0.96, b: 1, a: 1 });
    engine.block.setWidth(block, width);
    engine.block.setHeightMode(block, 'Auto');
    engine.block.setEnum(block, 'text/horizontalAlignment', 'Center');
    engine.block.setPositionX(block, x);
    engine.block.setPositionY(block, y);
    engine.block.setDuration(block, duration);
    engine.block.appendChild(page, block);
  };

  const owners = SPEAKERS.map((speaker, index) => {
    const owner = engine.block.create('graphic');
    engine.block.setName(owner, `${speaker.name} — ${speaker.role}`);
    engine.block.setShape(owner, engine.block.createShape('rect'));
    const portrait = engine.block.createFill('image');
    engine.block.setString(
      portrait,
      'fill/image/imageFileURI',
      new URL(speaker.portrait, import.meta.url).href
    );
    engine.block.setFill(owner, portrait);
    engine.block.setWidth(owner, PORTRAIT_SIZE);
    engine.block.setHeight(owner, PORTRAIT_SIZE);
    engine.block.setPositionX(owner, speaker.x);
    engine.block.setPositionY(owner, 56);
    engine.block.setDuration(owner, duration);
    engine.block.appendChild(page, owner);

    const programId = `showcase/podcast-glow-${speaker.role.toLowerCase()}`;
    engine.block.registerCustomShaderProgram(
      programId,
      podcastGlowDefinition(speaker.color)
    );
    const effect = engine.block.createEffect('custom_shader');
    engine.block.setCustomShaderProgram(effect, programId);
    // Each glow hears only its own speaker, also where both tracks overlap.
    engine.block.setCustomShaderInputs(effect, [
      { name: 'voice', source: voices[index] }
    ]);
    engine.block.appendEffect(owner, effect);
    text(
      `${speaker.name}  /  ${speaker.role}`,
      speaker.x,
      440,
      PORTRAIT_SIZE,
      15
    );
    return { owner, effect, programId };
  });

  text('SHADER TALK  /  EPISODE 07', 0, 22, PAGE_WIDTH, 13);
  text('AUDIO-REACTIVE CUSTOM SHADERS', 0, 486, PAGE_WIDTH, 20);
  return { scene, page, ...owners[0] };
}
