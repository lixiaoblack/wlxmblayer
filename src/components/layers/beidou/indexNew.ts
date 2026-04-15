/*
 * @FilePath: index.ts
 * @Author: wanglx
 * @Date: 2025-03-05 15:53:53
 * @LastEditors: wanglx
 * @LastEditTime: 2025-04-11 11:26:56
 * @Description:
 */
import mapboxgl, { MercatorCoordinate } from "mapbox-gl";
import {
  BeidouOptions,
  cellH,
  cellLat,
  cellLon,
  GridCell,
  isLineIntersectCell,
  isLineIntersectCube,
  perHeight,
  splitArr,
  ViewType,
  type TGridType,
} from "./config";
import BaseLayer from "../../baseLayer";
import { FeatureCollection } from "geojson";
import { IGridOptions } from "../../config";

const defaultOptions: BeidouOptions = {
  gridCells: [],
  type: "both",
  color: [255, 0, 0],
  cellColor: [0, 255, 0],
};
class BeidouGridLayer extends BaseLayer {
  gl!: WebGL2RenderingContext; // WebGL2渲染上下文
  drawProgramInfo: any = {}; // 存储着色器程序和相关属性信息
  verticeInfo!: { linePos: Float32Array; lineCount: number }; // 存储顶点信息
  gridCells: GridCell[];
  gridCellInfo: { linePos: Float32Array; lineCount: number }; // 存储顶点信息
  options: BeidouOptions;

  /**
   * 构造函数
   * @param data GeoJSON FeatureCollection 数据
   */
  constructor(public data: GeoJSON.FeatureCollection, options?: BeidouOptions) {
    super("beidou");
    this.options = Object.assign(defaultOptions, options);
    this.options.color = this.options.color.map((item) => {
      return item / 255;
    });
    this.options.cellColor = this.options.cellColor.map((item) => {
      return item / 255;
    });

    this.init(); // 初始化方法
  }

  /**
   * 初始化方法，计算顶点信息
   */
  private init() {
    return this;
  }

  /**
   * 添加自定义图层到地图
   */
  addLayer() {
    this.isGo();
    this.map.addLayer({
      id: this.id,
      type: "custom",
      onAdd: (_map: mapboxgl.Map, gl: WebGL2RenderingContext) => {},
      render: (gl: WebGL2RenderingContext, matrix: number[]) => {},
    });
  }
  // 移除图层
  removeLayer(): void {
    this.map.getLayer(this.id) && this.map.removeLayer(this.id);
  }
  /**
   * 将图层添加到地图中
   * @param mapId 地图ID（可选）
   */
  addTo(mapId?: string) {
    this.bindMap(mapId); // 绑定地图
    this.addLayer(); // 添加图层
    return this;
  }
}

export default BeidouGridLayer;
