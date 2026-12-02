# Shader example attribution

These GLSL stages are adapted examples reused by the customer guide and compiler fixtures. Their inclusion does not establish backend or release qualification.

| Files                                        | Source                                                                                                                                                                            | Pinned revision                            | Changes                                                                                                                             |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `blur-x.glsl`, `blur-y.glsl`                 | [Jam3 / Experience Monks glsl-fast-gaussian-blur, 9.glsl](https://github.com/Experience-Monks/glsl-fast-gaussian-blur/blob/5dbb6e97aa43d4be9369bdd88e835f47023c5e2a/9.glsl)       | `5dbb6e97aa43d4be9369bdd88e835f47023c5e2a` | ShaderToy entry point; fixed horizontal/vertical directions; source texture dimensions.                                             |
| `frosted-glass-y.glsl`                       | Same pinned Jam3 / Experience Monks `9.glsl` source above.                                                                                                                        | `5dbb6e97aa43d4be9369bdd88e835f47023c5e2a` | Two-dimensional tensor product of the five-tap kernel; logical blur/refraction; owner-to-padded-domain mapping; fixed tint.         |
| `gray-scott.glsl`, `gray-scott-display.glsl` | [Amanda Ghassaei gpu-io, reaction-diffusion example](https://github.com/amandaghassaei/gpu-io/blob/14a60817291f7ffaa68db531de647567ec321a18/examples/reaction-diffusion/index.js) | `14a60817291f7ffaa68db531de647567ec321a18` | Gray–Scott equations; fixed parameters; analytic initial seed; original color mapping.                                              |
| `fluid-*.glsl`                               | [Pavel Dobryakov WebGL Fluid Simulation, script.js](https://github.com/PavelDoGreat/WebGL-Fluid-Simulation/blob/a2d292931f19d9b3b9f564e23e6c32729d2121c3/script.js)               | `a2d292931f19d9b3b9f564e23e6c32729d2121c3` | Fragment stages expressed through mainImage; analytic emitter; fixed timestep; no bloom, sunrays, demo assets or interactive input. |

All three sources use the MIT license. The following notice applies to their adapted portions:

Copyright (c) 2015 Jam3

Copyright (c) 2020 Amanda Ghassaei

Copyright (c) 2017 Pavel Dobryakov

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Additional Showcase effects

The `showcase-*.glsl` effects, `liquid-glass.glsl`, `audio-glow.glsl` and the shared source in `showcase-effects.ts` are original implementations for this guide. The following links provided visual inspiration.

These references cover Ripple, Heat Haze, Holographic Scanner, Magnifying Lens, Pixel Sorting, ASCII, CMYK Halftone and CRT.

- [Distortion / Shockwave](https://godotshaders.com/shader/distortion/)
- [Distortion collection](https://github.com/lostjared/shaders)
- [Sprite hologram](https://godotshaders.com/shader/sprite-hologram/)
- [Magnifying glass](https://godotshaders.com/shader/magnifying-glass-with-lens-distortion-effect/)
- [Pseudo pixel sorting](https://godotshaders.com/shader/pseudo-pixel-sorting-v2/)
- [ASCII shader](https://godotshaders.com/shader/ascii-shader/)
- [CMYK halftone](https://godotshaders.com/shader/canvas-item-halftone-shader/)
- [CRT display](https://godotshaders.com/shader/crt-display-shader-pixel-mask-scanlines-glow-godot-4-4-1/)

The small bounded kernels intentionally differ from those implementations: Pixel Melt is a pseudo-sort; ASCII uses procedural punctuation rather than a licensed atlas; Halftone uses analytic dots rather than a pattern texture. All animation is a function of `iLocalTime`; no host clock, microphone or random host input is involved. Source images retain their premultiplied alpha.
