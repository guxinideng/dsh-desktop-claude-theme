#include <metal_stdlib>
#include <SwiftUI/SwiftUI_Metal.h>
using namespace metal;

// 光学参数来自对 iOS 27.2 原生 UITabBar 透镜的公开实测，按本界面的尺寸（透镜高 44）缩到约 0.62 倍。
// 公式参考 liquid_glass_widgets PR #541（MIT）：https://github.com/sdegenaar/liquid_glass_widgets/pull/541
constant float ICON_BEVEL = 7.0, ICON_PULL = -10.8;    // 图标：边缘一圈往里折，像镜子一样翻回来
constant float BAR_BEVEL = 22.0, BAR_PULL = 5.6;       // 底座：往外折，外面的东西被吸进边缘
constant float SPLIT = 2.5, SPLIT_BAND = 8.7;          // 最外圈红蓝错开的距离和宽度

static float capsule(float2 d, float2 r) { return length(float2(max(abs(d.x) - max(r.x - r.y, 0.0), 0.0), d.y)) - r.y; }

// 折射方向：一半沿边缘法线，一半沿内切椭圆法线
static float2 facing(float2 d, float2 r) {
    float2 o = float2(max(abs(d.x) - max(r.x - r.y, 0.0), 0.0) * sign(d.x), d.y);
    float2 e = d / (r * r);
    return normalize(mix(normalize(o + 1e-4), normalize(e + 1e-5), 0.5));
}
static float2 bent(float2 p, float2 c, float2 r, float bevel, float pull) {
    float2 d = p - c;
    float t = clamp(1.0 + capsule(d, r) / bevel, 0.0, 1.0);
    return p + facing(d, r) * pull * (1.0 - sqrt(max(1.0 - t * t, 0.0)));
}
static float2 splitAt(float2 p, float2 c, float2 r) {
    float2 d = p - c, v = float2(d.y / r.y, d.x / r.x);
    float l = length(v);
    return l < 1e-3 ? float2(0) : v / l * SPLIT * 1.355 * clamp(1.0 + capsule(d, r) / SPLIT_BAND, 0.0, 1.0);
}
static half3 weight(float t) { return max(half3(0), 1.0h - abs(half3(t) - half3(1, 0, -1)) / 1.2h); }

// 底座本身：填充 + 细描边。inLens 时底座外面算暗处，折进来就是上下两道暗弧
static half4 bar(float2 p, float2 bc, float2 br, float tone, float inLens) {
    float2 d = p - bc;
    float sd = capsule(d, br);
    float diag = clamp(0.5 - dot(d, normalize(float2(1, 2))) / (br.y * 2.4), 0.0, 1.0);
    float line = clamp(1.0 - abs(sd + 0.5) / 0.75, 0.0, 1.0) * mix(0.10, 0.28, abs(diag * 2.0 - 1.0));
    float fill = 0.085 * clamp(0.5 - sd * 2.0, 0.0, 1.0);
    float a = max(fill, line);
    float shade = inLens * smoothstep(-0.3, 1.2, sd) * mix(0.26, 0.74, tone);
    return half4(half3(tone * a), a + shade * (1.0 - a));
}

[[ stitchable ]] half4 liquidBar(float2 p, half4 color, float2 c, float2 r, float k, float2 bc, float2 br, float tone, float3 base) {
    half4 plain = bar(p, bc, br, tone, 0);
    if (k < 0.01) return plain;
    float2 d = p - c;
    float sd = capsule(d, r);
    float s = exp(-max(sd, 0.0) / 5.0) * mix(0.10, 0.22, tone) * k;                 // 落在外面的影子
    half4 outside = half4(plain.rgb * (1.0 - s), plain.a + (1.0 - plain.a) * s);
    if (sd > 0.6) return outside;
    float2 dir = splitAt(p, c, r);
    half3 rgb = 0, cover = 0, sum = 0;
    for (int i = -3; i <= 3; i++) {
        float t = float(i) / 3.0;
        half3 w = weight(t);
        float2 q = clamp(bent(p + dir * t, c, r, BAR_BEVEL, BAR_PULL * k), c - r, c + r);
        half4 x = bar(q, bc, br, tone, k);
        rgb += x.rgb * w; cover += x.a * w; sum += w;
    }
    rgb /= sum; cover /= sum;
    half a = max3(cover.r, cover.g, cover.b);
    half4 col = half4(rgb + (a - cover) * half3(base), a);
    // 玻璃表面：左上和右下各一道亮边，外加极淡的提亮
    float2 n = facing(d, r);
    float lit = pow(abs(dot(n, normalize(float2(-0.5, -0.86)))), 3.0);
    float rim = clamp(1.0 - abs(sd + 0.7) / 0.9, 0.0, 1.0) * mix(0.14, 0.62, lit) + exp(sd / 2.2) * 0.10 * lit;
    float g = (mix(0.16, 0.045, tone) + rim) * k;
    col = col * half(1.0 - g) + half4(half(g));
    float edge = clamp(1.0 - abs(sd) / 0.6, 0.0, 1.0) * mix(0.16, 0.34, tone) * k;
    col = half4(col.rgb * (1.0 - edge), col.a + (1.0 - col.a) * edge);
    return mix(outside, col, half(clamp(0.5 - sd * 2.0, 0.0, 1.0) * smoothstep(0.0, 0.3, k)));
}

// 镜外的图标：被透镜盖住的部分挖掉
[[ stitchable ]] half4 outsideLens(float2 p, half4 color, float2 c, float2 r, float k) {
    return color * half(1.0 - clamp(0.5 - capsule(p - c, r) * 2.0, 0.0, 1.0) * smoothstep(0.0, 0.3, k));
}

// 镜内的图标：放大过的另一份，边缘翻折并分色
[[ stitchable ]] half4 insideLens(float2 p, SwiftUI::Layer layer, float2 c, float2 r, float k, float3 base) {
    float sd = capsule(p - c, r);
    if (k < 0.01 || sd > 0.5) return half4(0);
    float2 dir = splitAt(p, c, r);
    half3 rgb = 0, cover = 0, sum = 0;
    for (int i = -3; i <= 3; i++) {
        float t = float(i) / 3.0;
        half3 w = weight(t);
        float2 q = bent(p + dir * t, c, r, ICON_BEVEL, ICON_PULL * k);
        half4 x = layer.sample(q) * half(step(capsule(q - c, r), 0.0));
        rgb += x.rgb * w; cover += x.a * w; sum += w;
    }
    rgb /= sum; cover /= sum;
    half a = max3(cover.r, cover.g, cover.b);
    return half4(rgb + (a - cover) * half3(base), a) * half(clamp(0.5 - sd * 2.0, 0.0, 1.0) * smoothstep(0.0, 0.3, k));
}
