import type { ShowcaseEffect } from './showcase-effects';
import newspaper from './motifs/newspaper.webp?url';
import city from './motifs/rain-city.webp?url';
import water from './motifs/ripple-water.webp?url';
import road from './motifs/heat-road.webp?url';
import robot from './motifs/robot-workshop.webp?url';
import stillLife from './motifs/halftone-still-life.webp?url';
import testCard from './motifs/crt-test-card.webp?url';

// Native media loading requires an absolute URI, including Vite's development /@fs/ URLs.
const sourceURI = (source: string): string =>
  new URL(source, import.meta.url).href;

// Static generated source images also identify the scenes in the gallery.
// The shader supplies the distortion, droplets, scanlines and other animated effects.
export const SHOWCASE_MOTIFS: Readonly<Record<ShowcaseEffect, string>> = {
  ripple: sourceURI(water),
  rain: sourceURI(city),
  heat: sourceURI(road),
  hologram: sourceURI(robot),
  lens: sourceURI(newspaper),
  'pixel-melt': sourceURI(city),
  ascii: sourceURI(robot),
  halftone: sourceURI(stillLife),
  crt: sourceURI(testCard)
};
