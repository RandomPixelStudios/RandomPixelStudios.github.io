#version 300 es
// Energie der Treffer-Animationen, liegt ueber der Scheibe.
// Art: 0 Feuer (Triple), 1 Blitze (Double), 2 Wirbel (Single Bull),
//      3 Supernova (Bullseye), 4 goldene Explosion (180)
// Feuerbaelle stammen aus einer Stroemungssimulation (tool/menu_images/fire.py):
// 6x6 Bilder, R = Glut, G = Licht auf dem Rauch, B = Durchsicht.
// Wird in halber Aufloesung gerechnet. Alpha deckt ab: Rauch verdunkelt.
precision highp float;
precision highp sampler2D;
uniform vec2 uView; // height in pixels, size of one pixel
vec2 fragAt() { return vec2(gl_FragCoord.x, uView.x - gl_FragCoord.y) * uView.y; }

uniform vec2 uCenter;
uniform float uRadius;
uniform float uTime; // Sekunden seit dem Hauptschlag, beim Sog negativ
uniform float uKind;
uniform vec3 uA;
uniform vec3 uB;
uniform vec2 uSpot; // Double: zweiter Einschlag, relativ zur Mitte
uniform sampler2D uFire;
out vec4 fragColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 345.45));
  p += dot(p, p + 34.345);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3;
    a *= 0.5;
  }
  return v;
}

vec3 ramp(float x) {
  return uA * smoothstep(0.0, 0.55, x) + uB * smoothstep(0.35, 0.95, x) +
         vec3(1.0, 0.95, 0.85) * smoothstep(0.9, 1.8, x);
}

float shock(float r, float t, float width) {
  if (t < 0.0) return 0.0;
  float d = (r - 3.0 * (1.0 - exp(-t * 2.6))) / width;
  return exp(-d * d) * exp(-t * 2.4);
}

vec3 cell(vec2 uv, float n) {
  vec2 at = vec2(mod(n, 6.0), floor(n / 6.0));
  return texture(uFire, (at + clamp(uv, 0.01, 0.99)) / 6.0).rgb;
}

// Ein Feuerball, [age] 0..1. rgb = Licht, a = verdeckt den Hintergrund.
vec4 fireball(vec2 p, float size, float turn, float age) {
  if (age <= 0.0 || age >= 1.0) return vec4(0.0);
  float cs = cos(turn), sn = sin(turn);
  vec2 q = vec2(cs * p.x - sn * p.y, sn * p.x + cs * p.y) / size;
  float rim = smoothstep(1.0, 0.72, length(q));
  if (rim <= 0.0) return vec4(0.0);
  // Die ersten Bilder sind winzig, die letzten nur noch Dunst.
  float f = 3.0 + age * 21.0;
  vec3 v = mix(cell(q * 0.5 + 0.5, floor(f)), cell(q * 0.5 + 0.5, floor(f) + 1.0), fract(f));
  float fade = smoothstep(1.0, 0.7, age);
  float heat = v.r * mix(0.55, 1.0, rim);
  // Schwarzkoerper: dunkelrote Raender, gelber Kern, weisse Spitzen
  vec3 col = uA * 1.6 * heat + uB * 1.3 * pow(heat, 1.6) +
             vec3(0.80, 0.85, 0.95) * pow(heat, 3.4);
  if (uKind > 0.5 && uKind < 1.5) {
    // Plasma: violette Raender, blauer Koerper, nur die Spitzen weiss
    col = uA * 0.85 * heat + uB * 0.75 * pow(heat, 2.2) + vec3(0.7, 0.6, 0.4) * pow(heat, 9.0);
  }
  col += (vec3(0.17, 0.155, 0.15) + 0.10 * uA) * v.g;
  float solid = max(1.0 - v.b, smoothstep(0.12, 0.5, v.r)) * rim * smoothstep(1.0, 0.7, age);
  // main() staucht die Helligkeit; hier vorab umkehren, sonst wird alles flau.
  col = -log(1.0 - clamp(col, 0.0, 1.0) * 0.985) / 1.2 * solid;
  return vec4(col, solid);
}

void over(inout vec4 c, vec4 f) {
  c.rgb = c.rgb * (1.0 - f.a) + f.rgb;
  c.a = 1.0 - (1.0 - c.a) * (1.0 - f.a);
}

// Drei Feuerbaelle nacheinander, jeder groesser und anders gedreht.
vec4 fire(vec2 p, float r, vec2 dir, float t) {
  vec4 c = vec4(0.0);
  vec2 up = vec2(0.0, 0.16 * t);
  over(c, fireball(p + up + vec2(0.30, 0.20), 1.35, 2.1, (t - 0.17) / 1.7));
  over(c, fireball(p + up + vec2(-0.32, 0.30), 1.55, 4.0, (t - 0.34) / 1.9));
  over(c, fireball(p + up, 1.45, 0.0, t / 1.55));
  // Danach brennt das Feld noch nach.
  vec2 q = vec2(p.x, p.y + t * 1.9);
  float n = fbm(q * 2.9 + vec2(fbm(q * 2.1 - t * 0.7), 0.0) * 2.4);
  float body = exp(-p.x * p.x * 9.0) * smoothstep(0.2, -0.1, p.y) * smoothstep(-1.7 * n - 0.3, -0.1, p.y);
  c.rgb += ramp(body * n * 2.2 * smoothstep(0.5, 1.1, t) * exp(-t * 0.25));
  return c;
}

// Double: Plasma am Einschlag, nach dem Lauf um den Ring auch gegenueber.
// Die Blitze selbst zeichnet hit_effect.dart.
const float STRIKE2 = 0.55;

vec4 plasma(vec2 p, float r, float t) {
  vec4 c = vec4(0.0);
  float far = length(p - uSpot) + 1e-4, q = t - STRIKE2;
  float haze = pow(fbm(p * 1.6 + vec2(t * 0.4, -t)), 2.0) * 1.3;
  c.rgb += (uB * 0.7 + uA * 0.35) * haze * exp(-r * 0.8) * exp(-t * 1.0);
  over(c, fireball(p, 1.5, 0.6, t / 1.2));
  c.rgb += (uB * 0.7 + 0.2) * 0.07 / (r * r + 0.05) * exp(-t * 5.0);
  if (q > 0.0) {
    c.rgb += (uB * 0.7 + uA * 0.35) * haze * exp(-far * 0.6) * exp(-q * 1.0);
    over(c, fireball(p - uSpot, 2.3, 2.4, q / 1.5));
    over(c, fireball(p - uSpot * 0.85, 1.5, 4.4, (q - 0.1) / 1.3));
    c.rgb += (uB * 0.7 + 0.2) * 0.12 / (far * far + 0.05) * exp(-q * 5.0);
    c.rgb += (uA + 0.3) * (shock(r, t, 0.05) + shock(far, q, 0.09) * 1.2) * 0.7;
    // Lichtstreif auch am zweiten Einschlag
    c.rgb += (uB * 0.7 + vec3(0.25, 0.3, 0.45)) * exp(-q * 3.2) * exp(-abs(p.y - uSpot.y) * 30.0) * exp(-abs(p.x - uSpot.x) * 0.4);
  }
  return c;
}

vec3 vortex(vec2 p, float r, float t) {
  float a = atan(p.y, p.x);
  float lr = log(r + 0.05);
  float grow = 2.3 * (1.0 - exp(-t * 3.2));
  float live = exp(-t * 0.6);
  // In Polarkoordinaten gedrehtes Rauschen: Schlieren statt Muster.
  float turn = lr * 2.2 - t * 5.5 / (0.35 + r);
  vec2 sp = vec2(cos(a + turn), sin(a + turn));
  float n = fbm(sp * 2.2 + vec2(lr * 2.0 + t * 1.5));
  float n2 = fbm(sp * 5.5 - vec2(lr * 3.0 + t * 2.6));
  float arms = pow(0.5 + 0.5 * sin((a + turn) * 3.0 + n * 4.0), 2.5);
  float fine = pow(0.5 + 0.5 * sin((a + turn * 1.25) * 7.0 + n2 * 6.0), 5.0);
  float body = smoothstep(grow, grow * 0.35, r) * smoothstep(0.10, 0.42, r);
  float v = (arms * n * 2.3 + fine * n2 * 1.8) * body;
  // Leuchtender Schlund
  v += 0.030 / (abs(r - 0.30 - 0.03 * sin(t * 14.0) - 0.05 * (n - 0.5)) + 0.016);
  v += 0.5 * exp(-r * 5.0) * (0.6 + 0.4 * sin(t * 20.0));
  return ramp(v * 0.85) * live;
}

// Vor der Explosion: Licht stroemt spiralig in die Mitte.
vec3 inflow(vec2 p, float r, float t) {
  float g = clamp(1.0 + t / 0.40, 0.0, 1.0);
  float a = atan(p.y, p.x) + 2.2 * log(r + 0.05) + g * 3.0;
  vec2 sp = vec2(cos(a), sin(a));
  float st = pow(noise(sp * 9.0 + 2.0), 3.0) * 2.6 * (0.4 + noise(vec2(r * 5.0 + g * 11.0, floor(a * 3.0))));
  float ring = 0.025 / (abs(r - mix(1.7, 0.10, g * g)) + 0.02);
  return ramp(st * smoothstep(2.4, 0.3, r) * g * smoothstep(0.02, 0.35, r) + ring * g) +
         vec3(1.0, 0.9, 0.8) * g * g * 0.05 / (r * r + 0.03);
}

vec4 nova(vec2 p, float r, vec2 dir, float t, float second) {
  float turn = t * 0.30, cs = cos(turn), sn = sin(turn);
  vec2 d2 = vec2(dir.x * cs - dir.y * sn, dir.x * sn + dir.y * cs);
  float ray = pow(noise(d2 * 6.0 + 3.0), 2.0) * 1.2 + pow(noise(d2 * 17.0 - t * 0.5), 3.0) * 1.3 +
              pow(noise(d2 * 43.0 + t * 0.3), 4.0) * 0.8;
  float beams = ray * exp(-r * 0.62) * smoothstep(0.05, 0.45, r) * (0.30 + 1.2 * exp(-t * 1.6));
  vec4 c = vec4(ramp(beams), 0.0);
  // Ein riesiger Ball, dahinter vier kleinere, die zur Seite schiessen.
  for (int i = 0; i < 4; i++) {
    float fi = float(i), a = 0.7 + fi * 1.62;
    vec2 at = vec2(cos(a), sin(a)) * (0.35 + 1.0 * (1.0 - exp(-t * 2.4)));
    over(c, fireball(p - at, 1.05, fi * 2.3, (t - 0.05 - 0.05 * fi) / 1.6));
  }
  over(c, fireball(p, 2.1, 1.1, t / 2.6));
  if (second > 0.0) over(c, fireball(p + vec2(0.0, 0.25), 2.1, 3.6, (t - second) / 2.4));
  c.rgb += ramp(0.10 / (r * r + 0.045) * exp(-t * 3.0));
  c.rgb += ramp(beams) * 0.12;
  return c;
}

// Goldstaub, der im Licht funkelt.
float glitter(vec2 p, float t) {
  float v = 0.0;
  for (int k = 0; k < 2; k++) {
    float fk = float(k);
    vec2 g = p * (7.0 + 5.0 * fk) + vec2(0.4 * sin(t + fk), -t * (1.3 + fk));
    vec2 i = floor(g), f = fract(g) - 0.5;
    vec2 o = vec2(hash(i + fk), hash(i + 7.0)) - 0.5;
    vec2 d = abs(f - o * 0.7);
    float tw = pow(max(0.0, sin(t * (5.0 + 6.0 * hash(i + 3.0)) + 40.0 * hash(i + 5.0))), 6.0);
    v += tw * step(0.55, hash(i + 11.0)) * (0.0016 / (d.x * d.y + 0.0009)) * smoothstep(0.5, 0.0, max(d.x, d.y));
  }
  return v;
}

void main() {
  vec2 p = (fragAt().xy - uCenter) / uRadius;
  float r = length(p) + 1e-4;
  vec2 dir = p / r;
  float t = uTime;
  vec3 c = vec3(0.0);
  float cover = 0.0;
  if (t < 0.0) {
    c = inflow(p, r, t);
  } else if (uKind < 0.5) {
    vec4 f = fire(p, r, dir, t);
    c = f.rgb; cover = f.a;
    c += (uB + 0.3) * (shock(r, t, 0.05) + shock(r, t - 0.17, 0.05) + shock(r, t - 0.34, 0.06)) * 0.6;
  } else if (uKind < 1.5) {
    vec4 f = plasma(p, r, t);
    c = f.rgb; cover = f.a;
  } else if (uKind < 2.5) {
    c = vortex(p, r, t);
    c += (uB + 0.2) * shock(r, t, 0.07) * 0.8;
  } else if (uKind < 3.5) {
    vec4 f = nova(p, r, dir, t, 0.0);
    c = f.rgb; cover = f.a;
    c += (uB + 0.4) * shock(r, t, 0.06) + uA * shock(r, t - 0.08, 0.2);
  } else {
    vec4 f = nova(p, r, dir, t, 0.68);
    c = f.rgb + uB * glitter(p, t) * smoothstep(0.2, 0.8, t) * exp(-t * 0.25);
    cover = f.a;
    c += (uB + 0.4) * (shock(r, t, 0.06) + shock(r, t - 0.68, 0.08));
  }
  // Linsenreflex: breiter Lichtstreif und ein Regenbogenring beim Schlag
  float beat = uKind < 0.5 ? 0.17 : (uKind < 1.5 ? 9.0 : (uKind > 3.5 ? 0.68 : 9.0));
  float gleam = t < 0.0 ? 0.35 * pow(clamp(1.0 + t / 0.4, 0.0, 1.0), 3.0)
                        : exp(-t * 3.2) + 0.7 * step(beat, t) * exp(-max(t - beat, 0.0) * 4.0);
  c += (uB * 0.7 + vec3(0.25, 0.3, 0.45)) * gleam *
       (exp(-abs(p.y) * 55.0) * 1.3 + exp(-abs(p.y) * 14.0) * 0.22) * exp(-abs(p.x) * 0.75);
  if (t >= 0.0) {
    vec3 halo = (r - 0.95 - 0.5 * t - vec3(0.0, 0.05, 0.10)) / 0.055;
    c += exp(-halo * halo) * 0.16 * exp(-t * 3.0);
  }
  if (t >= 0.0) c += vec3(1.0, 0.97, 0.9) * 0.6 / (r * 5.0 + 0.3) * exp(-t * 8.0);
  c = 1.0 - exp(-c * 1.2);
  fragColor = vec4(c, clamp(max(max(c.r, max(c.g, c.b)), cover), 0.0, 1.0));
}
