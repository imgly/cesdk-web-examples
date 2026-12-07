// Compiler prototype fixture. Attribution and licenses: THIRD_PARTY_NOTICES.md.
void mainImage(out vec4 color, in vec2 fragCoord) {
    vec2 uv = fragCoord / iResolution.xy;
    if (iFrame == 0) {
        vec2 delta = uv - vec2(0.5);
        float seed = 1.0 - step(0.08, length(delta));
        color = vec4(1.0 - 0.5 * seed, 1.0 * seed, 0.0, 1.0);
        return;
    }
    vec2 px = 1.0 / iChannelResolution[0].xy;
    vec2 state = texture(iChannel0, uv).rg;
    vec2 laplacian = texture(iChannel0, uv + vec2(px.x, 0.0)).rg
        + texture(iChannel0, uv - vec2(px.x, 0.0)).rg
        + texture(iChannel0, uv + vec2(0.0, px.y)).rg
        + texture(iChannel0, uv - vec2(0.0, px.y)).rg - 4.0 * state;
    float reaction = state.x * state.y * state.y;
    float feed = 0.055;
    float removal = 0.062;
    vec2 nextState = state + vec2(0.2097, 0.105) * laplacian
        + vec2(-reaction + feed * (1.0 - state.x), reaction - (removal + feed) * state.y);
    color = vec4(clamp(nextState, 0.0, 1.0), 0.0, 1.0);
}
