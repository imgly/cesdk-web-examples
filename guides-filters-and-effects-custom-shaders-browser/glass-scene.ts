import type { CreativeEngine } from '@cesdk/cesdk-js';

type GlassGeometry = {
  pageWidth: number;
  pageHeight: number;
  width: number;
  height: number;
  x: number;
  y: number;
};

export function createGlassScene(
  engine: CreativeEngine,
  geometry: GlassGeometry,
  pageDuration: number,
  clipDuration: number
): { scene: number; page: number; owner: number } {
  const scene = engine.scene.create('Free');
  const page = engine.block.create('page');
  engine.block.appendChild(scene, page);
  engine.block.setWidth(page, geometry.pageWidth);
  engine.block.setHeight(page, geometry.pageHeight);
  engine.block.setDuration(page, pageDuration);
  engine.block.setClipped(page, true);

  const palette = [
    [0.05, 0.15, 0.35],
    [1, 0.32, 0.24],
    [0, 0.8, 0.72],
    [1, 0.76, 0.15],
    [0.2, 0.42, 1],
    [0.8, 0.2, 0.6]
  ] as const;
  // Original scene geometry; no images, fonts, network assets or random source.
  const stripes = [];
  for (let index = 0; index < 72; index++) {
    const stripe = engine.block.create('graphic');
    engine.block.setShape(stripe, engine.block.createShape('rect'));
    engine.block.setFill(stripe, engine.block.createFill('color'));
    engine.block.setWidth(stripe, 8);
    engine.block.setHeight(stripe, geometry.pageHeight);
    engine.block.setPositionX(stripe, index * 8 - 48);
    engine.block.setPositionY(stripe, 0);
    engine.block.setDuration(stripe, pageDuration);
    const color = palette[index % palette.length];
    engine.block.setFillSolidColor(stripe, color[0], color[1], color[2], 1);
    engine.block.appendChild(page, stripe);
    stripes.push(stripe);
  }
  const background = engine.block.group(stripes);
  engine.block.setName(background, 'Animated background');
  engine.block.setDuration(background, pageDuration);
  engine.block.setKeyframes(background, 'position/x', [
    { time: 0, value: { type: 'Float', value: -48 } },
    { time: 1, value: { type: 'Float', value: -16 } }
  ]);

  const owner = engine.block.create('graphic');
  engine.block.setShape(owner, engine.block.createShape('rect'));
  engine.block.setFill(owner, engine.block.createFill('color'));
  engine.block.setFillSolidColor(owner, 1, 1, 1, 1);
  engine.block.setWidth(owner, geometry.width);
  engine.block.setHeight(owner, geometry.height);
  engine.block.setPositionX(owner, geometry.x);
  engine.block.setPositionY(owner, geometry.y);
  engine.block.setDuration(owner, clipDuration);
  engine.block.appendChild(page, owner);

  return { scene, page, owner };
}
