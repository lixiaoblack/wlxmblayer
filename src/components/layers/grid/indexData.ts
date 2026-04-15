/*
 * @FilePath: indexData.ts
 * @Author: wanglx
 * @Date: 2023-11-13 17:01:24
 * @LastEditors: wanglx
 * @LastEditTime: 2025-06-12 14:21:13
 * @Description:
 */
import BaseLayer from "../../baseLayer";
import { IOptions, refreshType, renderType, sectionType } from "./config";

import mapboxgl, { LngLatLike, MercatorCoordinate } from "mapbox-gl";
import { ICallback, IGridOptions, ILegend, ITextPos } from "../../config";
import * as turf from "@turf/turf";
import { plus } from "../../utils/math";
import DrawLayer from "../draw";
import { dataType } from "../../interface";
import {
  calArrMaxMin,
  computeKernelWeight,
  countDecimalPlaces,
} from "../../utils";
import earcut from "earcut";
/*
 * @Autor: lq
 * @Date: 2022-02-16 13:59:37
 * @LastEditTime: 2023-11-13 14:35:31
 * @Description: 格点色斑图
 *
 */

type ISourceData = dataType[][];
class GridLayer extends BaseLayer {
  /**
   *
   * @param {ISourceData} 二维数组的每一项，就是一个面的色斑数据
   * @param {IOptions} initOptions
   * @param {() => void} [cb]
   * @memberof GridLayer
   */
  constructor(
    public data: ISourceData,
    public initOptions: IOptions,
    public callbackArr?: ICallback
  ) {
    super("grid");
    this.isGo();
    this.init();
  }

  textPos: ITextPos[] = [];
  sectionCenter: any[] = [];
  textureDataInfo: any;
  uniformsValue: { [name: string]: any } = {};
  private interval: any;
  private mixStep = 0.0;
  dataIndex = -1;
  legend01: any;
  colorRamp: any;
  currentPoint: [number, number][] = [];
  overallAltScale = this.initOptions.gridOptions.altScale ?? 1;
  drawLayer: DrawLayer | undefined = undefined;
  multipleHeightAreaInfo = {};
  drawInfo: {
    shaderInfo: { [name: string]: any };
    lineShaderInfo: { [name: string]: any };
    vao: WebGLVertexArrayObject | null;
    clipVao: WebGLVertexArrayObject[] | null;
    texture: WebGLTexture | null;
    legendTexture: WebGLTexture | null;
    clipTexture: WebGLTexture | null;
    program: WebGLProgram;
    lineProgram: WebGLProgram;
    textureIndex: number;
    isShowHeightBorder: boolean;
    id: string;
    levels: number[];
    sectionInfo: {
      type: string | undefined;
      center: any[];
      vao: WebGLVertexArrayObject | null;
      lineVao: WebGLVertexArrayObject | null;
      lineCount: number;
    };
    isMultipleHeight: boolean;
    isShowHeightMarker: boolean;
    isAreaMultipleHeight: boolean;
    clipNumber: number[];
    visibility: boolean;
    isError: boolean;
    pane: number;
  } = {
    shaderInfo: {},
    lineShaderInfo: {},
    vao: {},
    clipVao: [],
    texture: {},
    legendTexture: {},
    clipTexture: null,
    isShowHeightBorder: true,
    program: {},
    lineProgram: {},
    textureIndex: 0,
    id: this.id,
    levels: [],
    sectionInfo: {
      type: "",
      center: [],
      vao: {},
      lineVao: {},
      lineCount: 0,
    },
    isMultipleHeight: false,
    isShowHeightMarker: false,
    isAreaMultipleHeight: false,
    clipNumber: [],
    visibility: true,
    isError: false,
    pane: 0,
  };

  eventHandler: any = [];
  animationData = this.data;

  private init() {
    if (!this.data.length) return;
    let { legend } = this.initOptions;

    this.textureDataInfo = this.getTextureInfo(this.data);
    this.legend01 = this.normalizeLegend(legend);

    this.colorRamp = this.calColorRamp(
      legend,
      this.legend01.realStep,
      this.initOptions.isLinear ?? true
    );
    return this;
  }

  _heightIndex = 0;

  set heightIndex(index: number) {
    this._heightIndex = index;
  }

  get heightIndex() {
    return this._heightIndex;
  }

  set setPane(pane: number) {
    this.drawInfo.pane = pane;
    this.map.triggerRepaint();
  }

  getDataByLonlat(lon: number, lat: number, heightIndex = 0, data?: number[]) {
    const { latStep, startLat, startLon, lonCount, latCount, lonStep } =
      this.initOptions?.gridOptions;
    const lonIndex = this.calIndexByLonlat(lon, startLon, lonStep, lonCount);
    const latIndex = this.calIndexByLonlat(lat, startLat, latStep, latCount);
    if (!lonIndex || !latIndex) {
      return null;
    } else {
      let tData = data ?? this.data[heightIndex];
      let val = tData[latIndex * lonCount + lonIndex];
      return val;
    }
  }

  addTo(mapId?: string) {
    if (!this.data.length) return {};
    this.bindMap(mapId);
    this.addLayer();
    this.addEvent();
    return this;
  }

  set visibility(flag: boolean) {
    this.drawInfo.visibility = flag;
    this.map.triggerRepaint();
  }

  // 归一化图例
  normalizeLegend(legend: ILegend[]) {
    let temLeg: number[] = [];
    let temStep: number[] = [];
    let temRealStep: number[] = [];
    let values: number[] = [];
    legend.forEach((item) => {
      values.push(Number(item.value));
    });

    const maxMin = calArrMaxMin(values);
    const differ = maxMin[0] - maxMin[1];

    legend.forEach((item) => {
      temRealStep.push((item.value - maxMin[1]) / differ);
      temStep.push(item.value);
      temLeg.push(
        item.color[0] / 255,
        item.color[1] / 255,
        item.color[2] / 255,
        item.color[3] ?? 1
      );
    });
    return {
      color: temLeg,
      step: temStep,
      realStep: temRealStep,
    };
  }

  calColorRamp(legend: ILegend[], step: number[], isLinear = true) {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    canvas.width = 256;
    canvas.height = 1;
    if (isLinear) {
      const gradient = ctx.createLinearGradient(0, 0, 256, 0);
      for (const index in legend) {
        const colorArr = legend[index].color;
        gradient.addColorStop(step[index], `rgba(${colorArr.join(",")})`);
      }
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 256, 1);
    } else {
      for (const index in legend) {
        const colorArr = legend[index].color;
        ctx.globalAlpha = 1;
        ctx.fillStyle = `rgba(${colorArr.join(",")})`;
        if (index === "0") {
          ctx.fillRect(step[0] * 255, 0, step[0] * 255, 1);
        } else {
          ctx.fillRect(
            step[Number(index) - 1] * 255,
            0,
            step[Number(index)] * 255,
            1
          );
        }
      }
    }

    const dataURL = canvas.toDataURL();

    return {
      width: 256,
      height: 1,
      imageBuffer: new Uint8Array(ctx.getImageData(0, 0, 256, 1).data),
    };
  }

  getRenderType(type: renderType[]) {
    const isPixel = type.indexOf("pixel") > -1 ? true : false;
    const isContour = type.indexOf("contour") > -1 ? true : false;
    const isBitmapNoLinear = type.indexOf("bitmapNoLinear") > -1 ? true : false;
    if (isBitmapNoLinear) {
      return 4;
    } else if (isContour) {
      return 2;
    } else if (isPixel) {
      return 1;
    } else {
      //bitamp
      return 0;
    }
  }

  addEvent() {
    const { gridOptions } = this.initOptions;
    const { startLon, startLat, endLon, endLat, levels } = gridOptions;
    var poly = turf.polygon([
      [
        [startLat, startLon],
        [startLat, endLon],
        [endLat, endLon],
        [endLat, startLon],
        [startLat, startLon],
      ],
    ]);

    const mapClickHandle = (ev: mapboxgl.MapMouseEvent) => {
      if (this.drawInfo.sectionInfo.type && levels && levels.length) {
        const { lng, lat } = ev.lngLat;
        const pt = turf.point([lat, lng]);
        const isIn = turf.booleanPointInPolygon(pt, poly);
        if (isIn) {
          if (this.drawInfo.sectionInfo.type === "morePoint") {
            this.currentPoint.push([lng, lat]);
            if (this.currentPoint.length > 1) {
              this.updateMorePointSectionInfo();
            }
          }
          if (this.drawInfo.sectionInfo.type === "rotate") {
            this.currentPoint = [[lng, lat]];
          } else if (this.drawInfo.sectionInfo.type === "cross") {
            this.currentPoint = [[lng, lat]];
            this.updateSectionInfo();
          }
        }
      }
    };

    const mapMoveHandle = (ev: mapboxgl.MapMouseEvent) => {
      if (
        this.drawInfo.sectionInfo.type === "rotate" &&
        levels &&
        levels.length
      ) {
        const { lng, lat } = ev.lngLat;
        const pt = turf.point([lat, lng]);
        const isIn = turf.booleanPointInPolygon(pt, poly);
        if (isIn) {
          if (this.currentPoint.length > 0) {
            this.currentPoint[1] = [lng, lat];
            this.updateRotateSectionInfo();
          }
        }
      }
    };

    this.eventHandler.push({
      name: "click",
      handle: mapClickHandle,
    });
    this.eventHandler.push({
      name: "mousemove",
      handle: mapMoveHandle,
    });

    this.map.on("click", mapClickHandle);

    this.map.on("mousemove", mapMoveHandle);
  }

  updateRotateSectionInfo() {
    const tem = this.calRotateSectionVerticesCoords();

    this.drawInfo.sectionInfo.vao = this.createVao(
      this.webglInfo.gl!,
      this.drawInfo.shaderInfo.a_Position,
      3,
      tem?.pos!
    );
    this.drawInfo.sectionInfo.lineVao = this.createVao(
      this.webglInfo.gl!,
      this.drawInfo.lineShaderInfo.a_Position,
      3,
      tem?.linePos!
    );
    this.drawInfo.sectionInfo.lineCount = tem?.lineCount!;

    this.updateText();
    this.map.triggerRepaint();
  }

  updateMorePointSectionInfo() {
    const tem = this.calMorePointSectionVerticesCoords();
    this.drawInfo.sectionInfo.vao = this.createVao(
      this.webglInfo.gl!,
      this.drawInfo.shaderInfo.a_Position,
      3,
      tem?.pos!
    );
    this.drawInfo.sectionInfo.center = tem?.center!;
    this.drawInfo.sectionInfo.lineVao = this.createVao(
      this.webglInfo.gl!,
      this.drawInfo.lineShaderInfo.a_Position,
      3,
      tem?.linePos!
    );
    this.drawInfo.sectionInfo.lineCount = tem?.lineCount!;

    this.updateText();
  }

  updateSectionInfo() {
    const tem = this.calSectionVerticesCoords();
    this.drawInfo.sectionInfo.vao = this.createVao(
      this.webglInfo.gl!,
      this.drawInfo.shaderInfo.a_Position,
      3,
      tem?.pos!
    );
    this.drawInfo.sectionInfo.center = tem?.center!;
    this.drawInfo.sectionInfo.lineVao = this.createVao(
      this.webglInfo.gl!,
      this.drawInfo.lineShaderInfo.a_Position,
      3,
      tem?.linePos!
    );
    this.drawInfo.sectionInfo.lineCount = tem?.lineCount!;

    this.updateText();
  }

  updateMultipleHeight(
    options?: Partial<
      Omit<IGridOptions, "latCount" | "latStep" | "lonCount" | "lonStep">
    >,
    z?: number
  ) {
    const tem = this.calVerticesCoords(options, z);
    this.drawInfo.vao = this.createVao(
      this.webglInfo.gl!,
      this.drawInfo.shaderInfo.a_Position,
      3,
      tem.pos
    );
    this.drawInfo.sectionInfo.lineVao = this.createVao(
      this.webglInfo.gl!,
      this.drawInfo.lineShaderInfo.a_Position,
      3,
      tem?.linePos!
    );
    this.drawInfo.sectionInfo.lineCount = tem?.lineCount!;
    if (this.initOptions.clipLonlat) {
      const clipTem = this.calClipVerticesCoords(this.initOptions.clipLonlat);
      this.drawInfo.clipVao = [];
      this.drawInfo.clipNumber = [];
      for (let i = 0; i < clipTem.posList.length; i++) {
        const clipIndex = earcut(clipTem.posList[i], [], 3);
        this.drawInfo.clipVao?.push(
          this.createVao(
            this.webglInfo.gl!,
            this.drawInfo.lineShaderInfo.a_Position,
            3,
            new Float32Array(clipTem.posList[i]),
            new Uint16Array(clipIndex)
          )!
        );
        this.drawInfo.clipNumber.push(clipIndex.length);
      }
    }
  }

  addSection(type: sectionType = "cross") {
    this.gridIndex = -1;
    this.currentPoint = [];
    this.drawInfo.sectionInfo.type = type;
    this.clearSectionVao();

    this.textPos.forEach((item) => {
      item.text = "";
    });

    this.map.triggerRepaint();
  }

  clearSectionVao() {
    const gl = this.webglInfo.gl!;
    const vao = gl.createVertexArray();

    this.drawInfo.sectionInfo.vao = vao;
    this.drawInfo.sectionInfo.lineVao = vao;
  }

  removeSection() {
    this.clearSectionVao();
    this.currentPoint = [];
    this.textPos.forEach((item) => {
      item.text = "";
    });
    this.drawInfo.sectionInfo.type = "";
    this.map.triggerRepaint();
  }

  addMultipleHeight() {
    this.gridIndex = -1;
    this.drawInfo.isMultipleHeight = true;
    this.updateText("multipleHeight");
    this.updateMultipleHeight();
    this.map.triggerRepaint();
  }

  removeMultipleHeight() {
    this.drawInfo.isMultipleHeight = false;
    this.textPos.forEach((item) => {
      item.text = "";
    });
    this.map.triggerRepaint();
  }

  addAreaMultipleHeight() {
    const { startLon, startLat, endLon, endLat } = this.initOptions.gridOptions;
    this.gridIndex = -1;
    this.drawLayer = new DrawLayer({
      drawOver: (feature: any) => {
        this.drawInfo.isAreaMultipleHeight = true;
        this.drawInfo.isMultipleHeight = false;
        this.drawLayer?.clear();
        const coordinates = feature.geometry.coordinates[0];
        let tStartLon, tStartLat, tEndLon, tEndLat;
        if (coordinates[0][0] < coordinates[1][0]) {
          tStartLon = coordinates[0][0];
          tEndLon = coordinates[1][0];
        } else {
          tStartLon = coordinates[1][0];
          tEndLon = coordinates[0][0];
        }

        if (coordinates[3][1] < coordinates[4][1]) {
          tStartLat = coordinates[3][1];
          tEndLat = coordinates[4][1];
        } else {
          tStartLat = coordinates[4][1];
          tEndLat = coordinates[3][1];
        }

        tStartLon = tStartLon < startLon ? startLon : tStartLon;
        tEndLon = tEndLon > endLon ? endLon : tEndLon;
        tStartLat = tStartLat < startLat ? startLat : tStartLat;
        tEndLat = tEndLat > endLat ? endLat : tEndLat;
        this.multipleHeightAreaInfo = {
          startLon: tStartLon,
          startLat: tStartLat,
          endLon: tEndLon,
          endLat: tEndLat,
        };
        this.updateMultipleHeight(this.multipleHeightAreaInfo);
        this.updateText("multipleHeight", this.multipleHeightAreaInfo);
      },
    }).addTo(this.mapId);
    this.drawLayer.draw("draw_rectangle");
  }

  removeAreaMultipleHeight() {
    if (!this.drawLayer) return;
    this.drawLayer.colseDraw();
    this.drawInfo.isAreaMultipleHeight = false;
    this.map.triggerRepaint();
  }

  addText(flag: boolean = true) {
    this.drawInfo.isShowHeightMarker = true;
    this.drawInfo.isShowHeightBorder = flag;
    const { fontColor, fontSize, shadowColor, shadowBlur } = this.initOptions;

    this.webglInfo.textLayer.push({
      id: this.id,
      data: this.textPos,
      style: {
        fontColor: fontColor || "#fff",
        fontSize: fontSize || "14px",
        shadowColor: shadowColor || "#ccc",
        shadowBlur: shadowBlur || 2,
      },
    });
    this.map.triggerRepaint();
  }

  updateText(
    type: string = "section",
    toptions?: Partial<
      Omit<IGridOptions, "latCount" | "latStep" | "lonCount" | "lonStep">
    >
  ) {
    const isShowHeightMarker = this.drawInfo.isShowHeightMarker;
    const options = { ...this.initOptions.gridOptions, ...toptions };
    let { startLon, startLat, endLon, endLat, altitude, levels } = options;
    const { levelsLabel } = this.initOptions;
    if (!levels || !isShowHeightMarker) return;
    altitude = altitude ?? 0;
    for (let i = 0, len = levels.length; i < len; i++) {
      let height = altitude + levels[i] * this.overallAltScale;
      let text = (levelsLabel && levelsLabel[i]) || levels[i] + "";
      if (type === "section") {
        if (this.drawInfo.sectionInfo.type === "cross") {
          const point = this.currentPoint[0];
          //东
          this.textPos[i * 4 + 0] = {
            pos: [endLon, point[1], height],
            text: "",
          };
          //南
          this.textPos[i * 4 + 1] = {
            pos: [point[0], startLat, height],
            text,
          };
          //西
          this.textPos[i * 4 + 2] = {
            pos: [startLon, point[1], height],
            text,
          };
          //北
          this.textPos[i * 4 + 3] = {
            pos: [point[0], endLat, height],
            text: "",
          };
          if (i === 0) {
            this.textPos[len * 4] = {
              pos: [point[0], point[1], 0],
              text: point[0].toFixed(2) + "," + point[1].toFixed(2),
            };
          }
        } else if (
          this.drawInfo.sectionInfo.type &&
          ["morePoint", "rotate"].indexOf(this.drawInfo.sectionInfo.type) >
            -1 &&
          this.currentPoint.length > 1
        ) {
          const firstPoint = this.currentPoint[0];
          const endPoint = this.currentPoint[this.currentPoint.length - 1];
          this.textPos[i * 4 + 0] = {
            pos: [firstPoint[0], firstPoint[1], height],
            text,
          };
          this.textPos[i * 4 + 1] = {
            pos: [endPoint[0], endPoint[1], height],
            text,
          };
          this.textPos[i * 4 + 2] = {
            pos: [firstPoint[0], firstPoint[1], height],
            text: "",
          };
          this.textPos[i * 4 + 3] = {
            pos: [endPoint[0], endPoint[1], height],
            text: "",
          };
          if (i === len - 1) {
            this.textPos[len * 4] = {
              pos: [firstPoint[0], firstPoint[1], 0],
              text: firstPoint[0].toFixed(2) + "," + firstPoint[1].toFixed(2),
            };
            this.textPos.push({
              pos: [endPoint[0], endPoint[1], 0],
              text: endPoint[0].toFixed(2) + "," + endPoint[1].toFixed(2),
            });
          }
        }
      } else if (type === "multipleHeight") {
        if (
          this.drawInfo.isMultipleHeight ||
          this.drawInfo.isAreaMultipleHeight
        ) {
          this.textPos[i * 4 + 0] = {
            pos: [startLon, endLat, height],
            text: "",
          };
          this.textPos[i * 4 + 1] = {
            pos: [startLon, startLat, height],
            text: "",
          };
          this.textPos[i * 4 + 2] = {
            pos: [endLon, endLat, height],
            text: "",
          };
          this.textPos[i * 4 + 3] = {
            pos: [endLon, startLat, height],
            text,
          };
        }
      }
    }
  }

  removeText() {
    this.drawInfo.isShowHeightMarker = false;
    this.drawInfo.isShowHeightBorder = false;
    this.webglInfo.textLayer = this.webglInfo.textLayer.filter(
      (item) => item.id !== this.id
    );
    this.map.triggerRepaint();
  }

  updateHeight(
    options: Partial<
      Omit<IGridOptions, "latCount" | "latStep" | "lonCount" | "lonStep">
    >
  ) {
    this.gridIndex = -1;
    const { gl } = this.webglInfo;
    this.overallAltScale = options.altScale ?? 1;
    if (this.drawInfo.isMultipleHeight) {
      this.updateMultipleHeight(options);
    }
    if (this.drawInfo.isAreaMultipleHeight) {
      this.updateMultipleHeight({ ...options, ...this.multipleHeightAreaInfo });
    }

    if (this.drawInfo.sectionInfo.type === "cross") {
      this.updateSectionInfo();
    }

    if (this.drawInfo.sectionInfo.type === "morePoint") {
      this.updateMorePointSectionInfo();
    }

    if (this.drawInfo.sectionInfo.type === "rotate") {
      this.updateRotateSectionInfo();
    }

    if (this.drawInfo.isShowHeightMarker) {
      if (this.drawInfo.isMultipleHeight) {
        this.updateText("multipleHeight");
      }
      if (this.drawInfo.isAreaMultipleHeight) {
        this.updateText("multipleHeight", this.multipleHeightAreaInfo);
      }
    }
    if (gl) {
      let { startLon, startLat, endLon, endLat, altitude, levels } =
        this.initOptions.gridOptions;
      altitude = altitude ?? 0;
      let altScale = this.overallAltScale;
      let height = altitude * altScale;
      if (levels) {
        height = altitude + levels[levels.length - 1] * altScale;
        let heights = [];
        for (let i = 0, len = levels.length; i < len; i++) {
          height = altitude + levels[i] * altScale;
          heights.push(height);
        }
        gl.uniform1fv(this.drawInfo.shaderInfo["u_Height[0]"], heights);
      }
      gl.useProgram(this.drawInfo.program);
      gl.uniform3fv(this.drawInfo.shaderInfo["u_Start"], [
        startLon,
        startLat,
        altitude,
      ]);
      gl.uniform3fv(this.drawInfo.shaderInfo["u_End"], [
        endLon,
        endLat,
        height,
      ]);
    }
    this.map.triggerRepaint();
  }

  updateRenderType(val: renderType[]) {
    const { gl } = this.webglInfo;
    const isBitmap = this.getRenderType(val);
    this.initOptions.renderType = val;
    if (!gl) return;
    gl.useProgram(this.drawInfo.program);
    this.createRenderTexture(this.textureDataInfo, isBitmap);
    gl.uniform1i(this.drawInfo.shaderInfo["u_RenderType"], isBitmap);
    this.map.triggerRepaint();
  }

  updateRange(range: [number, number]) {
    const gl = this.webglInfo.gl!;
    gl.useProgram(this.drawInfo.program);
    gl.uniform1fv(this.drawInfo.shaderInfo["u_Range[0]"], range);
    this.map.triggerRepaint();
  }

  updateOpacity(val: number) {
    const gl = this.webglInfo.gl!;
    this.initOptions.opacity = val;
    gl.useProgram(this.drawInfo.program);
    gl.uniform1f(this.drawInfo.shaderInfo["u_Opacity"], val);
    this.map.triggerRepaint();
  }

  get minHeight() {
    const { altitude, levels } = this.initOptions.gridOptions;
    return altitude ?? 0 + levels[0];
  }

  get maxHeight() {
    const { altitude, levels, altScale } = this.initOptions.gridOptions;
    return (altitude ?? 0) + levels[levels.length - 1] * (altScale ?? 1);
  }

  set z(val: number) {
    this.updateMultipleHeight({}, val);

    this.map.triggerRepaint();
  }

  updateData(data: ISourceData) {
    console.log("🔄 GridDataLayer.updateData 被调用:", {
      数据类型: typeof data,
      是否为数组: Array.isArray(data),
      数据长度: data?.length,
      第一层长度: data[0]?.length,
      前5个值: data[0]?.slice(0, 5),
    });

    this.data = data; // 更新实例数据
    const isBitmap = this.getRenderType(this.initOptions.renderType);
    this.textureDataInfo = this.getTextureInfo(data);
    this.createRenderTexture(this.textureDataInfo, isBitmap);
    this.map.triggerRepaint();

    console.log("🎉 GridDataLayer.updateData 完成，已触发重绘");
  }

  refreshLayer(info: {
    data?: ISourceData;
    options?: Partial<IOptions>;
    refreshType: (refreshType | "range" | "type")[];
  }) {
    this.isGo();
    const { refreshType, options, data } = info;
    const tData = data || this.data;
    const tOptions = options || this.initOptions;
    const tRefreshType = refreshType || ["all"];

    // if (tRefreshType.indexOf("vertex") > -1 || tRefreshType.indexOf("all") > -1) {
    //   this.verticesTexCoords = this.calVerticesTexCoords(tOptions.gridOptions);
    //   this.updateHeight()
    // }
    if (tRefreshType.indexOf("data") > -1 || tRefreshType.indexOf("all") > -1) {
      this.updateData(tData);
    }
    if (
      tRefreshType.indexOf("range") > -1 ||
      tRefreshType.indexOf("all") > -1
    ) {
      this.updateRange(tOptions.range!);
    }
    if (tRefreshType.indexOf("type") > -1 || tRefreshType.indexOf("all") > -1) {
      this.updateRenderType(tOptions.renderType!);
    }
  }

  //通过索引值切换色斑图
  set gridIndex(index: number) {
    if (index > this.data.length)
      console.error("指定的索引超出了现有的数据数量");
    const { gl } = this.webglInfo;
    if (!gl) return;

    gl.useProgram(this.drawInfo.program);
    gl.uniform1i(this.drawInfo.shaderInfo["u_Index"], index);
    this.map.triggerRepaint();
  }

  updateAnimationData(data: number[], interval = 100, step = 0.1) {
    clearInterval(this.interval);
    const { gl } = this.webglInfo;
    if (!gl) return;
    let { startLon, startLat, endLon, endLat } = this.initOptions.gridOptions;
    const { program, shaderInfo } = this.drawInfo;

    const tem = [this.animationData[0], data];

    this.textureDataInfo.imageBuffer = tem;
    const isBitmap = this.getRenderType(this.initOptions.renderType);
    this.createRenderTexture(this.textureDataInfo, isBitmap);

    gl.useProgram(program);

    this.uniformsValue.u_Start = [startLon, startLat, 0];
    this.uniformsValue.u_End = [endLon, endLat, 10000];
    this.uniformsValue.u_Height = [0, 10000];

    gl.uniform3fv(shaderInfo["u_Start"], this.uniformsValue.u_Start);
    gl.uniform3fv(shaderInfo["u_End"], this.uniformsValue.u_End);
    gl.uniform1fv(shaderInfo["u_Height[0]"], this.uniformsValue.u_Height);

    this.animation(interval, step, false, () => {
      this.animationData[0] = data;
    });
  }

  /**
   *
   * @param {number} [interval=200] 动画播放频率
   * @param {number} [step=0.1] 插值系数
   * @memberof GridLayer
   */
  animation(interval = 100, step = 0.1, isStop = true, cb?: () => void) {
    const { gl } = this.webglInfo;
    if (!gl) return;
    this.dataIndex = 0;
    this.interval = setInterval(() => {
      gl.useProgram(this.drawInfo.program);
      if (this.mixStep >= 1.0) {
        this.callbackArr &&
          this.callbackArr.animation &&
          this.callbackArr.animation(this.dataIndex + "");
        this.mixStep = 0.0;
        this.dataIndex++;
        if (this.dataIndex >= this.textureDataInfo.imageBuffer.length - 1) {
          this.dataIndex = 0;
          cb && cb();
          if (isStop) {
            this.stopAnimation("quit");
          } else {
            this.stopAnimation();
          }
          return;
        }
        gl.uniform1i(this.drawInfo.shaderInfo["u_Index"], this.dataIndex);
      }

      this.mixStep = plus(this.mixStep, step);
      gl.uniform1f(this.drawInfo.shaderInfo["u_MixStep"], this.mixStep);
      gl.uniform1i(this.drawInfo.shaderInfo["u_Index"], this.dataIndex);
      this.map.triggerRepaint();
    }, interval);
  }

  stopAnimation(type: "pause" | "quit" = "pause") {
    clearInterval(this.interval);
    const { gl } = this.webglInfo;
    if (!gl) return;
    gl.useProgram(this.drawInfo.program);
    if (type === "quit") {
      this.dataIndex = -1;
      this.mixStep = 0.0;
      gl.uniform1f(this.drawInfo.shaderInfo["u_MixStep"], this.mixStep);
      this.map.triggerRepaint();
    }
  }

  // createVao(pos: Float32Array, a_Position: any, index?: Uint16Array) {
  //   const gl = this.webglInfo.gl!;
  //   const vao = gl.createVertexArray();
  //   gl.bindVertexArray(vao);

  //   let verticesBuffer = gl.createBuffer();
  //   gl.bindBuffer(gl.ARRAY_BUFFER, verticesBuffer);
  //   gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
  //   gl.vertexAttribPointer(a_Position, 3, gl.FLOAT, false, pos.BYTES_PER_ELEMENT * 3, 0);
  //   gl.enableVertexAttribArray(a_Position);

  //   if (index) {
  //     let indexBuffer = gl.createBuffer();
  //     gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  //     gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
  //   }

  //   gl.bindVertexArray(null);
  //   gl.bindBuffer(gl.ARRAY_BUFFER, null);

  //   return vao;
  // }

  createHeightLine(firstFace: any[], lastFace: any[]) {
    let tem: any[] = [];
    Array(4)
      .fill(0)
      .forEach((_item, index) => {
        tem.push(
          firstFace[index * 3],
          firstFace[index * 3 + 1],
          firstFace[index * 3 + 2]
        );
        tem.push(
          lastFace[index * 3],
          lastFace[index * 3 + 1],
          lastFace[index * 3 + 2]
        );
      });
    return tem;
  }

  calClipVerticesCoords(clipLonlat: number[][]) {
    let posList: any = [];
    for (let i = 0, len = clipLonlat.length; i < len; i++) {
      if (!posList[i]) posList[i] = [];
      for (let j = 0, jLen = clipLonlat[i].length; j < jLen; j += 2) {
        let tem = mapboxgl.MercatorCoordinate.fromLngLat(
          [clipLonlat[i][j], clipLonlat[i][j + 1]],
          0
        );
        posList[i].push(tem.x, tem.y, tem.z);
      }
    }
    return {
      posList,
    };
  }

  calVerticesCoords(toptions?: Partial<IGridOptions>, z?: number) {
    const options = { ...this.initOptions.gridOptions, ...toptions };
    let {
      startLon,
      startLat,
      endLon,
      endLat,
      altitude,
      levels,
      lonStep,
      latStep,
    } = options;
    const {
      startLon: oStartLon,
      startLat: oStartLat,
      endLon: oEndLon,
      endLat: oEndLat,
    } = this.initOptions.gridOptions;
    altitude = altitude ?? 0;
    let altScale = this.overallAltScale;
    let startVertex: MercatorCoordinate[] = [];
    let endVertex: MercatorCoordinate[] = [];
    let temLine: any[] = [];
    if (levels && levels.length > 1 && this.data.length > 1) {
      // let height = 0;
      let heights = [];
      let firstFace: any[] = [],
        lastFace: any[] = [];
      for (let i = 0, len = levels.length; i < len; i++) {
        let height = altitude + levels[i] * altScale;
        heights.push(height);
        let temStart: MercatorCoordinate,
          temEnd: MercatorCoordinate,
          temLineStart: MercatorCoordinate,
          temLineEnd: MercatorCoordinate;
        if (this.drawInfo.isAreaMultipleHeight && i === 0) {
          temStart = mapboxgl.MercatorCoordinate.fromLngLat(
            [oStartLon, oStartLat],
            height
          );
          temEnd = mapboxgl.MercatorCoordinate.fromLngLat(
            [oEndLon, oEndLat],
            height
          );
          temLineStart = mapboxgl.MercatorCoordinate.fromLngLat(
            [startLon, startLat],
            height
          );
          temLineEnd = mapboxgl.MercatorCoordinate.fromLngLat(
            [endLon, endLat],
            height
          );
          temLine.push(
            temLineStart.x,
            temLineStart.y,
            temLineStart.z,
            temLineEnd.x,
            temLineStart.y,
            temLineStart.z,
            temLineEnd.x,
            temLineStart.y,
            temLineStart.z,
            temLineEnd.x,
            temLineEnd.y,
            temLineStart.z,
            temLineEnd.x,
            temLineEnd.y,
            temLineStart.z,
            temLineStart.x,
            temLineEnd.y,
            temLineStart.z,
            temLineStart.x,
            temLineEnd.y,
            temLineStart.z,
            temLineStart.x,
            temLineStart.y,
            temLineStart.z
          );
        } else {
          temStart = mapboxgl.MercatorCoordinate.fromLngLat(
            [startLon, startLat],
            height
          );
          temEnd = mapboxgl.MercatorCoordinate.fromLngLat(
            [endLon, endLat],
            height
          );
          temLineStart = mapboxgl.MercatorCoordinate.fromLngLat(
            [startLon, startLat],
            height
          );
          temLineEnd = mapboxgl.MercatorCoordinate.fromLngLat(
            [endLon, endLat],
            height
          );
          temLine.push(
            temStart.x,
            temStart.y,
            temStart.z,
            temEnd.x,
            temStart.y,
            temStart.z,
            temEnd.x,
            temStart.y,
            temStart.z,
            temEnd.x,
            temEnd.y,
            temStart.z,
            temEnd.x,
            temEnd.y,
            temStart.z,
            temStart.x,
            temEnd.y,
            temStart.z,
            temStart.x,
            temEnd.y,
            temStart.z,
            temStart.x,
            temStart.y,
            temStart.z
          );
        }
        startVertex.push(temStart);
        endVertex.push(temEnd);
        if (i === 0) {
          firstFace.push(
            temLineStart.x ?? temStart.x,
            temLineStart.y ?? temStart.y,
            temLineStart.z ?? temStart.z,
            temLineEnd.x ?? temEnd.x,
            temLineStart.y ?? temStart.y,
            temLineStart.z ?? temStart.z,
            temLineEnd.x ?? temEnd.x,
            temLineEnd.y ?? temEnd.y,
            temLineStart.z ?? temStart.z,
            temLineStart.x ?? temStart.x,
            temLineEnd.y ?? temEnd.y,
            temLineStart.z ?? temStart.z
          );
        }
        if (i === levels.length - 1) {
          lastFace.push(
            temStart.x,
            temStart.y,
            temStart.z,
            temEnd.x,
            temStart.y,
            temStart.z,
            temEnd.x,
            temEnd.y,
            temStart.z,
            temStart.x,
            temEnd.y,
            temStart.z
          );
        }
      }
      const heightLine = this.createHeightLine(firstFace, lastFace);
      temLine.push(...heightLine);
      this.uniformsValue.u_Start = [
        startLon,
        startLat,
        altitude + levels[0] * altScale,
      ];
      this.uniformsValue.u_End = [endLon, endLat, heights[heights.length - 1]];
      this.uniformsValue.u_Height = heights;
    } else {
      let height = altitude * altScale;
      let zHeight = height;

      if (z) {
        height = altitude + (this.initOptions.maxLevelValue ?? 1) * altScale;
        zHeight = z;
      }

      startLat = startLat >= 90 ? 89.9 : startLat <= -90 ? -89.9 : startLat;
      endLat = endLat >= 90 ? 89.9 : endLat <= -90 ? -89.9 : endLat;

      startVertex.push(
        mapboxgl.MercatorCoordinate.fromLngLat([startLon, startLat], zHeight)
      );
      endVertex.push(
        mapboxgl.MercatorCoordinate.fromLngLat([endLon, endLat], zHeight)
      );

      this.webglInfo.gl!.useProgram(this.drawInfo.program);

      this.uniformsValue.u_Start = [startLon, startLat, z ? 0 : height];
      this.uniformsValue.u_End = [endLon, endLat, height];
      this.uniformsValue.u_Height = [height];

      this.webglInfo.gl.uniform3fv(
        this.drawInfo.shaderInfo["u_End"],
        this.uniformsValue.u_End
      );
    }

    let tem = [];
    for (let i = 0, len = startVertex.length; i < len; i++) {
      tem.push(
        startVertex[i].x,
        endVertex[i].y,
        startVertex[i].z!,

        startVertex[i].x,
        startVertex[i].y,
        startVertex[i].z!,

        endVertex[i].x,
        endVertex[i].y,
        startVertex[i].z!,

        endVertex[i].x,
        startVertex[i].y,
        startVertex[i].z!
      );
    }

    return {
      pos: new Float32Array(tem),
      linePos: new Float32Array(temLine),
      lineCount: levels ? levels.length * 8 + 8 : 0,
    };
  }

  calSectionVerticesCoords(toptions?: Partial<IGridOptions>) {
    const point = this.currentPoint[0];
    const options = { ...this.initOptions.gridOptions, ...toptions };
    let { startLon, startLat, endLon, endLat, altitude, levels } = options;
    altitude = altitude ?? 0;
    let altScale = this.overallAltScale;
    let startVertex: MercatorCoordinate[] = [];
    let endVertex: MercatorCoordinate[] = [];

    if (levels && levels.length > 1 && this.data.length > 1) {
      const legend = levels.length;
      let height = altitude + levels[legend - 1] * altScale;
      startVertex.push(
        mapboxgl.MercatorCoordinate.fromLngLat([startLon, startLat], height)
      );
      endVertex.push(
        mapboxgl.MercatorCoordinate.fromLngLat([endLon, endLat], height)
      );

      let tem = [];
      let temLine = [];
      if (this.drawInfo.sectionInfo.type === "cross") {
        let pointVertex: MercatorCoordinate[] = [];
        pointVertex = [
          mapboxgl.MercatorCoordinate.fromLngLat([point[0], point[1]], height),
        ];

        let lines = [
          [point[0], point[1], endLon, point[1]],
          [point[0], point[1], point[0], startLat],
          [point[0], point[1], startLon, point[1]],
          [point[0], point[1], point[0], endLat],
        ];

        const east = [
          pointVertex[0].x,
          pointVertex[0].y,
          startVertex[startVertex.length - 1].z!,

          pointVertex[0].x,
          pointVertex[0].y,
          0,

          endVertex[0].x,
          pointVertex[0].y,
          startVertex[startVertex.length - 1].z!,

          endVertex[0].x,
          pointVertex[0].y,
          0,
        ];
        const south = [
          pointVertex[0].x,
          pointVertex[0].y,
          startVertex[startVertex.length - 1].z!,

          pointVertex[0].x,
          pointVertex[0].y,
          0,

          pointVertex[0].x,
          startVertex[0].y,
          startVertex[startVertex.length - 1].z!,

          pointVertex[0].x,
          startVertex[0].y,
          0,
        ];

        const west = [
          startVertex[0].x,
          pointVertex[0].y,
          startVertex[startVertex.length - 1].z!,

          startVertex[0].x,
          pointVertex[0].y,
          0,

          pointVertex[0].x,
          pointVertex[0].y,
          startVertex[startVertex.length - 1].z!,

          pointVertex[0].x,
          pointVertex[0].y,
          0,
        ];

        const north = [
          pointVertex[0].x,
          pointVertex[0].y,
          startVertex[startVertex.length - 1].z!,

          pointVertex[0].x,
          pointVertex[0].y,
          0,

          pointVertex[0].x,
          endVertex[0].y,
          startVertex[startVertex.length - 1].z!,

          pointVertex[0].x,
          endVertex[0].y,
          0,
        ];

        tem.push(...east, ...south, ...west, ...north);

        let center = [
          {
            index: 0,
            x: (east[0] + east[6]) / 2,
            y: (east[1] + east[7]) / 2,
            z: (east[2] + east[8]) / 2,
          },
          {
            index: 1,
            x: (south[0] + south[6]) / 2,
            y: (south[1] + south[7]) / 2,
            z: (south[2] + south[8]) / 2,
          },
          {
            index: 2,
            x: (west[0] + west[6]) / 2,
            y: (west[1] + west[7]) / 2,
            z: (west[2] + west[8]) / 2,
          },
          {
            index: 3,
            x: (north[0] + north[6]) / 2,
            y: (north[1] + north[7]) / 2,
            z: (north[2] + north[8]) / 2,
          },
        ];
        let firstFace: any[] = [],
          lastFace: any[] = [];
        for (let i = 0, len = lines.length; i < len; i++) {
          for (let j = 0, jlen = levels.length; j < jlen; j++) {
            let height = altitude + levels[j] * altScale;
            let tem1 = mapboxgl.MercatorCoordinate.fromLngLat(
              [lines[i][0], lines[i][1]],
              height
            );
            let tem2 = mapboxgl.MercatorCoordinate.fromLngLat(
              [lines[i][2], lines[i][3]],
              height
            );
            temLine.push(tem1.x, tem1.y, tem1.z!, tem2.x, tem2.y, tem2.z!);
            if (j === 0) {
              firstFace.push(tem2.x, tem2.y, tem2.z!);
            }
            if (j === jlen - 1) {
              lastFace.push(tem2.x, tem2.y, tem2.z!);
            }
          }
        }
        const heightLine = this.createHeightLine(firstFace, lastFace);
        temLine.push(...heightLine);
        return {
          pos: new Float32Array(tem),
          linePos: new Float32Array(temLine),
          center,
          lineCount: levels.length * 2 * 4 + 8,
        };
      }
    }
  }

  calRotateSectionVerticesCoords(toptions?: Partial<IGridOptions>) {
    const point = this.currentPoint;
    const options = { ...this.initOptions.gridOptions, ...toptions };
    let { startLon, startLat, endLon, endLat, altitude, levels } = options;
    altitude = altitude ?? 0;
    let altScale = this.overallAltScale;
    let startVertex: MercatorCoordinate[] = [];
    let endVertex: MercatorCoordinate[] = [];

    if (levels && levels.length > 1 && this.data.length > 1) {
      const legend = levels.length;
      let height = altitude + levels[legend - 1] * altScale;
      startVertex.push(
        mapboxgl.MercatorCoordinate.fromLngLat([startLon, startLat], height)
      );
      endVertex.push(
        mapboxgl.MercatorCoordinate.fromLngLat([endLon, endLat], height)
      );

      let pos = [];
      let linePos = [];
      for (let i = 0, len = point.length; i < len; i++) {
        const topVertex = mapboxgl.MercatorCoordinate.fromLngLat(
          [point[i][0], point[i][1]],
          height
        );
        const bottomVertex = mapboxgl.MercatorCoordinate.fromLngLat(
          [point[i][0], point[i][1]],
          altitude
        );

        pos.push(
          topVertex.x,
          topVertex.y,
          topVertex.z!,
          bottomVertex.x,
          bottomVertex.y,
          bottomVertex.z!
        );
        if (i >= 1) {
          let temIndex = i - 1;
          for (let j = 0, jlen = levels.length; j < jlen; j++) {
            let height = altitude + levels[j] * altScale;
            let tem1 = mapboxgl.MercatorCoordinate.fromLngLat(
              [point[temIndex][0], point[temIndex][1]],
              height
            );
            let tem2 = mapboxgl.MercatorCoordinate.fromLngLat(
              [point[i][0], point[i][1]],
              height
            );
            linePos.push(tem1.x, tem1.y, tem1.z!, tem2.x, tem2.y, tem2.z!);
          }
        }
      }

      return {
        pos: new Float32Array(pos),
        linePos: new Float32Array(linePos),
        lineCount: levels.length * 2 * (point.length - 1),
      };
    }
  }

  calMorePointSectionVerticesCoords(toptions?: Partial<IGridOptions>) {
    const point = this.currentPoint;
    const options = { ...this.initOptions.gridOptions, ...toptions };
    let { startLon, startLat, endLon, endLat, altitude, levels } = options;
    altitude = altitude ?? 0;
    let altScale = this.overallAltScale;
    let startVertex: MercatorCoordinate[] = [];
    let endVertex: MercatorCoordinate[] = [];

    if (levels && levels.length > 1 && this.data.length > 1) {
      const legend = levels.length;
      let height = altitude + levels[legend - 1] * altScale;
      startVertex.push(
        mapboxgl.MercatorCoordinate.fromLngLat([startLon, startLat], height)
      );
      endVertex.push(
        mapboxgl.MercatorCoordinate.fromLngLat([endLon, endLat], height)
      );

      let pos = [];
      let linePos = [];
      let center = [];
      for (let i = 0, len = point.length; i < len; i++) {
        const topVertex = mapboxgl.MercatorCoordinate.fromLngLat(
          [point[i][0], point[i][1]],
          height
        );
        const bottomVertex = mapboxgl.MercatorCoordinate.fromLngLat(
          [point[i][0], point[i][1]],
          altitude
        );

        pos.push(
          topVertex.x,
          topVertex.y,
          topVertex.z!,
          bottomVertex.x,
          bottomVertex.y,
          bottomVertex.z!
        );
        if (i >= 1) {
          pos.push(
            topVertex.x,
            topVertex.y,
            topVertex.z!,
            bottomVertex.x,
            bottomVertex.y,
            bottomVertex.z!
          );
          let temIndex = i - 1;
          let temPos = temIndex * 12;
          center.push({
            index: temIndex,
            x: (pos[temPos] + pos[temPos + 6]) / 2,
            y: (pos[temPos + 1] + pos[temPos + 6 + 1]) / 2,
            z: (pos[temPos + 2] + pos[temPos + 6 + 2]) / 2,
          });
          for (let j = 0, jlen = levels.length; j < jlen; j++) {
            let height = altitude + levels[j] * altScale;
            let tem1 = mapboxgl.MercatorCoordinate.fromLngLat(
              [point[temIndex][0], point[temIndex][1]],
              height
            );
            let tem2 = mapboxgl.MercatorCoordinate.fromLngLat(
              [point[i][0], point[i][1]],
              height
            );
            linePos.push(tem1.x, tem1.y, tem1.z!, tem2.x, tem2.y, tem2.z!);
          }
        }
      }

      return {
        pos: new Float32Array(pos),
        center,
        linePos: new Float32Array(linePos),
        lineCount: levels.length * 2 * (point.length - 1),
      };
    }
  }

  getTextureInfo(data = this.data) {
    return {
      width: this.initOptions.gridOptions.lonCount,
      height: this.initOptions.gridOptions.latCount,
      imageBuffer: data,
    };
  }

  createRenderTexture(
    dataInfo: {
      width: number;
      height: number;
      imageBuffer: ISourceData;
    },
    isBitmap: number
  ) {
    const gl = this.webglInfo.gl!;
    const { program, shaderInfo, textureIndex } = this.drawInfo;

    let texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + textureIndex);
    gl.bindTexture(gl.TEXTURE_3D, texture);

    if (isBitmap === 0 || isBitmap === 4) {
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    } else {
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);

    const {
      width: textureWidth,
      height: textureHeight,
      imageBuffer: textureImageBuffer,
    } = dataInfo;

    gl.texStorage3D(
      gl.TEXTURE_3D,
      1,
      gl.R32F,
      textureWidth,
      textureHeight,
      textureImageBuffer.length
    );

    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    try {
      for (var j = 0; j < textureImageBuffer.length; j++) {
        gl.texSubImage3D(
          gl.TEXTURE_3D,
          0,
          0,
          0,
          j,
          textureWidth,
          textureHeight,
          1,
          gl.RED,
          gl.FLOAT,
          new Float32Array(textureImageBuffer[j])
        );
      }
    } catch (error) {}
    // const isError = this.checkGLError(gl)
    // if (isError) {
    //   this.drawInfo.isError = true;
    //   return console.log('请检查数据！')
    // }
    gl.useProgram(program);
    gl.uniform1i(shaderInfo["u_Sampler"], textureIndex);

    this.drawInfo.texture = texture;
  }

  createLegendTexture() {
    const gl = this.webglInfo.gl!;
    const { program, shaderInfo, textureIndex } = this.drawInfo;

    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + textureIndex + 1);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      this.colorRamp.width,
      this.colorRamp.height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      this.colorRamp.imageBuffer
    );
    gl.useProgram(program);
    gl.uniform1i(shaderInfo["u_ColorRamp"], textureIndex + 1);

    this.drawInfo.legendTexture = texture;
  }

  createClipTexture() {
    const { program, shaderInfo, textureIndex } = this.drawInfo;
    const { clipTexture } = this.initOptions;
    if (!clipTexture) return;
    const gl = this.webglInfo.gl!;

    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + textureIndex + 2);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      clipTexture!.width,
      clipTexture!.height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      clipTexture
    );
    gl.useProgram(program);
    gl.uniform1i(shaderInfo["u_Clip"], textureIndex + 2);

    this.drawInfo.clipTexture = texture;
  }

  setUniforms() {
    const gl = this.webglInfo.gl!;
    const { program, shaderInfo } = this.drawInfo;
    gl.useProgram(program);
    gl.uniform1f(shaderInfo["u_MixStep"], this.uniformsValue.u_MixStep);
    gl.uniform1f(shaderInfo["u_Opacity"], this.uniformsValue.u_Opacity);
    gl.uniform1f(shaderInfo["u_Z"], this.uniformsValue.u_Z);
    // gl.uniform1f(shaderInfo["u_kernelWeight"], this.uniformsValue.u_kernelWeight);
    gl.uniform1fv(shaderInfo["u_Range[0]"], this.uniformsValue.u_Range);
    gl.uniform1fv(shaderInfo["u_Minmax[0]"], this.uniformsValue.u_Minmax);
    gl.uniform1fv(shaderInfo["u_kernel[0]"], this.uniformsValue.u_kernel);
    gl.uniform1i(shaderInfo["u_RenderType"], this.uniformsValue.u_RenderType);
    gl.uniform1i(shaderInfo["u_IsClip"], this.uniformsValue.u_IsClip);
    gl.uniform1i(
      shaderInfo["u_IsLatFromBottom"],
      this.uniformsValue.u_IsLatFromBottom
    );
    gl.uniform1i(shaderInfo["u_IsKernel"], this.uniformsValue.u_IsKernel);
    gl.uniform1i(
      shaderInfo["u_LegendMaxWidth"],
      this.uniformsValue.u_LegendMaxWidth
    );
    gl.uniform1i(shaderInfo["u_IsRange"], this.uniformsValue.u_IsRange);
    gl.uniform1i(shaderInfo["u_Index"], this.uniformsValue.u_Index);
    gl.uniform1fv(
      shaderInfo["u_LegendStep[0]"],
      this.uniformsValue.u_LegendStep
    );
    gl.uniform1fv(shaderInfo["u_Legend[0]"], this.uniformsValue.u_Legend);
    gl.uniform3fv(shaderInfo["u_Start"], this.uniformsValue.u_Start);
    gl.uniform3fv(shaderInfo["u_End"], this.uniformsValue.u_End);
    gl.uniform1fv(shaderInfo["u_Height[0]"], this.uniformsValue.u_Height);
    gl.uniform1fv(
      shaderInfo["u_InvalidVal[0]"],
      this.uniformsValue.u_InvalidVal
    );
    gl.uniform1i(
      shaderInfo["u_IsInvalidVal"],
      this.uniformsValue.u_IsInvalidVal
    );
  }

  distance(e: { x: number; y: number; z: number }, t: any) {
    return Math.sqrt(
      (e.x - t.x) * (e.x - t.x) +
        (e.y - t.y) * (e.y - t.y) +
        (e.z - t.z) * (e.z - t.z)
    );
  }

  shaderSource(colorLength: number, stepLength: number) {
    return {
      vertexSource: `#version 300 es
      uniform mat4 u_matrix;
      in vec3 a_Position;
      out vec3 v_Position;
      void main() {
        gl_Position = u_matrix * vec4(a_Position, 1.0);
        v_Position = a_Position;
      }`,
      fragmentSource: `#version 300 es
      precision highp float;
      #define PI 3.1415926535897932384626433832795
      #define earthCircumference 2.0 * PI * 6371008.8
      precision highp sampler3D;
      uniform sampler3D u_Sampler;
      uniform highp sampler2D u_ColorRamp;
      uniform highp sampler2D u_Clip;
      uniform int u_RenderType;
      uniform int u_IsClip;
      uniform int u_IsLatFromBottom;
      uniform int u_IsKernel;
      uniform int u_LegendMaxWidth;
      uniform int u_IsRange;
      uniform int u_Index;
      uniform float u_MixStep;
      uniform float u_Opacity;
      uniform float u_Z;
      uniform float u_Range[2];
      uniform float u_Minmax[2];
      uniform float u_Height[15];
      uniform float u_Legend[${colorLength}];
      uniform float u_LegendStep[${stepLength}];
      uniform vec3 u_Start;
      uniform vec3 u_End;
      uniform int u_IsInvalidVal;
      uniform float u_InvalidVal[${
        this.initOptions.invalidVal ? this.initOptions.invalidVal.length : 1
      }];
      uniform float u_kernel[9];
      // uniform float u_kernelWeight;
      in vec3 v_Position;
      out vec4 outColor;

      vec3 mkt2lonlat(vec3 mkt){
        float lon = mkt.x * 360.0 - 180.0;
        float y2 = 180.0 - mkt.y * 360.0;
        float lat =  360.0 / PI * atan(exp(y2 * PI / 180.0)) - 90.0;
        float height = mkt.z * earthCircumference * cos(lat * PI / 180.0);
        return vec3(lon, lat, height);
      }

      void main() {

        vec3 current = mkt2lonlat(v_Position);

        if (u_Z > -1.0) {
          current.z = u_Z;
        } 

        if (u_Index >= 0) {
          current.z = u_Height[u_Index];
        }
        vec3 xyz = (current - u_Start) / (u_End - u_Start);
        
        if (u_Index >= 0) {
          current.z = u_Height[u_Index + 1];
        }
        vec3 xyz2 = (current - u_Start) / (u_End - u_Start);


        vec4 u_val = vec4(0);
        vec4 u_val2 = vec4(0);
        u_val = texture(u_Sampler, vec3(xyz.x, xyz.y, xyz.z));
        u_val2 = texture(u_Sampler, vec3(xyz2.x, xyz2.y, xyz2.z));
        
        
        float val = u_val.x;
        float val2 = u_val2.x;
      

        float val3 = mix(val, val2, u_MixStep);

        vec4 renderColor = vec4(1.0, 0.0, 0.0, 0.0);

        if (u_IsRange == 1) {
          if (val3 < u_Range[0] || val3 > u_Range[1]) {
            discard;
            return;
          } 
        }

        if (u_IsInvalidVal == 1) {
         int leg = u_InvalidVal.length();
          for (int i = 0; i < leg; i++) {
            if (val3 == u_InvalidVal[i]) {
              discard;
              return;
            }
          }
        }
    
        int length = u_LegendStep.length();
        if (val3 <= u_LegendStep[0]) {
          renderColor = vec4(u_Legend[0], u_Legend[1], u_Legend[2], u_Legend[3]);
          outColor = renderColor;
          return;
        } else if (val3 > u_LegendStep[length - 1]) {
          int index = (length - 1) * 4;
          renderColor = vec4(u_Legend[index + 0], u_Legend[index + 1], u_Legend[index + 2], u_Legend[index + 3]);
          outColor = renderColor;
          return;
        } 
        
        //等值面和不渐变的格点填色
        if (u_RenderType == 2 || u_RenderType == 4) {
          for (int i = 0; i < length; i++) {
            if(val3 > u_LegendStep[i] && val3 <= u_LegendStep[i + 1]) { 
              int index = (i + 1) * 4;
              renderColor = vec4(u_Legend[index + 0], u_Legend[index + 1], u_Legend[index + 2], u_Legend[index + 3]);
              break;
            }
          }
        } else {
          val = (val - u_Minmax[0]) / (u_Minmax[1] - u_Minmax[0]);
          val2 = (val2 - u_Minmax[0]) / (u_Minmax[1] - u_Minmax[0]);
          val3 = mix(val, val2, u_MixStep);

          renderColor = texture(u_ColorRamp, vec2(val3, 0.5));
        }
        
        if (u_Opacity != 0.0) {
          outColor = vec4(renderColor.xyz, u_Opacity);
        } else {
          outColor = renderColor;
        }
      }`,
    };
  }

  lineShaderSource() {
    return {
      vertexSource: `#version 300 es
        uniform mat4 u_matrix;
        in vec3 a_Position;
        void main() {
          gl_PointSize = 10.0;
          gl_Position = u_matrix * vec4(a_Position, 1.0);
        }`,
      fragmentSource: `#version 300 es
        precision highp float;
        uniform vec4 colorValue;
        out vec4 outColor;
        void main() {
          outColor = vec4(1.0, 1.0, 0.0, 1.0);
        }`,
    };
  }

  initRender() {
    const {
      renderType,
      legend,
      invalidVal,
      isKernel,
      clipTexture,
      range,
      opacity,
    } = this.initOptions;
    const { levels, startLat, endLat } = this.initOptions.gridOptions;

    const gl = this.webglInfo.gl!;

    gl.getExtension("OES_texture_float_linear");
    const shader = this.shaderSource(
      this.legend01.color.length,
      this.legend01.step.length
    );
    const program = this.initShaders(
      gl,
      shader.vertexSource,
      shader.fragmentSource
    )!;

    const shaderInfo: { [name: string]: any } = {};
    let attrsNum = gl.getProgramParameter(program, gl.ACTIVE_ATTRIBUTES);
    for (let i = 0; i < attrsNum; i++) {
      const active = gl.getActiveAttrib(program, i)!;
      shaderInfo[active.name] = gl.getAttribLocation(program, active.name);
    }
    const unifromsNum = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < unifromsNum; i++) {
      const active = gl.getActiveUniform(program, i)!;
      shaderInfo[active.name] = gl.getUniformLocation(program, active.name);
    }

    const lineShader = this.lineShaderSource();
    const lineProgram = this.initShaders(
      gl,
      lineShader.vertexSource,
      lineShader.fragmentSource
    )!;

    const lineShaderInfo: { [name: string]: any } = {
      u_matrix: gl.getUniformLocation(lineProgram, "u_matrix"),
      a_Position: gl.getAttribLocation(lineProgram, "a_Position"),
    };

    const minmax = new Float32Array([
      legend[0].value,
      legend[legend.length - 1].value,
    ]);
    const isBitmap = this.getRenderType(renderType);
    const kernel = [
      0.045, 0.122, 0.045, 0.122, 0.332, 0.122, 0.045, 0.122, 0.045,
    ];

    this.uniformsValue = {
      ...this.uniformsValue,
      u_Clip: clipTexture,
      u_IsClip: clipTexture ? 1 : 0,
      u_IsLatFromBottom: startLat < endLat ? 1 : 0,
      u_IsRange: range ? 1 : 0,
      u_LegendMaxWidth: this.legend01.maxWidth,
      u_LegendStep: this.legend01.step,
      u_Legend: this.legend01.color,
      u_Range: range ?? minmax,
      u_RenderType: isBitmap,
      u_MixStep: this.mixStep,
      u_Opacity: opacity || 0,
      u_Z: -1,
      u_Minmax: minmax,
      u_kernel: kernel,
      // u_kernelWeight: computeKernelWeight(kernel),
      u_IsKernel: isKernel ? 1 : 0,
      u_Index: this.dataIndex,
      u_InvalidVal: invalidVal || [2555],
      u_IsInvalidVal: invalidVal ? 1 : 0,
    };

    this.drawInfo.id = this.id;
    this.drawInfo.shaderInfo = shaderInfo;
    this.drawInfo.lineShaderInfo = lineShaderInfo;
    this.drawInfo.program = program;
    this.drawInfo.lineProgram = lineProgram;
    this.drawInfo.textureIndex = this.webglInfo.textureIndex;
    this.drawInfo.levels = levels || [];
    this.drawInfo.pane = this.initOptions.pane || 0;

    this.updateMultipleHeight();

    this.createRenderTexture(this.textureDataInfo, isBitmap);
    this.createLegendTexture();
    this.createClipTexture();

    this.setUniforms();

    this.webglInfo.gridLayer.push(this.drawInfo);

    const error = gl.getError();
    if (error !== gl.NO_ERROR) {
      console.error("WebGL error:", error);
    }
    this.map.triggerRepaint();
  }

  removeLayer(): void {
    this.webglInfo.gridLayer = this.webglInfo.gridLayer.filter(
      (item) => item.id !== this.id
    );
    this.removeText();
    this.eventHandler.forEach(
      (item: { name: any; handle: (ev: any) => void }) => {
        this.map.off(item.name, item.handle);
      }
    );
    this.map.triggerRepaint();
  }

  addLayer() {
    this.isGo();
    this.initRender();
  }
}

export default GridLayer;
