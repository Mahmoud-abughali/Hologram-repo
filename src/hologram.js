import * as THREE from "three";

const vertexShader = `
  varying vec2 vUv; varying float vY;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vY = world.y;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const fragmentShader = `
  uniform sampler2D map; uniform vec3 color; uniform float time;
  varying vec2 vUv; varying float vY;
  void main() {
    vec4 t = texture2D(map, vUv);
    float lines = 0.82 + 0.18 * sin(vY * 90.0 - time * 5.0);
    float sweep = smoothstep(0.06, 0.0, abs(fract(vUv.y - time * 0.18) - 0.5));
    float flicker = 0.96 + 0.04 * sin(time * 37.0);
    vec3 c = mix(color, t.rgb, t.a) * lines * flicker + color * sweep * 0.5;
    gl_FragColor = vec4(c, clamp(t.a + 0.12 + sweep * 0.3, 0.0, 0.95));
  }`;

// time مشترك بين كل المواد
export const time = { value: 0 };

export const holoMaterial = (map, color) =>
  new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, color: { value: new THREE.Color(color) }, time },
    vertexShader, fragmentShader, transparent: true, depthWrite: false,
  });
