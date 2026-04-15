/*
 * @FilePath: circleWave.ts
 * @Author: @zhangl
 * @Date: 2025-03-25 16:28:52
 * @LastEditTime: 2025-03-28 18:24:31
 * @LastEditors: @zhangl
 * @Description:
 */
import * as THREE from 'three'
import BaseLayer from '../../baseLayer'

const vertexShader = `
    varying vec2 vUv;
    varying vec3 vPosition;
    void main() {
      vUv = uv;
      vPosition = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`
const fragmentShader = `
    #define uScanOrigin vec3(0.0, 0.0, 0.0)
    #define uScanWaveRatio1 3.2
    #define uScanWaveRatio2 2.8

    uniform float uTime;
    uniform sampler2D uScanTex;
    uniform vec3 uScanColor;
    uniform vec3 uScanColorDark;

    varying vec2 vUv;
    varying vec3 vPosition;

    float circleWave(vec3 p, vec3 origin, float distRatio) {
      float t = uTime;
      float dist = distance(p, origin) * distRatio;
      float radialMove = fract(dist - t);
      float fadeOutMask = 1.0 - smoothstep(1.0, 3.0, dist);
      radialMove *= fadeOutMask;
      float cutInitialMask = 1.0 - step(t, dist);
      return radialMove * cutInitialMask;
    }

    vec3 getScanColor(vec3 worldPos, vec2 uv, vec3 col) {
      // 纹理采样
      float scanMask = texture2D(uScanTex, uv).r;

      // 波浪效果
      float cw = circleWave(worldPos, uScanOrigin, uScanWaveRatio1);
      float cw2 = circleWave(worldPos, uScanOrigin, uScanWaveRatio2);

      // 扫描遮罩
      float mask1 = smoothstep(0.3, 0.0, 1.0 - cw);
      mask1 *= (1.0 + scanMask * 0.7);

      float mask2 = smoothstep(0.07, 0.0, 1.0 - cw2) * 0.8;
      mask1 += mask2;

      float mask3 = smoothstep(0.09, 0.0, 1.0 - cw) * 1.5;
      mask1 += mask3;

      // 颜色混合
      vec3 scanCol = mix(uScanColorDark, uScanColor, mask1);
      return scanCol * mask1; // 只返回扫描区域的颜色
    }

    void main() {
      vec3 col = vec3(0.0);
      col = getScanColor(vPosition, vUv * 10.0, col);

      // 计算alpha通道
      float alpha = length(col);  // 根据颜色强度计算透明度

      gl_FragColor = vec4(col, alpha);
    }
`

export interface ICircleWaveOptions {
  url?: string
  // 亮色
  color?: string
  // 暗色
  darkColor?: string
  // 对齐位置
  anchor?: 'top' | 'bottom' | 'left' | 'right' | 'center' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
  // 缩放
  scale?: number
  // 速度
  speed?: number
  // 是否射线拾取
  raycasted?: boolean
  // 旋转
  rotation?: [number, number, number]
}
export const defaultOptions: ICircleWaveOptions = {
  url: `${process.env.NODE_ENV === 'development' ? 'public' : ''
    }/assets/images/wave.png`,
  color: '#f00',
  darkColor: '#08f',
  anchor: 'center',
  scale: 100,
  speed: 14,
  raycasted: false,
  rotation: [90, 0, 0],
}
/**
 * @Date: 2025-03-26 10:55:00
 * @Description: 水波纹
 * @return {*}
 */
export default class CircleWave extends BaseLayer {
  options: ICircleWaveOptions
  private coordinates: [number, number, number?]
  private geometry: THREE.PlaneGeometry
  private material: THREE.ShaderMaterial
  private mesh: THREE.Mesh
  private object3D: any
  private frameId: number
  position: THREE.Vector3
  constructor(
    coordinates: [number, number, number?],
    options: ICircleWaveOptions
  ) {
    super('circleWave')
    this.coordinates = coordinates
    this.options = Object.assign(defaultOptions, options)
    this.isGo()
    this.init()
  }

  private init() {
    this.initPosition(this.coordinates)
    this.initGeometry()
  }

  /**
   * @Date: 2025-03-26 15:41:19
   * @Description: 移除
   * @return {*}
   */
  removeLayer() {
    cancelAnimationFrame(this.frameId)
    this.tb.remove(this.object3D)
    this.object3D = null
    this.mesh = null
    this.geometry = null
    this.material = null
  }

  /**
   * @Date: 2025-03-25 15:38:37
   * @Description: 处理线条点
   * @param {array} coordinates
   * @return {*}
   */
  private initPosition(coordinates: [number, number, number?]) {
    const pos = this.tb.projectToWorld(coordinates)
    this.position = new THREE.Vector3(pos.x, pos.y, pos.z || 0)
  }

  private initGeometry() {
    const texture = new THREE.TextureLoader().load(this.options.url)
    texture.wrapS = THREE.RepeatWrapping
    texture.wrapT = THREE.RepeatWrapping

    // 创建平面几何体
    this.geometry = new THREE.PlaneGeometry(1, 1)
    // 创建材质
    this.material = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      blending: THREE.AdditiveBlending, // 添加混合模式让效果更亮
      uniforms: {
        uTime: { value: 0.0 },
        uScanTex: { value: texture },
        uScanColor: { value: new THREE.Color(this.options.color) }, // 主要扫描颜色
        uScanColorDark: { value: new THREE.Color(this.options.darkColor) }, // 暗部扫描颜色
      },
      vertexShader: vertexShader,
      fragmentShader: fragmentShader,
    })

    // 创建网格并添加到场景
    this.mesh = new THREE.Mesh(this.geometry, this.material)
    // mesh.rotation.x = Math.PI / 2

    // 使用 Threebox 的 Object3D 来处理坐标转换
    this.object3D = this.tb
      .Object3D({
        obj: this.mesh,
        altitude: 0,
        scale: this.options.scale,
        units: 'meters',
        anchor: this.options.anchor,
        raycasted: this.options.raycasted,
        // rotation: this.options.rotation, // 调整平面方向，默认平面是垂直的
      })
      .setCoords(this.coordinates)

    this.tb.add(this.object3D)

    // 动画效果
    const animate = () => {
      this.material.uniforms.uTime.value += 0.001 * this.options.speed
      this.map.triggerRepaint()
      this.frameId = requestAnimationFrame(animate)
    }
    animate()
  }

  /**
   * @Date: 2025-03-27 18:44:32
   * @Description: 设置属性
   * @param {ICircleWaveOptions} options
   * @return {*}
   */
  setOptions(options: ICircleWaveOptions) {
    this.options = Object.assign(this.options, options)
    if (options.color) {
      this.material.uniforms.uScanColor.value = new THREE.Color(this.options.color)
    }
    if (options.darkColor) {
      this.material.uniforms.uScanColorDark.value = new THREE.Color(this.options.color)
    }
    if (options.url) {
      const texture = new THREE.TextureLoader().load(this.options.url)
      texture.wrapS = THREE.RepeatWrapping
      texture.wrapT = THREE.RepeatWrapping

      this.material.uniforms.uScanTex.value = texture
    }
    if (options.anchor) {
      this.object3D.setAnchor(options.anchor)
    }
    if ('raycasted' in options) {
      this.object3D.raycasted = options.raycasted
    }
    this.map.triggerRepaint()
  }
}
