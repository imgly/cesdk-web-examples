// Compiler prototype fixture. Attribution and licenses: THIRD_PARTY_NOTICES.md.
void mainImage(out vec4 color, in vec2 fragCoord) {
    if (iFrame == 0) { color = vec4(0.0); return; }
    color = texture(iChannel0, fragCoord / iResolution.xy) * 0.8;
}
