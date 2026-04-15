
/*
 * @Autor: lq
 * @Date: 2022-04-28 14:04:09
 * @LastEditTime: 2025-11-06 18:15:33
 * @Description: 漫游
 */
import BaseLayer from "../../baseLayer";
import { GeoJSONSource } from "mapbox-gl";
import * as turf from "@turf/turf";

export interface IRoam {
  iconUrl?: string;
  bgUrl?: string;
  routeBgColor?: string;
  routeColor?: string;
  routeWidth?: number;
  iconSize?: number;
  arrowSize?: number;
  speed?: number; // 添加速度参数
  frameInterval?: number;
  duration?: number; // 添加持续时间参数，单位为毫秒
}
class RoamLayer extends BaseLayer {
  constructor(
    public data: number[][],
    public options: IRoam = {},
    public cb?: () => void
  ) {
    super("roam");
    this.options = {
      iconUrl: "/icon/logo.png",
      routeWidth: 10,
      routeColor: "#FF9900",
      routeBgColor: "#009EFF",
      iconSize: 1,
      arrowSize: 0.5,
      speed: 1,
      frameInterval: 0, // 默认不延迟
      duration: 0, // 默认不使用固定时间
      ...this.options,
    };
    this.init();
  }

 

  init() {
    return this;
  }

  addTo(mapId?: string) {
    this.bindMap(mapId);
    return this;
  }



  start( ) {
    
  }

  pause() {
     
  }

  stop() {
    
  }

  removeLayer() {
    
  }
}

export default RoamLayer;