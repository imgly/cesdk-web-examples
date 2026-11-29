// Compiler prototype fixture. Attribution and licenses: THIRD_PARTY_NOTICES.md.
void mainImage(out vec4 color, in vec2 fragCoord) {
    vec2 uv = fragCoord / iResolution.xy;
    vec2 velocity = texture(iChannel0, uv).xy;
    vec2 previousUv = uv - iTimeDelta * velocity / iChannelResolution[0].xy;
    color = texture(iChannel1, previousUv) / (1.0 + 1.0 * iTimeDelta);
}
