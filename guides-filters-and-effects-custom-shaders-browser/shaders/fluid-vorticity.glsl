// Compiler prototype fixture. Attribution and licenses: THIRD_PARTY_NOTICES.md.
void mainImage(out vec4 color, in vec2 fragCoord) {
    vec2 uv = fragCoord / iResolution.xy;
    vec2 px = 1.0 / iChannelResolution[1].xy;
    float left = texture(iChannel1, uv - vec2(px.x, 0.0)).r;
    float right = texture(iChannel1, uv + vec2(px.x, 0.0)).r;
    float top = texture(iChannel1, uv + vec2(0.0, px.y)).r;
    float bottom = texture(iChannel1, uv - vec2(0.0, px.y)).r;
    float center = texture(iChannel1, uv).r;
    vec2 force = 0.5 * vec2(abs(top) - abs(bottom), abs(right) - abs(left));
    force /= length(force) + 0.0001;
    force *= 30.0 * center;
    force.y *= -1.0;
    vec2 velocity = clamp(texture(iChannel0, uv).xy + force * iTimeDelta, -1000.0, 1000.0);
    color = vec4(velocity, 0.0, 1.0);
}
