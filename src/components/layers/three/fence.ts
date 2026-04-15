/*
 * @FilePath: fence.ts
 * @Author: @zhangl
 * @Date: 2025-03-25 16:28:52
 * @LastEditTime: 2025-03-28 18:03:59
 * @LastEditors: @zhangl
 * @Description: 电子围栏
 */
import * as THREE from 'three'
import BaseLayer from '../../baseLayer'

const vertexShader = `
  varying vec2 vUv;
  void main(){
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
  }
`
const fragmentShader = `
  precision lowp float;
  precision lowp int;
  uniform float time;
  uniform float opacity;
  uniform float tOpacity;
  uniform vec3 color;
  uniform float section;
  uniform float speed;
  varying vec2 vUv;

  void main(){
    vec4 fragColor = vec4(1.);
    float sin1 = sin((vUv.y - time * speed) * 10. * section);
    float high = 0.92;
    float medium = 0.4;
    if (sin1 > high) {
      fragColor = vec4(mix(vec3(.8, 1., 1.), color, (1. - sin1) / (1. - high)), 1.);
    } else if(sin1 > medium) {
      fragColor = vec4(color, mix(1., 0., 1.-(sin1 - medium) / (high - medium)));
      // fragColor = vec4(color, 1.);
    } else {
      fragColor = vec4(color, 0.);
    }
    if (tOpacity == 1.0) {
      vec3 fade = mix(color, vec3(0., 0., 0.), vUv.y);
      fragColor = mix(fragColor, vec4(fade, 1.), 0.85);
      gl_FragColor = vec4(fragColor.rgb, fragColor.a * opacity * (1. - vUv.y));
    } else {
      fragColor = mix(fragColor, vec4(color, 1.), 0.85);
      gl_FragColor = vec4(fragColor.rgb, fragColor.a * opacity * cos(1.0-vUv.y));
    }
  }
`

export interface IFenceOptions {
  // 亮色
  color?: string | THREE.Color
  // 分段数
  section?: number
  // 宽
  width?: number
  // 高
  height?: number
  // 棱角数
  radialSegments?: number
  // 缩放
  scale?: number
  // 速度
  speed?: number
  // 透明度
  opacity?: number
  // 是否透明过度
  topOpacity?: boolean
  // 对齐位置
  anchor?:
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'center'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  // 是否射线拾取
  raycasted?: boolean
  // 上下闭合
  openEnded?: boolean
}
export const defaultOptions: IFenceOptions = {
  color: '#f00',
  width: 10,
  height: 10,
  radialSegments: 4,
  anchor: 'center',
  scale: 1,
  speed: 5,
  raycasted: false,
  opacity: 1,
  topOpacity: false,
  section: 4,
  openEnded: true,
}
/**
 * @Date: 2025-03-26 10:55:00
 * @Description: 水波纹
 * @return {*}
 */
export default class Fence extends BaseLayer {
  options: IFenceOptions
  private coordinates: [number, number, number?]
  private geometry: THREE.CylinderGeometry
  private material: THREE.ShaderMaterial
  private mesh: THREE.Mesh
  private object3D: any
  private frameId: number
  position: THREE.Vector3
  constructor(coordinates: [number, number, number?], options: IFenceOptions) {
    super('circleWave')
    this.coordinates = coordinates
    this.options = Object.assign(defaultOptions, options)
    this.options.color = new THREE.Color(this.options.color)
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
    // 创建平面几何体
    this.geometry = new THREE.CylinderGeometry(
      this.options.width,
      this.options.width,
      this.options.height,
      this.options.radialSegments,
      1,
      this.options.openEnded
    )
    console.log(this.geometry)
    // 创建材质
    this.material = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: {
        time: {
          value: 0,
        },
        color: {
          value: this.options.color,
        },
        opacity: {
          value: this.options.opacity,
        },
        tOpacity: {
          value: this.options.topOpacity ? 1 : 0,
        },
        section: {
          value: this.options.section,
        },
        speed: {
          value: this.options.speed,
        },
      },
      vertexShader: vertexShader,
      fragmentShader: fragmentShader,
    })

    // 创建网格并添加到场景
    this.mesh = new THREE.Mesh(this.geometry, this.material)
    this.mesh.rotation.x = Math.PI / 2
    this.mesh.rotation.y = Math.PI / 4
    // 创建容器组
    const group = new THREE.Group()
    group.add(this.mesh)

    // 使用 Threebox 的 Object3D 来处理坐标转换
    this.object3D = this.tb
      .Object3D({
        obj: group,
        altitude: 0,
        scale: this.options.scale,
        units: 'meters',
        anchor: this.options.anchor,
        raycasted: this.options.raycasted,
      })
      .setCoords(this.coordinates)

    this.tb.add(this.object3D)

    // 动画效果
    const animate = () => {
      this.material.uniforms.time.value += 0.0001 * this.options.speed
      this.map.triggerRepaint()
      this.frameId = requestAnimationFrame(animate)
    }
    animate()
  }

  /**
   * @Date: 2025-03-27 16:28:09
   * @Description: 设置属性
   * @param {string} val
   * @return {*}
   */
  setOptions(options: IFenceOptions) {
    this.options = Object.assign(this.options, options)
    if (options.color) {
      this.options.color = new THREE.Color(options.color)
      this.material.uniforms.color.value = this.options.color
    }
    if ('opacity' in options) {
      this.material.uniforms.opacity.value = this.options.opacity
    }
    if ('topOpacity' in options) {
      this.material.uniforms.tOpacity.value = this.options.topOpacity ? 1 : 0
    }
    if (options.speed) {
      this.material.uniforms.opacity.value = this.options.speed
    }

    if (
      options.width ||
      options.height ||
      options.radialSegments ||
      options.section ||
      options.openEnded
    ) {
      this.geometry = new THREE.CylinderGeometry(
        this.options.width,
        this.options.width,
        this.options.height,
        this.options.radialSegments,
        1,
        this.options.openEnded
      )

      // 替换几何体
      this.mesh.geometry.dispose() // 释放旧几何体
      this.mesh.geometry = this.geometry
      this.mesh.position.z = (this.options.height / 2 + this.object3D.anchor.z)
      // this.mesh.updateWorldMatrix(true, true)
    }
    this.map.triggerRepaint()
  }
}
