// Original analytic CMYK dots, with separate standard print-screen angles.
float showcaseDot(vec2 p, float angle, float coverage) {
  if (coverage <= 0.0) return 0.0;
  if (coverage >= 1.0) return 1.0;
  float c = cos(angle);
  float s = sin(angle);
  vec2 q = fract(vec2(c * p.x - s * p.y, s * p.x + c * p.y) / 7.0) - 0.5;
  float radius = sqrt(clamp(coverage, 0.0, 1.0)) * 0.71;
  return 1.0 - smoothstep(radius - 0.045, radius + 0.045, length(q));
}
void mainImage(out vec4 color, in vec2 fragCoord) {
  vec2 uv = showcaseOwnerUV(fragCoord);
  vec4 sampled = showcaseSample(uv);
  vec3 rgb = clamp(showcaseStraight(sampled), 0.0, 1.0);
  float black = 1.0 - max(rgb.r, max(rgb.g, rgb.b));
  vec3 cmy = (1.0 - rgb - black) / max(1.0 - black, 0.001);
  vec2 p = uv * iBaseFrameSize;
  vec3 ink = vec3(showcaseDot(p, 0.261799, cmy.r),
                  showcaseDot(p, 1.308997, cmy.g),
                  showcaseDot(p, 0.0, cmy.b));
  vec3 paper = (1.0 - ink) * (1.0 - showcaseDot(p, 0.785398, black));
  color = showcasePremultiply(paper, sampled.a);
}
