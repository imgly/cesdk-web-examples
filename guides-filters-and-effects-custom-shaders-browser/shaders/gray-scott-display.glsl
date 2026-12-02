// Compiler prototype fixture. Attribution and licenses: THIRD_PARTY_NOTICES.md.
void mainImage(out vec4 color, in vec2 fragCoord) {
    float chemical = texture(iChannel0, fragCoord / iResolution.xy).g;
    color = vec4(mix(vec3(0.015, 0.025, 0.08), vec3(0.1, 0.85, 0.7), clamp(chemical * 3.0, 0.0, 1.0)), 1.0);
}
