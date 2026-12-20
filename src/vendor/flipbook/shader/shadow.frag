uniform float uOpacity;
varying vec2 vUv;

void main() {
  float radial = smoothstep(0.52, 0.02, distance(vUv, vec2(0.5)));
  gl_FragColor = vec4(0.0, 0.0, 0.0, radial * uOpacity);
}
