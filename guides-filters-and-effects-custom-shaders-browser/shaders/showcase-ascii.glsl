// Original procedural punctuation glyphs: dot, colon, plus and hash.
void mainImage(out vec4 color, in vec2 fragCoord) {
  vec2 uv = showcaseOwnerUV(fragCoord);
  vec2 p = uv * iBaseFrameSize;
  float cellSize = 2.5 * ASCII_SCALE;
  vec2 cell = floor(p / cellSize);
  vec2 q = fract(p / cellSize);
  vec4 sampled = showcaseSample((cell + 0.5) * cellSize / iBaseFrameSize);
  float luminance = dot(showcaseStraight(sampled), vec3(0.2126, 0.7152, 0.0722));
  float dotGlyph = 1.0 - smoothstep(0.08, 0.14, length(q - vec2(0.5, 0.25)));
  float colonGlyph = max(dotGlyph, 1.0 - smoothstep(0.08, 0.14, length(q - vec2(0.5, 0.7))));
  float vertical = 1.0 - smoothstep(0.055, 0.1, abs(q.x - 0.5));
  float horizontal = 1.0 - smoothstep(0.055, 0.1, abs(q.y - 0.5));
  float hashGlyph = max(1.0 - smoothstep(0.04, 0.09, min(abs(q.x - 0.32), abs(q.x - 0.68))),
                       1.0 - smoothstep(0.04, 0.09, min(abs(q.y - 0.32), abs(q.y - 0.68))));
  float glyph = luminance < 0.18 ? 0.0 : luminance < 0.36 ? dotGlyph :
                luminance < 0.54 ? colonGlyph : luminance < 0.75 ? max(vertical, horizontal) : hashGlyph;
  float margin = smoothstep(0.05, 0.15, min(min(q.x, q.y), min(1.0 - q.x, 1.0 - q.y)));
  float alpha = showcaseSample(uv).a;
  color = showcasePremultiply(vec3(0.18, 1.0, 0.5) * glyph * margin, alpha);
}
