# Custom GLSL shaders

This browser example opens a **Runtime shaders** panel with 17 scenes. Start with Ripple / Shockwave, then explore feedback simulations, whole-group effects, page and local clocks, glass and other image effects.

| Scene                   | Features                                                                         |
| ----------------------- | -------------------------------------------------------------------------------- |
| Reaction-Diffusion      | Gray–Scott feedback with fixed simulation settings                               |
| Fluid Simulation        | Velocity, pressure, dye, and display passes                                      |
| Group Blur              | A single effect on group content, including a child with animated opacity        |
| Absolute and Local Time | Page-based `iTime` and owner-local `iLocalTime` under a composition clock        |
| Liquid Glass            | Superellipse lens with refraction, box blur and directional lighting             |
| Liquid Glass Calculator | Glass keys that fly in as groups with their labels and share one lens program    |
| Ripple / Shockwave      | Radial distortion over a shoreline                                               |
| Rain on Glass           | Falling droplets with size, refraction, and speed controls                       |
| Heat Haze               | Animated refraction over a desert road                                           |
| Holographic Scanner     | Scanning a robot with animated color and light                                   |
| Magnifying Lens         | Backdrop magnification over a detailed newspaper                                 |
| Pixel Sorting / Melt    | Animated column displacement over a night street                                 |
| ASCII / Terminal Vision | Backdrop glyphs with selectable character scale                                  |
| CMYK Halftone           | Printed-dot treatment over a colorful still life                                 |
| CRT / Retro Display     | Rotated video, CRT treatment, photographed TV and Screen reflections             |
| Elsewhere / Music Promo | Full-track audio-reactive glowing lines and title composition                    |
| Shader Talk / Podcast   | Two speakers whose portrait glows follow their own voice tracks                  |
| Scratch Transition      | A clip-to-clip transition whose program tears three claw scratches into the clip |

## Use the controls

Choose a scene in **Shader Gallery** or the **Runtime shaders** panel. The Text, Stickers, Shapes, Templates, Images, Videos and Audio libraries use the standard asset-source plugins. Most scenes start with an eight-second page and full-length shader owner; Reaction-Diffusion runs for one minute. Audio and CRT use their entire media duration. Liquid Glass loads the saved editable composition. Ordinary timeline trim handles remain available. Move the page-frame slider in exact 60 Hz steps to inspect the absolute page time. Toggle the shader or change output opacity.

Rain's size, refraction, and fall-speed controls replace its program without changing the page clock. Zero refraction passes the source through unchanged; zero speed freezes the droplets. The image-effect scenes use original Imagegen backgrounds packaged locally as WebP; CRT adds a generated television PNG. Their source images also identify the scenes in the gallery. Prompts and packaging records live in `motifs/`.

## Write your own shader

Open **Shader editor** in the dock. Select a block or group on the canvas and choose a starter to load its draft immediately. **Reset starter draft** discards edits to that starter. Edit `mainImage`, common GLSL, framebuffer format and each pass's four channels. Add buffers before the final `Image` pass; connect `currentPass` to an earlier pass or `previousPass` to a feedback buffer. For `input` channels, enter a name and choose its image or video fill under **Named media inputs**.

`mainImage` output that writes only RGB defaults to alpha 1. Explicit alpha values remain unchanged, including zero. Use `discard` to leave a fragment transparent.

Use `effect-input` to process the selected graphic, composed text, or group. Use `backdrop` to sample content behind it; the glass starters demonstrate the `iBackdropDomain` mapping. Padding is in owner units. Simulation dimensions, rate and seed remain explicit; pass width and height at zero select automatic evaluation dimensions. The shader can read `iTime` and `iLocalTime` during preview, seeking and export.

Click **Compile & apply to selection** to compile with the compiler included in the engine. Errors appear in the panel and keep the previous effect. The first application adds an effect; existing effects are replaced by default. With multiple shaders, choose **Effect to edit**. Select **Add another shader** explicitly to extend the stack; after applying, the mode returns to replacement. The panel displays the stack's shader count. **Load selected shader** copies an existing effect into a private draft. Replacement affects only the selected owner, retains its keyframes, and leaves other users of the old effect or program unchanged. A group is opted into effects when a compiled draft is attached.

All scene owners cover their entire page timeline. Elsewhere / Music Promo uses the full decoded audio duration; the CRT scene uses the full fourth catalog video. ASCII samples the backdrop and defaults to characters one quarter of the earlier size; its scale slider updates the shader at runtime.

Liquid Glass is an original superellipse lens. Its blur, refraction, and lighting sliders replace the program at runtime. The editable block contains the lens and a small surrounding background margin. Drag or resize the block, or animate it with ordinary SDK keyframes. The lens scales with the owner dimensions; stretching the block stretches the lens. Its center belongs to the scene, so seeking and video export use the same position without browser mouse state.

Liquid Glass Calculator builds a glass calculator over a portrait video on a 9:16 page. `liquid-glass-ui.ts` registers the Liquid Glass program once, and every glass block uses that program ID, so the blur, refraction, and lighting sliders change all of them. A large glass panel carries the display and the keys, so their glass refracts the glass of the panel: a backdrop over a backdrop. Each key is a group of its glass block and its label, and ordinary SDK keyframes animate the position, size, and rotation of the group, so the label moves with its glass. The rows fly in from alternate sides on an arc, spin, overshoot and settle. The calculator then types 128 × 3 =, and a pulse runs from the = key over the keypad. The scene opens at 2.8 seconds with the calculator assembled; play from 0 to see the keys fly in. The **Shader enabled** and **Output opacity** controls act only on the display glass.

Use **Export Video** in the navigation bar to export the entire scene. The runtime panel also exports a PNG or a full-timeline MP4. Both video actions use the SDK's automatic bitrate, which is based on output resolution and frame rate. The panel export reports encoded-frame progress and supports cancellation. The replay check exports PNGs at 0.75, 0.25, and 0.75 seconds, then compares the repeated frame bytes. It restores the previous time and playback state. Errors are reported in the panel. Deleting the active scene or effect returns to the scene chooser.

`index.ts` loads `showcase-browser.ts`. Scene creation lives in `demo-scenes.ts`; `demo-controls.ts` uses the SDK's existing UI controls. `browser.ts` remains the shorter guide source for registration, assignment, named-input binding, atomic replacement, and awaited export. No import change is needed to select a scene.

## Programs, inputs, and clocks

`runtime.ts` builds typed program definitions and attaches `custom_shader` effects. Programs describe ordered passes with up to four channels per pass. `currentPass` reads an earlier pass in the same tick; `previousPass` reads the previous tick. Named inputs reference live image or video fills.

A noise texture uses the existing named-image input API. For a shader that samples the block through `iChannel0` and noise through `iChannel1`, configure the pass with:

```ts
channels: [
  { source: 'effect-input' },
  { source: 'input', name: 'noise', filter: 'nearest', wrap: 'repeat' }
];
```

Create an image fill for a fixed noise PNG, then bind it to the effect:

```ts
const noise = engine.block.createFill('image');
engine.block.setString(noise, 'fill/image/imageFileURI', noisePngURI);
engine.block.setCustomShaderInputs(effect, [{ name: 'noise', source: noise }]);
```

`noisePngURI` is the application's stable asset URI; there is no built-in noise channel source. Use the same texture bytes for preview, seeking and export. If generating the texture, use a fixed seed and retain the result instead of regenerating random pixels on each render. A 64×64 texture matches shaders that divide noise coordinates by 64. In the Shader editor, choose `input`, enter `noise`, select its image fill under **Named media inputs**, and set the channel wrap to `repeat`. Updating inputs replaces the complete binding list and resets feedback state.

Simulation dimensions, rate, and seed are saved separately from export settings. `iTime`, `iFrame`, and `iTimeDelta` follow canonical page ticks. A program with feedback reconstructs its previous passes before the requested tick. A program with independent frames samples the requested tick directly. `iLocalTime` reports the output owner's composition time in seconds, including ancestor offsets, speed, and time remapping. It is zero while the owner is inactive. These built-ins do not provide arbitrary custom-uniform keyframes or normalized progress.

Enable `group/effectsEnabled` before appending an effect to a group. The effect processes completed group content. Final group opacity, blend, and masks apply to that result.

## Text effects

Text blocks use their existing effect stack directly. `effect-input` captures styled and animated glyph content, including transparent padding; owner opacity and blend apply once to the completed shader output. A source-free shader replaces the finite capture rather than automatically masking its output to the glyphs. Group descendant-bounds support remains more restrictive than direct text: only measured flat text is supported in group captures.

## Frosted Glass and Backdrop

A channel with `source: 'backdrop'` and an empty name samples composited content before the output owner. It excludes the owner, its descendants, and later foreground blocks. The nearest clipped page or isolated group bounds the capture; earlier isolated groups contribute their completed output.

`effect/custom_shader/backdropPadding` adds a symmetric sampling margin in owner-frame design units. It defaults to zero and supports ordinary property keyframes. The resolved value must be finite and nonnegative. Padding does not expand the output frame or remove its masks.

For frame width `W`, height `H`, and padding `p`, `iBackdropDomain` is `(-p/W, -p/H, (W+2*p)/W, (H+2*p)/H)`. Map owner UV with `(ownerUV - iBackdropDomain.xy) / iBackdropDomain.zw`. `iChannelResolution` reports the actual padded texture size.

`frosted-glass.ts` builds a 320×192 glass owner with default padding 24 over animated colorful stripes. Its automatic `Image` pass samples the padded Backdrop directly with a 25-sample Gaussian kernel. Refraction shifts horizontal samples by up to 12 design units. Blur and refraction use `iBaseFrameSize`; `iBackdropDomain` maps them into the padded capture. A pale tint and a final 24-unit rounded mask complete the effect. The scene needs no remote media asset.

`liquid-glass.ts` loads `liquid-glass.scene`, preserving its editable “No Limits” composition, video, stripes, ASCII effect, lens placement and animation. It finds the lens in the loaded block tree after saved IDs have been remapped. The automatic `Image` pass maps the centered reference lens into owner UV, so changing the owner's dimensions scales the lens instead of cropping it. It uses a power-eight superellipse, a 9×9 box blur, refraction, a bevel and vertical lighting. Blur offsets use `iBaseFrameSize` to retain design-unit lengths independently of output pixels. Sampling maps the warped owner UV through `iBackdropDomain`. The shader draws its own edges and uses no rounded-rectangle mask. Its lens branch evaluates an 81-sample blur plus the unwarped background sample. Frosted Glass evaluates 25 samples per output pixel. These source-level counts do not establish relative GPU timings.

Clipped pages use normal page geometry, including asymmetric margins and bleed. Unclipped pages and strict isolated boundaries on non-group blocks return Unsupported. Handle pending media and export errors instead of treating an incomplete frame as ready. Programs without Backdrop channels perform no background capture.

## Clip transitions

A program can also run as a clip-to-clip transition. `transition-scene.ts` puts two image clips on one track, creates a `custom-shader` transition and assigns the program to it with `setCustomShaderProgram`. Attach the transition to the outgoing clip with `setTransition`; its duration and easing are ordinary transition properties.

```ts
channels: [
  { source: 'transition-outgoing' },
  { source: 'transition-incoming' }
];
```

The engine renders both clips into one region and supplies them through these channels. `iProgress` holds the eased progress from 0 to 1, and `iTime` and `iLocalTime` count the seconds since the transition started. A transition runs each frame without state: it accepts empty, `currentPass`, `input` and transition channels. An `input` channel reads an image fill that `setCustomShaderInputs` binds to the transition, such as the matte of a luma wipe. An effect cannot read the transition channels. `shaders/scratch-transition.glsl` tears three claw scratches with dark, ragged edges into the outgoing clip and widens them until the incoming clip fills the frame.

## Canonical sources and licenses

The original Blur, Gray–Scott, and Fluid algorithms retain their canonical GLSL files and pinned upstream sources:

- Blur: Experience Monks/Jam3 `glsl-fast-gaussian-blur`, revision `5dbb6e97aa43d4be9369bdd88e835f47023c5e2a`.
- Gray–Scott: Amanda Ghassaei `gpu-io`, revision `14a60817291f7ffaa68db531de647567ec321a18`.
- Fluid: Pavel Dobryakov `WebGL-Fluid-Simulation`, revision `a2d292931f19d9b3b9f564e23e6c32729d2121c3`.

Frosted Glass uses `frosted-glass-y.glsl`, which combines the canonical Blur kernel in both directions. Vite imports the local shader through `?raw`. Retain the complete copyright and permission text in [THIRD_PARTY_NOTICES.md](shaders/THIRD_PARTY_NOTICES.md) when distributing the example. The example publisher stages the local source files, and Vite emits the same complete notice beside bundled assets.

## Validation scope

Runtime GLSL compilation is included in the engine, including background export engines. No additional compiler package or startup configuration is required. The current Skia path uses rgba16f targets; rgba32f declarations report Unsupported instead of silently losing precision. The ShaderEditor offers rgba16f only.

Current-source cross-platform runtime, scaling, seeking and video-export qualification is still in progress. Earlier engine and compiler results do not qualify the integrated Skia path. Use matching freshly built engine/editor assets when testing this showcase.

## Updated showcase scenes

Rain on Glass is an original shader. Condensed droplets and sliding drops with beaded trails form one height field, and its finite-difference slope bends a sharp view of the backdrop. The glass between drops shows a misted view, magnified 1.25 times and blurred with `showcaseSampleFocus`, because the runtime channels have no mipmaps. Its size, refraction and speed controls remain available.

Elsewhere / Music Promo draws five original glowing lines. Each column moves them by the waveform in `iAudioWaveform`, and each line scales that motion by one band of `iAudioSpectrum`. The effect binds the audio block under `music`, and the engine analyses the track at each frame, so seeking and export show the same picture. The scene runs for the complete track.

Shader Talk / Podcast places two speakers face to face. Each portrait sits in a circle, and light radiates outward from its rim: `iAudioLevel` sets how far it reaches, and `iAudioSpectrum` shapes rays around the rim. Each effect binds its own speaker's audio block, so each glow follows one voice while both tracks play together. The portraits, voices and the 20-second dialogue are generated and fictional; `podcast/provenance.json` records the prompts, the voice descriptions and the cuts.

CRT / Retro Display uses the fourth v4 demo-catalog video, rotated 90 degrees inside a generated television photograph. Screen blending preserves the photographed glass reflections. The generated asset has a sibling provenance record. Vortex Portal and Frosted Glass have been removed from the scene chooser; the standalone Frosted Glass guide remains available.
