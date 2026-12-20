uniform sampler2D uFrontTexture;
uniform sampler2D uBackTexture;
uniform float uShadowStrength;
uniform float uProgress;

varying vec2 vUv;
varying float vCurve;
varying float vDepth;

void main() {
  vec2 uv = gl_FrontFacing ? vUv : vec2(1.0 - vUv.x, vUv.y);
  vec4 paper = gl_FrontFacing ? texture2D(uFrontTexture, uv) : texture2D(uBackTexture, uv);
  if (paper.a < 0.5) discard;
  float diffuse = 1.0 - vCurve * 0.28;
  float foldShade = smoothstep(0.0, 0.34, abs(vDepth)) * 0.14;
  float spineShade = (1.0 - smoothstep(0.0, 0.13, vUv.x)) * sin(uProgress * 3.14159265) * uShadowStrength;
  float lightSweep = pow(max(0.0, 1.0 - abs(vUv.x - uProgress)), 7.0) * vCurve * 0.12;
  paper.rgb *= diffuse - foldShade - spineShade + lightSweep;
  gl_FragColor = vec4(paper.rgb, paper.a);
  #include <colorspace_fragment>
}
