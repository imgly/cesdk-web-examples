// Adapted from the canonical MIT blur-y stage. See THIRD_PARTY_NOTICES.md.
#ifndef GLASS_BLUR_SCALE
#define GLASS_BLUR_SCALE 1.0
#endif
#ifndef GLASS_TINT
#define GLASS_TINT 0.12
#endif
void mainImage(out vec4 color, in vec2 fragCoord) {
    vec2 ownerUV = fragCoord / iResolution.xy;
    vec2 uv = (ownerUV - iBackdropDomain.xy) / iBackdropDomain.zw;
    // Keep the radius in output pixels when animated padding resizes the capture.
    vec2 offset = vec2(0.0, GLASS_BLUR_SCALE) / (iResolution.xy * iBackdropDomain.zw);
    color = texture(iChannel0, uv) * 0.2270270270;
    color += texture(iChannel0, uv + offset * 1.3846153846) * 0.3162162162;
    color += texture(iChannel0, uv - offset * 1.3846153846) * 0.3162162162;
    color += texture(iChannel0, uv + offset * 3.2307692308) * 0.0702702703;
    color += texture(iChannel0, uv - offset * 3.2307692308) * 0.0702702703;
    color.rgb = mix(color.rgb, vec3(0.94, 0.98, 1.0), GLASS_TINT);
}
