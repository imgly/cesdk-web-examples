// Compiler prototype fixture. Attribution and licenses: THIRD_PARTY_NOTICES.md.
void mainImage(out vec4 color, in vec2 fragCoord) {
    vec2 uv = fragCoord / iResolution.xy;
    vec2 px = 1.0 / iChannelResolution[0].xy;
    float left = texture(iChannel0, uv - vec2(px.x, 0.0)).x;
    float right = texture(iChannel0, uv + vec2(px.x, 0.0)).x;
    float top = texture(iChannel0, uv + vec2(0.0, px.y)).y;
    float bottom = texture(iChannel0, uv - vec2(0.0, px.y)).y;
    vec2 center = texture(iChannel0, uv).xy;
    if (uv.x - px.x < 0.0) left = -center.x;
    if (uv.x + px.x > 1.0) right = -center.x;
    if (uv.y + px.y > 1.0) top = -center.y;
    if (uv.y - px.y < 0.0) bottom = -center.y;
    color = vec4(0.5 * (right - left + top - bottom), 0.0, 0.0, 1.0);
}
