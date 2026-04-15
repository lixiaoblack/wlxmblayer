//// @ts-nocheck
import mapboxgl, { MercatorCoordinate } from "mapbox-gl";
import * as turf from "@turf/turf";
import BaseLayer from "../../baseLayer";
import { IVelocityOptions } from "./config";
import { dataType } from "../../interface";
import { randomNum } from "../../utils";
import BeidouLayer from "../beidou";

export default class Velocity extends BaseLayer {
  threebox: any;
  gridCellLayer: BeidouLayer;
  labels: any = [];

  constructor(
    public data: {
      uData: dataType[][];
      vData: dataType[][];
      wData?: dataType[][];
    },
    public options: IVelocityOptions
  ) {
    super("velocity");
    this.init();
  }

  /**
   * 经纬度：-360， -90 对应 -0.5， Infinity
   * 经纬度：-180， -85 对应 0， 0.998
   * 经纬度：0   ，   0 对应 0.5，0.5
   * 经纬度：180 ，  85 对应 1， 0.00163
   * 经纬度：360 ，  85 对应 1.5，0.00163
   * 经纬度：540 ，  90 对应 2， -5.4411
   * @returns
   */
  init() {
    this.options = this.defaultOptions(this.options);
    this.options.labelInfo = Object.assign(
      {
        color: "#fff",
        fontSize: 14,
        value: this.options.gridOptions.levels,
      },
      this.options.labelInfo
    );
    this.options.cellColor = this.options.cellColor || [255, 255, 255];
    this.options.numParticles = this.options.numParticles || 65536;

    this.options.isBbox = this.options.isBbox || false;

    this.fadeOpacity = this.options.velocityOptions?.opacity || 0.98; //  0.8; //决定了粒子轨迹随时间淡出的速度
    this.speedFactor = this.options.velocityOptions?.speed || 0.25; // 0.025 控制粒子移动的速度
    this.dropRate = this.options.velocityOptions?.dropRate || 0.003; // 控制粒子移动到随机位置的频率
    this.dropRateBump = this.options.velocityOptions?.dropRateBump || 0.001; // 相对于单个粒子速度的下降率增加量

    return this;
  }

  mapId: string

  addTo(mapId = 'g-map') {
    this.bindMap(mapId);
    this.mapId = mapId;
    this.addLayer();
    this.addEvent();
    return this;
  }

  addLayer() {
    this.map.addLayer({
      id: 'm-velocity-layer',
      type: "custom",
      onAdd: (_map: any, gl: WebGL2RenderingContext) => {
        this.gl = gl;
        this.initLayer();
        this.numParticles = this.options.numParticles;
        if (this.options.showCell) {
          this.addCell();
        }
        if (this.options.showLabel) {
          this.addLabel();
        }
        this.resizeBounds(this.options.numParticles);
      },
      render: (gl: WebGL2RenderingContext, matrix: number[]) => {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        this.draw(matrix);

        gl.disable(gl.BLEND);
        this.map.triggerRepaint();
      },
    });
  }

  addCell() {
    this.options.showCell = true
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

    this.gridCellLayer = new BeidouLayer(cell, {
      color: this.options.cellColor,
    }).addTo(this.mapId);
  }

  removeCell () {
    this.options.showCell = false
    this.gridCellLayer.removeLayer();
  }

  addLabel() {
    this.options.showLabel = true
    const { startLon, startLat, endLon, endLat, levels, altitude, altScale } = this.options.gridOptions;
    const { labelInfo } = this.options;

    for (let i = 0, len = levels.length; i < len; i++) {
      const height = altitude + levels[i] * altScale;
      const coords = [
        // [startLon, startLat, height], // 左下
        // [endLon, startLat, height], // 右下
        // [endLon, endLat, height], // 右上
        [startLon, endLat, height], // 左上
      ];
      coords.forEach((item, index) => {
        const dom = document.createElement("div");
        dom.style.cssText = `transform: translate3d(${index % 2 === 0 ? '-50%' : '50%'}, 0px, 0px); color: ${labelInfo.color}; font-size: ${labelInfo.fontSize}px`;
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

  removeLabel () {
    this.options.showLabel = false
    this.labels.forEach((label: any) => {
      this.tb.remove(label);
    });
  }

  initDrawPlane(gl: WebGL2RenderingContext) {
    const planeShaderSource = this.planeShaderSource();
    this.planeProgram = this.createProgram(gl, planeShaderSource.vertexSource, planeShaderSource.fragmentSource);
    this.planeProgram.vao = this.createVao(gl, this.planeProgram.a_Position, 3, this.planeInfo.pos);
  }

  drawPlane(matrix: number[]) {
    const gl = this.gl;
    gl.useProgram(this.planeProgram.program);
    gl.uniformMatrix4fv(this.planeProgram.u_matrix, false, matrix);

    gl.bindVertexArray(this.planeProgram.vao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4 * 10);
  }

  //绘制多高度层面
  calPlaneVertices() {
    let { startLon, startLat, endLon, endLat, altitude, levels, altScale } = this.options.gridOptions;
    let startVertex: MercatorCoordinate[] = [];
    let endVertex: MercatorCoordinate[] = [];
    if (levels && levels.length > 1) {
      let heights = [];
      for (let i = 0, len = levels.length; i < len; i++) {
        let height = altitude + levels[i] * altScale;
        heights.push(height);
        let temStart: MercatorCoordinate, temEnd: MercatorCoordinate;

        temStart = mapboxgl.MercatorCoordinate.fromLngLat([startLon, startLat], height);
        temEnd = mapboxgl.MercatorCoordinate.fromLngLat([endLon, endLat], height);

        startVertex.push(temStart);
        endVertex.push(temEnd);
      }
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
    };
  }

  addEvent() {
    this.moveHandler = () => {
      this.resize();
    };
    this.moveendHandler = () => {
      if (this.options.isBbox) {
        this.resizeBounds(this.options.numParticles);
      }
    };
    this.map.on("wheel", this.moveHandler);

    this.map.on("dragstart", this.moveHandler);

    this.map.on("move", this.moveHandler);

    this.map.on("moveend", this.moveendHandler);
  }

  resize() {
    let gl = this.gl;

    let emptyPixels = new Uint8Array(gl.canvas.width * gl.canvas.height * 4);

    this.backgroundTexture = this.createTexture(gl, gl.NEAREST, emptyPixels, gl.canvas.width, gl.canvas.height);
    this.screenTexture = this.createTexture(gl, gl.NEAREST, emptyPixels, gl.canvas.width, gl.canvas.height);
  }

  resizeBounds(numParticles: number) {
    const { startLon, startLat, endLon, endLat } = this.options.gridOptions;
    if (!this.options.isBbox) {
          this.particlePartOptions = {
        ...this.options.gridOptions,
        startLon: startLon,
        endLon: endLon,
        startLat: endLat,
        endLat: startLat,
      };

      this.numParticles = numParticles;
      return
    }

    const visibleBounds = this.map.getBounds();

    const rectA = turf.bboxPolygon([
      visibleBounds.getWest(),
      visibleBounds.getSouth(),
      visibleBounds.getEast(),
      visibleBounds.getNorth(),
    ]);

    const rectB = turf.bboxPolygon([startLon, endLat, endLon, startLat]);

    const intersection = turf.intersect(turf.featureCollection([rectA, rectB]));

    if (intersection) {
      const bbox = turf.bbox(intersection);

      this.particlePartOptions = {
        ...this.options.gridOptions,
        startLon: bbox[0],
        endLon: bbox[2],
        startLat: bbox[1],
        endLat: bbox[3],
      };

      this.numParticles = numParticles;
    }


  }

  moveHandler: any;
  moveendHandler: any;

  planeInfo: {
    pos: Float32Array;
  };

  fadeOpacity = 0.996; //  0.996; // 决定了粒子轨迹随时间淡出的速度
  speedFactor = 0.25; // 控制粒子移动的速度
  dropRate = 0.003; // 控制粒子移动到随机位置的频率
  dropRateBump = 0.01; // 相对于单个粒子速度的下降率增加量
  gl: WebGL2RenderingContext;
  newmatrix: Float32List = null;

  drawProgram: {
    program: any;
  };
  screenProgram: {
    program: any;
  };
  updateProgram: {
    program: any;
  };

  planeProgram: any = {};

  quadBuffer: WebGLBuffer | null;
  framebuffer: WebGLFramebuffer;

  uDataTexture: WebGLTexture;

  vDataTexture: WebGLTexture;
  wDataTexture: WebGLTexture;

  particleStateResolution: number;

  private _numParticles: number;

  backgroundTexture: WebGLTexture;
  screenTexture: WebGLTexture;
  colorRampTexture: WebGLTexture;
  particleStateTexture0: WebGLTexture;
  particleStateTexture1: WebGLTexture;
  particleIndexBuffer: WebGLBuffer;

  _particleSize = this.options.particleSize || 2;

  particlePartOptions: any = { ...this.options.gridOptions };
  set speed(val: number) {
    this.speedFactor = val;
  }

  get speed() {
    return this.speedFactor;
  }
  set opacity(val: number) {
    this.fadeOpacity = val;
  }

  get opacity() {
    return this.fadeOpacity;
  }

  set scale(val: number) {
    this.options.showCell && this.removeCell()
    this.options.showLabel && this.removeLabel()
    this.options.showCell && this.addCell()
    this.options.showLabel && this.addLabel()
    this.options.gridOptions.altScale = val;
    this.resize();
    // this.resizeBounds(this.options.numParticles);
  }

  set particleSize(val) {
    this._particleSize = val;
    const program: any = this.drawProgram;
    this.gl.useProgram(program.program);
    this.gl.uniform1f(program.u_point_size, this._particleSize);
    this.map.triggerRepaint();
  }

  get particleSize() {
    return this._particleSize;
  }

  get minHeight() {
    const { altitude, levels } = this.options.gridOptions;
    return altitude + levels[0];
  }

  get maxHeight() {
    const { altitude, levels, altScale } = this.options.gridOptions;
    return altitude + levels[levels.length - 1] * altScale;
  }

  set numParticles(numParticles) {
    let gl = this.gl;
    this.options.numParticles = numParticles
    const { startLon, endLon, startLat, endLat, levels, altitude, altScale } = this.particlePartOptions;
    let particleRes = (this.particleStateResolution = Math.ceil(Math.sqrt(numParticles)));
    this._numParticles = particleRes * particleRes;

    const start = this.mercatorCoordinateFromLngLat([[startLon, startLat]], this.minHeight);
    const end = this.mercatorCoordinateFromLngLat([[endLon, endLat]], this.maxHeight);

    this.particlePartOptions.startLon01 = start[0];
    this.particlePartOptions.startLat01 = start[1];
    this.particlePartOptions.startAlt01 = start[2];

    this.particlePartOptions.endLon01 = end[0];
    this.particlePartOptions.endLat01 = end[1];
    this.particlePartOptions.endAlt01 = end[2];

    const lonSub = endLon - startLon;
    const latStep = endLat - startLat;
    const particlePosition = new Float32Array(this._numParticles! * 4);
    for (let i = 0; i < this._numParticles!; i++) {
      const lon = Math.random() * lonSub + startLon;
      const lat = Math.random() * latStep + startLat;

      let height = this.minHeight;


      if (this.data.wData) {
        height = randomNum(this.minHeight, this.maxHeight);
      } else {
        if (levels && levels.length && this.data.uData.length > 1) {
          let level = levels[randomNum(0, levels.length)];
          height = altitude + level * altScale;
        }
      }

      let { x, y, z } = mapboxgl.MercatorCoordinate.fromLngLat([lon, lat], height);

      if (this.data.uData.length === 1) {
        z = i === 0 ? z : particlePosition[2];
      }

      const ii = i * 4;
      particlePosition[ii] = x || 0;
      particlePosition[ii + 1] = y || 0;
      particlePosition[ii + 2] = z;
      particlePosition[ii + 3] = 1;
    }

    this.particleStateTexture0 = this.createPositionTexture(gl, gl.NEAREST, particlePosition, particleRes, particleRes);

    this.particleStateTexture1 = this.createPositionTexture(gl, gl.NEAREST, particlePosition, particleRes, particleRes);
    let particleIndices = new Float32Array(this._numParticles);
    for (let i = 0; i < this._numParticles; i++) {
      particleIndices[i] = i;
    }

    this.particleIndexBuffer = this.createBuffer(this.gl, particleIndices);
  }
  get numParticles() {
    return this._numParticles;
  }

  initLayer() {
    const { startLon, startLat, endLon, endLat, lonCount, latCount } = this.options.gridOptions;
    const gl = this.gl;
    gl.getExtension("EXT_color_buffer_float");

    this.drawProgram = this.createProgram(this.gl, this.drawVert, this.drawFrag);
    this.screenProgram = this.createProgram(this.gl, this.quadVert, this.screenFrag);
    this.updateProgram = this.createProgram(this.gl, this.quadVert, this.updateFrag);

    this.quadBuffer = this.createBuffer(this.gl, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]));
    this.framebuffer = this.gl.createFramebuffer();

    this.uDataTexture = this.createRenderTexture({
      gl,
      width: lonCount,
      height: latCount,
      imageBuffer: this.data.uData,
    });

    this.vDataTexture = this.createRenderTexture({
      gl,
      width: lonCount,
      height: latCount,
      imageBuffer: this.data.vData,
    });

    const program: any = this.updateProgram;

    gl.useProgram(program.program);
    gl.activeTexture(gl.TEXTURE0 + 3);
    gl.bindTexture(gl.TEXTURE_3D, this.uDataTexture);
    gl.uniform1i(program.u_u_data, 3);

    gl.activeTexture(gl.TEXTURE0 + 4);
    gl.bindTexture(gl.TEXTURE_3D, this.vDataTexture);
    gl.uniform1i(program.u_v_data, 4);

    if (this.data.wData) {
      this.wDataTexture = this.createRenderTexture({
        gl,
        width: lonCount,
        height: latCount,
        imageBuffer: this.data.wData,
      });
      gl.activeTexture(gl.TEXTURE0 + 5);
      gl.bindTexture(gl.TEXTURE_3D, this.wDataTexture);
      gl.uniform1i(program.u_w_data, 5);
      gl.uniform1i(program.u_HasW, 1);
    }

    let min = mapboxgl.MercatorCoordinate.fromLngLat([startLon, startLat], this.minHeight);
    let max = mapboxgl.MercatorCoordinate.fromLngLat([endLon, endLat], this.maxHeight);

    let lonlatRange01 = [
      [min.x, min.y, min.z],
      [max.x, max.y, max.z],
    ];

    gl.uniform3fv(program.u_start01, lonlatRange01[0]);
    gl.uniform3fv(program.u_end01, lonlatRange01[1]);

    const legend01 = this.normalizeLegend(this.options.legend!);
    const colorRamp = this.calColorRamp(this.options.legend!, legend01.step, false);

    this.setColorRamp(colorRamp);

    const drawProgram: any = this.drawProgram;
    gl.useProgram(drawProgram.program);
    gl.uniform2f(
      drawProgram.u_range_value,
      this.options.legend![0].value,
      this.options.legend![this.options.legend!.length - 1].value
    );

    gl.activeTexture(gl.TEXTURE0 + 3);
    gl.bindTexture(gl.TEXTURE_3D, this.uDataTexture);
    gl.uniform1i(drawProgram.u_u_data, 3);

    gl.activeTexture(gl.TEXTURE0 + 4);
    gl.bindTexture(gl.TEXTURE_3D, this.vDataTexture);
    gl.uniform1i(drawProgram.u_v_data, 4);

    gl.uniform3fv(drawProgram.u_start01, lonlatRange01[0]);
    gl.uniform3fv(drawProgram.u_end01, lonlatRange01[1]);

    this.resize();
  }

  draw(matrix: number[]) {
    this.newmatrix = matrix;

    let gl = this.gl;
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.STENCIL_TEST);

    this.bindTexture(gl, this.particleStateTexture0, 1);

    this.drawScreen();
    this.updateParticles();
  }

  drawScreen() {
    let gl = this.gl;

    this.bindFramebuffer(gl, this.framebuffer, this.screenTexture);
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);

    this.drawTexture(this.backgroundTexture, this.fadeOpacity);
    this.drawParticles();

    this.bindFramebuffer(gl, null);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    this.drawTexture(this.screenTexture, 1.0);
    gl.disable(gl.BLEND);

    let temp = this.backgroundTexture;
    this.backgroundTexture = this.screenTexture;
    this.screenTexture = temp;
  }

  drawTexture(texture: any, opacity: number) {
    let gl = this.gl;
    let program: any = this.screenProgram;
    gl.useProgram(program.program);

    this.bindAttribute(gl, this.quadBuffer, program.a_pos, 2);
    this.bindTexture(gl, texture, 2);
    if (this.newmatrix) gl.uniformMatrix4fv(program.u_matrix, false, this.newmatrix);
    gl.uniform1i(program.u_screen, 2);

    gl.uniform1f(program.u_opacity, opacity);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  drawParticles() {
    const { maxValue, minValue } = this.options;
    let gl = this.gl;
    let program: any = this.drawProgram;
    gl.useProgram(program.program);

    if (this.newmatrix) gl.uniformMatrix4fv(program.u_matrix, false, this.newmatrix);

    this.bindAttribute(gl, this.particleIndexBuffer, program.a_index, 1);
    gl.uniform1i(program.u_particles, 1);

    this.gl.uniform1f(program.u_point_size, this.particleSize);

    this.bindTexture(gl, this.colorRampTexture, 2);
    gl.uniform1i(program.u_color_ramp, 2);

    gl.uniform1f(program.u_particles_res, this.particleStateResolution);
    gl.uniform2f(program.u_wind_min, minValue[0], minValue[1]);
    gl.uniform2f(program.u_wind_max, maxValue[0], maxValue[1]);

    gl.drawArrays(gl.POINTS, 0, this._numParticles);
  }

  updateParticles() {
    const { maxValue, minValue } = this.options;
    const { startLon01, startLat01, endLon01, endLat01, startAlt01, endAlt01 } = this.particlePartOptions;
    let gl = this.gl;
    this.bindFramebuffer(gl, this.framebuffer, this.particleStateTexture1);
    gl.viewport(0, 0, this.particleStateResolution, this.particleStateResolution);
    let program: any = this.updateProgram;
    gl.useProgram(program.program);

    this.bindAttribute(gl, this.quadBuffer, program.a_pos, 2);

    if (this.newmatrix) gl.uniformMatrix4fv(program.u_matrix, false, this.newmatrix);
    gl.uniform1i(program.u_particles, 1);

    gl.uniform1f(program.u_rand_seed, Math.random());

    gl.uniform2f(program.u_wind_min, minValue[0], minValue[1]);
    gl.uniform2f(program.u_wind_max, maxValue[0], maxValue[1]);
    gl.uniform1f(program.u_speed_factor, this.speedFactor);
    gl.uniform1f(program.u_drop_rate, this.dropRate);
    gl.uniform1f(program.u_drop_rate_bump, this.dropRateBump);

    gl.uniform3fv(program.u_start_part, [startLon01, startLat01, startAlt01]);
    gl.uniform3fv(program.u_end_part, [endLon01, endLat01, endAlt01]);

    gl.drawArrays(gl.TRIANGLES, 0, 6);

    if (this.i < 10) {
      this.i++;
      // readFromFramebuffer(gl, this.framebuffer, this.particleStateResolution, this.particleStateResolution);
    }

    let temp = this.particleStateTexture0;
    this.particleStateTexture0 = this.particleStateTexture1;
    this.particleStateTexture1 = temp;
  }

  createRenderTexture = (dataInfo: any) => {
    const { width: textureWidth, height: textureHeight, imageBuffer: textureImageBuffer, gl } = dataInfo;
    let texture = gl.createTexture();

    gl.bindTexture(gl.TEXTURE_3D, texture);

    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    gl.texStorage3D(gl.TEXTURE_3D, 1, gl.R32F, textureWidth, textureHeight, textureImageBuffer.length);

    try {
      for (let j = 0; j < textureImageBuffer.length; j++) {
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
  };

  setColorRamp(info: { width: number; height: number; imageBuffer: Uint8Array }) {
    this.colorRampTexture = this.createTexture(this.gl, this.gl.LINEAR, info.imageBuffer, info.width, info.height);
  }

  createShader(
    gl: {
      createShader: (arg0: any) => any;
      shaderSource: (arg0: any, arg1: any) => void;
      compileShader: (arg0: any) => void;
      getShaderParameter: (arg0: any, arg1: any) => any;
      COMPILE_STATUS: any;
      getShaderInfoLog: (arg0: any) => string;
    },
    type: any,
    source: any
  ) {
    let shader = gl.createShader(type);
    gl.shaderSource(shader, source);

    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader));
    }

    return shader;
  }

  createProgram(gl: WebGL2RenderingContext, vertexSource: string, fragmentSource: string) {
    let program = gl.createProgram();

    let vertexShader = this.createShader(gl, gl.VERTEX_SHADER, vertexSource);
    let fragmentShader = this.createShader(gl, gl.FRAGMENT_SHADER, fragmentSource);

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);

    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program));
    }

    let wrapper: any = { program: program };

    let numAttributes = gl.getProgramParameter(program, gl.ACTIVE_ATTRIBUTES);
    for (let i = 0; i < numAttributes; i++) {
      let attribute = gl.getActiveAttrib(program, i);
      wrapper[attribute.name] = gl.getAttribLocation(program, attribute.name);
    }
    let numUniforms = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i$1 = 0; i$1 < numUniforms; i$1++) {
      let uniform = gl.getActiveUniform(program, i$1);
      wrapper[uniform.name] = gl.getUniformLocation(program, uniform.name);
    }

    return wrapper;
  }

  createPositionTexture(
    gl: WebGL2RenderingContext,
    filter: number,
    data: Uint8Array | Float32Array,
    width: number,
    height: number
  ) {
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

  createTexture(gl: WebGL2RenderingContext, filter: number, data: Uint8Array, width: number, height: number) {
    let texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    if (data instanceof Uint8Array) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, data);
    }
    gl.bindTexture(gl.TEXTURE_2D, null);
    return texture;
  }

  bindTexture(gl: WebGL2RenderingContext, texture: any, unit: number) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
  }

  createBuffer(gl: WebGL2RenderingContext, data: Float32Array) {
    let buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return buffer;
  }

  bindAttribute(gl: WebGL2RenderingContext, buffer: WebGLBuffer, attribute: any, numComponents: number) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, numComponents, gl.FLOAT, false, 0, 0);
  }

  bindFramebuffer(gl: WebGL2RenderingContext, framebuffer: WebGLFramebuffer, texture?: WebGLTexture) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    if (texture) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    }
  }

  drawVert = `#version 300 es
      precision highp float;
      precision mediump int;
      in float a_index;
      uniform sampler2D u_particles;
      uniform float u_particles_res;
      uniform float u_point_size;
      out vec3 v_particle_pos;
      uniform mat4 u_matrix;  // update by limz
      void main() {
        vec4 color = texture(u_particles, vec2(
          fract(a_index / u_particles_res),
          floor(a_index / u_particles_res) / u_particles_res));
      
        v_particle_pos = color.xyz;
  
        gl_PointSize = u_point_size;   
        
        gl_Position =  u_matrix * color;
      }
  
  `;
  drawFrag = `#version 300 es
    precision highp float;
    precision mediump int;
    precision highp sampler3D;
    uniform sampler2D u_wind;
    uniform vec2 u_wind_min;
    uniform vec2 u_wind_max;

    uniform sampler3D u_u_data; 
		uniform sampler3D u_v_data; 

    uniform vec3 u_start01;
    uniform vec3 u_end01;

    uniform vec2 u_range_value;
    uniform sampler2D u_color_ramp;
    in vec3 v_particle_pos;
    out vec4 outColor;

    void main() {
      vec3 xyz = (v_particle_pos - u_start01) / (u_end01 - u_start01);

      float u = texture(u_u_data, xyz).r;
      float v = texture(u_v_data, xyz).r;

      float val = sqrt(u * u + v * v);

      float s = (val - u_range_value.x) / (u_range_value.y - u_range_value.x);

      outColor = texture(u_color_ramp, vec2(s, 0.5));
    }
  `;
  quadVert = `#version 300 es
    precision highp float;
    precision mediump int;
    in vec2 a_pos;
    out vec2 v_tex_pos;
    uniform mat4 u_matrix;
    void main() {
    v_tex_pos = a_pos;
    gl_Position =  vec4(1.0 - 2.0 * a_pos, 0, 1);
  }
  `;
  screenFrag = `#version 300 es
    precision highp float;
    precision mediump int;
      uniform sampler2D u_screen;
      uniform float u_opacity;
      in vec2 v_tex_pos;
      out vec4 outColor;
      void main() {
        vec4 color = texture(u_screen, 1.0 - v_tex_pos);
        vec4 tem = vec4(floor(255.0 * color * u_opacity) / 255.0);
        outColor = tem;
      }
  `;

  updateFrag = `#version 300 es
    precision highp float;
    precision highp sampler3D;
    uniform sampler2D u_particles;
    uniform sampler2D u_wind;
    uniform sampler3D u_u_data;
    uniform sampler3D u_v_data;
    uniform sampler3D u_w_data;
    uniform vec2 u_wind_res;
    uniform vec2 u_wind_min;
    uniform vec2 u_wind_max;
    uniform vec3 u_start01;
    uniform vec3 u_end01;
    uniform float u_rand_seed;
    uniform float u_speed_factor;
    uniform float u_drop_rate;
    uniform float u_drop_rate_bump;

    uniform vec3 u_start_part;
    uniform vec3 u_end_part;

    uniform bool u_HasW;

    out vec4 outColor;
    in vec2 v_tex_pos;
    

    const vec3 rand_constants = vec3(12.9898, 78.233, 4375.85453);
    float rand(const vec2 co) {
        float t = dot(rand_constants.xy, co);
        return fract(sin(t) * (rand_constants.z + t));
    }

    vec3 calOffset3D(const vec3 xyz) {
       
      vec3 size = vec3(textureSize(u_u_data, 0));
      vec3 px = vec3(1.0) / size; // 单个纹素大小

       
      vec3 vc = floor(xyz * size) * px;
      vec3 f = fract(xyz * size); // 用于插值的小数部分

       
      float u000 = texture(u_u_data, vc).r; // (x, y, z)
      float u100 = texture(u_u_data, vc + vec3(px.x, 0, 0)).r; // (x+1, y, z)
      float u010 = texture(u_u_data, vc + vec3(0, px.y, 0)).r; // (x, y+1, z)
      float u110 = texture(u_u_data, vc + vec3(px.x, px.y, 0)).r; // (x+1, y+1, z)
      float u001 = texture(u_u_data, vc + vec3(0, 0, px.z)).r; // (x, y, z+1)
      float u101 = texture(u_u_data, vc + vec3(px.x, 0, px.z)).r; // (x+1, y, z+1)
      float u011 = texture(u_u_data, vc + vec3(0, px.y, px.z)).r; // (x, y+1, z+1)
      float u111 = texture(u_u_data, vc + px).r; // (x+1, y+1, z+1)

       
      float v000 = texture(u_v_data, vc).r;
      float v100 = texture(u_v_data, vc + vec3(px.x, 0, 0)).r;
      float v010 = texture(u_v_data, vc + vec3(0, px.y, 0)).r;
      float v110 = texture(u_v_data, vc + vec3(px.x, px.y, 0)).r;
      float v001 = texture(u_v_data, vc + vec3(0, 0, px.z)).r;
      float v101 = texture(u_v_data, vc + vec3(px.x, 0, px.z)).r;
      float v011 = texture(u_v_data, vc + vec3(0, px.y, px.z)).r;
      float v111 = texture(u_v_data, vc + px).r;

       
      float w000 = texture(u_w_data, vc).r;
      float w100 = texture(u_w_data, vc + vec3(px.x, 0, 0)).r;
      float w010 = texture(u_w_data, vc + vec3(0, px.y, 0)).r;
      float w110 = texture(u_w_data, vc + vec3(px.x, px.y, 0)).r;
      float w001 = texture(u_w_data, vc + vec3(0, 0, px.z)).r;
      float w101 = texture(u_w_data, vc + vec3(px.x, 0, px.z)).r;
      float w011 = texture(u_w_data, vc + vec3(0, px.y, px.z)).r;
      float w111 = texture(u_w_data, vc + px).r;

       
      float u = mix(
          mix(
              mix(u000, u100, f.x), // x 方向
              mix(u010, u110, f.x),
              f.y // y 方向
          ),
          mix(
              mix(u001, u101, f.x),
              mix(u011, u111, f.x),
              f.y
          ),
          f.z // z 方向
      );

      float v = mix(
          mix(
              mix(v000, v100, f.x),
              mix(v010, v110, f.x),
              f.y
          ),
          mix(
              mix(v001, v101, f.x),
              mix(v011, v111, f.x),
              f.y
          ),
          f.z
      );

      float w = mix(
          mix(
              mix(w000, w100, f.x),
              mix(w010, w110, f.x),
              f.y
          ),
          mix(
              mix(w001, w101, f.x),
              mix(w011, w111, f.x),
              f.y
          ),
          f.z
      );

      return vec3(u, v, w); // 返回 3D 偏移量
  }

    vec2 calOffset2(const vec3 xyz) {
			vec3 size = vec3(textureSize(u_u_data, 0));
      vec3 px = vec3(1.0) / size;
       
      vec3 vc = floor(xyz * size) * px;  
      vec3 f = fract(xyz * size);   

      float tl_u = texture(u_u_data, vc).r;    
      float tr_u = texture(u_u_data, vc + vec3(px.x, 0, xyz.z)).r;    
      float bl_u = texture(u_u_data, vc + vec3(0, px.y, xyz.z)).r;    
      float br_u = texture(u_u_data, vc + px).r;   

      float tl_v = texture(u_v_data, vc).r;    
      float tr_v = texture(u_v_data, vc + vec3(px.x, 0, xyz.z)).r;    
      float bl_v = texture(u_v_data, vc + vec3(0, px.y, xyz.z)).r;    
      float br_v = texture(u_v_data, vc + px).r;   

      float u = mix( mix(tl_u, tr_u, f.x), 
                mix(bl_u, br_u, f.x), 
                f.y );
      float v = mix( mix(tl_v, tr_v, f.x), 
                mix(bl_v, br_v, f.x), 
                f.y );
      return vec2(u, v);
		}
  
    float rand1(vec2 co, vec2 seed) {
      return fract(sin(dot(co.xy + seed, vec2(12.9898, 78.233))) * 43758.5453);
    }
  
    vec2 getRandomPositionInRect(vec2 rectMin, vec2 rectMax, vec2 seed) {
      vec2 rectSize = rectMax - rectMin;

      float randomX = rand1(seed, vec2(1.0, 0.0));
      float randomY = rand1(seed, vec2(0.0, 1.0));

      vec2 randomPos = rectMin + vec2(randomX, randomY) * rectSize;

      return randomPos;
    }

    vec3 getRandomPositionInCube(vec3 cubeMin, vec3 cubeMax, vec3 seed) {
      vec3 cubeSize = cubeMax - cubeMin;

      float randomX = rand1(seed.xy, vec2(1.0, 0.0));
      float randomY = rand1(seed.yz, vec2(0.0, 1.0));
      float randomZ = rand1(seed.xz, vec2(1.0, 1.0)); 

      vec3 randomPos = cubeMin + vec3(randomX, randomY, randomZ) * cubeSize;

      return randomPos;
    }
  
    bool isPointInRectangle(vec2 point, vec2 start, vec2 end) {
      return (
        point.x >= start.x && 
        point.x <= end.x &&
        point.y <= start.y &&
        point.y >= end.y
      );
    }

    bool isPointInCube(vec3 point, vec3 start, vec3 end) {
      return (
        point.x >= start.x && 
        point.x <= end.x && 
        point.y <= start.y && 
        point.y >= end.y &&
        point.z >= start.z &&
        point.z <= end.z
      );
    }
    
    void main() {
        vec4 curPos = texture(u_particles, v_tex_pos);
        
        vec3 pos = curPos.xyz;
  
        vec3 xyz = (pos - u_start01) / (u_end01 - u_start01);
        
        if (u_HasW) {
          // float u = texture(u_u_data, xyz).r;
          // float v = texture(u_v_data, xyz).r;
          // float w = texture(u_w_data, xyz).r;
          // vec3 velocity = vec3(u, v, w);
          vec3 velocity = calOffset3D(xyz);

          vec3 offset = velocity * 0.000001 * u_speed_factor;
          pos = pos + vec3(offset.x, -offset.y, offset.z);

          vec3 seed = pos * u_rand_seed;
          vec3 random_pos = getRandomPositionInCube(u_start_part, u_end_part, seed);

          float speed_t = length(velocity.xy) / length(u_wind_max);     
  
          float drop_rate = u_drop_rate + speed_t * u_drop_rate_bump; 
  
          float drop = step(1.0 - drop_rate, rand(seed.xy));    

          if (drop == 1.0 || !isPointInCube(pos, u_start_part, u_end_part)) {
            outColor = vec4(random_pos, 1.0);
              return;
          } 
              
        } else {
          vec2 velocity = calOffset2(xyz);
          vec2 offset = velocity * 0.000001 * u_speed_factor;
          pos = pos + vec3(offset.x, -offset.y, 0.0);

          vec2 seed = (pos.xy + v_tex_pos) * u_rand_seed;
          vec2 random_pos = getRandomPositionInRect(u_start_part.xy, u_end_part.xy, seed);
          if (!isPointInRectangle(pos.xy, u_start_part.xy, u_end_part.xy)) {
            outColor = vec4(random_pos, pos.z, 1.0);
              return;
          }
    
          float speed_t = length(velocity) / length(u_wind_max);
      
          float drop_rate = u_drop_rate + speed_t * u_drop_rate_bump;
          float drop = step(1.0 - drop_rate, rand(seed));
      
    
          if (drop >= 1.0) {
            pos= vec3(random_pos, pos.z);
          } 
        }
        outColor = vec4(pos, 1.0);
    }
    `;

  readFromFramebuffer = (gl: WebGL2RenderingContext, frameBuffer: WebGLFramebuffer, width: number, height: number) => {
    const pixels: Float32Array | null = new Float32Array(width * height * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frameBuffer);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.FLOAT, pixels);
    console.log(pixels);
    return pixels;
  };

  i = 0;
  getSpeed(coordinate: { x: number; y: number }) {
    // if (!this.windData || !this.windData.width) {
    //   return;
    // }
    // let t = coordinate.x % 180;
    // let pixelX = ((t + 180) / 360) * this.windData.width;
    // if (coordinate.y < -90 || coordinate.y > 90) {
    //   throw new Error("Invalid y for coordinate");
    // }
    // let pixelY = ((90 - coordinate.y) / 180) * this.windData.height;
    // // make a framebuffer
    // let fb = this.gl.createFramebuffer();
    // // make this the current frame buffer
    // this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, fb);
    // // attach the texture to the framebuffer.
    // this.gl.framebufferTexture2D(this.gl.FRAMEBUFFER, this.gl.COLOR_ATTACHMENT0, this.gl.TEXTURE_2D, this.windTexture, 0);
    // // 检查您是否可以从这种类型的纹理中读取
    // let canRead = this.gl.checkFramebufferStatus(this.gl.FRAMEBUFFER) == this.gl.FRAMEBUFFER_COMPLETE;
    // // 取消绑定framebuffer
    // this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null);
    // if (canRead) {
    //   // 绑定帧缓冲区
    //   this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, fb);
    //   // let pixels = new Uint8Array(this.gl.drawingBufferWidth * this.gl.drawingBufferHeight * 4);
    //   // console.log(this.gl.drawingBufferWidth,this.gl.drawingBufferHeight )
    //   let pixels = new Uint8Array(this.windData.width * this.windData.height * 4);
    //   this.gl.readPixels(0, 0, this.windData.width, this.windData.height, this.gl.RGBA, this.gl.UNSIGNED_BYTE, pixels);
    //   // console.log(pixels);
    //   this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null);
    //   let intX = Math.floor(pixelX);
    //   let intY = Math.floor(pixelY);
    //   let index0 = intY * this.windData.width * 4 + intX * 4;
    //   let vx = (pixels[index0] * (this.windData.uMax - this.windData.uMin)) / 255 + this.windData.uMin;
    //   let vy = (pixels[index0 + 1] * (this.windData.vMax - this.windData.vMin)) / 255 + this.windData.vMin;
    //   return [vx, vy];
    // }
    //
  }

  removeLayer() {
    this.map.off("wheel", this.moveHandler);

    this.map.off("dragstart", this.moveHandler);

    this.map.off("move", this.moveHandler);

    this.map.off("moveend", this.moveendHandler);

    this.map.getLayer('m-velocity-layer') && this.map.removeLayer('m-velocity-layer');

    this.options.showCell && this.removeCell()
    this.options.showLabel && this.removeLabel()

    this.gl.deleteTexture(this.screenTexture);
    this.gl.deleteTexture(this.colorRampTexture);
    this.gl.deleteTexture(this.backgroundTexture);
    this.gl.deleteTexture(this.uDataTexture);
    this.gl.deleteTexture(this.vDataTexture);
    this.wDataTexture && this.gl.deleteTexture(this.wDataTexture);

    this.gl.deleteFramebuffer(this.framebuffer);

    this.gl.deleteProgram(this.drawProgram.program);
    this.gl.deleteProgram(this.screenProgram.program);
    this.gl.deleteProgram(this.updateProgram.program);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT | this.gl.STENCIL_BUFFER_BIT);
  }
}
