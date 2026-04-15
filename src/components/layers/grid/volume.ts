/*
 * @FilePath: volume.ts
 * @Author: wanglx
 * @Date: 2024-01-30 20:29:05
 * @LastEditors: wanglx
 * @LastEditTime: 2025-04-18 10:26:04
 * @Description:
 */
import BaseLayer from "../../baseLayer";
import { IOptions, IVolumeOptions } from "./config";

import mapboxgl from "mapbox-gl";
import { ICallback, IGridOptions } from "../../config";

import BeidouLayer from "../beidou";
type ISourceData = number[][];
class VolumeLayer extends BaseLayer {
  /**
   *
   * @param {ISourceData} 二维数组的每一项，就是一个面的色斑数据
   * @param {IOptions} options
   * @param {() => void} [cb]
   * @memberof GridLayer
   */
  constructor(public data: ISourceData, public options: IVolumeOptions, public callbackArr?: ICallback) {
    super("volume");
    this.isGo();
    this.init();
  }

  shaderSource: {
    vertexSource: string;
    fragmentSource: string;
  };

  consoleIndex = 0;

  drawProgramInfo: { [name: string]: any } = {};
  screenProgramInfo: { [name: string]: any } = {};
  drawLineProgramInfo: { [name: string]: any } = {};
  verticeInfo: {
    pos: Float32Array;
    index: Uint16Array;
  };
  lineVerticeInfo: { linePos: Float32Array; lineCount: number }; // 存储顶点信息
  screenFramebuffer: WebGLFramebuffer;
  temFramebuffer: WebGLFramebuffer;
  screenTexture: WebGLTexture | null = null;
  temTexture: WebGLTexture | null = null;
  dataTexture: WebGLTexture | null = null;

  screenBuffer: WebGLBuffer | null = null;

  emptyPixels: Uint8Array;

  screenTextureIndex = 1;
  dataTextureIndex = 2;

  gl: WebGL2RenderingContext;

  gridCellLayer: BeidouLayer;
  labels: any = [];

  _particle = 0;
  _range = [0, 0];

  isReverseData = false

  screenVert = `#version 300 es
    in vec2 a_Position;
    out vec2 v_TexCoord;
    
    void main() {
      v_TexCoord = a_Position;
      gl_Position =  vec4(1.0 - 2.0 * a_Position, 0, 1);
    }`;
  screenFrag = `#version 300 es
		precision highp float;
		uniform mediump sampler2D u_Screen;
		in vec2 v_TexCoord;
    out vec4 outColor;

		void main() {
      vec4 color = texture(u_Screen, 1.0 - v_TexCoord);
      outColor = vec4(color);
		}
	`;

  private init() {
    this.options = this.defaultOptions(this.options);
    if (this.options.gridOptions.latStep < 0) {
      let tem = this.options.gridOptions.startLat;
      this.options.gridOptions.latStep = -this.options.gridOptions.latStep;
      this.options.gridOptions.startLat = this.options.gridOptions.endLat;
      this.options.gridOptions.endLat = tem;
      this.isReverseData = true
    }
    this.options.labelInfo = Object.assign(
      {
        color: "#fff",
        fontSize: 14,
        value: this.options.gridOptions.levels,
      },
      this.options.labelInfo
    );
    
    this.options.cellColor = (this.options.cellColor && this.options.cellColor.slice(0, 3)) || [255, 255, 255];

    this.options.cellColor = this.options.cellColor.map((item) => {
      return item / 255;
    });
    
    this.options.cellColor[3] = this.options.cellColor[3] || 1;
    let { legend } = this.options;
    const normalizeLegend = this.normalizeLegend01(legend);

    this.shaderSource = this.getShaderSource(normalizeLegend.colorList.length, normalizeLegend.valueList.length);
    this.verticeInfo = this.calculatVertices();

    this.drawProgramInfo.colorList = normalizeLegend.colorList;
    this.drawProgramInfo.valueList = normalizeLegend.valueList;

  }

  mapId = ''
  addTo(mapId = 'g-map') {
    this.mapId = mapId
    if (!this.data.length) return this;
    this.bindMap(mapId);
    this.addLayer();
    return this;
  }

  addLayer() {
    this.isGo();
    this.map.addLayer({
      id: this.id,
      type: "custom",
      onAdd: (_map: mapboxgl.Map, gl: WebGL2RenderingContext) => {
        const { legend } = this.options;
        const { startLon, startLat } = this.options.gridOptions;
        this.gl = gl;

        this.options.showCell = true;

        const lineShaderSource = this.lineShaderSource();
        this.drawLineProgramInfo = {
          ...this.drawLineProgramInfo,
          ...this.createProgram(gl, lineShaderSource.vertexSource, lineShaderSource.fragmentSource),
        };

        this.getLineVertices();
        
        this.drawProgramInfo = {
          ...this.drawProgramInfo,
          ...this.createProgram(gl, this.shaderSource.vertexSource, this.shaderSource.fragmentSource),
        };
        this.screenProgramInfo = {
          ...this.screenProgramInfo,
          ...this.createProgram(gl, this.screenVert, this.screenFrag),
        };
        const {
          colorList,
          valueList,
          u_Range,
          program,
          u_Particle,
          u_ViewPort,
          u_Opacity,
          startPos,
          u_Start,
          u_End,
          endPos,
          start01Pos,
          u_Start01,
          u_End01,
          end01Pos,
          u_IsRerverse,
        } = this.drawProgramInfo;

        this.screenFramebuffer = gl.createFramebuffer();

        this.screenProgramInfo.vao = this.createVao1(
          gl,
          new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]),
          this.screenProgramInfo.a_Position,
          2
        );

        this.emptyPixels = new Uint8Array(gl.canvas.width * gl.canvas.height * 4);

        this.screenTexture = this.create2DTexture(gl, gl.NEAREST, this.emptyPixels, gl.canvas.width, gl.canvas.height);

        this.drawProgramInfo.vao = this.createVao1(
          gl,
          this.verticeInfo.pos,
          this.drawProgramInfo.a_Position,
          3,
          this.verticeInfo.index
        );
        this.drawProgramInfo.indexSize = this.verticeInfo.index.length;

        this.dataTexture = this.create3DTexture(gl, {
          imageBuffer: this.data,
          width: this.options.gridOptions.lonCount,
          height: this.options.gridOptions.latCount,
        });

        gl.useProgram(program);

        this.particle = this.options.particle || 100;

        this.range = [legend[0].value, legend[legend.length - 1].value];
        gl.uniform2fv(u_Range, this.range);

        gl.uniform1fv(this.drawProgramInfo["u_LegendValue[0]"], valueList);
        gl.uniform1fv(this.drawProgramInfo["u_LegendColor[0]"], colorList);
        gl.uniform1f(u_Particle, this.particle);
        gl.uniform1f(u_Opacity, this.options.opacity);

        gl.uniform3fv(u_Start01, start01Pos);
        gl.uniform3fv(u_End01, end01Pos);


        this.lonClip = startLon;
        this.latClip = startLat;
        this.altClip = this.maxHeight;

        gl.uniform3fv(u_Start, startPos);
        gl.uniform3fv(u_End, endPos);

        gl.uniform1i(u_IsRerverse, this.isReverseData ? 1 : 0);

        const canvas = this.map.getCanvas();
        const rect = canvas.getBoundingClientRect();
        const bottomLeftX = rect.left;
        const bottomLeftY = rect.top + rect.height;

        gl.uniform4fv(u_ViewPort, [bottomLeftX, bottomLeftY, rect.width, rect.height]);

        
      },
      render: (gl: WebGL2RenderingContext, matrix: number[]) => {
        if (this.options.showCell) {
          this.renderLine(gl, matrix);
        }
        this.renderProcess(gl, matrix);
        this.renderScreen(gl, matrix);
      },
    });

    if (this.options.showLabel) {
      this.addLabel();
    }
  }

  getLineVertices() {
    const { startLon, startLat, endLon, endLat, levels, altitude, altScale } = this.options.gridOptions;
    const cell = BeidouLayer.calCelByRange([
      {
        minLon: startLon,
        minLat: startLat,
        minAlt: this.minHeight,
        maxLon: endLon,
        maxLat: endLat,
        maxAlt: this.maxHeight,
        levels: levels.map((item) => {
          return altitude + item * altScale;
        }),
      },
    ]);

    this.lineVerticeInfo = this.calculatLineVertices(cell);
    this.drawLineProgramInfo.lineVao = this.createVao1(this.gl, this.lineVerticeInfo.linePos, this.drawLineProgramInfo.a_Position);
    this.drawLineProgramInfo.lineCount = this.lineVerticeInfo.lineCount;
  }

  addLabel() {
    const { startLon, startLat, endLon, endLat, levels, altitude, altScale } = this.options.gridOptions;
    const { labelInfo } = this.options;

    for (let i = 0, len = levels.length; i < len; i++) {
      const height = altitude + levels[i] * altScale;
      const coords = [
        [startLon, Math.min(startLat, endLat), height], // 左下
        // [endLon, startLat, height], // 右下
        // [endLon, endLat, height], // 右上
        // [startLon, endLat, height], // 左上
      ];
      coords.forEach((item, index) => {
        const dom = document.createElement("div");
        dom.style.cssText = `transform: translate3d(-50%, 0px, 0px); color: ${labelInfo.color}; font-size: ${labelInfo.fontSize}px`;
        dom.innerHTML = `${labelInfo.value[i]}`;
        const label = this.tb
          .label({
            htmlElement: dom,
            alwaysVisible: true,
          })
          .setCoords(item);
        this.labels.push(label);
        this.tb.add(label);
      });
    }
  }

  addCell() {
    this.options.showCell = true;
    this.map.triggerRepaint();
  }

  removeCell() {
    this.options.showCell = false;
    this.map.triggerRepaint();
  }

  removeLabel () {
    this.labels.forEach((label: any) => {
      this.tb.remove(label);
    });
  }

  removeLayer() {
    this.removeLabel()
    this.map.getLayer(this.id) && this.map.removeLayer(this.id);
    this.gl.deleteTexture(this.screenTexture);
    this.gl.deleteTexture(this.screenTexture);
    this.gl.deleteFramebuffer(this.screenFramebuffer);
    this.gl.deleteProgram(this.drawProgramInfo.parame);
    this.gl.deleteProgram(this.screenProgramInfo.parame);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT | this.gl.STENCIL_BUFFER_BIT);
  }

  renderLine(gl: WebGL2RenderingContext, matrix: number[]) {
    gl.useProgram(this.drawLineProgramInfo.program);
    gl.uniformMatrix4fv(this.drawLineProgramInfo.u_matrix, false, matrix);
    gl.bindVertexArray(this.drawLineProgramInfo.lineVao);
    
    gl.uniform4fv(this.drawLineProgramInfo.u_color, this.options.cellColor);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    gl.drawArrays(gl.LINES, 0, this.drawLineProgramInfo.lineCount);
  }

  renderProcess(gl: WebGL2RenderingContext, matrix: number[]) {
    const { u_matrix, vao, indexSize, program, u_Sampler, u_CameraPosition } = this.drawProgramInfo;
    gl.useProgram(program);
    gl.uniformMatrix4fv(u_matrix, false, matrix);

    this.bindTexture(gl, this.screenTexture, this.screenTextureIndex);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.canvas.width,
      gl.canvas.height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      this.emptyPixels
    );

    this.bindFramebuffer(gl, this.screenFramebuffer, this.screenTexture);
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);

    this.bindTexture(gl, this.dataTexture, this.dataTextureIndex, gl.TEXTURE_3D);
    gl.uniform1i(u_Sampler, this.dataTextureIndex);

    let camera = this.map.getFreeCameraOptions().position;
    gl.uniform3fv(u_CameraPosition, [camera.x, camera.y, camera.z]);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
   
    gl.bindVertexArray(vao);
    gl.drawElements(gl.TRIANGLES, indexSize, gl.UNSIGNED_SHORT, 0);

    this.bindFramebuffer(gl, null);
  }

  renderScreen(gl: WebGL2RenderingContext, matrix: number[]) {
    const { vao: screenVao, program: screenProgram, u_Screen } = this.screenProgramInfo;
    gl.useProgram(screenProgram);

    gl.uniform1i(u_Screen, this.screenTextureIndex);

    gl.bindVertexArray(screenVao);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // this.readFromFramebufferByte(gl, this.screenFramebuffer, gl.canvas.width, gl.canvas.height);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.disable(gl.BLEND);
  }

  set particle(value: number) {
    this._particle = value;

    this.gl.useProgram(this.drawProgramInfo.program);
    this.gl.uniform1f(this.drawProgramInfo.u_Particle, this.particle);

    this.map.triggerRepaint();
  }

  get particle() {
    return this._particle * 1000;
  }

  set range(value: number[]) {
    this._range = value;

    this.gl.useProgram(this.drawProgramInfo.program);
    this.gl.uniform2fv(this.drawProgramInfo.u_Range, this.range);

    this.map.triggerRepaint();
  }

  get range() {
    return this._range;
  }

  _altScale = this.options.gridOptions.altScale;
  _lonClip = 0
  _latClip = 0
  _altClip = 0

  get minHeight() {
    const { altitude, levels } = this.options.gridOptions;
    return altitude + levels[0];
  }

  get maxHeight() {
    const { altitude, levels } = this.options.gridOptions;
    return altitude + levels[levels.length - 1] * this.altScale;
  }

  set altScale(val) {
   
  
    this._altScale = val;
    this.options.gridOptions.altScale = val;
    this.gl.useProgram(this.drawProgramInfo.program);

    this.verticeInfo = this.calculatVertices({ altScale: val });

    this.drawProgramInfo.vao = this.createVao1(
      this.gl,
      this.verticeInfo.pos,
      this.drawProgramInfo.a_Position,
      3,
      this.verticeInfo.index
    );

    this.gl.uniform3fv(this.drawProgramInfo.u_Start01, this.drawProgramInfo.start01Pos);
    this.gl.uniform3fv(this.drawProgramInfo.u_End01, this.drawProgramInfo.end01Pos);

    if (this.options.showCell) {
      this.getLineVertices();
    }
    if (this.options.showLabel) {
      this.removeLabel()
      this.addLabel()
    }
    
    this.map.triggerRepaint();
  }

  get altScale() {
    return this._altScale;
  }

  set opacity(val: number) {
    this.options.opacity = val;
    this.gl.useProgram(this.drawProgramInfo.program);
    this.gl.uniform1f(this.drawProgramInfo.u_Opacity, val);
    this.map.triggerRepaint();
  }

  set lonClip (val: number) {
    const { startLat } = this.options.gridOptions
    this._lonClip = mapboxgl.MercatorCoordinate.fromLngLat([val, startLat]).x;

    this.gl.useProgram(this.drawProgramInfo.program);
    this.gl.uniform1f(this.drawProgramInfo.u_LonClip, this.lonClip);
    this.map.triggerRepaint();
  }

  get lonClip() {
    return this._lonClip;
  }

  set latClip (val: number) {
    const { startLon } = this.options.gridOptions
    this._latClip = mapboxgl.MercatorCoordinate.fromLngLat([startLon, val]).y;

    this.gl.useProgram(this.drawProgramInfo.program);
    this.gl.uniform1f(this.drawProgramInfo.u_LatClip, this.latClip);
    this.map.triggerRepaint();
  }

  get latClip() {
    return this._latClip;
  }

  set altClip (val: number) {
    const { startLon, startLat } = this.options.gridOptions
    this._altClip = mapboxgl.MercatorCoordinate.fromLngLat([startLon, startLat], val).z;

    this.gl.useProgram(this.drawProgramInfo.program);
    this.gl.uniform1f(this.drawProgramInfo.u_AltClip, this.altClip);
    this.map.triggerRepaint();
  }

  get altClip() {
    return this._altClip;
  }

  calculatVertices(toptions?: Partial<IGridOptions>) {
    const options = { ...this.options.gridOptions, ...toptions };
    let { startLon, startLat, endLon, endLat, altitude, altScale } = options;
    altitude = altitude ?? 0;
    altScale = altScale ?? 1;

    let startVertex = mapboxgl.MercatorCoordinate.fromLngLat([startLon, startLat], this.minHeight);
    let endVertex = mapboxgl.MercatorCoordinate.fromLngLat([endLon, endLat], this.maxHeight);

    this.drawProgramInfo.start01Pos = [startVertex.x, startVertex.y, startVertex.z];
    this.drawProgramInfo.end01Pos = [endVertex.x, endVertex.y, endVertex.z];

    this.drawProgramInfo.startPos = [startLon, startLat, this.minHeight];
    this.drawProgramInfo.endPos = [endLon, endLat, this.maxHeight];

    return {
      pos: new Float32Array([
        endVertex.x,
        startVertex.y,
        endVertex.z,
        startVertex.x,
        startVertex.y,
        endVertex.z,
        startVertex.x,
        startVertex.y,
        startVertex.z,
        endVertex.x,
        startVertex.y,
        startVertex.z,
        endVertex.x,
        endVertex.y,
        startVertex.z,
        endVertex.x,
        endVertex.y,
        endVertex.z,
        startVertex.x,
        endVertex.y,
        endVertex.z,
        startVertex.x,
        endVertex.y,
        startVertex.z,
      ]),
      index: new Uint16Array([
        0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6, 0, 6, 1, 1, 6, 7, 1, 7, 2, 7, 4, 3, 7, 3, 2, 4, 7, 6, 4, 6, 5,
      ]),
    };
  }

    /**
   * 计算顶点信息
   * @returns 包含顶点位置和顶点数量的对象
   */
    calculatLineVertices(data: GeoJSON.FeatureCollection) {
      let linePos = [];
      for (let i = 0; i < data.features.length; i++) {
        //@ts-expect-error
        const coord = data.features[i].geometry.coordinates;
        const start = mapboxgl.MercatorCoordinate.fromLngLat([coord[0][0], coord[0][1]], coord[0][2]);
        const end = mapboxgl.MercatorCoordinate.fromLngLat([coord[1][0], coord[1][1]], coord[1][2]);
        linePos.push(start.x, start.y, start.z, end.x, end.y, end.z);
      }
  
      return {
        linePos: new Float32Array(linePos),
        lineCount: data.features.length * 2,
      };
    }

  /**
   * 获取着色器源码
   * @param colorLength 颜色条目的数量
   * @param stepLength 颜色渐变步数
   * @returns 返回包含顶点着色器和片段着色器源码的对象
   */
  getShaderSource(colorLength: number, stepLength: number) {
    return {
      vertexSource: `#version 300 es
        uniform mat4 u_matrix;
        uniform vec3 u_CameraPosition;
        in vec3 a_Position;
        out vec3 v_Position;
        out vec3 vDirection;
        void main() {
          gl_Position = u_matrix * vec4(a_Position, 1.0);
          v_Position = a_Position;
          vDirection = a_Position - u_CameraPosition;
        }`,
      fragmentSource: `#version 300 es
        precision highp float;
        #define PI 3.1415926535897932384626433832795
        #define earthCircumference 2.0 * PI * 6371008.8
        precision highp sampler3D;
        uniform vec3 u_CameraPosition;
        uniform sampler3D u_Sampler;
        uniform highp sampler2D u_ColorRamp;
        uniform int u_IsClip;
        uniform int u_IsRange;
        uniform highp sampler2D u_Clip;
        uniform int u_RenderType;
        uniform int u_Index;
        uniform float u_LonClip;
        uniform float u_LatClip;
        uniform float u_AltClip;
        uniform float u_Particle;
        uniform float u_MixStep;
        uniform float u_Opacity;
        uniform vec2 u_Range;
        uniform vec4 u_ViewPort;
        uniform float u_Minmax[2];
        uniform float u_Height[100];
        uniform int u_IsInvalidVal;
        uniform float u_InvalidVal[5];
        uniform float u_LegendColor[${colorLength}];
        uniform float u_LegendValue[${stepLength}];
        uniform vec3 u_Start01;
        uniform vec3 u_End01;
        uniform vec3 u_Start;
        uniform vec3 u_End;
        uniform bool u_IsRerverse;
        uniform float u_steps;
        in vec3 v_Position;
        in vec3 vDirection;
        out vec4 outColor;

        vec3 mkt2lonlat(vec3 mkt){
          float lon = mkt.x * 360.0 - 180.0;
          float y2 = 180.0 - mkt.y * 360.0;
          float lat =  360.0 / PI * atan(exp(y2 * PI / 180.0)) - 90.0;
          float height = mkt.z * earthCircumference * cos(lat * PI / 180.0);
          return vec3(lon, lat, height);
        }

        // float hash(vec2 p){
        //   vec3 p3 = fract(vec3(p.xyx) * 50.0); 
        //   p3 += dot(p3, p3.yzx + 19.19);
        //   return fract((p3.x + p3.y) * p3.z);
        // }
        float hash(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 443.8975);
          p3 += dot(p3, p3.yzx + 19.19);
          return fract((p3.x + p3.y) * p3.z);
        }

        vec2 hitBox( vec3 cameraPosition, vec3 dir ) {
          vec3 inv_dir = 1.0 / dir;
          vec3 tmin_tmp = ( u_Start01 - cameraPosition ) * inv_dir;
          vec3 tmax_tmp = ( u_End01 - cameraPosition ) * inv_dir;
          vec3 tmin = min( tmin_tmp, tmax_tmp );
          vec3 tmax = max( tmin_tmp, tmax_tmp );
          float t0 = max( tmin.x, max( tmin.y, tmin.z ) );
          float t1 = min( tmax.x, min( tmax.y, tmax.z ) );
          return vec2( t0, t1 );
        }

        vec4 alphaBlending(vec4 color1, vec4 color2) {
          float a = color1.a + color2.a * (1.0 - color1.a);
          vec3 rgb = (color1.rgb * color1.a + color2.rgb * color2.a * (1.0 - color1.a)) / a;
          return vec4(rgb, a);
        }

        vec4 getColor(float value) {
          int length = u_LegendValue.length();
          for (int i = 0; i < length - 1; i++) {
            if(value >= u_LegendValue[i] && value <= u_LegendValue[i + 1]) {
              float t = (value - u_LegendValue[i]) / (u_LegendValue[i + 1] - u_LegendValue[i]);
              int index1 = i * 4;
              int index2 = (i + 1) * 4;
              return mix(
                vec4(u_LegendColor[index1 + 0], u_LegendColor[index1 + 1], u_LegendColor[index1 + 2], u_LegendColor[index1 + 3]),
                vec4(u_LegendColor[index2 + 0], u_LegendColor[index2 + 1], u_LegendColor[index2 + 2], u_LegendColor[index2 + 3]),
                t
              );
            }
          }
          return vec4(1.0, 0.0, 0.0, 1.0);
        }

        void main() {
          vec2 screenCoord = (gl_FragCoord.xy - u_ViewPort.xy) / u_ViewPort.zw;
          float noise = hash(screenCoord); 
          
          vec4 color = vec4(0.0);
          vec3 rayDir = normalize( vDirection );
          vec2 bounds = hitBox( u_CameraPosition, rayDir );

          if ( bounds.x > bounds.y ) discard;

          bounds.x = max(bounds.x,0.0);
          vec3 p = u_CameraPosition + bounds.x * rayDir;

          vec3 inc = 1.0 / abs( rayDir );

          float delta = min( inc.x, min( inc.y, inc.z ) );
          delta /= u_Particle;

          p += rayDir * delta * noise;

          vec3 volumeSize = u_End01 - u_Start01;

          float value = 0.0;
          for ( float t = bounds.x; t < bounds.y; t += delta ) {
            if(p.x >= u_LonClip && p.y <= u_LatClip && p.z <= u_AltClip) {
              vec3 xyz = (p - u_Start01) / volumeSize;
              if (u_IsRerverse) {
                value = texture( u_Sampler, vec3(xyz.x, 1.0 - xyz.y, xyz.z)).x;
              } else {
                value = texture( u_Sampler, xyz).x;
              }
              if ( value > u_Range.x && value < u_Range.y ) {
                if(color.a > 0.99) {
                  break;
                }
                color = alphaBlending(color, getColor(value));
                color.a = u_Opacity;
              }
            }
            p += rayDir * delta;
          }
            
          outColor = vec4(color);
      }     
       `,
    };
  }
  // vec4 getColor(float value) {
  //   vec4 renderColor = vec4(1.0, 0.0, 0.0, 1.0);
  //   int length = u_LegendValue.length();
  //   for (int i = 0; i < length; i++) {
  //     if(value > u_LegendValue[i] && value <= u_LegendValue[i + 1]) { 
  //       int index = (i + 1) * 4;
  //       renderColor = vec4(u_LegendColor[index + 0], u_LegendColor[index + 1], u_LegendColor[index + 2], u_LegendColor[index + 3]);
  //       break;
  //     }
  //   }
  //   return renderColor;
  // }
  /**
   * 根据给定的颜色生成一个颜色渐变数组
   *
   * @param colors - 一个包含颜色停止点及其对应颜色的对象
   * @returns 返回一个Uint8Array，包含生成的颜色渐变的RGBA值
   *
   * 此函数首先创建一个canvas元素，并在其上创建一个线性渐变
   * 然后，根据传入的colors对象，将颜色停止点添加到渐变中
   * 接着，使用该渐变填充canvas，最后返回渐变的RGBA值数组
   * 这个数组可以用于需要颜色渐变数据的各种应用场景
   */
  getColorRamp(colors: { [key: number]: string }) {
    var canvas = document.createElement("canvas");
    var ctx = canvas.getContext("2d")!;

    canvas.width = 256;
    canvas.height = 1;

    var gradient = ctx.createLinearGradient(0, 0, 256, 0);
    for (var stop in colors) {
      gradient.addColorStop(+stop, colors[stop]);
    }

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 1);

    return new Uint8Array(ctx.getImageData(0, 0, 256, 1).data);
  }



  bindFramebuffer(gl: WebGL2RenderingContext, framebuffer: WebGLFramebuffer | null, texture?: WebGLTexture | null) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    if (texture) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    }
  }

  /**
   * 在WebGL2渲染上下文中创建一个缓冲区，并将其绑定为数组缓冲区
   *
   * @param gl WebGL2RenderingContext对象，用于进行WebGL渲染的上下文
   * @param data Float32Array类型的数据，表示要存储在缓冲区中的浮点数数组
   * @returns 返回创建的缓冲区对象
   */
  createBuffer(gl: WebGL2RenderingContext, data: Float32Array) {
    var buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return buffer;
  }

  /**
   * 绑定属性到缓冲区并配置顶点属性
   *
   * 此函数的作用是将一个指定的缓冲区对象绑定到ARRAY_BUFFER目标上，启用指定的顶点属性，
   * 并指定如何从缓冲区中读取数据以供给顶点着色器使用这是WebGL渲染流程中的重要步骤，
   * 因为它设置了顶点数据如何被GPU处理和渲染
   *
   * @param gl WebGL2RenderingContext对象，提供了与WebGL相关的功能和方法
   * @param buffer 要绑定的缓冲区对象，包含了顶点数据如果为null，则解绑当前缓冲区
   * @param attribute 顶点属性的索引，表示要启用的顶点属性
   * @param numComponents 表示每个顶点属性的组件数量，例如2D坐标需要2个组件（x,y），而3D坐标需要3个组件（x,y,z）
   */
  bindAttribute(gl: WebGL2RenderingContext, buffer: WebGLBuffer | null, attribute: number, numComponents: number) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, numComponents, gl.FLOAT, false, 0, 0);
  }

  bindTexture(gl: WebGL2RenderingContext, texture: WebGLTexture | null, unit: number, type: any = gl.TEXTURE_2D) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(type, texture);
  }

  /**
   * 创建一个临时纹理
   * @param gl WebGL2渲染上下文
   * @param filter 纹理过滤方式
   * @param data 纹理数据，可以是Uint8Array或Float32Array类型
   * @param width 纹理宽度
   * @param height 纹理高度
   * @returns 返回创建的纹理对象
   *
   * 此函数用于创建一个临时纹理，主要用于渲染流程中需要临时存储数据的场景
   * 它首先创建一个纹理对象，然后设置纹理的过滤参数和包裹方式，以确保纹理在不同情况下的正确显示
   * 最后，将传入的数据写入纹理中
   */
  createTemTexture(gl: WebGL2RenderingContext, filter: number, data: Float32Array, width: number, height: number) {
    let texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);

    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);

    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, width, height);

    try {
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, gl.RGBA, gl.FLOAT, data);
    } catch (error) {}

    return texture;
  }

  /**
   * 创建一个三维纹理
   *
   * @param gl WebGL2渲染上下文
   * @param dataInfo 包含纹理数据信息的对象，包括宽度、高度和图像缓冲区
   * @returns 返回创建的纹理对象
   */
  create3DTexture(
    gl: WebGL2RenderingContext,
    dataInfo: { width: number; height: number; imageBuffer: ISourceData },
    type = gl.LINEAR
  ) {
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    let texture = gl.createTexture();

    gl.bindTexture(gl.TEXTURE_3D, texture);

    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, type);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, type);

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

    return texture;
  }

  /**
   * 创建一个2D纹理
   *
   * @param gl WebGL2渲染上下文
   * @param filter 纹理过滤方式
   * @param data 纹理数据，可以是Uint8Array或Float32Array类型
   * @param width 纹理宽度
   * @param height 纹理高度
   * @returns 返回创建的纹理对象
   */
  create2DTexture(
    gl: WebGL2RenderingContext,
    filter: number,
    data: Uint8Array | Float32Array,
    width: number,
    height: number
  ) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    if (data instanceof Uint8Array) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    } else if (data instanceof Float32Array) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.FLOAT, data);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, data);
    }
    gl.bindTexture(gl.TEXTURE_2D, null);
    return texture;
  }

  
}

export default VolumeLayer;
