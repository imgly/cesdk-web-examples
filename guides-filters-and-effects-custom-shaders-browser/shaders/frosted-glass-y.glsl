// Tensor product of the canonical MIT five-tap kernel. See THIRD_PARTY_NOTICES.md.
#ifndef GLASS_BLUR_SCALE
#define GLASS_BLUR_SCALE 1.0
#endif
#ifndef GLASS_TINT
#define GLASS_TINT 0.12
#endif
#ifndef GLASS_REFRACTION
#define GLASS_REFRACTION 0.0
#endif
void mainImage(out vec4 color, in vec2 fragCoord) {
    vec2 ownerUV = fragCoord / iResolution.xy;
    // Optical radii use design units, independently of native pixels and animated capture padding.
    ownerUV.x += (GLASS_REFRACTION / iBaseFrameSize.x) * sin(ownerUV.y * 6.28318530718);
    vec2 uv = (ownerUV - iBackdropDomain.xy) / iBackdropDomain.zw;
    vec2 offset = vec2(GLASS_BLUR_SCALE) / (iBaseFrameSize * iBackdropDomain.zw);
    const float positions[5] = float[5](0.0, 1.3846153846, -1.3846153846, 3.2307692308, -3.2307692308);
    const float weights[5] = float[5](0.2270270270, 0.3162162162, 0.3162162162, 0.0702702703, 0.0702702703);
    color = vec4(0.0);
    for (int x = 0; x < 5; ++x) {
        for (int y = 0; y < 5; ++y) {
            vec2 sampleUV = uv + vec2(positions[x], positions[y]) * offset;
            color += texture(iChannel0, sampleUV) * weights[x] * weights[y];
        }
    }
    color.rgb = mix(color.rgb, vec3(0.94, 0.98, 1.0), GLASS_TINT);
}
