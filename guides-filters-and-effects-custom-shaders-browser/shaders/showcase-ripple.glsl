// Original analytic expanding-ring refraction; no feedback or host pointer state.
void mainImage(out vec4 color, in vec2 fragCoord) {
  vec2 uv = showcaseOwnerUV(fragCoord);
  vec2 p = (uv - 0.5) * iBaseFrameSize;
  float unit = min(iBaseFrameSize.x, iBaseFrameSize.y);
  float phase = fract(max(iLocalTime, 0.0) * 0.45);
  float distanceFromCenter = length(p);
  float ring = distanceFromCenter - phase * unit * 0.7;
  float envelope = exp(-pow(ring / max(unit * 0.045, 1.0), 2.0));
  float displacement = sin(ring * 0.22) * envelope * (1.0 - phase) * 9.0;
  vec2 direction = p / max(distanceFromCenter, 0.001);
  color = showcaseSample(uv + direction * displacement / iBaseFrameSize);
}
