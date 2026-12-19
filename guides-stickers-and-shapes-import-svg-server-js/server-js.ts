import CreativeEngine from '@cesdk/node';
import { config } from 'dotenv';
import { existsSync, mkdirSync, writeFileSync } from 'fs';

// Load environment variables
config();

const engine = await CreativeEngine.init({
  // license: process.env.CESDK_LICENSE, // Optional (trial mode available)
});

// A badge with a radial gradient, a stroked star and a dashed line.
// On a server, the markup often comes from a file: readFileSync('badge.svg', 'utf8').
const badgeSVG = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
  <defs>
    <radialGradient id="glow" cx="120" cy="120" r="110" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#ffd166"/>
      <stop offset="1" stop-color="#ef476f"/>
    </radialGradient>
  </defs>
  <circle cx="120" cy="120" r="110" fill="url(#glow)"/>
  <polygon points="120,40 143,97 205,97 155,133 174,192 120,156 66,192 85,133 35,97 97,97"
    fill="#ffffff" stroke="#073b4c" stroke-width="6" stroke-linejoin="round"/>
  <path d="M60 212 H180" fill="none" stroke="#073b4c" stroke-width="4"
    stroke-dasharray="12 6" stroke-linecap="round"/>
</svg>`;

// A cross that spins with CSS, a dot that pulses with SMIL,
// and a button whose animation starts on a click. The import plays it from the start.
const spinnerSVG = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
  <style>
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    #cross { transform-origin: 60px 60px; animation: spin 2s linear infinite; }
  </style>
  <g id="cross">
    <rect x="54" y="10" width="12" height="100" rx="6" fill="#118ab2"/>
    <rect x="10" y="54" width="100" height="12" rx="6" fill="#118ab2"/>
  </g>
  <circle id="dot" cx="60" cy="60" r="14" fill="#ef476f">
    <animate attributeName="opacity" values="1;0.2;1" dur="1s" repeatCount="indefinite"/>
  </circle>
  <rect id="button" x="100" y="100" width="16" height="16" fill="#06d6a0">
    <animate attributeName="opacity" to="0" dur="1s" begin="click"/>
  </rect>
</svg>`;

try {
  engine.scene.create('VerticalStack', {
    page: { size: { width: 800, height: 600 } }
  });
  const page = engine.block.findByType('page')[0];

  const badge = engine.block.createFromSVG(badgeSVG);
  engine.block.appendChild(page, badge);

  // Three shapes give a group. Its children are in paint order.
  console.log(engine.block.getType(badge)); // '//ly.img.ubq/group'
  const [circle, star, line] = engine.block.getChildren(badge);
  for (const child of [circle, star, line]) {
    const shape = engine.block.getShape(child);
    if (shape == null) continue;
    console.log(engine.block.getType(shape)); // '//ly.img.ubq/shape/vector_path'
  }

  // One SVG user unit is one pixel in this scene.
  console.log(engine.scene.getDesignUnit()); // 'Pixel'

  // The group's size is readable right after the import.
  const pageWidth = engine.block.getWidth(page);
  const pageHeight = engine.block.getHeight(page);
  const factor =
    0.8 *
    Math.min(
      pageWidth / engine.block.getWidth(badge),
      pageHeight / engine.block.getHeight(badge)
    );
  // scale() also scales the stroke widths and dashes.
  engine.block.scale(badge, factor);
  engine.block.setPositionX(
    badge,
    (pageWidth - engine.block.getWidth(badge)) / 2
  );
  engine.block.setPositionY(
    badge,
    (pageHeight - engine.block.getHeight(badge)) / 2
  );

  // Imported shapes are graphic blocks with ordinary fills and strokes.
  const starFill = engine.block.getFill(star);
  if (starFill != null) {
    engine.block.setColor(starFill, 'fill/color/value', {
      r: 0.02,
      g: 0.84,
      b: 0.63,
      a: 1
    });
  }
  engine.block.setStrokeWidth(line, 12);

  // @cesdk/node puts the catalog code on the thrown Error.
  try {
    engine.block.createFromSVG('<html><body>No SVG here</body></html>');
  } catch (error) {
    if (error instanceof Error && 'code' in error) {
      console.log(error.code); // 'BLOCK.SVG_NOT_READABLE'
    } else {
      throw error;
    }
  }

  const spinner = engine.block.createFromSVG(spinnerSVG);
  engine.block.appendChild(page, spinner);

  // The import sets no looping. Loop the page to repeat the spin and the pulse.
  engine.block.setLooping(page, true);

  const outputDir = './output';
  if (!existsSync(outputDir)) {
    mkdirSync(outputDir, { recursive: true });
  }
  const blob = await engine.block.export(page, { mimeType: 'image/png' });
  writeFileSync(
    `${outputDir}/imported-svg.png`,
    Buffer.from(await blob.arrayBuffer())
  );
  console.log('Exported the page to output/imported-svg.png');
} finally {
  engine.dispose();
}
