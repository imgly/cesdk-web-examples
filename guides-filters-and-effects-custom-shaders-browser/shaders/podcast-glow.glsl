// Podcast speaker glow: the portrait sits in a circle in the middle of the block, and light radiates outward from
// its rim. The bound voice track drives it: the level sets how far the light reaches, and the spectrum shapes rays
// around the rim, with the bass at the top. GLOW_COLOR comes from the common source, so each speaker has a color.
const float RADIUS = 0.34;
const float PI = 3.14159265;

// The spectrum at s from 0 at the top of the rim to 1 at the bottom. Blending neighbor bands keeps the rays seamless.
float bandAt(float s) {
  float position = clamp(s, 0.0, 1.0) * 31.0;
  int i = int(floor(position));
  return mix(iAudioSpectrum[i], iAudioSpectrum[min(i + 1, 31)], position - float(i));
}

void mainImage(out vec4 color, in vec2 fragCoord) {
  vec2 p = fragCoord / iResolution.xy - 0.5;
  float r = length(p);
  // The circle shows the middle of the portrait.
  vec3 portrait = texture(iChannel0, 0.5 + p * (0.5 / RADIUS)).rgb;

  // Speech has an RMS of about 0.05 to 0.25.
  float level = clamp(iAudioLevel * 4.0, 0.0, 1.0);
  // Mirrored left and right, so the rays stay symmetric.
  float ray = bandAt(abs(atan(p.x, p.y)) / PI);
  float outside = max(r - RADIUS, 0.0);
  float reach = 0.012 + 0.11 * level * (0.35 + 0.65 * ray);
  // Rings travel outward while the speaker talks.
  float rings = mix(1.0, 0.55 + 0.45 * sin(70.0 * outside - 9.0 * iTime), level);
  float glow = exp(-outside / reach) * (0.3 + 0.7 * level) * rings;
  // A silent speaker keeps a dim, breathing rim.
  float idle = (0.22 + 0.06 * sin(2.0 * iTime)) * exp(-outside / 0.01);
  float rim = smoothstep(0.006, 0.0, abs(r - RADIUS)) * (0.45 + 0.55 * level);
  float light = clamp(glow + idle + rim, 0.0, 1.0);

  float inside = smoothstep(RADIUS + 0.002, RADIUS - 0.002, r);
  vec4 halo = vec4(mix(GLOW_COLOR, vec3(1.0), 0.35 * rim), light);
  color = mix(halo, vec4(portrait + GLOW_COLOR * rim, 1.0), inside);
}
