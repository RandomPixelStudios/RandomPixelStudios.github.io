#version 300 es
// Die Scheibe waehrend einer Treffer-Animation: Kamerafahrt mit
// Bewegungsunschaerfe, Licht der Explosion auf dem Relief, Risse, Energie
// auf den Draehten, Druckwelle, Hitzeflimmern, Strudel und Sog.
precision highp float;
precision highp sampler2D;
uniform vec2 uView; // height in pixels, size of one pixel
vec2 fragAt() { return vec2(gl_FragCoord.x, uView.x - gl_FragCoord.y) * uView.y; }

uniform vec2 uCenter;
uniform float uRadius;
uniform vec3 uH0; // Zeilen der Abbildung Bildschirm -> Scheibe
uniform vec3 uH1;
uniform vec3 uH2;
uniform vec2 uHit;
uniform float uTime;  // Sekunden seit dem Hauptschlag, vorher negativ
uniform float uSince; // seit dem ersten Einschlag
uniform float uBlur;
uniform float uKind;
uniform vec3 uA;
uniform vec3 uB;
uniform float uPower;
uniform sampler2D uBoard;
out vec4 fragColor;

const float PI = 3.14159265;

vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i).x, hash2(i + vec2(1.0, 0.0)).x, f.x),
             mix(hash2(i + vec2(0.0, 1.0)).x, hash2(i + vec2(1.0, 1.0)).x, f.x),
             f.y);
}

vec2 toBoard(vec2 s) {
  vec3 q = vec3(uCenter + s * uRadius, 1.0);
  return vec2(dot(uH0, q), dot(uH1, q)) / dot(uH2, q);
}

vec3 tap(vec2 b) {
  vec4 c = texture(uBoard, clamp(b / 2.7 + 0.5, 0.0, 1.0));
  // Wand hinter der Scheibe
  float w = 0.75 + 0.25 * noise(b * vec2(3.0, 40.0));
  return c.rgb + (1.0 - c.a) * vec3(0.060, 0.038, 0.026) * w;
}

// Abstand zur naechsten Bruchkante (Voronoi).
float crackEdge(vec2 p) {
  vec2 n = floor(p), f = fract(p), mr = vec2(0.0), mg = vec2(0.0);
  float md = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 r = g + hash2(n + g) - f;
      float d = dot(r, r);
      if (d < md) { md = d; mr = r; mg = g; }
    }
  }
  md = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = mg + vec2(float(i), float(j));
      vec2 r = g + hash2(n + g) - f;
      vec2 d = r - mr;
      if (dot(d, d) > 0.0001) md = min(md, dot(0.5 * (mr + r), normalize(d)));
    }
  }
  return md;
}

float wire(vec2 b) {
  float r = length(b);
  float f = fract(atan(b.x, -b.y) * 10.0 / PI);
  float spoke = abs(f - 0.5) * r * PI / 10.0;
  if (r < 0.094) spoke = 1.0;
  float d = min(abs(r - 0.037), abs(r - 0.094));
  d = min(d, min(abs(r - 0.582), abs(r - 0.629)));
  d = min(d, min(abs(r - 0.953), abs(r - 1.0)));
  return min(d, spoke) + step(1.02, r);
}

void main() {
  vec2 s = (fragAt().xy - uCenter) / uRadius;
  float r = length(s) + 1e-4;
  vec2 dir = s / r;
  float t = max(uTime, 0.0);
  float on = step(0.0, uTime);
  vec2 q = s;
  float split = 0.0;

  // Druckwelle bricht das Bild wie eine Linse.
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float delay = uKind < 0.5 ? 0.17 * fi : (uKind < 1.5 ? 0.55 * fi : 9.0 * fi);
    if (uKind > 0.5 && i == 2) delay = 9.0;
    float tt = uTime - delay;
    if (tt > 0.0) {
      float rad = 3.0 * (1.0 - exp(-tt * 2.6));
      float w = exp(-pow((r - rad) / 0.17, 2.0)) * exp(-tt * 2.0) * uPower;
      q -= dir * w * 0.20;
      split += w * 0.035;
    }
  }
  if (uKind < 0.5 || uKind > 3.5) {
    // Hitze flimmert nach oben.
    vec2 h = vec2(noise(s * 9.0 + vec2(0.0, uTime * 7.0)), noise(s * 9.0 + 40.0 + vec2(0.0, uTime * 7.0))) - 0.5;
    q += h * 0.045 * on * exp(-r * 0.7) * exp(-t * 0.8);
  } else if (uKind > 1.5 && uKind < 2.5) {
    // Strudel dreht die Scheibe um das Bull und federt zurueck.
    float a = 5.2 * exp(-r * 1.9) * (1.0 - exp(-t * 5.0)) * exp(-t * 1.0) * on;
    q = vec2(cos(a) * q.x - sin(a) * q.y, sin(a) * q.x + cos(a) * q.y);
  } else if (uKind > 2.5 && uKind < 3.5 && uTime < 0.0 && uSince > 0.0) {
    // Sog: Alles faellt in die Mitte, kurz bevor sie explodiert.
    float g = clamp(1.0 + uTime / 0.40, 0.0, 1.0);
    g = g * g;
    float a = g * 1.6 * exp(-r * 1.3);
    q = vec2(cos(a) * q.x - sin(a) * q.y, sin(a) * q.x + cos(a) * q.y);
    q += dir * g * 0.75 * exp(-r * 0.8);
    split += 0.03 * g;
  }

  vec3 c;
  if (uBlur > 0.004) {
    c = vec3(0.0);
    float jitter = hash2(fragAt().xy * 0.37).x;
    for (int i = 0; i < 9; i++) {
      float k = 1.0 - uBlur * (float(i) + jitter) / 9.0;
      c += tap(toBoard(q * k));
    }
    c /= 9.0;
  } else if (split > 0.001) {
    c = vec3(tap(toBoard(q + dir * split)).r, tap(toBoard(q)).g,
             tap(toBoard(q - dir * split)).b);
  } else {
    c = tap(toBoard(q));
  }

  vec2 b = toBoard(q);
  vec2 d = b - uHit;
  float dist = length(d);

  if (uSince > 0.0) {
    // Relief aus der Helligkeit, beleuchtet vom Einschlag.
    vec3 l3 = vec3(0.3, 0.5, 0.2);
    float l0 = dot(c, l3);
    vec2 g = vec2(dot(tap(b + vec2(0.006, 0.0)), l3) - l0,
                  dot(tap(b + vec2(0.0, 0.006)), l3) - l0);
    vec3 n = normalize(vec3(-g * 2.6, 1.0));
    float dark = mix(0.55, 0.20, smoothstep(0.0, 0.25, uTime));
    float flick = 0.86 + 0.14 * noise(vec2(uTime * 13.0, 3.0));
    float glow = uTime < 0.0 ? 0.35 * exp(-uSince * 3.0)
                             : (0.40 + 2.4 * exp(-t * 2.6)) * flick;
    float lam = max(0.0, dot(n, normalize(vec3(-d, 0.32))));
    vec3 lamp = mix(uA, uB, 0.55) + 0.25;
    vec3 base = c;
    c = base * dark * smoothstep(0.0, 0.05, uSince + 0.02);
    c += base * lamp * glow * uPower * lam * 1.5 / (0.35 + 3.2 * dist * dist);

    // Risse, aus denen es glueht. Double und Bull bleiben heil.
    float cr = (uKind < 0.5 || uKind > 2.5) ? 1.0 : 0.0;
    float ct = uKind > 2.5 && uKind < 3.5 ? uSince : t;
    if (cr > 0.5 && ct > 0.0) {
      float reach = (uKind < 0.5 ? 0.42 : 0.62) * (1.0 - exp(-ct * 9.0));
      if (dist < reach) {
        float e = crackEdge(d * 8.0 + 11.3 + 0.35 * noise(d * 22.0));
        float wdt = 0.075 * (1.0 - dist / reach);
        float line = smoothstep(wdt, wdt * 0.35, e);
        float halo = exp(-e * 9.0) * (1.0 - dist / reach);
        float hot = 0.35 + 0.65 * exp(-t * 0.9);
        float vein = 0.6 + 0.4 * noise(d * 14.0 - uTime * 2.0);
        c = mix(c, vec3(0.015, 0.006, 0.004), line * 0.9);
        c += (mix(uA, uB, 0.7) * 2.2 + 0.5) * line * hot * vein;
        c += uA * halo * 0.75 * hot * vein;
      }
      // Brandfleck
      if (uKind < 0.5 || uKind > 3.5) {
        c *= 1.0 - 0.55 * smoothstep(0.34, 0.05, dist + 0.10 * noise(b * 18.0)) * on;
      }
    }

    // Energie laeuft vom Einschlag ueber die Draehte.
    float wd = wire(b);
    float wave = uSince * 1.9;
    float front = exp(-pow((dist - wave) * 4.5, 2.0)) * exp(-uSince * 1.1);
    float trail = smoothstep(wave, wave - 0.5, dist) * exp(-uSince * 2.3) * 0.5;
    float live = 0.0;
    if (uKind > 0.5 && uKind < 1.5) {
      float z = noise(b * 13.0 + floor(uTime * 16.0) * 3.7);
      live = smoothstep(0.55, 0.9, z) * exp(-dist * 1.5) * exp(-t * 0.9) * 2.4 * on;
    }
    float w = exp(-wd * 260.0) * 1.7 + exp(-wd * 38.0) * 0.38;
    c += (uB * 1.2 + uA * 0.5 + 0.35) * w * (front * 2.2 + trail + live);
  }

  // Double: Der Einschlag zuendet den Ring, zwei Lichtkoepfe rasen herum.
  if (uKind > 0.5 && uKind < 1.5 && uTime > 0.0) {
    float lb = length(b) + 1e-4;
    float ang = acos(clamp(dot(b / lb, normalize(uHit)), -1.0, 1.0));
    float head = PI * clamp(t / 0.55, 0.0, 1.0);
    float lit = smoothstep(head + 0.02, head - 0.10, ang);
    float rd = abs(lb - 0.976);
    float fade = exp(-max(t - 0.55, 0.0) * 0.75);
    float flow = 0.70 + 0.30 * sin(ang * 17.0 - t * 30.0) * noise(vec2(ang * 5.0, t * 6.0));
    vec3 glow = uB * 0.85 + uA * 0.40;
    c += texture(uBoard, clamp(b / 2.7 + 0.5, 0.0, 1.0)).rgb * glow * lit * exp(-rd * 3.6) * 0.8 * fade;
    c += glow * lit * flow * fade * (smoothstep(0.030, 0.016, rd) * 0.85 + exp(-rd * 26.0) * 0.55 + exp(-rd * 7.0) * 0.14);
    float tip = exp(-pow((ang - head) * 6.0, 2.0)) * step(t, 0.62);
    c += (glow + 0.5) * tip * (exp(-rd * 24.0) * 1.8 + exp(-rd * 8.0) * 0.35);
  }

  // Beim Bullseye reisst die Scheibe von der Mitte her weg; die Stuecke
  // zeichnet hit_effect.dart. Dahinter glimmt die Wand.
  if (uKind > 2.5 && uKind < 3.5 && uTime > 0.0) {
    float gone = smoothstep(0.03, -0.03, dist - uTime * 5.0);
    vec3 wall = vec3(0.050, 0.028, 0.020) * (0.6 + 0.8 * noise(b * vec2(3.0, 40.0)));
    float ember = 0.5 + 0.5 * noise(b * 5.0 + uTime);
    wall += uA * (0.55 * exp(-t * 1.1) + 0.06) * exp(-dist * 1.4) * ember;
    c = mix(c, wall, gone);
  }

  // Rand abdunkeln
  c *= 1.0 - 0.72 * (uKind > 0.5 && uKind < 1.5 && uTime > 0.0
      ? smoothstep(1.1, 2.2, length(b)) : smoothstep(0.7, 2.3, r));
  fragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
