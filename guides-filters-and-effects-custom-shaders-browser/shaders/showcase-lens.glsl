// Original radial magnifying lens. Outside its radius the source is unchanged.
void mainImage(out vec4 color, in vec2 fragCoord) {
  vec2 uv = showcaseOwnerUV(fragCoord);
  float unit = min(iBaseFrameSize.x, iBaseFrameSize.y);
  vec2 p = (uv - 0.5) * iBaseFrameSize / unit;
  float radius = 0.46;
  float mask = 1.0 - smoothstep(radius * 0.8, radius, length(p));
  vec2 warped = 0.5 + (uv - 0.5) * mix(1.0, 0.52, mask);
  color = showcaseSample(warped);
}
