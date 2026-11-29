// Compiler prototype fixture. Attribution and licenses: THIRD_PARTY_NOTICES.md.
void mainImage(out vec4 color, in vec2 fragCoord) {
    vec2 uv = fragCoord / iResolution.xy;
    vec2 offset = vec2(0.0, 1.0) / iChannelResolution[0].xy;
    color = texture(iChannel0, uv) * 0.2270270270;
    color += texture(iChannel0, uv + offset * 1.3846153846) * 0.3162162162;
    color += texture(iChannel0, uv - offset * 1.3846153846) * 0.3162162162;
    color += texture(iChannel0, uv + offset * 3.2307692308) * 0.0702702703;
    color += texture(iChannel0, uv - offset * 3.2307692308) * 0.0702702703;
}
