// Compiler prototype fixture. Attribution and licenses: THIRD_PARTY_NOTICES.md.
void mainImage(out vec4 color, in vec2 fragCoord) {
    vec3 dye = texture(iChannel0, fragCoord / iResolution.xy).rgb;
    color = vec4(max(dye, vec3(0.0)), 1.0);
}
