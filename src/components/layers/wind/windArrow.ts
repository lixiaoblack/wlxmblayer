/*
 * @Autor: lq
 * @Date: 2023-08-26 20:24:15
 * @LastEditTime: 2025-11-12 21:14:15
 * @Description:
 */
import BaseLayer from "../../baseLayer";
import { IGridValueOptions } from "./config";
import { splitArray } from "../../utils";
import { dataType } from "../../interface";
import { mul, plus } from "../../utils/math";
import { LngLatLike, PointLike } from "mapbox-gl";
import { ICallback, ILegend } from "../../config";
import * as turf from "@turf/turf";

interface IOptions extends IGridValueOptions {
  dataType: "uv" | "sd";
  isShowText?: boolean;
  windIconBitmap?: ImageBitmap;
  windPlumePath?: string;
  isArrow?: boolean;
  range?: number[];
  isSubRange?: boolean;
}

/**
 * @Date: 2023-10-23 15:05:43
 * @Description: 二维数组， U/V 或者 风速/风向
 * @return {*}
 */
class WindArrowLayer extends BaseLayer {
  constructor(
    public data: dataType[][],
    public initOptions: IOptions,
    public callbackArr?: ICallback
  ) {
    super("wind_arrow");
    this.init();
  }

  offsetInfo: any = {};
  tDataList: dataType[][][] = [];
  tDataIndex = 0;
  windInfo: { wd: (number | null)[]; ws: (number | null)[] } = {
    wd: [],
    ws: [],
  };
  wsImageBitmap: (ImageBitmap | string)[] = [];
  wsData: (number | null)[][] = [[], []];
  wsData2: (number | null)[][] = [[], []];
  layerInfo: any = {};
  readerData: number[][][] = [];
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

  eventHandle: any;
  interval: NodeJS.Timeout | undefined;

  init() {
    const { latStep, startLat, endLat, lonCount, latCount } =
      this.initOptions?.gridOptions;
    if (latStep < 0) {
      this.initOptions.gridOptions.latStep = -latStep;
      this.initOptions.gridOptions.startLat = endLat;
      this.initOptions.gridOptions.endLat = startLat;
      // this.isLatInverted = true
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
            startLat + filterNum * this.initOptions.gridOptions.latStep;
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

  /**
   *
   * 添加到指定的地图
   * @para {}
   * @returns
   * @memberof GridValueLayer
   */
  async addTo(mapId?: string) {
    this.bindMap(mapId);
    await this.loadWindPlume();
    let range = this.initOptions.range
    if (this.initOptions.range) {
      const { lonStep, latStep } =
        this.initOptions?.gridOptions!;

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

  /**
   *
   * 计算指定经纬度在网格中的索引
   * @param {number} current
   * @param {number} start
   * @param {number} step
   * @param {number} length
   * @returns
   * @memberof GridValueLayer
   */
  calIndexByLonlat(
    current: number,
    start: number,
    step: number,
    length: number
  ) {
    const index = Math.floor((current - start) / step);
    if (index < 0) {
      return 0;
    } else if (index > length) {
      return length - 1;
    } else {
      return index;
    }
  }

  /**
   *
   * 计算要展示的数据
   * @param {number} [offset=50]
   * @memberof GridValueLayer
   */
  getRenderData(wsData: (number | null)[][], isCal = true) {
    const { isShowText, windIconBitmap, legend, isArrow } = this.initOptions;
    const offset = this.initOptions.offset ?? 50;
    let {
      lonStep,
      latStep,
      lonCount,
      latCount,
      startLon,
      startLat,
      altitude,
      altScale,
    } = this.initOptions?.gridOptions!;
    if (isCal) {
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
        bounds = this.map.getBounds().toArray();
      }

      this.getBoundsIndex(bounds);
      if (!this.boundsIndex) return;

      altitude = altitude ?? 0;
      altScale = altScale ?? 1;
      const { lonStartIndex, latStartIndex, lonEndIndex, latEndIndex } =
        this.boundsIndex;

      const pixel = this.map.project({
        lng: startLon,
        lat: startLat,
      } as LngLatLike);
      const nextLonlat = this.map.unproject({
        x: pixel.x + offset,
        y: pixel.y - offset,
      } as PointLike);
      const lonOffset =
        this.calIndexByLonlat(nextLonlat.lng, startLon, lonStep, lonCount) || 1;
      const latOffset =
        this.calIndexByLonlat(nextLonlat.lat, startLat, latStep, latCount) || 1;

      this.offsetInfo = {
        lonStartIndex,
        latStartIndex,
        lonEndIndex,
        latEndIndex,
        lonOffset,
        latOffset,
      };
    }

    const {
      lonStartIndex,
      latStartIndex,
      lonEndIndex,
      latEndIndex,
      lonOffset,
      latOffset,
    } = this.offsetInfo;
    let result = [];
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
        let ws = wsData[0][latIndex * lonCount + lonIndex];
        if (ws && ws > 33) ws = 33;
        const wd = wsData[1][latIndex * lonCount + lonIndex];

        let tem: any = {};
        if (legend) {
          if (!ws) continue;
          let color = this.calculateLegend(ws, legend, "rgba");
          tem = {
            color,
            ttf: isArrow ? "W" : this.wsImageBitmap[Math.floor(ws || 0)],
            wd,
            ws,
            pos: [
              startLon + lonIndex * lonStep,
              plus(startLat, mul(latIndex, latStep)),
              0,
            ],
          };
        } else {
          tem = {
            icon: windIconBitmap
              ? windIconBitmap
              : this.wsImageBitmap[Math.floor(ws || 0)] ||
                this.wsImageBitmap[this.wsImageBitmap.length - 1],
            wd,
            pos: [
              startLon + lonIndex * lonStep,
              startLat + latIndex * latStep,
              0,
            ],
          };
        }
        if (isShowText) {
          // tem.text = wd ? ws?.toFixed(1) : "";
          tem.text = wd ? ws?.toFixed(1) + "/" + Math.trunc(wd) : "";
        }
        if (ws) result.push(tem);
      }
    }

    return result;
  }

  async loadWindPlume() {
    if (this.initOptions.windIconBitmap) return;
    if (this.initOptions.legend) {
      const code = [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "I",
        "J",
        "K",
        "L",
        "M",
        "N",
        "O",
        "P",
        "Q",
      ];
      let result: (ImageBitmap | string)[] = [];
      Array(34)
        .fill(0)
        .forEach((_item, index) => {
          const i = Math.floor(index / 2);
          result.push(code[i]);
        });
      this.wsImageBitmap = result;
    }
  }

  uv2ws(data: dataType[][], dataType = "uv") {
    const { invalidVal } = this.initOptions;
    let wsData: any = [[], []];
    if (dataType === "uv") {
      for (let i = 0, len = data[0].length; i < len; i++) {
        const tem1 = data[0][i],
          tem2 = data[1][i];
        if (
          invalidVal &&
          (invalidVal!.indexOf(tem1) > -1 || invalidVal!.indexOf(tem2) > -1)
        ) {
          wsData[0][i] = null;
          wsData[1][i] = null;
        } else {
          const { ws, wd } = this.getSDFromUV(tem1, tem2);
          wsData[0][i] = Math.ceil(ws);
          wsData[1][i] = Math.ceil(wd);
        }
      }
    } else {
      if (!invalidVal) {
        return (wsData = data);
      }
      for (let i = 0, len = data[0].length; i < len; i++) {
        const tem1 = data[0][i],
          tem2 = data[1][i];
        if (invalidVal!.indexOf(tem1) > -1 || invalidVal!.indexOf(tem2) > -1) {
          wsData[0][i] = null;
          wsData[1][i] = null;
        } else {
          wsData[0][i] = tem1;
          wsData[1][i] = tem2;
        }
      }
    }
    return wsData;
  }

  getData() {
    return this.wsData;
  }

  //更新数据
  updateData(data: number[][], dataType = "uv") {
    const wsData = this.uv2ws(data, dataType);
    this.wsData = wsData;
    const renderData = this.getRenderData(wsData, false);
    this.layerInfo.data = renderData;
    this.map.triggerRepaint();
  }

  //更新数据，动画
  updateAnimationData(
    data: number[][],
    dataType = "uv",
    interval = 30,
    step = 0.1
  ) {
    const wsData = this.uv2ws(data, dataType);
    this.wsData2 = [...wsData];
    const renderData = this.getRenderData(wsData, false);
    this.layerInfo.data2 = renderData;

    this.layerInfo.mixStep = 0;

    this.interval = setInterval(() => {
      this.layerInfo.mixStep = plus(this.layerInfo.mixStep, step);
      this.map.triggerRepaint();
      if (this.layerInfo.mixStep >= 1.0) {
        this.layerInfo.data = [...this.layerInfo.data2];
        this.wsData = wsData;
        this.layerInfo.data2 = null;
        this.wsData2 = [[], []];
        clearInterval(this.interval);
      }
    }, interval);
  }

  updateOffset(offset: number) {
    this.initOptions.offset = offset;
    const renderData = this.getRenderData(this.wsData);
    this.layerInfo.data = renderData;
    this.map.triggerRepaint();
  }

  setStyle(style: { legend?: ILegend[]; fontSize?: string }) {
    this.initOptions.legend = style.legend;
    const renderData = this.getRenderData(this.wsData);
    this.layerInfo.data = renderData;
    this.layerInfo.style.fontSize = style.fontSize;
    this.map.triggerRepaint();
  }

  set dataList(data: dataType[][][]) {
    this.tDataList = data;
  }

  get dataList() {
    return this.tDataList;
  }

  set dataIndex(index: number) {
    if (index > this.dataList.length - 1) console.error("数据超出范围了？");
    this.updateData(this.dataList[index], this.initOptions.dataType);
  }

  isRender = true;

  isAllowRender(booean = true) {
    this.isRender = booean;
  }

  set range(range: number[]) {
    const { lonStep, latStep } = this.initOptions.gridOptions;

    if (!range || !Array.isArray(range) || range.length !== 4) {
      console.error("Invalid range format");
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
   * 添加图层
   * @memberof GridValueLayer
   */
  addLayer() {
    const wsData = this.uv2ws(this.data, this.initOptions.dataType);
    this.wsData = wsData;
    const renderData = this.getRenderData(wsData);
    this.layerInfo.data = renderData;
    const { fontColor, fontSize, shadowColor, shadowBlur } = this.initOptions;
    this.layerInfo = {
      id: this.id,
      data: renderData,
      style: {
        fontColor: fontColor || "#000",
        fontSize: fontSize,
        shadowColor: shadowColor || "#ccc",
        shadowBlur: shadowBlur || 2,
      },
    };
    if (!this.isRender) return;
    this.webglInfo.textLayer.push(this.layerInfo);

    this.map.triggerRepaint();

    this.eventHandle = () => {
      const renderData = this.getRenderData(this.wsData);

      if (this.wsData2[0].length) {
        const renderData2 = this.getRenderData(this.wsData2);
        this.layerInfo.data2 = renderData2;
      }

      ;

      this.layerInfo.data = renderData;
    };
    this.map.on("moveend", this.eventHandle);
  }

  removeLayer(): void {
    this.isRender = false;
    let index = this.webglInfo.textLayer.findIndex(
      (item) => item.id === this.id
    );
    this.webglInfo.textLayer.splice(index, 1);
    this.map.triggerRepaint();
    this.map.off("moveend", this.eventHandle);
  }
}

export default WindArrowLayer;
