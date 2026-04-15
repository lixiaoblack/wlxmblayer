/*
 * @FilePath: glowLine.ts
 * @Author: @zhangl
 * @Date: 2025-03-25 13:28:49
 * @LastEditTime: 2025-03-29 18:02:11
 * @LastEditors: wanglx
 * @Description:
 */
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass";
import BaseLayer from "../../baseLayer";

export interface IGlowLineOptions {
  // 颜色
  color?: string;
  // 线宽
  width?: number;
  // 速度
  speed?: number;
  // 平滑度
  tubularSegments?: number;
  // 线的圆形度
  radialSegments?: number;
  // 是否闭合
  closed?: boolean;
  // 透明度
  opacity?: number;
}
export const defaultOptions: IGlowLineOptions = {
  color: "#f00",
  width: 1,
  speed: 1,
  tubularSegments: 64,
  radialSegments: 6,
  closed: false,
  opacity: 1,
};
const vertexShader = `
    varying vec2 vUv;
    void main(void) {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`;
const fragmentShader = `
    varying vec2 vUv;
    uniform float uSpeed;
    uniform float uTime;
    uniform vec2 uFade;
    uniform vec3 uColor;
    uniform float uDirection;
    uniform float uOpacity;
    void main() {
      vec3 color =uColor;
      float s=0.0;
      float v=0.0;
      if(uDirection==1.0){
        v=vUv.x;
        s=-uTime*uSpeed;
      }else{
        v= -vUv.x;
        s= -uTime*uSpeed;
      }
      float d=mod(  (v + s) ,1.0) ;
      if(d>uFade.y)discard;
      else{
        float alpha = smoothstep(uFade.x, uFade.y, d);
        alpha = alpha * uOpacity;
        if (alpha < 0.0001) discard;
        gl_FragColor =  vec4(color,alpha);
      }
    } `;

/**
 * @Date: 2025-03-26 10:38:45
 * @Description: 流光线
 * @return {*}
 */
export default class GlowLine extends BaseLayer {
  options: IGlowLineOptions;
  private coordinates: [number, number, number?][];
  points: THREE.Vector3[];
  private curvePath: any;
  private geometry: THREE.TubeGeometry;
  private material: THREE.ShaderMaterial;
  private mesh: THREE.Mesh;
  private frameId: number;
  private composer: any;
  constructor(
    coordinates: [number, number, number?][],
    options: IGlowLineOptions
  ) {
    super("glowLine");
    this.coordinates = coordinates;
    this.options = Object.assign(defaultOptions, options);
    this.isGo();
    this.init();
  }

  private init() {
    this.initPoints(this.coordinates);
    this.initGeometry();
  }

  /**
   * @Date: 2025-03-26 15:41:19
   * @Description: 移除
   * @return {*}
   */
  removeLayer() {
    cancelAnimationFrame(this.frameId);
    this.tb.remove(this.mesh);
    this.mesh = null;
    this.geometry = null;
    this.material = null;
  }

  /**
   * @Date: 2025-03-25 15:38:37
   * @Description: 处理线条点
   * @param {array} coordinates
   * @return {*}
   */
  private initPoints(coordinates: [number, number, number?][]) {
    const points = coordinates.map((coord) => {
      const pos = this.tb.projectToWorld(coord);
      return new THREE.Vector3(pos.x, pos.y, pos.z || 0);
    });
    this.points = points;
  }

  /**
   * @Date: 2025-03-26 10:38:27
   * @Description: 初始化几何体
   * @return {*}
   */
  private initGeometry() {
    this.curvePath = new THREE.CurvePath<THREE.Vector3>();

    for (let i = 0, len = this.points.length - 1; i < len; i++) {
      let line = new THREE.LineCurve3(this.points[i], this.points[i + 1]);
      this.curvePath.add(line);
    }

    this.geometry = new THREE.TubeGeometry(
      this.curvePath,
      this.points.length * this.options.tubularSegments,
      this.options.width,
      this.options.radialSegments,
      this.options.closed
    );

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(this.options.color) },
        uTime: { value: 0 },
        uDirection: { value: 1 },
        uSpeed: { value: 1 },
        uFade: { value: new THREE.Vector2(0, 1) },
        uOpacity: { value: this.options.opacity },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.renderOrder = 1;

    this.tb.add(this.mesh);
    // this.initRenderPass()

    // 动画效果
    const animate = () => {
      this.material.uniforms.uTime.value += 0.001 * this.options.speed;
      this.map.triggerRepaint();
      // this.composer.render()
      this.frameId = requestAnimationFrame(animate);
    };
    animate();
  }

  /**
   * @Date: 2025-03-27 18:44:32
   * @Description: 设置属性
   * @param {IGlowLineOptions} options
   * @return {*}
   */
  setOptions(options: IGlowLineOptions) {
    this.options = Object.assign(this.options, options);
    if (options.color) {
      this.material.uniforms.uColor.value = new THREE.Color(this.options.color);
    }
    if ("opacity" in options) {
      this.material.uniforms.uOpacity.value = this.options.opacity;
    }

    if (
      options.width ||
      options.tubularSegments ||
      options.radialSegments ||
      options.closed
    ) {
      this.geometry = new THREE.TubeGeometry(
        this.curvePath,
        this.points.length * this.options.tubularSegments,
        this.options.width,
        this.options.radialSegments,
        this.options.closed
      );

      // 替换几何体
      this.mesh.geometry.dispose(); // 释放旧几何体
      this.mesh.geometry = this.geometry;
    }
    this.map.triggerRepaint();
  }

  private initRenderPass() {
    // 设置后期处理
    const renderScene = new RenderPass(this.tb.scene, this.tb.camera);

    this.composer = new EffectComposer(this.tb.renderer);
    this.composer.addPass(renderScene);

    // 添加泛光效果
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      5,
      1.2,
      0
    );
    this.composer.addPass(bloomPass);

    // // 修改 Threebox 的渲染循环
    // const originalUpdate = this.tb.update.bind(this.tb);
    // this.tb.update = () => {
    //   originalUpdate();
    //   if (this.composer) {
    //     this.composer.render();
    //   }
    // };

    // // 处理窗口大小变化
    // window.addEventListener('resize', () => {
    //   if (this.composer && this.tb.renderer) {
    //     const width = window.innerWidth;
    //     const height = window.innerHeight;
    //     this.tb.renderer.setSize(width, height);
    //     this.composer.setSize(width, height);
    //   }
    // });
  }
}
