import BaseLayer from "../../baseLayer";
import { IOptions, refreshType, renderType, sectionType } from "./config";

import mapboxgl, { LngLatLike, MercatorCoordinate } from "mapbox-gl";
import { ICallback, IGridOptions, ILegend, ITextPos } from "../../config";
import * as turf from "@turf/turf";
import { plus } from "../../utils/math";
import DrawLayer from "../draw";
import { calArrMaxMin } from "../../utils";
import earcut from "earcut";
/*
 * @Autor: lq
 * @Date: 2022-02-16 13:59:37
 * @LastEditTime: 2025-03-05 17:32:35
 * @Description: 格点色斑图
 *
 */

type ISourceData = ImageBitmap[];
class GridLayer extends BaseLayer {
  /**
   *
   * @param {ISourceData} 二维数组的每一项，就是一个面的色斑数据
   * @param {IOptions} initOptions
   * @param {() => void} [cb]
   * @memberof GridLayer
   */
  constructor(public data: ISourceData, public initOptions: IOptions, public callbackArr?: ICallback) {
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
  legend: any;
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
    isShowHeightBorder: boolean;
    isAreaMultipleHeight: boolean;
    clipNumber: number[];
    pane: number;
    visibility: boolean;
  } = {
    shaderInfo: {},
    lineShaderInfo: {},
    vao: {},
    clipVao: [],
    texture: {},
    legendTexture: {},
    clipTexture: null,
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
    isShowHeightBorder: true,
    isAreaMultipleHeight: false,
    clipNumber: [],
    pane: 0,
    visibility: true,
  };

  eventHandler: any = [];

  private init() {
    if (!this.data.length) return;
    let { legend } = this.initOptions;

    const { startLat, endLat } = this.initOptions.gridOptions;

    if (startLat === 90) {
      this.initOptions.gridOptions.startLat = 89.9;
    }
    if (startLat === -90) {
      this.initOptions.gridOptions.startLat = -89.9;
    }
    if (endLat === 90) {
      this.initOptions.gridOptions.endLat = 89.9;
    }
    if (endLat === -90) {
      this.initOptions.gridOptions.endLat = -89.9;
    }

    this.textureDataInfo = this.getTextureInfo(this.data);
    this.legend = this.normalizeLegend(legend);

    this.colorRamp = this.calColorRamp(legend, this.legend.realStep);
    return this;
  }

  addTo(mapId?: string) {
    if (!this.data.length) return this;
    this.bindMap(mapId);
    this.addLayer();
    this.addEvent();
    return this;
  }

  set setPane(pane: number) {
    this.drawInfo.pane = pane;
    this.map.triggerRepaint();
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
      temLeg.push(item.color[0] / 255, item.color[1] / 255, item.color[2] / 255, item.color[3] ?? 1);
    });
    return {
      color: temLeg,
      step: temStep,
      realStep: temRealStep,
    };
  }

  //生成图例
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
        // ctx.globalAlpha = colorArr[3] ?? 1 ;
        ctx.fillStyle = `rgba(${colorArr.join(",")})`;
        if (index === "0") {
          ctx.fillRect(step[0] * 255, 0, step[0] * 255, 1);
        } else {
          ctx.fillRect(step[Number(index) - 1] * 255, 0, step[Number(index)] * 255, 1);
        }
      }
    }

    // const dataURL = canvas.toDataURL();
    // console.log(dataURL);
    return {
      width: 256,
      height: 1,
      imageBuffer: new Uint8Array(ctx.getImageData(0, 0, 256, 1).data),
    };
  }

  getRenderType(type: renderType[]) {
    const isPixel = type.indexOf("pixel") > -1 ? true : false;
    const isContour = type.indexOf("contour") > -1 ? true : false;
    if (isContour) {
      return 2;
    } else if (isPixel) {
      return 1;
    } else {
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
      if (this.drawInfo.sectionInfo.type === "rotate" && levels && levels.length) {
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

    this.drawInfo.sectionInfo.vao = this.createVao2(tem?.pos!, this.drawInfo.shaderInfo.a_Position);
    this.drawInfo.sectionInfo.lineVao = this.createVao2(tem?.linePos!, this.drawInfo.lineShaderInfo.a_Position);
    this.drawInfo.sectionInfo.lineCount = tem?.lineCount!;

    this.updateText();
    this.map.triggerRepaint();
  }

  updateMorePointSectionInfo() {
    const tem = this.calMorePointSectionVerticesCoords();
    this.drawInfo.sectionInfo.vao = this.createVao2(tem?.pos!, this.drawInfo.shaderInfo.a_Position);
    this.drawInfo.sectionInfo.center = tem?.center!;
    this.drawInfo.sectionInfo.lineVao = this.createVao2(tem?.linePos!, this.drawInfo.lineShaderInfo.a_Position);
    this.drawInfo.sectionInfo.lineCount = tem?.lineCount!;

    this.updateText();
  }

  updateSectionInfo() {
    const tem = this.calSectionVerticesCoords();
    this.drawInfo.sectionInfo.vao = this.createVao2(tem?.pos!, this.drawInfo.shaderInfo.a_Position);
    this.drawInfo.sectionInfo.center = tem?.center!;
    this.drawInfo.sectionInfo.lineVao = this.createVao2(tem?.linePos!, this.drawInfo.lineShaderInfo.a_Position);
    this.drawInfo.sectionInfo.lineCount = tem?.lineCount!;
    this.updateText();
  }

  updateMultipleHeight(options?: Partial<Omit<IGridOptions, "latCount" | "latStep" | "lonCount" | "lonStep">>) {
    const tem = this.calVerticesCoords(options);
    this.drawInfo.vao = this.createVao2(tem.pos, this.drawInfo.shaderInfo.a_Position);
    this.drawInfo.sectionInfo.lineVao = this.createVao2(tem?.linePos!, this.drawInfo.lineShaderInfo.a_Position);
    this.drawInfo.sectionInfo.lineCount = tem?.lineCount!;
    if (this.initOptions.clipLonlat) {
      // const clipData = earcut.flatten(this.initOptions.clipLonlat as any);
      const clipTem = this.calClipVerticesCoords(this.initOptions.clipLonlat);
      this.drawInfo.clipVao = [];
      this.drawInfo.clipNumber = [];
      for (let i = 0; i < clipTem.posList.length; i++) {
        const clipIndex = earcut(clipTem.posList[i], [], 3);
        this.drawInfo.clipVao?.push(
          this.createVao2(
            new Float32Array(clipTem.posList[i]),
            this.drawInfo.lineShaderInfo.a_Position,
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

  /**
   * @Date: 2024-06-19 16:40:53
   * @Description: 添加文字
   * @param {boolean} flag 是否同时添加边框
   * @return {*}
   */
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
        shadowBlur: shadowBlur || 1,
      },
    });
    this.map.triggerRepaint();
  }

  updateText(
    type: string = "section",
    toptions?: Partial<Omit<IGridOptions, "latCount" | "latStep" | "lonCount" | "lonStep">>
  ) {
    const isShowHeightMarker = this.drawInfo.isShowHeightMarker;
    const options = { ...this.initOptions.gridOptions, ...toptions };
    let { startLon, startLat, endLon, endLat, altitude, levels } = options;
    const { levelsLabel } = this.initOptions;
    if (!levels || !isShowHeightMarker) return;
    altitude = altitude ?? 0;
    for (let i = 0, len = levels.length; i < len; i++) {
      let height = altitude + levels[i] * this.overallAltScale;
      let text = (levelsLabel && levelsLabel[i]) || "";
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
          
        } else if (
          this.drawInfo.sectionInfo.type &&
          ["morePoint", "rotate"].indexOf(this.drawInfo.sectionInfo.type) > -1 &&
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
        }
      } else if (type === "multipleHeight") {
        if (this.drawInfo.isMultipleHeight || this.drawInfo.isAreaMultipleHeight) {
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
    debugger
  }

  removeText() {
    this.drawInfo.isShowHeightMarker = false;
    this.drawInfo.isShowHeightBorder = false;
    this.webglInfo.textLayer = this.webglInfo.textLayer.filter((item) => item.id !== this.id);
    this.map.triggerRepaint();
  }

  setSectionData(data: [number, number][]) {
    this.currentPoint = data;
    this.drawInfo.sectionInfo.type = 'morePoint';
    this.clearSectionVao();
    this.updateMorePointSectionInfo()
    this.map.triggerRepaint();
  }

  updateHeight(options: Partial<Omit<IGridOptions, "latCount" | "latStep" | "lonCount" | "lonStep">>) {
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
      let { startLon, startLat, endLon, endLat, altitude, levels } = this.initOptions.gridOptions;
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
      gl.uniform3fv(this.drawInfo.shaderInfo["u_Start"], [startLon, startLat, altitude]);
      gl.uniform3fv(this.drawInfo.shaderInfo["u_End"], [endLon, endLat, height]);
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

  updateData(data: ISourceData) {
    const isBitmap = this.getRenderType(this.initOptions.renderType);
    this.textureDataInfo = this.getTextureInfo(data);
    this.createRenderTexture(this.textureDataInfo, isBitmap);
    this.map.triggerRepaint();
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
    if (tRefreshType.indexOf("range") > -1 || tRefreshType.indexOf("all") > -1) {
      this.updateRange(tOptions.range!);
    }
    if (tRefreshType.indexOf("type") > -1 || tRefreshType.indexOf("all") > -1) {
      this.updateRenderType(tOptions.renderType!);
    }
  }

  //通过索引值切换色斑图
  set gridIndex(index: number) {
    if (index > this.data.length) console.error("指定的索引超出了现有的数据数量");
    const { gl } = this.webglInfo;
    if (!gl) return;

    gl.useProgram(this.drawInfo.program);
    gl.uniform1i(this.drawInfo.shaderInfo["u_Index"], index);
    this.map.triggerRepaint();
  }

  //动画效果更新数据
  updateAnimationData(data: ImageBitmap[], interval = 100, step = 0.1, isStop = true) {
    clearInterval(this.interval);
    const { gl } = this.webglInfo;
    if (!gl) return;
    let { startLon, startLat, endLon, endLat } = this.initOptions.gridOptions;
    const { program, shaderInfo } = this.drawInfo;

    this.textureDataInfo.imageBuffer = data;
    const isBitmap = this.getRenderType(this.initOptions.renderType);
    this.createRenderTexture(this.textureDataInfo, isBitmap);

    gl.useProgram(program);

    this.uniformsValue.u_Start = [startLon, startLat, 0];
    this.uniformsValue.u_End = [endLon, endLat, 10000];
    this.uniformsValue.u_Height = [0, 10000];

    gl.uniform3fv(shaderInfo["u_Start"], this.uniformsValue.u_Start);
    gl.uniform3fv(shaderInfo["u_End"], this.uniformsValue.u_End);
    gl.uniform1fv(shaderInfo["u_Height[0]"], this.uniformsValue.u_Height);

    this.animation();
  }

  /**
   *
   * @param {number} [interval=200] 动画播放频率
   * @param {number} [step=0.1] 插值系数
   * @memberof GridLayer
   */
  animation(interval = 100, step = 0.1, isStop = true) {
    const { gl } = this.webglInfo;
    if (!gl) return;
    this.dataIndex = 0;
    this.interval = setInterval(() => {
      gl.useProgram(this.drawInfo.program);
      if (this.mixStep >= 1.0) {
        this.callbackArr && this.callbackArr.animation && this.callbackArr.animation(this.dataIndex + "");
        this.mixStep = 0.0;
        this.dataIndex++;
        if (this.dataIndex >= this.textureDataInfo.imageBuffer.length - 1) {
          this.dataIndex = 0;
          isStop && this.stopAnimation("quit");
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

  createVao2(pos: Float32Array, a_Position: any, index?: Uint16Array) {
    const gl = this.webglInfo.gl!;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    let verticesBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, verticesBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
    gl.vertexAttribPointer(a_Position, 3, gl.FLOAT, false, pos.BYTES_PER_ELEMENT * 3, 0);
    gl.enableVertexAttribArray(a_Position);

    if (index) {
      let indexBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    }

    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);

    return vao;
  }

  createHeightLine(firstFace: any[], lastFace: any[]) {
    let tem: any[] = [];
    Array(4)
      .fill(0)
      .forEach((_item, index) => {
        tem.push(firstFace[index * 3], firstFace[index * 3 + 1], firstFace[index * 3 + 2]);
        tem.push(lastFace[index * 3], lastFace[index * 3 + 1], lastFace[index * 3 + 2]);
      });
    return tem;
  }

  calVerticesCoords(toptions?: Partial<IGridOptions>) {
    const options = { ...this.initOptions.gridOptions, ...toptions };
    let { startLon, startLat, endLon, endLat, altitude, levels, lonStep, latStep } = options;
    const { startLon: oStartLon, startLat: oStartLat, endLon: oEndLon, endLat: oEndLat } = this.initOptions.gridOptions;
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
          temStart = mapboxgl.MercatorCoordinate.fromLngLat([oStartLon, oStartLat], height);
          temEnd = mapboxgl.MercatorCoordinate.fromLngLat([oEndLon, oEndLat], height);
          temLineStart = mapboxgl.MercatorCoordinate.fromLngLat([startLon, startLat], height);
          temLineEnd = mapboxgl.MercatorCoordinate.fromLngLat([endLon, endLat], height);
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
          temStart = mapboxgl.MercatorCoordinate.fromLngLat([startLon, startLat], height);
          temEnd = mapboxgl.MercatorCoordinate.fromLngLat([endLon, endLat], height);
          temLineStart = mapboxgl.MercatorCoordinate.fromLngLat([startLon, startLat], height);
          temLineEnd = mapboxgl.MercatorCoordinate.fromLngLat([endLon, endLat], height);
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
      this.uniformsValue.u_Start = [startLon, startLat, altitude + levels[0] * altScale];
      this.uniformsValue.u_End = [endLon, endLat, heights[heights.length - 1]];
      this.uniformsValue.u_Height = heights;
    } else {
      const height = altitude * altScale;
      // startLon = startLon - lonStep / 2
      // endLon = endLon - latStep / 2
      startLat = startLat === 90 ? 89.9 : startLat === -90 ? -89.9 : startLat;
      endLat = endLat === 90 ? 89.9 : endLat === -90 ? -89.9 : endLat;
      startVertex.push(mapboxgl.MercatorCoordinate.fromLngLat([startLon, startLat], height));
      endVertex.push(mapboxgl.MercatorCoordinate.fromLngLat([endLon, endLat], height));
      this.uniformsValue.u_Start = [startLon, startLat, height];
      this.uniformsValue.u_End = [endLon, endLat, height];
      this.uniformsValue.u_Height = [height];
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

  calClipVerticesCoords(
    clipLonlat: number[][],
    options: { levels?: number[]; altitude?: number; altScale?: number } = {
      altitude: this.initOptions.gridOptions.altitude || 0,
      altScale: this.initOptions.gridOptions.altScale || 1,
      levels: [],
    }
  ) {
    const { altitude, altScale, levels } = options;
    let posList: any = [];

    for (let i = 0, len = clipLonlat.length; i < len; i++) {
      if (!posList[i]) posList[i] = [];
      for (let j = 0, jLen = clipLonlat[i].length; j < jLen; j += 2) {
        let tem = mapboxgl.MercatorCoordinate.fromLngLat(
          [clipLonlat[i][j], clipLonlat[i][j + 1]],
          altitude! * altScale!
        );
        posList[i].push(tem.x, tem.y, tem.z);
      }
    }
    return {
      posList,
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
      startVertex.push(mapboxgl.MercatorCoordinate.fromLngLat([startLon, startLat], height));
      endVertex.push(mapboxgl.MercatorCoordinate.fromLngLat([endLon, endLat], height));

      let tem = [];
      let temLine = [];
      if (this.drawInfo.sectionInfo.type === "cross") {
        let pointVertex: MercatorCoordinate[] = [];
        pointVertex = [mapboxgl.MercatorCoordinate.fromLngLat([point[0], point[1]], height)];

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
            let tem1 = mapboxgl.MercatorCoordinate.fromLngLat([lines[i][0], lines[i][1]], height);
            let tem2 = mapboxgl.MercatorCoordinate.fromLngLat([lines[i][2], lines[i][3]], height);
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
      startVertex.push(mapboxgl.MercatorCoordinate.fromLngLat([startLon, startLat], height));
      endVertex.push(mapboxgl.MercatorCoordinate.fromLngLat([endLon, endLat], height));

      let pos = [];
      let linePos = [];
      for (let i = 0, len = point.length; i < len; i++) {
        const topVertex = mapboxgl.MercatorCoordinate.fromLngLat([point[i][0], point[i][1]], height);
        const bottomVertex = mapboxgl.MercatorCoordinate.fromLngLat([point[i][0], point[i][1]], altitude);

        pos.push(topVertex.x, topVertex.y, topVertex.z!, bottomVertex.x, bottomVertex.y, bottomVertex.z!);
        if (i >= 1) {
          let temIndex = i - 1;
          for (let j = 0, jlen = levels.length; j < jlen; j++) {
            let height = altitude + levels[j] * altScale;
            let tem1 = mapboxgl.MercatorCoordinate.fromLngLat([point[temIndex][0], point[temIndex][1]], height);
            let tem2 = mapboxgl.MercatorCoordinate.fromLngLat([point[i][0], point[i][1]], height);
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
      startVertex.push(mapboxgl.MercatorCoordinate.fromLngLat([startLon, startLat], height));
      endVertex.push(mapboxgl.MercatorCoordinate.fromLngLat([endLon, endLat], height));

      let pos = [];
      let linePos = [];
      let center = [];
      for (let i = 0, len = point.length; i < len; i++) {
        const topVertex = mapboxgl.MercatorCoordinate.fromLngLat([point[i][0], point[i][1]], height);
        const bottomVertex = mapboxgl.MercatorCoordinate.fromLngLat([point[i][0], point[i][1]], altitude);

        pos.push(topVertex.x, topVertex.y, topVertex.z!, bottomVertex.x, bottomVertex.y, bottomVertex.z!);
        if (i >= 1) {
          pos.push(topVertex.x, topVertex.y, topVertex.z!, bottomVertex.x, bottomVertex.y, bottomVertex.z!);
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
            let tem1 = mapboxgl.MercatorCoordinate.fromLngLat([point[temIndex][0], point[temIndex][1]], height);
            let tem2 = mapboxgl.MercatorCoordinate.fromLngLat([point[i][0], point[i][1]], height);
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
      width: data[0].width,
      height: data[0].height,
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

    if (!isBitmap) {
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    } else {
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const { width: textureWidth, height: textureHeight, imageBuffer: textureImageBuffer } = dataInfo;

    gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, textureWidth, textureHeight, textureImageBuffer.length);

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
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        textureImageBuffer[j]
      );
    }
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
    gl.uniform1fv(shaderInfo["u_Range[0]"], this.uniformsValue.u_Range);
    gl.uniform1fv(shaderInfo["u_Minmax[0]"], this.uniformsValue.u_Minmax);
    gl.uniform1i(shaderInfo["u_RenderType"], this.uniformsValue.u_RenderType);
    gl.uniform1i(shaderInfo["u_IsClip"], this.uniformsValue.u_IsClip);
    gl.uniform1i(shaderInfo["u_IsRange"], this.uniformsValue.u_IsRange);
    gl.uniform1i(shaderInfo["u_Index"], this.uniformsValue.u_Index);
    gl.uniform1fv(shaderInfo["u_LegendStops[0]"], this.uniformsValue.u_LegendStops);
    gl.uniform1fv(shaderInfo["u_Legend[0]"], this.uniformsValue.u_Legend);
    gl.uniform3fv(shaderInfo["u_Start"], this.uniformsValue.u_Start);
    gl.uniform3fv(shaderInfo["u_End"], this.uniformsValue.u_End);
    gl.uniform1fv(shaderInfo["u_Height[0]"], this.uniformsValue.u_Height);
    gl.uniform1fv(shaderInfo["u_InvalidVal[0]"], this.uniformsValue.u_InvalidVal);
    gl.uniform1i(shaderInfo["u_IsInvalidVal"], this.uniformsValue.u_IsInvalidVal);
  }

  distance(e: { x: number; y: number; z: number }, t: any) {
    return Math.sqrt((e.x - t.x) * (e.x - t.x) + (e.y - t.y) * (e.y - t.y) + (e.z - t.z) * (e.z - t.z));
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
      uniform int u_IsClip;
      uniform int u_IsRange;
      uniform highp sampler2D u_Clip;
      uniform int u_RenderType;
      uniform int u_Index;
      uniform float u_MixStep;
      uniform float u_Range[2];
      uniform float u_Minmax[2];
      uniform float u_Height[100];
      uniform int u_IsInvalidVal;
      uniform float u_InvalidVal[${this.initOptions.invalidVal ? this.initOptions.invalidVal.length : 1}];
      uniform float u_Legend[${colorLength}];
      uniform float u_LegendStops[${stepLength}];
      uniform vec3 u_Start;
      uniform vec3 u_End;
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

        if (u_Index >= 0) {
          current.z = u_Height[u_Index];
        }
        vec3 xyz = (current - u_Start) / (u_End - u_Start);

        if (u_Index >= 0) {
          current.z = u_Height[u_Index + 1];
        }
        vec3 xyz2 = (current - u_Start) / (u_End - u_Start);

        if (u_IsClip == 1) {
          float clipVal = texture(u_Clip, vec2(xyz.x, 1.0 - xyz.y)).r;
          if (clipVal == 1.0) {
            discard;
          }
        }

        vec4 rgb = texture(u_Sampler, vec3(xyz.x, 1.0 - xyz.y, xyz.z));
        vec4 rgb2 = texture(u_Sampler, vec3(xyz2.x, 1.0 - xyz2.y, xyz2.z));


        float val =  (rgb.g * 255.0 * 10.0 + rgb.b * 255.0 / 10.0) * (rgb.r == 0.0 ? -1.0 : 1.0);

        float val2 = (rgb2.g * 255.0 * 10.0 + rgb2.b * 255.0 / 10.0) * (rgb2.r == 0.0 ? -1.0 : 1.0);

        float val3 = floor(mix(val, val2, u_MixStep) * 100.0) / 100.0;

        vec4 renderColor = vec4(1.0, 1.0, 1.0, 0);

        if (u_IsRange == 1) {
          if (val3 < u_Range[0] || val3 > u_Range[1]) {
            discard;
          }
        }

        if (u_IsInvalidVal == 1) {
          for (int i = 0; i < u_InvalidVal.length(); i++) {
            if (val3 == u_InvalidVal[i]) {
              discard;
            }
          }
        }

        int length = u_LegendStops.length();
        if (val3 <= u_LegendStops[0]) {
          renderColor = vec4(u_Legend[0], u_Legend[1], u_Legend[2], u_Legend[3]);
          outColor = renderColor;
          return;
        }
        else if (val3 > u_LegendStops[length - 1]) {
          int index = (length - 1) * 4;
          renderColor = vec4(u_Legend[index + 0], u_Legend[index + 1], u_Legend[index + 2], u_Legend[index + 3]);
          outColor = renderColor;
          return;
        }
        if (u_RenderType == 2) {
          for (int i = 0; i < length - 1; i++) {
            if(val3 > u_LegendStops[i] && val3 <= u_LegendStops[i + 1]) {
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

        outColor = renderColor;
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
    const { renderType, legend, invalidVal } = this.initOptions;
    const gl = this.webglInfo.gl!;
    // gl.getExtension("OES_texture_float_linear");
    // gl.getExtension("OES_texture_half_float_linear");
    // console.log(gl. getParameter (gl.MAX_TEXTURE_SIZE));

    const shader = this.shaderSource(this.legend.color.length, this.legend.step.length);
    const program = this.initShaders(gl, shader.vertexSource, shader.fragmentSource)!;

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
    const lineProgram = this.initShaders(gl, lineShader.vertexSource, lineShader.fragmentSource)!;

    const lineShaderInfo: { [name: string]: any } = {
      u_matrix: gl.getUniformLocation(lineProgram, "u_matrix"),
      a_Position: gl.getAttribLocation(lineProgram, "a_Position"),
    };

    const { clipTexture, range } = this.initOptions;

    const { levels } = this.initOptions.gridOptions;
    const minmax = new Float32Array([legend[0].value, legend[legend.length - 1].value]);
    const isBitmap = this.getRenderType(renderType);
    this.uniformsValue = {
      ...this.uniformsValue,
      u_Clip: clipTexture,
      u_IsClip: clipTexture ? 1 : 0,
      u_IsRange: range ? 1 : 0,
      u_LegendStops: this.legend.step,
      u_Legend: this.legend.color,
      u_Range: range ?? minmax,
      u_RenderType: isBitmap,
      u_MixStep: this.mixStep,
      u_Minmax: minmax,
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
    this.map.triggerRepaint();
  }

  removeLayer(): void {
    this.webglInfo.gridLayer = this.webglInfo.gridLayer.filter((item) => item.id !== this.id);
    this.removeText();
    this.eventHandler.forEach((item: { name: any; handle: (ev: any) => void }) => {
      this.map.off(item.name, item.handle);
    });
    this.map.triggerRepaint();
  }

  addLayer() {
    this.isGo();
    this.initRender();
  }
}

export default GridLayer;
