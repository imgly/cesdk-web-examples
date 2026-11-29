// Original rain on a misted window. Condensed droplets and sliding drops form one height field;
// its slope bends a sharp view of the backdrop, and the glass between drops stays fogged.
// All motion is a function of iLocalTime scaled by RAIN_SPEED.
// Mist blur level for showcaseSampleFocus; its footprint is counted in channel texels.
const float FOG_FOCUS = 3.0;
// The pane shows the backdrop magnified 1.25 times around the owner center.
const float PANE_ZOOM = 0.8;
const float TAU = 6.2831853;

// Three values from one hash: scaling before fract spreads the digits apart.
vec3 rainHash3(vec2 cell) {
  return fract(showcaseHash(cell) * vec3(1.0, 31.7, 257.3));
}

// Compact metaball weight: 1 at the center, 0 from distance 1 on.
float rainBall(vec2 delta, float radius) {
  float inside = max(1.0 - dot(delta, delta) / (radius * radius), 0.0);
  return inside * inside;
}

// Condensed droplets, at most one per cell, growing and evaporating on their own cycle.
// Returns a spherical-cap height in cell units, so the bend grows toward the rim.
float rainCondensation(vec2 p, float time, float cellSize, float seed, float emptyShare) {
  vec2 q = p / cellSize;
  vec2 cell = floor(q);
  vec3 h = rainHash3(cell + seed);
  float life = fract(time * 0.1 + h.z * 5.0);
  float present = step(emptyShare, h.x) * smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.55, 1.0, life));
  float radius = mix(0.08, 0.3, h.y * h.y * h.y);
  vec2 offset = rainHash3(cell + seed + 0.5).yz - 0.5;
  vec2 center = cell + 0.5 + offset * (0.95 - 2.0 * radius);
  float d = length(q - center) / radius;
  return present * radius * sqrt(max(1.0 - d * d, 0.0));
}

// Sliding drops: each column cell holds one irregular drop of three merged balls. It slips down
// in jerks and leaves beads of different sizes behind. Returns a metaball field.
float rainSliding(vec2 p, float time, vec2 cellSize, float seed, out float trail) {
  vec2 q = p / cellSize;
  float column = floor(q.x);
  vec3 c = rainHash3(vec2(column, seed));
  q.y += c.z * 7.0;
  vec2 cell = floor(q);
  vec3 h = rainHash3(cell + seed * 3.1);
  vec2 local = q - cell;
  float aspect = cellSize.y / cellSize.x;
  float phase = fract(time * (0.12 + 0.1 * c.y) + h.x);
  // Stick and slip; the ripple amplitude keeps the travel monotonic.
  float travel = phase + 0.045 * sin(phase * TAU * 3.0 + h.y * TAU);
  float dropY = 0.76 - 0.52 * travel;
  float dropX = 0.5 + (c.x - 0.5) * 0.1 + 0.03 * sin(dropY * 11.0 + h.z * TAU);
  // Local frame in cell-width units on both axes.
  vec2 d = vec2(local.x - dropX, (local.y - dropY) * aspect);
  float radius = mix(0.15, 0.24, h.y);
  vec3 g = rainHash3(cell + seed * 5.7 + 0.5);
  float field = rainBall(d, radius) +
                rainBall(d - (g.xy - 0.5) * radius * 2.0, radius * mix(0.55, 0.9, g.z)) +
                rainBall(d - vec2(g.z - 0.5, g.x - 0.2) * radius * 1.8, radius * mix(0.45, 0.75, g.y));
  // Beads above the drop: one per slot, random size, shrinking as they dry.
  float behind = (local.y - dropY) * aspect;
  float slot = floor(behind / 0.22);
  vec3 b = rainHash3(vec2(slot, column + seed * 13.0) + cell.y * 0.37);
  float slotY = (slot + 0.5 + (b.x - 0.5) * 0.4) * 0.22;
  float dry = 1.0 - smoothstep(0.2, aspect * 0.75, behind);
  float beadRadius = radius * mix(0.2, 0.5, b.y) * dry * step(0.35, b.z);
  vec2 beadDelta = vec2(local.x - dropX - (b.z - 0.5) * 0.05, behind - slotY);
  float roomAbove = (1.0 - dropY) * aspect - slotY - beadRadius;
  field += rainBall(beadDelta, max(beadRadius, 0.001)) * step(radius, behind) * step(0.0, roomAbove) * dry;
  // New drops swell in and old ones thin out, so no drop pops at the cell ends.
  field *= smoothstep(0.0, 0.08, phase) * (1.0 - smoothstep(0.9, 1.0, phase));
  trail = step(0.0, behind) * dry * (1.0 - smoothstep(radius * 0.3, radius * 0.8, abs(local.x - dropX)));
  return field;
}

// Glass height in design units; trail reports where sliding drops wiped the mist.
float rainHeight(vec2 p, float time, out float trail) {
  float trailA;
  float trailB;
  float scale = RAIN_SCALE;
  float sliding = max(rainSliding(p, time, vec2(46.0, 92.0) * scale, 1.0, trailA),
                      rainSliding(p + vec2(23.0, 0.0) * scale, time * 0.85, vec2(64.0, 118.0) * scale, 7.0, trailB));
  trail = max(trailA, trailB);
  float slidingHeight = smoothstep(0.2, 1.1, sliding) * 6.0 * scale;
  float droplets = max(max(rainCondensation(p, time, 7.0 * scale, 11.0, 0.6) * 7.0,
                           rainCondensation(p, time, 13.0 * scale, 0.0, 0.3) * 13.0),
                       rainCondensation(p, time, 23.0 * scale, 5.0, 0.3) * 23.0) * scale;
  return max(slidingHeight, droplets);
}

void mainImage(out vec4 color, in vec2 fragCoord) {
  vec2 uv = showcaseOwnerUV(fragCoord);
  if (RAIN_REFRACTION <= 0.0) {
    color = showcaseSample(uv);
    return;
  }
  float time = max(iLocalTime, 0.0) * RAIN_SPEED;
  vec2 p = uv * iBaseFrameSize;
  float trail;
  float unused;
  float e = 0.35 * RAIN_SCALE;
  float height = rainHeight(p, time, trail);
  vec2 slope = vec2(rainHeight(p + vec2(e, 0.0), time, unused) - height,
                    rainHeight(p + vec2(0.0, e), time, unused) - height) / e;
  float water = smoothstep(0.02, 0.3, height);
  vec2 pane = 0.5 + (uv - 0.5) * PANE_ZOOM;
  vec2 bend = -slope * 26.0 * RAIN_REFRACTION / iBaseFrameSize;
  vec4 mist = showcaseSampleFocus(pane, FOG_FOCUS * (1.0 - 0.6 * trail));
  vec4 drop = showcaseSample(pane + bend);
  color = mix(mist, drop, water);
}
