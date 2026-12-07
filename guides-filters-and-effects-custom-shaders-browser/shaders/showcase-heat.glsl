// Original smooth value-noise heat displacement.
void mainImage(out vec4 color, in vec2 fragCoord) {
  vec2 uv = showcaseOwnerUV(fragCoord);
  vec2 p = uv * iBaseFrameSize / 38.0;
  float time = max(iLocalTime, 0.0);
  vec2 noise = vec2(showcaseNoise(p + vec2(time * 0.3, -time * 0.8)),
                    showcaseNoise(p + vec2(7.2, time * 0.55)));
  float envelope = 0.4 + 0.6 * (1.0 - smoothstep(0.0, 1.0, uv.y));
  color = showcaseSample(uv + (noise - 0.5) * 12.0 * envelope / iBaseFrameSize);
}
