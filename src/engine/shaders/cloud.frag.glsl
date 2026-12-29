#version 300 es
precision highp float;

uniform vec3 uAccent;

in float vTone;
in float vDepth;
out vec4 outColor;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d2 = dot(c, c);
  if (d2 > 0.25) discard;
  float mask = exp(-d2 * 14.0);

  vec3 low = vec3(0.56, 0.66, 0.86);
  vec3 mid = vec3(0.95, 0.94, 0.91);
  vec3 high = mix(vec3(0.98, 0.95, 0.90), uAccent, 0.72);
  vec3 color;
  if (vTone < 0.5) {
    color = mix(low, mid, vTone / 0.5);
  } else {
    color = mix(mid, high, (vTone - 0.5) / 0.5);
  }

  float alpha = mask * mix(0.35, 0.95, vTone) * vDepth;
  outColor = vec4(color, alpha);
}
