// Compiler prototype fixture. Attribution and licenses: THIRD_PARTY_NOTICES.md.
void mainImage(out vec4 color, in vec2 fragCoord) {
    vec2 uv = fragCoord / iResolution.xy;
    vec2 px = 1.0 / iChannelResolution[0].xy;
    float left = texture(iChannel0, uv - vec2(px.x, 0.0)).r;
    float right = texture(iChannel0, uv + vec2(px.x, 0.0)).r;
    float top = texture(iChannel0, uv + vec2(0.0, px.y)).r;
    float bottom = texture(iChannel0, uv - vec2(0.0, px.y)).r;
    color = vec4(texture(iChannel1, uv).xy - vec2(right - left, top - bottom), 0.0, 1.0);
}
