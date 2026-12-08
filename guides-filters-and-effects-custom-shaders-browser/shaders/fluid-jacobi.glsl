// Compiler prototype fixture. Attribution and licenses: THIRD_PARTY_NOTICES.md.
void mainImage(out vec4 color, in vec2 fragCoord) {
    vec2 uv = fragCoord / iResolution.xy;
    vec2 px = 1.0 / iChannelResolution[0].xy;
    float pressure = texture(iChannel0, uv - vec2(px.x, 0.0)).r
        + texture(iChannel0, uv + vec2(px.x, 0.0)).r
        + texture(iChannel0, uv + vec2(0.0, px.y)).r
        + texture(iChannel0, uv - vec2(0.0, px.y)).r;
    color = vec4((pressure - texture(iChannel1, uv).r) * 0.25, 0.0, 0.0, 1.0);
}
