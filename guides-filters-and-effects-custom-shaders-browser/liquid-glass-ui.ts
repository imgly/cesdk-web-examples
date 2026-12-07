import type { CreativeEngine } from '@cesdk/cesdk-js';
import { LIQUID_GLASS, liquidGlassDefinition } from './liquid-glass';

// Portrait 9:16, the format of the v4 catalog videos.
const PAGE = { width: 360, height: 640, duration: 8 } as const;
// "A Young Man Busy Typing On His Laptop", the last video of the Videos library.
const BACKGROUND_VIDEO =
  'https://cdn.img.ly/assets/demo/v4/ly.img.video/videos/pexels-tony-schnagl-5528015.mp4';

// The body of the calculator: one glass under the display and the keys, so their glass refracts glass.
const PANEL = { x: 6, y: 50, width: 348, height: 576 } as const;
const DISPLAY = { x: 18, y: 64, width: 324, height: 120 } as const;
const KEYPAD = { x: 18, y: 204, size: 72, gap: 12 } as const;

type Color = { r: number; g: number; b: number; a: number };
const INK = {
  digit: { r: 0.07, g: 0.09, b: 0.15, a: 1 },
  function: { r: 0.16, g: 0.33, b: 0.55, a: 1 },
  operator: { r: 1, g: 0.5, b: 0.04, a: 1 }
} satisfies Record<string, Color>;

type KeyRole = keyof typeof INK;
type CalculatorKey = {
  label: string;
  row: number;
  column: number;
  span?: number;
  role: KeyRole;
};

const KEYS: CalculatorKey[] = [
  ...['AC', '±', '%'].map((label, column) => ({
    label,
    row: 0,
    column,
    role: 'function' as const
  })),
  { label: '÷', row: 0, column: 3, role: 'operator' },
  ...[
    ['7', '8', '9', '×'],
    ['4', '5', '6', '−'],
    ['1', '2', '3', '+']
  ].flatMap((labels, index) =>
    labels.map((label, column) => ({
      label,
      row: index + 1,
      column,
      role: column === 3 ? ('operator' as const) : ('digit' as const)
    }))
  ),
  { label: '0', row: 4, column: 0, span: 2, role: 'digit' },
  { label: '.', row: 4, column: 2, role: 'digit' },
  { label: '=', row: 4, column: 3, role: 'operator' }
];

// The calculator types 128 × 3 = after it lands. Seconds of page time per key press.
const PRESSES: [label: string, time: number][] = [
  ['1', 3.0],
  ['2', 3.35],
  ['8', 3.7],
  ['×', 4.1],
  ['3', 4.45],
  ['=', 4.9]
];
// What the display shows from a page time on, until the next entry.
const DISPLAY_VALUES: [text: string, time: number][] = [
  ['0', 0],
  ['1', 3.0],
  ['12', 3.35],
  ['128', 3.7],
  ['3', 4.45],
  ['384', 4.9]
];
const DISPLAY_EXPRESSIONS: [text: string, time: number][] = [
  ['128 ×', 4.1],
  ['128 × 3 =', 4.9]
];
// The pulse that runs from the = key over the keypad once the result shows.
const RIPPLE = { start: 5.4, perKey: 0.07 } as const;

type Frame = { x: number; y: number; width: number; height: number };
/** The offset of the center from its place in design units, the rotation in degrees and a factor on the size. */
type Pose = { dx: number; dy: number; rotation: number; scale: number };
type Easing = 'EaseOut' | 'EaseInOut' | 'EaseOutBack' | 'EaseOutQuart';
type Key = { time: number; pose: Pose; easing: Easing };

const REST: Pose = { dx: 0, dy: 0, rotation: 0, scale: 1 };

/** A short dip of the size, as a finger presses the key, and back. */
function press(time: number): Key[] {
  return [
    { time, pose: REST, easing: 'EaseOut' },
    {
      time: time + 0.08,
      pose: { ...REST, dy: 2, scale: 0.86 },
      easing: 'EaseOutBack'
    },
    { time: time + 0.32, pose: REST, easing: 'EaseOut' }
  ];
}

function pulse(time: number, scale: number, rotation = 0): Key[] {
  return [
    { time, pose: REST, easing: 'EaseOut' },
    {
      time: time + 0.14,
      pose: { ...REST, scale, rotation },
      easing: 'EaseInOut'
    },
    { time: time + 0.45, pose: REST, easing: 'EaseOut' }
  ];
}

// Relative tracks add to the static pose and end at zero, so a moved or resized group still lands where it is.
// Absolute tracks would replace the static pose, and moving the group on the canvas would change nothing.
function animate(
  engine: CreativeEngine,
  block: number,
  frame: Frame,
  keys: Key[]
): void {
  const sorted = [...keys].sort((a, b) => a.time - b.time);
  const track = (property: string, offset: (pose: Pose) => number) =>
    engine.block.setKeyframes(
      block,
      property,
      sorted.map(({ time, pose, easing }) => ({
        time: time / PAGE.duration,
        value: { type: 'Float', value: offset(pose) },
        easing: { type: 'Preset', preset: easing }
      })),
      'Relative'
    );
  // A group scales its children with its size, so the glass and its label grow and shrink together.
  track('width', ({ scale }) => frame.width * (scale - 1));
  track('height', ({ scale }) => frame.height * (scale - 1));
  // Position is the top-left corner, so half the size change keeps the center on its path.
  track('position/x', ({ dx, scale }) => dx - (frame.width * (scale - 1)) / 2);
  track('position/y', ({ dy, scale }) => dy - (frame.height * (scale - 1)) / 2);
  track('rotation', ({ rotation }) => (rotation * Math.PI) / 180);
}

function glass(
  engine: CreativeEngine,
  page: number,
  name: string,
  frame: Frame
) {
  const block = engine.block.create('graphic');
  engine.block.setName(block, `${name} glass`);
  engine.block.setShape(block, engine.block.createShape('rect'));
  engine.block.setFill(block, engine.block.createFill('color'));
  engine.block.setWidth(block, frame.width);
  engine.block.setHeight(block, frame.height);
  engine.block.setPositionX(block, frame.x);
  engine.block.setPositionY(block, frame.y);
  engine.block.setDuration(block, PAGE.duration);
  engine.block.appendChild(page, block);
  const effect = engine.block.createEffect('custom_shader');
  engine.block.setCustomShaderProgram(effect, LIQUID_GLASS.programId);
  engine.block.setFloat(
    effect,
    'effect/custom_shader/backdropPadding',
    LIQUID_GLASS.padding
  );
  engine.block.appendEffect(block, effect);
  return { block, effect };
}

function label(
  engine: CreativeEngine,
  page: number,
  text: string,
  frame: Frame,
  style: { size: number; color: Color; align: 'Center' | 'Right' }
): number {
  const block = engine.block.create('text');
  engine.block.setName(block, `${text} label`);
  engine.block.replaceText(block, text);
  engine.block.setTextFontSize(block, style.size, { unit: 'Pixel' });
  // The lit glass is nearly white, so white text would vanish on it.
  engine.block.setTextColor(block, style.color);
  engine.block.setEnum(block, 'text/horizontalAlignment', style.align);
  engine.block.setEnum(block, 'text/verticalAlignment', 'Center');
  engine.block.setWidth(block, frame.width);
  engine.block.setHeightMode(block, 'Absolute');
  engine.block.setHeight(block, frame.height);
  engine.block.setPositionX(block, frame.x);
  engine.block.setPositionY(block, frame.y);
  engine.block.setDuration(block, PAGE.duration);
  engine.block.appendChild(page, block);
  return block;
}

/** Shows `block` from `from` until `until` page seconds, with a short cut between two display values. */
function showBetween(
  engine: CreativeEngine,
  block: number,
  from: number,
  until?: number
): void {
  const step = 0.04;
  const keys = [
    ...(from > 0
      ? [
          [from, 0],
          [from + step, 1]
        ]
      : []),
    ...(until !== undefined
      ? [
          [until, 1],
          [until + step, 0]
        ]
      : [])
  ];
  engine.block.setKeyframes(
    block,
    'opacity',
    keys.map(([time, value]) => ({
      time: time / PAGE.duration,
      value: { type: 'Float', value }
    }))
  );
}

/** Lands the key from its side of the page: a spin on an arc from below, an overshoot and a springy settle. */
function flight(key: CalculatorKey, frame: Frame): Key[] {
  // Rows alternate their side, so the keypad zips together from both edges.
  const side = key.row % 2 === 0 ? -1 : 1;
  const order = side < 0 ? key.column : 3 - key.column;
  const start = 0.7 + key.row * 0.16 + order * 0.06;
  const centerX = frame.x + frame.width / 2;
  const offPage = side < 0 ? -90 : PAGE.width + 90;
  return [
    {
      time: start,
      pose: {
        dx: offPage - centerX,
        dy: 150,
        rotation: -side * 450,
        scale: 0.3
      },
      easing: 'EaseOutQuart'
    },
    {
      time: start + 0.55,
      pose: { dx: -side * 26, dy: -34, rotation: side * 18, scale: 1.22 },
      easing: 'EaseOutBack'
    },
    { time: start + 1.25, pose: REST, easing: 'EaseOut' }
  ];
}

export async function createLiquidGlassUIScene(engine: CreativeEngine) {
  const scene = engine.scene.create('Free');
  const page = engine.block.create('page');
  engine.block.appendChild(scene, page);
  engine.block.setWidth(page, PAGE.width);
  engine.block.setHeight(page, PAGE.height);
  engine.block.setDuration(page, PAGE.duration);
  engine.block.setClipped(page, true);

  const background = engine.block.create('graphic');
  engine.block.setName(background, 'Background video');
  engine.block.setShape(background, engine.block.createShape('rect'));
  engine.block.setWidth(background, PAGE.width);
  engine.block.setHeight(background, PAGE.height);
  engine.block.setDuration(background, PAGE.duration);
  const video = engine.block.createFill('video');
  engine.block.setString(video, 'fill/video/fileURI', BACKGROUND_VIDEO);
  engine.block.setFill(background, video);
  engine.block.appendChild(page, background);
  await engine.block.forceLoadAVResource(video);
  engine.block.setContentFillMode(background, 'Cover');

  engine.block.registerCustomShaderProgram(
    LIQUID_GLASS.programId,
    liquidGlassDefinition()
  );

  // The panel rises from below, turns upright and settles before the display and the keys land on it.
  const panel = glass(engine, page, 'Panel', PANEL);
  animate(engine, panel.block, PANEL, [
    {
      time: 0,
      pose: { dx: 0, dy: 420, rotation: -70, scale: 0.25 },
      easing: 'EaseOutQuart'
    },
    {
      time: 0.65,
      pose: { dx: 0, dy: -14, rotation: 3, scale: 1.04 },
      easing: 'EaseOutBack'
    },
    { time: 1.3, pose: REST, easing: 'EaseOut' }
  ]);

  // Each element is a group of its glass and its labels, so the effect and the text move as one.
  const display = glass(engine, page, 'Display', DISPLAY);
  // A line taller than its frame does not show, so each frame is taller than its font.
  const valueFrame = {
    x: DISPLAY.x + 18,
    y: DISPLAY.y + 38,
    width: DISPLAY.width - 36,
    height: 78
  };
  const expressionFrame = { ...valueFrame, y: DISPLAY.y + 10, height: 32 };
  const displayLabels = [
    ...DISPLAY_VALUES.map(([text, time], index) => {
      const block = label(engine, page, text, valueFrame, {
        size: 56,
        color: INK.digit,
        align: 'Right'
      });
      showBetween(engine, block, time, DISPLAY_VALUES[index + 1]?.[1]);
      return block;
    }),
    ...DISPLAY_EXPRESSIONS.map(([text, time], index) => {
      const block = label(engine, page, text, expressionFrame, {
        size: 20,
        color: INK.function,
        align: 'Right'
      });
      showBetween(engine, block, time, DISPLAY_EXPRESSIONS[index + 1]?.[1]);
      return block;
    })
  ];
  const displayGroup = engine.block.group([display.block, ...displayLabels]);
  engine.block.setName(displayGroup, 'Display');
  engine.block.setDuration(displayGroup, PAGE.duration);
  animate(engine, displayGroup, DISPLAY, [
    {
      time: 0.4,
      pose: { dx: 0, dy: -260, rotation: -25, scale: 0.55 },
      easing: 'EaseOutQuart'
    },
    {
      time: 1.0,
      pose: { dx: 0, dy: 18, rotation: 6, scale: 1.06 },
      easing: 'EaseOutBack'
    },
    { time: 1.7, pose: REST, easing: 'EaseOut' },
    ...pulse(4.95, 1.04)
  ]);

  const equals = KEYS.find((key) => key.label === '=')!;
  for (const key of KEYS) {
    const frame = {
      x: KEYPAD.x + key.column * (KEYPAD.size + KEYPAD.gap),
      y: KEYPAD.y + key.row * (KEYPAD.size + KEYPAD.gap),
      width: (key.span ?? 1) * KEYPAD.size + ((key.span ?? 1) - 1) * KEYPAD.gap,
      height: KEYPAD.size
    };
    const shape = glass(engine, page, `Key ${key.label}`, frame);
    const text = label(engine, page, key.label, frame, {
      size: key.role === 'function' ? 24 : key.role === 'operator' ? 34 : 30,
      color: INK[key.role],
      align: 'Center'
    });
    const group = engine.block.group([shape.block, text]);
    engine.block.setName(group, `Key ${key.label}`);
    engine.block.setDuration(group, PAGE.duration);
    const distance = Math.hypot(
      key.row - equals.row,
      key.column - equals.column
    );
    animate(engine, group, frame, [
      ...flight(key, frame),
      ...PRESSES.filter(([pressed]) => pressed === key.label).flatMap(
        ([, time]) => press(time)
      ),
      ...pulse(
        RIPPLE.start + distance * RIPPLE.perKey,
        1.12,
        key.column % 2 === 0 ? 4 : -4
      )
    ]);
  }

  // The first view shows the assembled calculator; play from 0 for the flight of the keys.
  return {
    scene,
    page,
    owner: display.block,
    effect: display.effect,
    startTime: 2.8
  };
}
