import type { CreativeEngine } from '@cesdk/cesdk-js';
import television from './motifs/crt-television.png?url';
import { showcaseEffectDefinition } from './showcase-effects';

// Fourth video in the same v4 catalog installed by DemoAssetSources.
export const CRT_VIDEO =
  'https://cdn.img.ly/assets/demo/v4/ly.img.video/videos/pexels-taryn-elliott-7108801.mp4';
export const CRT_TELEVISION = new URL(television, import.meta.url).href;

export async function createCRTScene(engine: CreativeEngine) {
  const scene = engine.scene.create('Free');
  const page = engine.block.create('page');
  engine.block.appendChild(scene, page);
  engine.block.setWidth(page, 768);
  engine.block.setHeight(page, 512);
  engine.block.setClipped(page, true);

  const frame = engine.block.create('graphic');
  engine.block.setShape(frame, engine.block.createShape('rect'));
  engine.block.setWidth(frame, 768);
  engine.block.setHeight(frame, 512);
  const image = engine.block.createFill('image');
  engine.block.setString(image, 'fill/image/imageFileURI', CRT_TELEVISION);
  engine.block.setFill(frame, image);
  engine.block.setName(frame, 'Television with glass reflections');
  engine.block.appendChild(page, frame);

  const owner = engine.block.create('graphic');
  const shape = engine.block.createShape('rect');
  for (const corner of ['TL', 'TR', 'BL', 'BR']) {
    engine.block.setFloat(shape, `shape/rect/cornerRadius${corner}`, 33.8451);
  }
  engine.block.setShape(owner, shape);
  // Screen placement and crop tuned in the showcase against the photographed bezel.
  engine.block.setPositionX(owner, 121);
  engine.block.setPositionY(owner, 78.4624);
  engine.block.setWidth(owner, 437);
  engine.block.setHeight(owner, 319.5376);
  const video = engine.block.createFill('video');
  engine.block.setString(video, 'fill/video/fileURI', CRT_VIDEO);
  engine.block.setFill(owner, video);
  engine.block.appendChild(page, owner);
  engine.block.setName(owner, 'CRT / Retro Display — rotated beach video');
  await engine.block.forceLoadAVResource(video);
  const duration = engine.block.getAVResourceTotalDuration(video);
  engine.block.setDuration(page, duration);
  engine.block.setDuration(frame, duration);
  engine.block.setDuration(owner, duration);
  engine.block.setContentFillMode(owner, 'Crop');
  engine.block.setCropRotation(owner, Math.PI / 2);
  engine.block.adjustCropToFillFrame(owner, 1);
  engine.block.setCropScaleX(owner, 1);
  engine.block.setCropScaleY(owner, 2.4312911);
  engine.block.setCropTranslationX(owner, 1.3888887);
  engine.block.setCropTranslationY(owner, -0.19170682);
  // Black in the video leaves the photographed screen reflections visible.
  engine.block.setBlendMode(owner, 'Screen');

  const programId = 'showcase/crt';
  engine.block.registerCustomShaderProgram(
    programId,
    showcaseEffectDefinition('crt', 'effect-input')
  );
  const effect = engine.block.createEffect('custom_shader');
  engine.block.setCustomShaderProgram(effect, programId);
  engine.block.appendEffect(owner, effect);
  const adjustments = engine.block.createEffect('adjustments');
  engine.block.setFloat(adjustments, 'effect/adjustments/exposure', 1);
  engine.block.setFloat(adjustments, 'effect/adjustments/brightness', 0.02);
  engine.block.appendEffect(owner, adjustments);
  return { scene, page, owner, effect, programId, mediaFills: [video] };
}
