// Original cyan scanner with deterministic bands and scan line.
void mainImage(out vec4 color, in vec2 fragCoord) {
  vec2 uv = showcaseOwnerUV(fragCoord);
  vec2 p = uv * iBaseFrameSize;
  float time = max(iLocalTime, 0.0);
  float band = floor(p.y / 18.0);
  float burst = step(0.94, showcaseHash(vec2(band, floor(time * 9.0))));
  vec4 source = showcaseSample(uv + vec2(burst * sin(band) * 5.0 / iBaseFrameSize.x, 0.0));
  vec3 rgb = showcaseStraight(source);
  float luminance = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
  float lines = 0.76 + 0.24 * cos(p.y * 3.14159265);
  float scanner = exp(-pow((uv.y - fract(time * 0.3)) / 0.045, 2.0));
  vec3 ink = vec3(0.12, 0.85, 1.0) * (0.18 + luminance * 0.82) * lines;
  color = showcasePremultiply(ink + vec3(0.15, 0.35, 0.4) * scanner, source.a);
}
