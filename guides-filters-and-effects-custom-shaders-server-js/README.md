# Custom GLSL shaders in native Node.js

Draft example for the native engine of `@cesdk/node` on a supported GPU. It passes `engine: 'native'`, so initialization fails instead of starting the WASM engine. The WASM engine runs custom shaders in its CPU renderer, which has no integer shift or integer modulo. Node.js 22 or newer is required.

```sh
npm install
npm run dev
```

Optional environment variables:

- `VIDEO_URI`: media URL or absolute `file://` URL for the named video input.
- `OUTPUT_DIR`: output directory, default `output`.
- `IMGLY_LOCAL_ASSETS_URL`: native engine asset root.
- `CESDK_LICENSE`: license configured through the commented initialization line.

The example writes `blur.png`, `feedback-and-backdrop.png` and `feedback-and-backdrop.mp4`. It checks repeated PNG bytes after a backward seek. The shader graph uses saved 60-Hz ticks; the MP4 samples at 30 fps. Group effects, page/local clocks, feedback and padded Backdrop capture use the runtime API directly. Text also uses the existing effect stack; source-free output replaces its finite capture, while `effect-input` includes composed glyph alpha.

The Blur sources and full notices are in `shaders/`. The feedback shader and scene geometry are original example code. There are no default network media inputs.

Runtime GLSL compilation is included in the engine; no additional compiler package or configuration is required. The example uses rgba16f targets. The current Skia executor reports Unsupported for rgba32f declarations rather than reducing precision.

Current-source runtime and decoded video-export qualification is still in progress on each native platform.
