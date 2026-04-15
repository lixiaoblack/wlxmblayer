import BaseLayer from "../../baseLayer";
import { IOptions, refreshType } from "./config";

import { calArrMaxMin, flatArr } from "../../utils";
import { IDataType, IImageData, ISourceData } from "../../interface";
import { div, minus, plus, mul } from "../../utils/math";
import mapboxgl from "mapbox-gl";
import { Color } from "three";
import { ILegend, IGridOptions } from "../../config";
import { normalize } from "../../utils/index";
import * as turf from '@turf/turf'

class GridLayer extends BaseLayer {
  /**
   *
   * @param {ISourceData} 二维数组的每一项，就是一个栅格面的数据
   * @param {IOptions} initOptions
   * @param {() => void} [cb]
   * @memberof GridLayer
   */
  constructor(public data: ISourceData, public initOptions: IOptions, public cb?: () => void) {
    super("grid");
    this.isGo();
    this.init();
  }

  protected stats: any;
  verticesTexCoords = this.calVerticesTexCoords();
  textureDataInfo = this.createGrey();
  legend: any;
  colorRamp: any;
  interval: any;
  rangeIndex = [0, this.initOptions.legend.length - 1];
  animationIndex = 0;
  private mixStep = 0.0;
  private textureDataIndex = 0;
  renderType = this.initOptions.renderType

  init() {
    
    let { legend, range } = this.initOptions;
    this.rangeIndex = this.calRangeIndex(legend, range);
    this.legend = this.normalizeLegend(legend);
    this.colorRamp = this.calColorRamp(legend);
 
  }

  addTo(mapId?: string) {
    this.bindMap(mapId);
    this.addLayer();
    return this;
  }

  //通过索引值切换色斑图
  set gridIndex(index: number) {
    this.textureDataIndex = index;
    this.map.triggerRepaint();
  }

  //获取当前的纹理数据索引
  get gridIndex() {
    return this.textureDataIndex;
  }

  calRangeIndex(legend: ILegend[], range?: [number, number]) {
    let temRange = range || [legend[0].value, legend[legend.length - 1].value];
    let tem = this.rangeIndex;
    legend.forEach((item, index) => {
      if (item.value <= temRange[0]) {
        tem[0] = index + 1;
      }
      if (item.value < temRange[1]) {
        tem[1] = index + 1;
      }
    });
    return tem;
  }

  refreshLayer(
    data: ISourceData = this.data,
    options: IOptions = this.initOptions,
    refreshType: (refreshType | "range" | "type")[] = ["all"]
  ) {
    this.isGo();
    this.mixStep = 0;
    if (refreshType.indexOf("vertex") > -1 || refreshType.indexOf("all") > -1) {
      this.verticesTexCoords = this.calVerticesTexCoords(options.gridOptions);
    }
    if (refreshType.indexOf("color") > -1 || refreshType.indexOf("all") > -1) {
      // this.imageData = this.calImageBuffer(flatArr(data), options.gridOptions, options.legend);
      this.textureDataInfo = this.createGrey(data);
    }
    if (refreshType.indexOf("range") > -1 || refreshType.indexOf("all") > -1) {
      this.rangeIndex = this.calRangeIndex(options.legend, options.range);
    }
    if (refreshType.indexOf("type") > -1 || refreshType.indexOf("all") > -1) {
      this.renderType = options.renderType
    }
    this.map.triggerRepaint();
  }

  updateData(data: ISourceData) {
    this.data = data;
    this.refreshLayer(data, this.initOptions, ["color"]);
  }

  /**
   *
   * @param {number} [interval=200] 动画播放频率
   * @param {number} [step=0.1] 插值系数
   * @memberof GridLayer
   */
  animation(interval = 100, step = 0.01) {
    let direction = 1
    this.interval = setInterval(() => {
      if (this.mixStep >= 1.0) {
        this.textureDataIndex += direction;
        this.mixStep = 0.0;
        if (this.textureDataIndex >= this.textureDataInfo.imageBufferArr.length - 1) this.textureDataIndex = 0;
      }
      this.mixStep = plus(this.mixStep, step);
      this.map.triggerRepaint();
    }, interval);
  }

  endAnimation(type: "pause" | "quit" = "pause") {
    clearInterval(this.interval);
    if (type === "quit") {
      this.textureDataIndex = 0;
      this.mixStep = 0.0;
      this.map.triggerRepaint();
    }
  }

  /**
   *
   * 计算纹理坐标，左上，左下，右上，右下
   * @returns
   * @memberof GridLayer
   */
  calVerticesTexCoords(options = this.initOptions.gridOptions) {
    let { startLon, startLat, lonCount, latCount, lonStep, latStep, altitude, altScale } = options;
    const halfLonStep = div(lonStep, 2);
    const halfLatStep = div(latStep, 2);
    const realStartLon = minus(startLon, halfLonStep);
    const realStartLat = minus(startLat, halfLatStep);
    const realEndLon = plus(realStartLon, mul(lonCount, lonStep));
    const realEndLat = plus(realStartLat, mul(latCount, latStep));
    altitude = altitude || 1;
    altScale = altScale || 1;
    const startVertex = mapboxgl.MercatorCoordinate.fromLngLat([realStartLon < 0 ? 0 : realStartLon, realStartLat  < -90 ? -89.5 : realStartLat], altitude * altScale);
    const endVertex = mapboxgl.MercatorCoordinate.fromLngLat([realEndLon, realEndLat > 90 ? 90 : realEndLat], altitude * altScale);

    return new Float32Array([
      startVertex.x,
      endVertex.y,
      startVertex.z!,
      0.0,
      1.0,
      startVertex.x,
      startVertex.y,
      startVertex.z!,
      0.0,
      0.0,
      endVertex.x,
      endVertex.y,
      startVertex.z!,
      1.0,
      1.0,
      endVertex.x,
      startVertex.y,
      startVertex.z!,
      1.0,
      0.0,
    ]);
  }

  /**
   *
   * 生成灰度图
   * @param {*} [data=this.data]
   * @param {*} [options=this.initOptions.gridOptions]
   * @param {*} [invalidVal=this.initOptions.invalidVal]
   * @returns
   * @memberof GridLayer
   */
  createGrey(data = this.data, options = this.initOptions.gridOptions, invalidVal = this.initOptions.invalidVal) {
    const width = options.lonCount;
    const height = options.latCount;
    let imageBufferArr = [];
    // const clipData = this.initOptions.clipData;
    const { startLon, startLat, lonCount, latCount, lonStep, latStep, altitude, altScale } = options;

    for (let i = 0; i < data.length; i++) {
      const minMax = [this.initOptions.legend[0].value, this.initOptions.legend[this.initOptions.legend.length - 1].value];
      let temImageBuffer = new Uint8ClampedArray(width * height * 4);
      for (let j = 0, len = data[i].length; j < len; j++) {
        let gray = Math.round((255 * (data[i][j] - minMax[0])) / (minMax[1] - minMax[0]));
        const index = j * 4;
        temImageBuffer[index + 0] = gray;
        temImageBuffer[index + 1] = gray;
        temImageBuffer[index + 2] = gray;
        temImageBuffer[index + 3] = 255;
      }
      imageBufferArr.push(temImageBuffer);
    }
    console.log(imageBufferArr);
    
    // const imageData = new ImageData(imageBufferArr[0], width, height);
    // const canvas = document.createElement("canvas");
    // canvas.width = width;
    // canvas.height = height;
    // const ctx = canvas.getContext("2d")!;
    // ctx.putImageData(imageData, 0, 0);
    // const dataURL = canvas.toDataURL()
    // console.log(dataURL);
    return {
      width,
      height,
      imageBufferArr,
    };
  }

  //生成图例
  calColorRamp(legend: ILegend[]) {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    canvas.width = 256;
    canvas.height = 1;
    const gradient = ctx.createLinearGradient(0, 0, 255, 0);
    for (const index in legend) {
      const colorArr = legend[index].color;
      gradient.addColorStop(
        this.legend.step[index],
        `rgba(${colorArr[0]}, ${colorArr[1]}, ${colorArr[2]}, ${colorArr[3]})`
      );
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 255, 1);
    // const dataURL = canvas.toDataURL()
    // console.log(dataURL);
    return {
      width: 255,
      height: 1,
      imageBuffer: new Uint8Array(ctx.getImageData(0, 0, 256, 1).data),
    };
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

  addLayer() {
    this.isGo();
    let WebGLProgram: WebGLProgram | null;
    let texture: WebGLBuffer | null;
    let a_Position: number;
    let a_TexCoord: number;
    let u_Sampler: WebGLUniformLocation | null;
    let u_Sampler2: WebGLUniformLocation | null;
    let u_ColorRamp: WebGLUniformLocation | null;
    let u_LegendStops: WebGLUniformLocation | null;
    let u_Legend: WebGLUniformLocation | null;
    let u_RangeIndex: WebGLUniformLocation | null;
    let u_RenderType: WebGLUniformLocation | null;
    let u_Step: WebGLUniformLocation | null = 0.0;
    let FSIZE: number;
    this.map.addLayer({
      id: this.id,
      type: "custom",
      renderingMode: "3d",
      onAdd: (_map: mapboxgl.Map, gl: WebGL2RenderingContext) => {
        const vertexSource = `#version 300 es
          uniform mat4 u_matrix;
          in vec4 a_Position;
          in vec2 a_TexCoord;
          out vec2 v_TexCoord;
          void main() {
            gl_Position = u_matrix * a_Position;
            v_TexCoord = a_TexCoord;
          }`;
        const fragmentSource = `#version 300 es
          precision mediump float;
          uniform sampler2D u_Sampler;
          uniform sampler2D u_Sampler2;
          uniform sampler2D u_ColorRamp;
          uniform float u_Step;
          uniform int u_RenderType;
          uniform int u_RangeIndex[2];
          uniform float u_Legend[${this.legend.color.length}];
          uniform float u_LegendStops[${this.legend.step.length}];
          in vec2 v_TexCoord;
          out vec4 outColor;
          void main() {
            float val = texture(u_Sampler, vec2(v_TexCoord.x, v_TexCoord.y)).r;
            float val2 = texture(u_Sampler2, vec2(v_TexCoord.x, v_TexCoord.y)).r;
            float val3 = mix(val, val2, u_Step);
            vec4 renderColor = vec4(1.0,0.0,0.0,0.0);

            // if (val3 < u_LegendStops[u_RangeIndex[0]] || val3 > u_LegendStops[u_RangeIndex[1]]) {
            //   outColor = renderColor;
            //   return;
            // }
            if (u_RenderType == 1) {
              for (int i = 1; i < u_LegendStops.length(); i++) {
                if(val3 >= u_LegendStops[i-1] && val3 < u_LegendStops[i]) { 
                  renderColor = vec4(u_Legend[(i-1) * 4 + 0], u_Legend[(i-1) * 4 + 1], u_Legend[(i-1) * 4 + 2], u_Legend[(i-1) * 4 + 3]);
                  break;
                }
              }
            } else {
              renderColor = texture(u_ColorRamp, vec2(val3, 0.5));
            }
            outColor = renderColor;
          }`;
        WebGLProgram = this.initShaders(
          gl,
          vertexSource,
          fragmentSource
        );
        if (!WebGLProgram) return;
        a_Position = gl.getAttribLocation(WebGLProgram, "a_Position");
        a_TexCoord = gl.getAttribLocation(WebGLProgram, "a_TexCoord");
        u_Sampler = gl.getUniformLocation(WebGLProgram, "u_Sampler");
        u_Sampler2 = gl.getUniformLocation(WebGLProgram, "u_Sampler2");
        u_ColorRamp = gl.getUniformLocation(WebGLProgram, "u_ColorRamp");
        u_Step = gl.getUniformLocation(WebGLProgram, "u_Step");
        u_Legend = gl.getUniformLocation(WebGLProgram, "u_Legend");
        u_LegendStops = gl.getUniformLocation(WebGLProgram, "u_LegendStops");
        u_RangeIndex = gl.getUniformLocation(WebGLProgram, "u_RangeIndex");
        u_RenderType = gl.getUniformLocation(WebGLProgram, "u_RenderType");
        FSIZE = this.verticesTexCoords.BYTES_PER_ELEMENT;
      },
      render: (gl: WebGL2RenderingContext, matrix: any) => {
      
        if (!WebGLProgram) return;
        gl.useProgram(WebGLProgram);
        gl.uniformMatrix4fv(gl.getUniformLocation(WebGLProgram, "u_matrix"), false, matrix);

        const isBitmap = this.renderType.indexOf("bitmap") > -1 ? true : false
        const isPixel = this.renderType.indexOf("pixel") > -1 ? true : false
        const isContour = this.renderType.indexOf("contour") > -1 ? true : false

        gl.uniform1fv(u_Legend, this.legend.color);
        gl.uniform1fv(u_LegendStops, this.legend.step);
        gl.uniform1f(u_Step, this.mixStep);
        gl.uniform1iv(u_RangeIndex, new Int32Array(this.rangeIndex));
        gl.uniform1i(u_RenderType, isContour ? 1 : 0);

        const vertexArray = gl.createVertexArray();
        gl.bindVertexArray(vertexArray);

        const vertexTexCoordBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vertexTexCoordBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, this.verticesTexCoords, gl.STATIC_DRAW);
        gl.vertexAttribPointer(a_Position, 3, gl.FLOAT, false, FSIZE * 5, 0);
        gl.enableVertexAttribArray(a_Position);

        gl.vertexAttribPointer(a_TexCoord, 2, gl.FLOAT, false, FSIZE * 5, FSIZE * 3);
        gl.enableVertexAttribArray(a_TexCoord);


        //灰度图一
        texture = gl.createTexture();
        // gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        if (isBitmap) {
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        } else if (isPixel) {
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        }
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          this.textureDataInfo.width,
          this.textureDataInfo.height,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          this.textureDataInfo.imageBufferArr[this.textureDataIndex]
        );

        gl.generateMipmap(gl.TEXTURE_2D);
        gl.uniform1i(u_Sampler, 1);

        //灰度图二
        texture = gl.createTexture();
        // gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        if (isBitmap) {
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        } else if (isPixel) {
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        }
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          this.textureDataInfo.width,
          this.textureDataInfo.height,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          this.textureDataInfo.imageBufferArr[this.textureDataIndex + 1]
        );
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.uniform1i(u_Sampler2, 2);

        //图例
        texture = gl.createTexture();
        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        if (isBitmap) {
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        } else if (isPixel) {
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        }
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
        gl.uniform1i(u_ColorRamp, 3);

        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

        gl.enable(gl.DEPTH_TEST)

        gl.bindVertexArray(vertexArray);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        gl.disable(gl.BLEND);
        gl.disable(gl.DEPTH_TEST);
        gl.bindVertexArray(null);
        this.cb && this.cb();
      },
      onRemove: (_map: mapboxgl.Map, gl: WebGL2RenderingContext) => {
        gl.deleteProgram(WebGLProgram);
      },
    });
    this.map.getLayer("windy") && this.map.moveLayer(this.id, "windy");
  }
}

export default GridLayer;
