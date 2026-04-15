import BaseLayer from "../../baseLayer";
import ChartLayer, { ECOption } from '@naivemap/mapbox-gl-echarts-layer'
import { data, geoCoordMap } from "./config";

/*
 * @Autor: lq
 * @Date: 2022-02-16 13:59:37
 * @LastEditTime: 2025-01-13 13:31:06
 * @Description: 格点色斑图
 */
class EchartsLayer extends BaseLayer {
  constructor(public initOptions: ECOption) {
    super("echarts");
    this.isGo();
    this.init();
  }

  init() {
    this.addLayer();
  }

  addLayer() {
    const layer = new ChartLayer(this.id, this.initOptions)
    
    this.map.addLayer(layer)
    return this
  }


  removeLayer() {
    this.map.removeLayer(this.id)
  }
}

export default EchartsLayer;
