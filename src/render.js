// The camera's "lens": the scene, contact shadows in the corners (ambient occlusion), a little bloom, then tone mapping.
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { small } from './device.js'

const vertexShader = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }'
const depthLib = `
  #include <packing>
  uniform sampler2D tDepth; uniform vec2 nearFar;
  float viewZ(vec2 p) { return -perspectiveDepthToViewZ(texture2D(tDepth, p).x, nearFar.x, nearFar.y); }`

class ScenePass extends Pass {
  constructor(scene, camera) {
    super()
    Object.assign(this, { scene, camera })
    this.beauty = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: small ? 2 : 4, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) })
    this.occlusion = new THREE.WebGLRenderTarget(1, 1, { type: THREE.UnsignedByteType, depthBuffer: false })
    const shared = { tDepth: { value: this.beauty.depthTexture }, nearFar: { value: new THREE.Vector2() }, px: { value: new THREE.Vector2() } }
    this.shared = shared
    this.ao = new THREE.ShaderMaterial({
      vertexShader, depthTest: false, depthWrite: false, uniforms: { ...shared, tanHalf: { value: new THREE.Vector2() } },
      fragmentShader: `varying vec2 vUv; uniform vec2 px, tanHalf; ${depthLib}
        const float R = .24; const int N = ${small ? 10 : 18};
        vec3 at(vec2 p) { float z = viewZ(p); return vec3((p * 2. - 1.) * tanHalf * z, -z); }
        void main() {
          vec3 P = at(vUv);
          if (-P.z > nearFar.y * .9) { gl_FragColor = vec4(1.); return; }
          vec3 r = at(vUv + vec2(px.x, 0.)) - P, l = P - at(vUv - vec2(px.x, 0.)), u = at(vUv + vec2(0., px.y)) - P, d = P - at(vUv - vec2(0., px.y));
          vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
          float turn = 6.2832 * fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))), sum = 0.;
          vec2 reach = min(vec2(R / (-P.z * 2.)) / tanHalf, vec2(.12));
          for (int i = 0; i < N; i++) {
            float k = (float(i) + .5) / float(N), a = turn + k * 6.2832 * 5.;
            vec3 v = at(vUv + vec2(cos(a), sin(a)) * reach * k) - P;
            float vv = dot(v, v), f = max(R * R - vv, 0.);
            sum += f * f * f * max(dot(v, n) - .004 + P.z * .0006, 0.) / (vv + .0004);
          }
          gl_FragColor = vec4(vec3(clamp(1. - sum * 2.8 / (pow(R, 5.) * float(N)), 0., 1.)), 1.);
        }`,
    })
    this.mix = new THREE.ShaderMaterial({
      vertexShader, depthTest: false, depthWrite: false, uniforms: { ...shared, tScene: { value: this.beauty.texture }, tAo: { value: this.occlusion.texture } },
      fragmentShader: `varying vec2 vUv; uniform sampler2D tScene, tAo; uniform vec2 px; ${depthLib}
        void main() {
          float z = viewZ(vUv), sum = 0., w = 0.;
          for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) {
            vec2 p = vUv + vec2(x, y) * px; float k = max(.001, 1. - abs(viewZ(p) - z) * 30. / z);
            sum += texture2D(tAo, p).r * k; w += k;
          }
          vec4 c = texture2D(tScene, vUv); c.rgb = mix(vec3(dot(c.rgb, vec3(.2126, .7152, .0722))), c.rgb, .84); float ao = sum / w;
          // shadows in corners keep a hint of the surface's own colour
          gl_FragColor = vec4(c.rgb * mix(vec3(ao), vec3(1.), .12 * c.rgb / (max(c.r, max(c.g, c.b)) + .001)), 1.);
        }`,
    })
    this.quad = new FullScreenQuad()
  }
  setSize(w, h) { this.beauty.setSize(w, h); this.occlusion.setSize(w, h); this.shared.px.value.set(1 / w, 1 / h) }
  render(renderer, write, read) {
    const { camera } = this, t = Math.tan(camera.fov * Math.PI / 360)
    this.shared.nearFar.value.set(camera.near, camera.far); this.ao.uniforms.tanHalf.value.set(t * camera.aspect, t)
    renderer.setRenderTarget(this.beauty); renderer.clear(); renderer.render(this.scene, camera)
    this.quad.material = this.ao; renderer.setRenderTarget(this.occlusion); this.quad.render(renderer)
    this.quad.material = this.mix; renderer.setRenderTarget(this.renderToScreen ? null : write); this.quad.render(renderer)
  }
}

export function lens(renderer, scene, camera) {
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }))
  composer.addPass(new ScenePass(scene, camera))
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), .22, .5, 1.05))
  composer.addPass(new OutputPass())
  return composer
}

// Lights the scene with a picture of itself: walls bounce colour onto the furniture and shiny things reflect the room.
export function bounceLight(renderer, scene) {
  const pmrem = new THREE.PMREMGenerator(renderer)
  let now = null
  return () => {
    scene.environment = null
    for (let i = 0; i < 2; i++) {
      const next = pmrem.fromScene(scene, .01, .05, 40, { position: new THREE.Vector3(-.2, 1.35, .3) })
      now?.dispose(); now = next
      scene.environment = next.texture
    }
  }
}
