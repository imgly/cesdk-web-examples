import type { CreativeEngine } from '@cesdk/cesdk-js';
import scratch from './shaders/scratch-transition.glsl?raw';
import { SHOWCASE_MOTIFS } from './motifs';

export const SCRATCH_TRANSITION_PROGRAM = 'showcase/scratch-transition';
const CLIP_DURATION = 3;
const TRANSITION_DURATION = 1.2;

/**
 * Two image clips on one track, joined by a custom-shader transition. The engine renders both clips and passes them
 * to the program as `transition-outgoing` and `transition-incoming`, with the eased progress in `iProgress`.
 */
export function createScratchTransitionScene(engine: CreativeEngine) {
  const scene = engine.scene.create('Free');
  const page = engine.block.create('page');
  engine.block.appendChild(scene, page);
  engine.block.setWidth(page, 512);
  engine.block.setHeight(page, 320);
  engine.block.setClipped(page, true);
  const track = engine.block.create('track');
  engine.block.appendChild(page, track);
  const [outgoing] = [SHOWCASE_MOTIFS.ripple, SHOWCASE_MOTIFS.halftone].map(
    (uri, index) => {
      const clip = engine.block.create('graphic');
      engine.block.setShape(clip, engine.block.createShape('rect'));
      const fill = engine.block.createFill('image');
      engine.block.setString(fill, 'fill/image/imageFileURI', uri);
      engine.block.setFill(clip, fill);
      engine.block.setWidth(clip, 512);
      engine.block.setHeight(clip, 320);
      engine.block.setDuration(clip, CLIP_DURATION);
      engine.block.setName(
        clip,
        index === 0 ? 'Outgoing clip' : 'Incoming clip'
      );
      engine.block.appendChild(track, clip);
      return clip;
    }
  );

  engine.block.registerCustomShaderProgram(SCRATCH_TRANSITION_PROGRAM, {
    passes: [
      {
        name: 'Image',
        source: scratch,
        format: 'rgba16f',
        channels: [
          { source: 'transition-outgoing' },
          { source: 'transition-incoming' }
        ]
      }
    ]
  });
  const transition = engine.block.createTransition('custom-shader');
  engine.block.setDuration(transition, TRANSITION_DURATION);
  // The shader shapes its own timing, so linear progress keeps the scratches visible longer.
  engine.block.setEnum(transition, 'animationEasing', 'Linear');
  engine.block.setCustomShaderProgram(transition, SCRATCH_TRANSITION_PROGRAM);
  engine.block.setTransition(outgoing, transition);
  engine.block.setDuration(page, 2 * CLIP_DURATION - TRANSITION_DURATION);
  return {
    scene,
    page,
    owner: outgoing,
    effect: transition,
    programId: SCRATCH_TRANSITION_PROGRAM,
    // The middle of the transition, so the paused preview shows the scratches.
    startTime: CLIP_DURATION - TRANSITION_DURATION / 2
  };
}
