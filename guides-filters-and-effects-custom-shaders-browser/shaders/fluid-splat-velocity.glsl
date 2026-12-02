// Compiler prototype fixture. Attribution and licenses: THIRD_PARTY_NOTICES.md.
void mainImage(out vec4 color, in vec2 fragCoord) {
    if (iFrame == 0) { color = vec4(0.0); return; }
    vec2 uv = fragCoord / iResolution.xy;
    float t = iTime;
    vec2 point = vec2(0.5) + 0.22 * vec2(cos(t * 0.7), sin(t * 0.9));
    vec2 delta = uv - point;
    delta.x *= iResolution.x / iResolution.y;
    float amount = exp(-dot(delta, delta) / 0.0015) * iTimeDelta * 60.0;
    color = vec4(texture(iChannel0, uv).rgb + vec3(30.0 * cos(t), 30.0 * sin(t), 0.0) * amount, 1.0);
}
