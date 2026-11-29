// Original liquid-glass lens: a power-eight superellipse slab that bends, blurs and lights the
// backdrop. The lens lives in a GLASS_REFERENCE_SIZE frame, so it stretches with the owner block.
const float LENS_HALF = 0.315625 * GLASS_REFERENCE_HEIGHT; // reference units, center to rim
const float RIM_PULL = 0.4927; // part of the radius that the rim samples inward

vec4 glassBackdrop(vec2 ownerUV) {
  return texture(iChannel0, (ownerUV - iBackdropDomain.xy) / iBackdropDomain.zw);
}

// Additive glass light: a base sheen, a sky gradient over the upper half, a bevel that darkens
// the upper rim and brightens the lower rim, and a thin specular line just inside the edge.
float glassLight(vec2 lensPoint, float level8, float rimDistance) {
  float height = clamp(lensPoint.y / 0.62, -1.0, 1.0);
  float bevel = max(-0.187 * height * max(level8 - 0.43, 0.0), -0.048);
  float line = max(min((rimDistance + 0.0009) / 0.00724, (0.01354 - rimDistance) / 0.0072), 0.0);
  return 0.0984 + 0.1 * max(height, 0.0) + bevel + 0.169 * line;
}

void mainImage(out vec4 color, in vec2 fragCoord) {
  vec2 ownerUV = iOutputDomain.xy + (fragCoord / iResolution.xy) * iOutputDomain.zw;
  vec4 behind = glassBackdrop(ownerUV);
  vec2 lensPoint = (ownerUV - 0.5) * GLASS_REFERENCE_SIZE / LENS_HALF;
  vec2 square = lensPoint * lensPoint;
  vec2 fourth = square * square;
  float level8 = dot(fourth * fourth, vec2(1.0));
  float rimDistance = 1.0 - pow(level8, 0.125);
  // Coverage is in lens units, so the edge softness scales with the block like the shape.
  float cover = smoothstep(-0.002, 0.003, rimDistance);
  if (cover <= 0.0) {
    color = behind;
    return;
  }
  vec2 bent = 0.5 + (ownerUV - 0.5) * (1.0 - GLASS_REFRACTION * RIM_PULL * level8);
  // Blur taps are design units apart, independent of the output resolution.
  vec2 tap = vec2(GLASS_BLUR) / iBaseFrameSize;
  vec4 sum = vec4(0.0);
  for (int y = -4; y <= 4; ++y) {
    for (int x = -4; x <= 4; ++x) {
      sum += glassBackdrop(bent + vec2(float(x), float(y)) * tap);
    }
  }
  color = mix(behind, sum / 81.0, cover);
  // Light adds to straight color, so the result stays premultiplied with the backdrop alpha.
  float lightCover = smoothstep(-0.0011, 0.0043, rimDistance);
  float light = GLASS_LIGHTING * glassLight(lensPoint, level8, rimDistance) * lightCover;
  color.rgb = min(color.rgb + light * color.a, vec3(color.a));
}
