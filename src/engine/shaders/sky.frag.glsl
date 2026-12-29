#version 300 es
precision highp float;

uniform vec3 uTop;
uniform vec3 uBottom;
uniform vec3 uAccent;
uniform float uTime;
uniform float uMotion;
uniform float uDawn;

in vec2 vUv;
out vec4 outColor;

void main() {
  float t = smoothstep(0.0, 1.0, pow(vUv.y, 0.85));
  vec3 color = mix(uBottom, uTop, t);

  // Bruma cálida baja de amanecer.
  vec2 hazePos = vec2(0.5 + sin(uTime * 0.12 * uMotion) * 0.04, 0.06);
  vec2 d = (vUv - hazePos) * vec2(1.0, 2.2);
  float haze = exp(-dot(d, d) * 3.5);
  color = mix(color, uAccent, haze * (0.16 + 0.26 * uDawn));

  // Viñeta perimetral muy ligera.
  float vignette = smoothstep(0.35, 0.95, length(vUv - 0.5) * 1.25);
  color *= 1.0 - vignette * 0.10;

  // Dithering para evitar bandas de 8 bits en el cielo oscuro.
  float noise = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  color += (noise - 0.5) / 255.0;

  outColor = vec4(color, 1.0);
}
