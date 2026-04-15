import BaseLayer from "../../baseLayer";
import { dataType } from "../../interface";
import VelocityGL from "./velocity-gl";
import { IVelocityOptions } from "./config";

/*
 * @Autor: lq
 * @Date: 2022-02-16 13:59:37
 * @LastEditTime: 2025-03-27 18:24:22
 * @Description: 风场
 */
class VelocityLayer extends BaseLayer {
  constructor(
    public data: {
      uData: dataType[][];
      vData: dataType[][];
      wData?: dataType[][];
    },
    public options: IVelocityOptions
  ) {
    super("velocity");
    this.init();
  }

  protected stats: any;
  VelocityGLLayer: VelocityGL | undefined;

  init() {
    this.options = this.defaultOptions(this.options);
    const { startLat, endLat } = this.options.gridOptions;

    this.options.gridOptions.endLat = startLat;
    this.options.gridOptions.startLat = endLat;
    return this;
  }

  addTo(mapId?: string) {
    this.bindMap(mapId);
    this.addLayer();
    this.addEvent();
    return this;
  }

  /**
   * 经纬度：-360， -90 对应 -0.5， Infinity
   * 经纬度：-180， -85 对应 0， 0.998
   * 经纬度：0   ，   0 对应 0.5，0.5
   * 经纬度：180 ，  85 对应 1， 0.00163
   * 经纬度：360 ，  85 对应 1.5，0.00163
   * 经纬度：540 ，  90 对应 2， -5.4411
   * @returns
   */

  addEvent() {
    this.map.on("wheel", () => {
      if (this.VelocityGLLayer) this.VelocityGLLayer.resize();
    });
    this.map.on("dragstart", () => {
      if (this.VelocityGLLayer) this.VelocityGLLayer.resize();
    });
    this.map.on("move", () => {
      if (this.VelocityGLLayer) this.VelocityGLLayer.resize();
    });

    this.map.on("moveend", () => {
      if (this.VelocityGLLayer) this.VelocityGLLayer.resizeBounds(this.options.numParticles!)
    });
  }

  set speed(val: number) {
    this.VelocityGLLayer.speed = val
  }

  set particleSize(val: number) {
    this.VelocityGLLayer.particleSize = val
  }

  set setLog(val: boolean) {
    this.VelocityGLLayer.log = val
  }

  addLayer() {
    this.map.addLayer({
      id: "m-custom-velocity",
      type: "custom",
      onAdd: (_map: mapboxgl.Map, gl: WebGL2RenderingContext) => {
        this.VelocityGLLayer = new VelocityGL(gl, this.data, this.options);
        // this.VelocityGLLayer.numParticles = this.options.numParticles!;
        this.VelocityGLLayer.resizeBounds(this.options.numParticles!)
      },
      render: (gl: WebGL2RenderingContext, matrix: number[]) => {
        if (this.VelocityGLLayer) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          this.VelocityGLLayer.draw(matrix);
          this.map.triggerRepaint();
        }
      },
    });
    if (this.mapOptions.mapType.includes("windy")) {
      this.map.moveLayer("m-custom-velocity", "windy");
    }
  }

  removeLayer() {
    this.map.getLayer("m-custom-velocity") && this.map.removeLayer("m-custom-velocity");
    this.VelocityGLLayer.removeLayer();
  }
}

export default VelocityLayer;
