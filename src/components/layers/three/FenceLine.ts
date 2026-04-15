/*
 * @FilePath: FenceLine.ts
 * @Author: @zhangl
 * @Date: 2025-03-25 16:28:52
 * @LastEditTime: 2025-03-27 16:00:44
 * @LastEditors: @zhangl
 * @Description:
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
  uniform vec3 color;
  uniform float num;
  uniform float speed;
  varying vec2 vUv;

  void main(){
    vec4 fragColor = vec4(0.);
    float sin = sin((vUv.y - time * speed) * 10. * num);
    float high = 0.92;
    float medium = 0.4;
    if (sin > high) {
      fragColor = vec4(mix(vec3(.8, 1., 1.), color, (1. - sin) / (1. - high)), 1.);
    } else if(sin > medium) {
      fragColor = vec4(color, mix(1., 0., 1.-(sin - medium) / (high - medium)));
    } else {
      fragColor = vec4(color, 0.);
    }
    vec3 fade = mix(color, vec3(0., 0., 0.), vUv.y);
    fragColor = mix(fragColor, vec4(fade, 1.), 0.85);
    gl_FragColor = vec4(fragColor.rgb, fragColor.a * opacity * (1. - vUv.y));
  }
`

export interface IFenceOptions {
  url?: string
  // 亮色
  color?: string
  // 暗色
  darkColor?: string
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
  // 缩放
  scale?: number
  // 速度
  speed?: number
  // 是否射线拾取
  raycasted?: boolean
  // 旋转
  rotation?: [number, number, number]
  opacity?: number
  num?: number
  height?: number
}
export const defaultOptions: IFenceOptions = {
  // url: `${process.env.NODE_ENV === 'development' ? 'public' : ''
  //   }/assets/images/wave.png`,
  color: '#f00',
  darkColor: '#08f',
  anchor: 'center',
  scale: 1000,
  speed: 5,
  raycasted: false,
  rotation: [0, 0, 0],
  opacity: 1,
  num: 4,
  height: 100
}
/**
 * @Date: 2025-03-26 10:55:00
 * @Description: 水波纹
 * @return {*}
 */
export default class FenceLine extends BaseLayer {
  options: IFenceOptions
  private coordinates: [number, number, number?][]
  private geomery: THREE.Mesh
  private frameId: number
  position: THREE.Vector3
  points: THREE.Vector3[]
  constructor(coordinates: [number, number, number?][], options: IFenceOptions) {
    super('circleWave')
    this.coordinates = coordinates
    this.options = Object.assign(defaultOptions, options)
    this.isGo()
    this.init()
  }

  private init() {
    // this.initPosition(this.coordinates)
    this.initPoints(this.coordinates)
    this.initGeometry()
  }

  /**
   * @Date: 2025-03-26 15:41:19
   * @Description: 移除
   * @return {*}
   */
  removeLayer() {
    cancelAnimationFrame(this.frameId)
    this.tb.remove(this.geomery)
    this.geomery = null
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

  private initPoints(coordinates: [number, number, number?][]) {
    const points = coordinates.map((coord) => {
      const pos = this.tb.projectToWorld(coord)
      return new THREE.Vector3(pos.x, pos.y, pos.z || 0)
    })
    this.points = points
    console.log(this.points);
  }

  private initGeometry() {
    // 创建平面几何体
    // const geometry = new THREE.CylinderGeometry(10, 10, 5, 4, 1, true)
    let positionArray = null as any
    let uvArray = null as any
    const geometry = new THREE.BufferGeometry();
    const positions = [] as Array<any>
    const uvs = [] as Array<any>
    for (let i = 0, j = positions.length, t = uvs.length; i < this.points.length - 1; i++) {
      let vUvyMax = 1
      let left = this.points[i]
      let right = this.points[i + 1]
      positions[j++] = left.x
      positions[j++] = 0
      positions[j++] = left.y
      uvs[t++] = 0
      uvs[t++] = 0

      positions[j++] = right.x
      positions[j++] = 0
      positions[j++] = right.y
      uvs[t++] = 1
      uvs[t++] = 0

      positions[j++] = left.x
      positions[j++] = 2.876315318373301
      positions[j++] = left.y
      uvs[t++] = 0
      uvs[t++] = vUvyMax

      positions[j++] = left.x
      positions[j++] = 2.876315318373301
      positions[j++] = left.y
      uvs[t++] = 0
      uvs[t++] = vUvyMax

      positions[j++] = right.x
      positions[j++] = 0
      positions[j++] = right.y
      uvs[t++] = 1
      uvs[t++] = 0

      positions[j++] = right.x
      positions[j++] = 2.876315318373301
      positions[j++] = right.y
      uvs[t++] = 1
      uvs[t++] = vUvyMax
    }
    console.log(positions);
    console.log(uvs);
    positionArray = new Float32Array(positions)
    uvArray = new Float32Array(uvs)

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positionArray, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvArray, 2));

    // 创建材质
    const material = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: {
        time: {
          value: 0,
        },
        color: {
          value: new THREE.Color(this.options.color),
        },
        opacity: {
          value: this.options.opacity,
        },
        num: {
          value: this.options.num,
        },
        speed: {
          value: this.options.speed,
        },
      },
      vertexShader: vertexShader,
      fragmentShader: fragmentShader,
    })

    // 创建网格并添加到场景
    const cylinder = new THREE.Mesh(geometry, material)
    cylinder.rotation.x = Math.PI / 2
    cylinder.rotation.y = Math.PI / 4
    cylinder.position.z = 10000
    // 创建容器组
    const group = new THREE.Group()
    group.add(cylinder)

    // this.tb.add(cylinder)

    // // 使用 Threebox 的 Object3D 来处理坐标转换
    this.geomery = this.tb
      .Object3D({
        obj: group,
        altitude: 0,
        scale: this.options.scale,
        units: 'meters',
        anchor: this.options.anchor,
        raycasted: this.options.raycasted,
        rotation: this.options.rotation, // 调整平面方向，默认平面是垂直的
      })
      .setCoords(this.coordinates[0])

    this.tb.add(this.geomery)
    this.map.triggerRepaint()

    // 动画效果
    const animate = () => {
      // material.uniforms.uTime.value += 0.1
      material.uniforms.time.value += 0.001
      this.map.triggerRepaint()
      this.frameId = requestAnimationFrame(animate)
    }
    animate()
  }
}
