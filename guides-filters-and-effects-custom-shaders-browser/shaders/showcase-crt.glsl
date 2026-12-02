// Original tube curvature, scan lines, RGB phosphor triads and vignette.
void mainImage(out vec4 color, in vec2 fragCoord) {
  vec2 uv = showcaseOwnerUV(fragCoord);
  vec2 p = uv * 2.0 - 1.0;
  vec2 warped = p * (1.0 + 0.08 * dot(p, p));
  vec2 sampleUV = warped * 0.5 + 0.5;
  vec4 source = showcaseSample(sampleUV);
  vec2 edge = smoothstep(vec2(0.0), vec2(0.025), sampleUV) *
              (1.0 - smoothstep(vec2(0.975), vec2(1.0), sampleUV));
  float lines = 0.8 + 0.2 * cos(uv.y * iBaseFrameSize.y * 3.14159265);
  float triad = mod(floor(uv.x * iBaseFrameSize.x), 3.0);
  vec3 mask = triad < 1.0 ? vec3(1.0, 0.7, 0.7) : triad < 2.0 ? vec3(0.7, 1.0, 0.7) : vec3(0.7, 0.7, 1.0);
  float vignette = 1.0 - 0.22 * clamp(dot(p, p), 0.0, 1.0);
  source.rgb *= mask * lines * vignette * (0.99 + 0.01 * sin(iLocalTime * 18.0));
  color = source * edge.x * edge.y;
}
