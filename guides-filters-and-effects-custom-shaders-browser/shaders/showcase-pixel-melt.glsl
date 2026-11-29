// Original bounded luminance-gated smear, not a full image-wide sort.
void mainImage(out vec4 color, in vec2 fragCoord) {
  vec2 uv = showcaseOwnerUV(fragCoord);
  float time = max(iLocalTime, 0.0);
  float column = floor(uv.x * iBaseFrameSize.x / 5.0);
  vec4 source = showcaseSample(uv);
  float luminance = dot(showcaseStraight(source), vec3(0.2126, 0.7152, 0.0722));
  float gate = smoothstep(0.3, 0.75, luminance);
  float amount = (0.5 + 0.5 * sin(time * 1.8)) * 0.35;
  float displacement = amount * gate * showcaseHash(vec2(column, 7.0));
  float anchor = floor(uv.y * 9.0) / 9.0;
  vec2 warped = vec2(uv.x, mix(uv.y, anchor, smoothstep(0.0, 0.15, displacement)) - displacement);
  color = showcaseSample(warped);
}
