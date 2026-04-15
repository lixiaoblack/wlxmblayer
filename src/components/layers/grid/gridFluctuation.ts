/*
 * @Autor: lq
 * @Date: 2022-02-16 13:59:37
 * @LastEditTime: 2025-03-14 22:32:14
 * @Description: 色斑挤压图层
 */

import BaseLayer from "../../baseLayer";
import { IOptions } from "./config";
import { plus } from "../../utils/math";
import { ICallback, IGridOptions } from "../../config";

type ISourceData = number[][];
type refreshType = "data";

class GridFluctuationLayer extends BaseLayer {
  constructor(
    public data: ISourceData,
    public initOptions: Omit<IOptions, "renderType">,
    public callbackArr?: ICallback
  ) {
    super("gridFluctuation");

    if (!this.data.length) return;
    this.init();
  }

  protected stats: any;
  vertexData: Float32Array | undefined;
  colorData: Float32Array[] | undefined;
  indexData: Uint32Array | undefined;
  private mixStep = 0.0;
  interval: any;
  legend: any;
  colorRamp: any;
  drawInfo: any = {
    textureIndex: 0
  };
  layerPane = 0;
  textureDataInfo: {
    width: number,
    height: number,
    imageBuffer: ISourceData
  } | undefined;
  posFramebuffer = this.webglInfo.gl!.createFramebuffer();

  animationData = this.data

  init() {
    let { legend } = this.initOptions;
    this.legend = this.normalizeLegend(legend);
    this.colorRamp = this.calColorRamp(legend, this.legend.step);
    this.textureDataInfo = this.getTextureInfo(this.data);
    this.calculatData();
  }

  addTo(mapId?: string) {
    this.bindMap(mapId);
    this.addLayer();
    return this;
  }

  set dataIndex(index: number) {
    this.drawInfo.dataIndex = index;
    this.webglInfo.gl?.useProgram(this.drawInfo.program);
    this.webglInfo.gl?.uniform1i(this.drawInfo.shaderInfo["u_DataIndex"], index);
    this.map.triggerRepaint();
  }

  get dataIndex() {
    return this.drawInfo.dataIndex;
  }

  getTextureInfo(data = this.data) {
    return {
      width: this.initOptions.gridOptions.lonCount,
      height: this.initOptions.gridOptions.latCount,
      imageBuffer: data,
    };
  }

  calculatData(options: Omit<IOptions, "renderType"> = this.initOptions) {
    const gridOptions = options.gridOptions;
    const { lonCount, latCount } = gridOptions;
    this.vertexData = this.calculatPixelVertex(gridOptions);
    this.indexData = this.calculatPixelIndex(lonCount - 1, latCount - 1);
  }

  /**
   *
   * 计算顶点位置
   * @param {IGridOptions} options
   * @returns
   * @memberof BaseLayer
   */
  calculatPixelVertex(options: IGridOptions) {
    const { startLon, startLat, lonStep, latStep, lonCount, latCount } = options;
    let result = new Float32Array(lonCount * latCount * 2);
    for (let y = 0, yLen = latCount; y < yLen; y++) {
      for (let x = 0, xLen = lonCount; x < xLen; x++) {
        result[2 * x + y * lonCount * 2] = startLon + x * lonStep;
        result[2 * x + 1 + y * lonCount * 2] = startLat + y * latStep;
      }
    }
    return result;
  }

  /**
   *
   * 计算顶点索引
   * @memberof BaseLayer
   */
  calculatPixelIndex(lonCount: number, latCount: number) {
    let result = new Uint32Array(lonCount * latCount * 6);
    for (let y = 0; y < latCount; y++) {
      for (let x = 0; x < lonCount; x++) {
        result[6 * x + 0 + y * lonCount * 6] = x + y * lonCount + y;
        result[6 * x + 1 + y * lonCount * 6] = x + (y + 1) * lonCount + 1 + y;
        result[6 * x + 2 + y * lonCount * 6] = x + (y + 1) * lonCount + 2 + y;
        result[6 * x + 3 + y * lonCount * 6] = x + y * lonCount + y;
        result[6 * x + 4 + y * lonCount * 6] = x + (y + 1) * lonCount + 2 + y;
        result[6 * x + 5 + y * lonCount * 6] = x + y * lonCount + y + 1;
      }
    }
    return result;
  }

  refreshLayer(info: { data?: ISourceData; options?: Omit<IOptions, "renderType">; refreshType: refreshType[] }) {
    if (!this.map.getLayer(this.id)) return;
    const { data, refreshType } = info;
    if (refreshType.indexOf("data") > -1 && data) {
      this.data = data;
    }
    this.map.triggerRepaint();
  }

  updateAnimationData(data: number[], interval = 100, step = 0.1) {
    clearInterval(this.interval);
    const { gl } = this.webglInfo;
    if (!gl) return;
   
    const { program } = this.drawInfo;

    const tem = [this.animationData[0], data]

    this.textureDataInfo!.imageBuffer = tem;
     
    this.createRenderTexture(this.textureDataInfo!, 1);

    gl.useProgram(program);

    let _this = this;
    this.interval = setInterval(() => {
      if (_this.mixStep > 1.0) {
        _this.callbackArr && _this.callbackArr.animation && _this.callbackArr.animation(_this.dataIndex + "");
        _this.mixStep = 0.0;
          _this.animationData[0] = data
          clearInterval(this.interval);
          return;
      }

      _this.mixStep = plus(_this.mixStep, step);

      gl.useProgram(_this.drawInfo.program);
      gl.uniform1f(_this.drawInfo.shaderInfo["u_MixStep"], _this.mixStep);
      gl.uniform1i(_this.drawInfo.shaderInfo["u_DataIndex"], _this.dataIndex);

      _this.map.triggerRepaint();
    }, interval);

    // this.animation(interval, step, false, );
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
    this.interval = setInterval(() => {
      if (this.mixStep >= 1.0) {
        this.callbackArr && this.callbackArr.animation && this.callbackArr.animation(this.dataIndex + "");
        this.mixStep = 0.0;
        this.dataIndex++;
        if (this.dataIndex >= this.textureDataInfo!.imageBuffer.length - 1) {
          this.dataIndex = 0;
          cb && cb()
          if (isStop) {
            this.stopAnimation("quit");
          } else {
            this.stopAnimation();
          }
          return;
        }
      }

      this.mixStep = plus(this.mixStep, step);

      gl.useProgram(this.drawInfo.program);
      gl.uniform1f(this.drawInfo.shaderInfo["u_MixStep"], this.mixStep);
      gl.uniform1i(this.drawInfo.shaderInfo["u_DataIndex"], this.dataIndex);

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

  vertexSource = `#version 300 es
    precision highp int;       
    precision highp float;
    precision highp sampler3D;
    #define PI 3.1415926535897932384626433832795
    #define earthCircumference 2.0 * PI * 6371008.8
    uniform mat4 u_matrix;
    uniform float u_MixStep;
    uniform sampler3D u_Sampler;
    uniform sampler2D u_ColorRamp;
    uniform float u_HeightInfo[3];
    uniform float u_Lonlat[4];
    uniform vec2 u_ValRange;
    uniform int u_DataIndex;
    uniform vec2 u_MinMaxValue;
    in vec2 a_Position;
    out vec4 v_Color;
    out vec4 v_Color2;
    vec3 lonlat2mkt(vec2 lonlatalt, float val) {
      float x = (180.0 + lonlatalt.x) / 360.0;
      float y = (180.0 - (180.0 / PI * log(tan(PI / 4.0 + lonlatalt.y * PI / 360.0)))) / 360.0;
      float z = u_HeightInfo[0];
      //new Float32Array([altitude || 0, updownScale || 1, isUpdownReverse ? 1 : 0]),
      float zValue = 0.0;
      if (u_HeightInfo[2] == 1.0) {
        zValue = u_MinMaxValue.y - val;
      } else {
        zValue = val;
      }
      z = (u_HeightInfo[0] + pow(zValue, u_HeightInfo[1]) ) / (earthCircumference * cos(lonlatalt.y * PI / 180.0));
      return vec3(x, y, z);
    }
    void main() {
      vec2 start = vec2(u_Lonlat[0], u_Lonlat[1]);
      vec2 end = vec2(u_Lonlat[2], u_Lonlat[3]);
      vec2 pos_uv = (a_Position - start) / (end - start);

      vec3 size = vec3(textureSize(u_Sampler, 0));
      
      float val = texture(u_Sampler, vec3(pos_uv, float(u_DataIndex) / size.z)).x;
      float val2 = texture(u_Sampler, vec3(pos_uv, float(u_DataIndex + 1) / size.z)).x;

      float minMax  = u_MinMaxValue.y - u_MinMaxValue.x;

      vec3 b_Position = lonlat2mkt(a_Position, val);
      vec3 b_Position2 = lonlat2mkt(a_Position, val2);

      vec4 r_Position = vec4(b_Position.x, b_Position.y, mix(b_Position.z, b_Position2.z, u_MixStep), 1.0);

      gl_Position = u_matrix * r_Position;


      float val3 = mix(val, val2, u_MixStep);
      vec4 renderColor = vec4(1.0, 0.0, 0.0, 0.0);
      float val01 = (val - u_ValRange.x) / (u_ValRange.y - u_ValRange.x);
      float val201 = (val2 - u_ValRange.x) / (u_ValRange.y - u_ValRange.x);
      if (val3 < u_ValRange.x || val3 > u_ValRange.y) {
        v_Color = renderColor;
        v_Color2 = renderColor;
      } else {
        v_Color = texture(u_ColorRamp, vec2(val01, 0.5));
        v_Color2 = texture(u_ColorRamp, vec2(val201, 0.5));
      }
      
  }`;

  fragmentSource = `#version 300 es
    precision highp int;       
    precision highp float;
    in vec4 v_Color;
    in vec4 v_Color2;
    out vec4 outColor;
    uniform float u_MixStep;
    uniform int u_IsClip;
    uniform highp sampler2D u_Clip;
    void main() {
      outColor = mix(v_Color, v_Color2, u_MixStep);
  }`;

  initShaderInfo(gl: WebGL2RenderingContext) {
    const program = this.initShaders(gl, this.vertexSource, this.fragmentSource)!;
    const fluPosition = gl.getAttribLocation(program, "a_Position");

    const shaderInfo = this.getProgramLocation(program, gl);

    this.drawInfo.vao = this.createVao(gl, fluPosition, 2, this.vertexData!, this.indexData!);
    this.drawInfo.u_matrix = shaderInfo["u_matrix"];
    this.drawInfo.program = program;
    
    this.drawInfo.shaderInfo = shaderInfo;

    gl.useProgram(program);
    gl.uniform1i(shaderInfo["u_DataIndex"], this.dataIndex);
    gl.uniform1f(shaderInfo["u_MixStep"], this.mixStep);

    gl.uniform1fv(shaderInfo["u_HeightInfo[0]"], this.drawInfo.m_Height);

    gl.uniform1fv(shaderInfo["u_Lonlat[0]"], this.drawInfo.m_Lonlat);

    gl.uniform2fv(shaderInfo["u_ValRange"], this.drawInfo.m_ValRange);
    gl.uniform2fv(shaderInfo["u_MinMaxValue"], this.drawInfo.m_MinMaxValue);
    gl.uniform1i(shaderInfo["u_IsRange"], 1);

    gl.uniform1i(shaderInfo["u_IsClip"], this.drawInfo.m_IsClip);

    this.createRenderTexture(this.textureDataInfo!, 1);
    this.createLegendTexture();
  }

  addLayer() {
    const gl = this.webglInfo.gl!;
    gl.getExtension("OES_texture_float_linear");
    const { startLon, endLon, startLat, endLat, lonCount, latCount, altitude, updownScale } =
      this.initOptions.gridOptions;
    const { isUpdownReverse, clipGray } = this.initOptions;
    
    this.drawInfo = {
      id: this.id,
      visibility: true,
      textureIndex: 0,
      pane: this.initOptions.pane || 0,
      type: "fluctuationGrid",
      m_Step: 0,
      lonCount,
      latCount,
      m_DataIndex: 0,
      m_Height: new Float32Array([altitude || 0, updownScale || 1, isUpdownReverse ? 1 : 0]),
      m_Lonlat: new Float32Array([startLon, startLat, endLon, endLat]),
      m_IsClip: clipGray ? 1 : 0,
      data: this.data,
      vertexData: this.vertexData,
      indexData: this.indexData,
      colorRamp: this.colorRamp,
      clipGray: clipGray,
      m_ValRange: [
        this.initOptions.legend[0].value,
        this.initOptions.legend[this.initOptions.legend.length - 1].value,
      ],
      m_MinMaxValue: [this.initOptions.minValue, this.initOptions.maxValue],
      dataIndex: 0,
      cb: this.callbackArr && this.callbackArr.render ? this.callbackArr.render : null,
    };

    
    this.initShaderInfo(gl);

    this.webglInfo.fluctuationLayer.push(this.drawInfo);
    this.map.triggerRepaint();

    // this.bindFramebuffer(gl, this.posFramebuffer, this.drawInfo.texture);
    // gl.viewport(0, 0, this.textureDataInfo!.width, this.textureDataInfo!.height);
    // this.readFromFramebuffer(gl, this.posFramebuffer!, this.textureDataInfo!.width, this.textureDataInfo!.height)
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

    const { width: textureWidth, height: textureHeight, imageBuffer: textureImageBuffer } = dataInfo;

    gl.texStorage3D(gl.TEXTURE_3D, 1, gl.R32F, textureWidth, textureHeight, textureImageBuffer.length);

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

  removeLayer(): void {
    this.webglInfo.fluctuationLayer = this.webglInfo.fluctuationLayer.filter((item) => item.id !== this.id);

    this.webglInfo.gl.deleteTexture(this.drawInfo.legendTexture);
    this.webglInfo.gl.deleteTexture(this.drawInfo.texture);
    this.webglInfo.gl.deleteProgram(this.drawInfo.parame);
    this.map.triggerRepaint();
  }
}

export default GridFluctuationLayer;
