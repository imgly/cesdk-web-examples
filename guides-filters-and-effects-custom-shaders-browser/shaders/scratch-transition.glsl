// Three claw scratches tear the outgoing clip open from the top right to the bottom left.
// Their ragged, dark-rimmed edges widen until the incoming clip fills the frame.
// iChannel0 is the outgoing clip, iChannel1 the incoming clip, iProgress the eased progress.

float hash(float n) {
  return fract(sin(n) * 43758.5453);
}

float noise(float x) {
  float i = floor(x);
  float f = fract(x);
  return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f));
}

// Distance to the torn edge of one scratch in UV units; negative inside the opening.
float scratch(vec2 uv, float offset, float reach, float open) {
  vec2 along = normalize(vec2(1.0, 1.4));
  vec2 across = vec2(-along.y, along.x);
  vec2 local = uv - vec2(0.5 + offset, 0.5);
  float t = dot(local, along);
  float ragged = 0.55 + 0.45 * noise(t * 38.0 + offset * 17.0) +
                 0.2 * noise(t * 140.0 - offset * 9.0);
  // The claw tip moves down from the top right; below it the scratch is closed.
  float tip = smoothstep(reach - 0.08, reach, t);
  float halfWidth = open * ragged * tip;
  return halfWidth > 0.0 ? abs(dot(local, across)) - halfWidth : 1.0;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = fragCoord / iResolution.xy;
  vec4 outgoing = texture(iChannel0, uv);
  vec4 incoming = texture(iChannel1, uv);
  float reach = mix(0.9, -0.9, smoothstep(0.0, 0.3, iProgress));
  float open = 0.006 + pow(smoothstep(0.15, 1.0, iProgress), 3.0);
  float edge = min(scratch(uv, -0.28, reach, open),
                   min(scratch(uv, 0.0, reach, open), scratch(uv, 0.28, reach, open)));
  vec4 color = edge < 0.0 ? incoming : outgoing;
  // A dark rim follows the torn edge and fades out as the scratches merge.
  float rim = (1.0 - smoothstep(0.0, 0.012, abs(edge))) * (1.0 - smoothstep(0.8, 1.0, iProgress));
  color.rgb = mix(color.rgb, vec3(0.02), rim);
  fragColor = iProgress >= 1.0 ? incoming : color;
}
