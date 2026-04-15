/*
 * @Autor: lq
 * @Date: 2023-08-26 20:24:15
 * @LastEditTime: 2025-12-25 20:11:26
 * @Description: 终点经纬度none
 */
import BaseLayer from "../../baseLayer";
import {
  IGridValueOptions,
  IGridValueStyle,
  IOptions,
  fontInfo,
} from "./config";
import { initStats } from "../../utils/render";
import { flatArr, splitArray } from "../../utils";
import { dataType, IDataType, IImageData } from "../../interface";
import { div, minus, plus, mul } from "../../utils/math";
import mapboxgl, { LngLatLike, PointLike } from "mapbox-gl";
import { ICallback, IGridOptions, ILegend } from "../../config";
import * as turf from "@turf/turf";

class GridValueLayer extends BaseLayer {
  constructor(
    public data: dataType[][],
    public initOptions: IGridValueOptions,
    public callbackArr?: ICallback
  ) {
    super("grid_value");
    this.init();
  }

  layerInfo: any = {};
  boundsIndex:
    | {
        lonStartIndex: number;
        latStartIndex: number;
        lonEndIndex: number;
        latEndIndex: number;
      }
    | undefined;

  protected stats: any;
  renderData: any;
  timeout: any;

  isLatInverted = false;
  _heightIndex = 0;

  eventHandle: any;

  set heightIndex(index: number) {
    this._heightIndex = index;
  }

  get heightIndex() {
    return this._heightIndex;
  }

  init() {
    const { latStep, startLat, endLat, lonCount, latCount } =
      this.initOptions?.gridOptions;
    if (latStep < 0) {
      this.initOptions.gridOptions.latStep = -latStep;
      this.initOptions.gridOptions.startLat = endLat;
      this.initOptions.gridOptions.endLat = startLat;

      this.data = this.data.map((item) => {
        let tem = splitArray(item, lonCount, latCount);
        return tem.reverse().flat();
      });
    }
    if (
      this.initOptions.gridOptions.startLat < -80 ||
      this.initOptions.gridOptions.endLat > 80
    ) {
      let tem = this.data.map((item) => {
        let tem = splitArray(item, lonCount, latCount);

        let result = tem;
        if (this.initOptions.gridOptions.startLat < -80) {
          let filterNum = Math.ceil(
            (-80 - this.initOptions.gridOptions.startLat) /
              this.initOptions.gridOptions.latStep
          );

          this.initOptions.gridOptions.startLat =
            this.initOptions.gridOptions.startLat +
            filterNum * this.initOptions.gridOptions.latStep;
          this.initOptions.gridOptions.latCount =
            this.initOptions.gridOptions.latCount - filterNum;
          result = tem.slice(0, -filterNum);
        }

        if (this.initOptions.gridOptions.endLat > 80) {
          let filterNum = Math.ceil(
            (this.initOptions.gridOptions.endLat - 80) /
              this.initOptions.gridOptions.latStep
          );
          this.initOptions.gridOptions.endLat =
            this.initOptions.gridOptions.endLat -
            filterNum * this.initOptions.gridOptions.latStep;
          this.initOptions.gridOptions.latCount =
            this.initOptions.gridOptions.latCount - filterNum;
          result = result.slice(filterNum);
        }

        return result.flat();
      });
      this.data = tem;
    }
  }

  getDataByLonlat(lon: number, lat: number) {
    const { latStep, startLat, startLon, lonCount, latCount, lonStep } =
      this.initOptions?.gridOptions;
    const lonIndex = this.calIndexByLonlat(lon, startLon, lonStep, lonCount);
    const latIndex = this.calIndexByLonlat(lat, startLat, latStep, latCount);
    let val = this.data[this.heightIndex][latIndex * lonCount + lonIndex];
    return val;
  }

  /**
   *
   * 计算边界位置索引
   * @param {number[][]} bounds
   * @returns
   * @memberof GridValueLayer
   */
  getBoundsIndex(bounds: number[][]): any {
    const {
      startLon,
      startLat,
      lonStep,
      latStep,
      lonCount,
      latCount,
      endLon,
      endLat,
    } = this.initOptions?.gridOptions!;

    const boundsPolygon = turf.polygon([
      [
        bounds[0],
        [bounds[1][0], bounds[0][1]],
        bounds[1],
        [bounds[0][0], bounds[1][1]],
        bounds[0],
      ],
    ]);
    const gridPolygon = turf.polygon([
      [
        [startLon, startLat],
        [endLon, startLat],
        [endLon, endLat],
        [startLon, endLat],
        [startLon, startLat],
      ],
    ]);

    let isCross = turf.booleanOverlap(boundsPolygon, gridPolygon);
    let isContains = turf.booleanContains(boundsPolygon, gridPolygon);
    let isContains2 = turf.booleanContains(gridPolygon, boundsPolygon);
    if (!isCross && !isContains && !isContains2)
      return (this.boundsIndex = undefined);

    const lonStartIndex = this.calIndexByLonlat(
      bounds[0][0],
      startLon,
      lonStep,
      lonCount
    );
    const latStartIndex = this.calIndexByLonlat(
      bounds[0][1],
      startLat,
      latStep,
      latCount
    );
    const lonEndIndex = this.calIndexByLonlat(
      bounds[1][0],
      startLon,
      lonStep,
      lonCount
    );
    const latEndIndex = this.calIndexByLonlat(
      bounds[1][1],
      startLat,
      latStep,
      latCount
    );

    this.boundsIndex = {
      lonStartIndex,
      latStartIndex,
      lonEndIndex,
      latEndIndex,
    };
  }
  clampLon(lng: number) {
    if (lng > 180) return 180;
    if (lng < -180) return -180;
    return lng;
  }

  clampLat(lng: number) {
    if (lng > 80) return 80;
    if (lng < -80) return -80;
    return lng;
  }

  // 获取截断后的地图边界
  getClampedBounds() {
    const bounds = this.map.getBounds().toArray();
    // 边界格式为 [[西南角经纬度], [东北角经纬度]]
    return [
      [this.clampLon(bounds[0][0]), this.clampLat(bounds[0][1])], // 西南角经度处理
      [this.clampLon(bounds[1][0]), this.clampLat(bounds[1][1])], // 东北角经度处理
    ];
  }

  /**
   *
   * 从 GeoJSON 对象提取坐标数组
   * @param {any} geojson - GeoJSON 对象
   * @returns {number[][]} 坐标二维数组
   * @memberof GridValueLayer
   */
  private parseGeoJSON(geojson: any): number[][] | null {
    try {
      let coordinates;

      if (geojson.type === "FeatureCollection" && geojson.features) {
        const feature = geojson.features[0];
        if (!feature || !feature.geometry) return null;
        coordinates = this.extractCoordinates(feature.geometry);
      } else if (geojson.type === "Feature" && geojson.geometry) {
        coordinates = this.extractCoordinates(geojson.geometry);
      } else if (geojson.type && geojson.coordinates) {
        coordinates = this.extractCoordinates(geojson);
      }

      return coordinates || null;
    } catch (error) {
      console.warn("GeoJSON 解析失败:", error);
      return null;
    }
  }

  /**
   *
   * 从 Geometry 对象中提取坐标
   * @param {any} geometry - Geometry 对象
   * @returns {number[][] | null}
   * @memberof GridValueLayer
   */
  private extractCoordinates(geometry: any): number[][] | null {
    if (!geometry || !geometry.type || !geometry.coordinates) return null;

    switch (geometry.type) {
      case "MultiPolygon":
        // MultiPolygon：取第一个多边形的第一个环
        return geometry.coordinates[0][0];
      case "Polygon":
        // Polygon：取第一个环
        return geometry.coordinates[0];
      default:
        console.warn(`不支持的 Geometry 类型: ${geometry.type}`);
        return null;
    }
  }

  /**
   *
   * 判断点是否在裁剪多边形内
   * @param {number} lon
   * @param {number} lat
   * @returns {boolean}
   * @memberof GridValueLayer
   */
  isPointInClipPolygon(lon: number, lat: number): boolean {
    const clipLonlat = this.initOptions.clipLonlat;
    if (!clipLonlat) {
      return true; // 如果没有裁剪区域，默认显示所有点
    }

    try {
      const point = turf.point([lon, lat]);
      let coordinates: number[][] | null = null;

      // 判断 clipLonlat 的类型
      if (Array.isArray(clipLonlat)) {
        if (clipLonlat.length === 0) return true;

        if (Array.isArray(clipLonlat[0])) {
          // 检查第一个元素是数字还是数组
          if (typeof clipLonlat[0][0] === "number") {
            let longestArray = clipLonlat[0];
            for (const arr of clipLonlat) {
              if (Array.isArray(arr) && arr.length > longestArray.length) {
                longestArray = arr;
              }
            }

            if (longestArray.length >= 8) {
              coordinates = [];
              for (let i = 0; i < longestArray.length; i += 2) {
                coordinates.push([longestArray[i], longestArray[i + 1]]);
              }
            }
          } else if (Array.isArray(clipLonlat[0][0])) {
            for (const polygon of clipLonlat) {
              if (Array.isArray(polygon) && polygon.length >= 4) {
                coordinates = polygon as number[][];
                break;
              }
            }
          } else {
            coordinates = clipLonlat as number[][];
          }
        } else if (typeof clipLonlat[0] === "number") {
          coordinates = [];
          for (let i = 0; i < clipLonlat.length; i += 2) {
            coordinates.push([clipLonlat[i], clipLonlat[i + 1]]);
          }
        }
      } else if (typeof clipLonlat === "object") {
        // 处理 GeoJSON 对象
        coordinates = this.parseGeoJSON(clipLonlat);
      }

      if (
        !coordinates ||
        !Array.isArray(coordinates) ||
        coordinates.length < 4
      ) {
        return true;
      }

      const polygon = turf.polygon([coordinates]);
      return turf.booleanPointInPolygon(point, polygon);
    } catch (error) {
      console.warn("裁剪多边形判断失败:", error);
      return true;
    }
  }

  /**
   *
   * 计算采样偏移量
   * @returns {{ lonOffset: number; latOffset: number }}
   * @memberof GridValueLayer
   */
  private calculateSamplingOffset(): { lonOffset: number; latOffset: number } {
    const { lonStep, latStep, lonCount, latCount, startLon, endLat } =
      this.initOptions?.gridOptions!;
    const { samplingMode = "pixel", samplingInterval } = this.initOptions;

    // 模式1: 基于像素距离(默认模式,保持原有逻辑)
    if (samplingMode === "pixel") {
      const offset =
        (typeof samplingInterval === "number" ? samplingInterval : null) ||
        this.initOptions.offset ||
        50;
      const pixel = this.map.project({
        lng: startLon,
        lat: endLat,
      } as LngLatLike);
      const nextLonlat = this.map.unproject({
        x: pixel.x + offset,
        y: pixel.y - offset,
      } as PointLike);
      const lonOffset =
        this.calIndexByLonlat(nextLonlat.lng, startLon, lonStep, lonCount) || 1;
      const latOffset =
        this.calIndexByLonlat(nextLonlat.lat, endLat, latStep, latCount) || 1;
      return { lonOffset, latOffset };
    }

    // 模式2: 基于经纬度间隔(度数)
    if (samplingMode === "lonlat") {
      if (
        typeof samplingInterval === "object" &&
        samplingInterval.lon &&
        samplingInterval.lat
      ) {
        const lonInterval = samplingInterval.lon; // 经度间隔(度)
        const latInterval = samplingInterval.lat; // 纬度间隔(度)
        const lonOffset = Math.max(1, Math.round(lonInterval / lonStep));
        const latOffset = Math.max(1, Math.round(latInterval / latStep));
        return { lonOffset, latOffset };
      } else {
        console.warn(
          "lonlat模式需要提供 samplingInterval: {lon: number, lat: number}，回退到pixel模式"
        );
        return this.calculateSamplingOffset(); // 递归调用pixel模式
      }
    }

    // 模式3: 基于格点间隔(每隔多少个格点显示一个)
    if (samplingMode === "grid") {
      if (
        typeof samplingInterval === "object" &&
        samplingInterval.lon &&
        samplingInterval.lat
      ) {
        return {
          lonOffset: Math.max(1, Math.round(samplingInterval.lon)),
          latOffset: Math.max(1, Math.round(samplingInterval.lat)),
        };
      } else {
        console.warn(
          "grid模式需要提供 samplingInterval: {lon: number, lat: number}，回退到pixel模式"
        );
        return this.calculateSamplingOffset(); // 递归调用pixel模式
      }
    }

    // 默认回退
    return { lonOffset: 1, latOffset: 1 };
  }

  /**
   *
   * 计算要展示的数据
   * @param {number} [offset=50]
   * @memberof GridValueLayer
   */
  async getRenderData(data: number[][]) {
    // 计算采样偏移量
    const { lonOffset, latOffset } = this.calculateSamplingOffset();

    let bounds;
    const range = this.initOptions.range;
    if (range && Array.isArray(range) && range.length === 4) {
      const [minLon, minLat, maxLon, maxLat] = range;
      bounds = [
        [minLon, minLat],
        [maxLon, maxLat],
      ];
    } else {
      // 使用默认的地图视口范围
      bounds = this.getClampedBounds();
    }

    this.getBoundsIndex(bounds);
    if (!this.boundsIndex) return;
    const {
      lonStep,
      latStep,
      lonCount,
      latCount,
      startLon,
      startLat,
      altitude,
      levels,
      altScale,
    } = this.initOptions?.gridOptions!;
    const { legend, invalidVal } = this.initOptions;
    const { lonStartIndex, latStartIndex, lonEndIndex, latEndIndex } =
      this.boundsIndex;

    let result = [];

    for (let i = 0, len = data.length; i < len; i++) {
      for (
        let latIndex = latStartIndex;
        latIndex <= latEndIndex;
        latIndex += latOffset
      ) {
        for (
          let lonIndex = lonStartIndex;
          lonIndex <= lonEndIndex;
          lonIndex += lonOffset
        ) {
          let val = data[i][latIndex * lonCount + lonIndex];
          if (val === undefined || (invalidVal && invalidVal.indexOf(val) > -1))
            continue;

          // 计算当前点的经纬度
          const currentLon = startLon + lonIndex * lonStep;
          const currentLat = startLat + latIndex * latStep;

          // 判断点是否在裁剪多边形内
          if (!this.isPointInClipPolygon(currentLon, currentLat)) {
            continue;
          }

          let tem: ILegend | undefined;
          if (legend) {
            tem = this.calculateLegend(Number(val), legend, "all") as ILegend;
          }
          val = val ? Number(val.toFixed(4)) : val;
          result.push({
            text: tem && tem.label ? tem.label : val + "",
            color: tem ? `rgba(${tem.color.join(",")})` : undefined,
            pos: [
              currentLon,
              currentLat,
              levels
                ? levels[i] * (altScale || 1)
                : (altitude || 0) * (altScale || 1),
            ],
          });
        }
      }
    }

    this.renderData = this.layerInfo.data = result;
  }

  // set range(range: number[]) {
  //   this.initOptions.range = range;
  //   this.eventHandle()
  //   this.map.triggerRepaint()
  // }

  set range(range: number[]) {
    const { lonStep, latStep } = this.initOptions.gridOptions;

    if (!range || !Array.isArray(range) || range.length !== 4) {
      return;
    }

    // 四边各减去一个步长
    const adjustedRange = [
      range[0] + lonStep,
      range[1] + latStep,
      range[2],
      range[3],
    ];

    // 边界有效性检查
    if (
      adjustedRange[2] <= adjustedRange[0] ||
      adjustedRange[3] <= adjustedRange[1]
    ) {
      console.error("调整后的范围无效");
      return;
    }

    this.initOptions.range = adjustedRange;

    if (this.eventHandle && typeof this.eventHandle === "function") {
      this.eventHandle();
      this.map.triggerRepaint();
    }
  }

  /**
   *
   * 添加到指定的地图
   * @para {} [mapId,
   * @returns
   * @memberof GridValueLayer
   */
  addTo(mapId?: string) {
    this.bindMap(mapId);
    let range = this.initOptions.range;
    if (this.initOptions.range) {
      const { lonStep, latStep } = this.initOptions?.gridOptions!;

      // 四边各减去一个步长
      const adjustedRange = [
        range[0] + lonStep,
        range[1] + latStep,
        range[2],
        range[3],
      ];

      // 边界有效性检查
      if (
        adjustedRange[2] <= adjustedRange[0] ||
        adjustedRange[3] <= adjustedRange[1]
      ) {
        console.error("调整后的范围无效");
        return;
      }

      this.initOptions.range = adjustedRange;
    }
    this.addLayer();
    return this;
  }

  //更新数据
  updateData(data: number[][]) {
    this.getRenderData(data);
    this.map.triggerRepaint();
  }

  /**
   *
   * 添加图层
   * @memberof GridValueLayer
   */
  addLayer() {
    this.getRenderData(this.data);
    const { fontColor, fontSize, shadowColor, shadowBlur } = this.initOptions;
    this.layerInfo = {
      id: this.id,
      data: this.renderData,
      style: {
        fontColor: fontColor || "#fff",
        fontSize: fontSize || "14px",
        shadowColor: shadowColor || "#000",
        shadowBlur: shadowBlur || 4,
      },
    };
    this.webglInfo.textLayer.push(this.layerInfo);
    this.map.triggerRepaint();

    this.eventHandle = () => {
      clearTimeout(this.timeout);
      this.timeout = setTimeout(() => {
        this.getRenderData(this.data);
        this.map.triggerRepaint();
      }, 500);
    };

    this.map.on("moveend", this.eventHandle);
  }

  setStyle(style: IGridValueStyle) {
    this.layerInfo.style = { ...this.layerInfo.style, ...style };
    this.map.triggerRepaint();
  }

  removeLayer(): void {
    let index = this.webglInfo.textLayer.findIndex(
      (item) => item.id === this.id
    );
    this.webglInfo.textLayer.splice(index, 1);
    this.map.triggerRepaint();

    this.map.off("moveend", this.eventHandle);
  }
}

export default GridValueLayer;
