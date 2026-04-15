/*
 * @FilePath: index copy.ts
 * @Author: wanglx
 * @Date: 2025-03-29 13:42:26
 * @LastEditors: wanglx
 * @LastEditTime: 2025-03-29 13:42:31
 * @Description:
 */
//// @ts-nocheck
import mapboxgl from "mapbox-gl";
import * as turf from "@turf/turf";
import BaseLayer from "../../baseLayer";
import { IVelocityOptions } from "./config";
import { dataType } from "../../interface";
import { randomNum } from "../../utils";
export default class Velocity extends BaseLayer {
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

    this.fadeOpacity = this.options.velocityOptions?.opacity || 0.98; //  0.8; //决定了粒子轨迹随时间淡出的速度
    this.speedFactor = this.options.velocityOptions?.speed || 0.25; // 0.025 控制粒子移动的速度
    this.dropRate = this.options.velocityOptions?.dropRate || 0.003; // 控制粒子移动到随机位置的频率
    this.dropRateBump = this.options.velocityOptions?.dropRateBump || 0.01; // 相对于单个粒子速度的下降率增加量

    return this;
  }

  addTo(mapId?: string) {
    this.bindMap(mapId);
    this.addLayer();
    this.addEvent();
    return this;
  }

  addLayer() {
    this.map.addLayer({
      id: this.id,
      type: "custom",
      onAdd: (_map: any, gl: any) => {
        this.gl = gl;
        this.initLayer();
        this.numParticles = this.options.numParticles;
      },
      render: (gl, matrix) => {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        this.draw(matrix);
        gl.disable(gl.BLEND);
        this.map.triggerRepaint();
      },
    });
  }

  addEvent() {
    this.moveHandler = () => {
      this.resize();
    };
    this.moveendHandler = () => {
      this.resizeBounds(this.options.numParticles!);
    };
    this.map.on("wheel", this.moveHandler);

    this.map.on("dragstart", this.moveHandler);

    this.map.on("move", this.moveHandler);

    this.map.on("moveend", this.moveendHandler);
  }

  resizeBounds(numParticles: number) {
    const { startLon, startLat, endLon, endLat } = this.options.gridOptions;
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

  quadBuffer: WebGLBuffer | null;
  framebuffer: WebGLFramebuffer;

  uDataTexture: WebGLTexture;

  vDataTexture: WebGLTexture;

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

  initLayer() {
    const { startLon, startLat, endLon, endLat, lonCount, latCount } =
      this.options.gridOptions;
    const gl = this.gl;
    gl.getExtension("EXT_color_buffer_float");

    this.drawProgram = this.createProgram(
      this.gl,
      this.drawVert,
      this.drawFrag
    );
    this.screenProgram = this.createProgram(
      this.gl,
      this.quadVert,
      this.screenFrag
    );
    this.updateProgram = this.createProgram(
      this.gl,
      this.quadVert,
      this.updateFrag
    );

    this.quadBuffer = this.createBuffer(
      this.gl,
      new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1])
    );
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

    let min = mapboxgl.MercatorCoordinate.fromLngLat([startLon, startLat], 0);
    let max = mapboxgl.MercatorCoordinate.fromLngLat([endLon, endLat], 0);

    let lonlatRange01 = [
      [min.x, min.y],
      [max.x, max.y],
    ];

    gl.uniform2fv(program.u_start01, lonlatRange01[0]);
    gl.uniform2fv(program.u_end01, lonlatRange01[1]);

    const legend01 = this.normalizeLegend(this.options.legend!);
    const colorRamp = this.calColorRamp(
      this.options.legend!,
      legend01.step,
      false
    );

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

    gl.uniform2fv(drawProgram.u_start01, lonlatRange01[0]);
    gl.uniform2fv(drawProgram.u_end01, lonlatRange01[1]);

    this.resize();
  }

  draw(matrix: number[]) {
    this.newmatrix = matrix;

    let gl = this.gl;
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.STENCIL_TEST);

    this.bindTexture(gl, this.particleStateTexture0, 1);

    this.drawScreen();
    // this.updateParticles();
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
    if (this.newmatrix)
      gl.uniformMatrix4fv(program.u_matrix, false, this.newmatrix);
    gl.uniform1i(program.u_screen, 2);

    gl.uniform1f(program.u_opacity, opacity);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  drawParticles() {
    const { maxValue, minValue } = this.options;
    let gl = this.gl;
    let program: any = this.drawProgram;
    gl.useProgram(program.program);

    if (this.newmatrix)
      gl.uniformMatrix4fv(program.u_matrix, false, this.newmatrix);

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
    const { startLon01, startLat01, endLon01, endLat01 } =
      this.particlePartOptions;
    let gl = this.gl;
    this.bindFramebuffer(gl, this.framebuffer, this.particleStateTexture1);
    gl.viewport(
      0,
      0,
      this.particleStateResolution,
      this.particleStateResolution
    );
    let program: any = this.updateProgram;
    gl.useProgram(program.program);

    this.bindAttribute(gl, this.quadBuffer, program.a_pos, 2);

    if (this.newmatrix)
      gl.uniformMatrix4fv(program.u_matrix, false, this.newmatrix);
    gl.uniform1i(program.u_particles, 1);

    gl.uniform1f(program.u_rand_seed, Math.random());

    gl.uniform2f(program.u_wind_min, minValue[0], minValue[1]);
    gl.uniform2f(program.u_wind_max, maxValue[0], maxValue[1]);
    gl.uniform1f(program.u_speed_factor, this.speedFactor);
    gl.uniform1f(program.u_drop_rate, this.dropRate);
    gl.uniform1f(program.u_drop_rate_bump, this.dropRateBump);

    gl.uniform2fv(program.u_start_part, [startLon01, startLat01]);
    gl.uniform2fv(program.u_end_part, [endLon01, endLat01]);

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
    const {
      width: textureWidth,
      height: textureHeight,
      imageBuffer: textureImageBuffer,
      gl,
    } = dataInfo;
    let texture = gl.createTexture();

    gl.bindTexture(gl.TEXTURE_3D, texture);

    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    gl.texStorage3D(
      gl.TEXTURE_3D,
      1,
      gl.R32F,
      textureWidth,
      textureHeight,
      textureImageBuffer.length
    );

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

  resize() {
    let gl = this.gl;

    let emptyPixels = new Uint8Array(gl.canvas.width * gl.canvas.height * 4);

    this.backgroundTexture = this.createTexture(
      gl,
      gl.NEAREST,
      emptyPixels,
      gl.canvas.width,
      gl.canvas.height
    );
    this.screenTexture = this.createTexture(
      gl,
      gl.NEAREST,
      emptyPixels,
      gl.canvas.width,
      gl.canvas.height
    );
  }

  setColorRamp(info: {
    width: number;
    height: number;
    imageBuffer: Uint8Array;
  }) {
    this.colorRampTexture = this.createTexture(
      this.gl,
      this.gl.LINEAR,
      info.imageBuffer,
      info.width,
      info.height
    );
  }

  get minHeight() {
    const { altitude } = this.options.gridOptions;
    return altitude;
  }

  get maxHeight() {
    const { altitude, levels, altScale } = this.options.gridOptions;
    return altitude! + levels![levels!.length - 1] * altScale!;
  }

  set numParticles(numParticles) {
    let gl = this.gl;
    const { startLon, endLon, startLat, endLat, levels } =
      this.particlePartOptions;
    let particleRes = (this.particleStateResolution = Math.ceil(
      Math.sqrt(numParticles)
    ));
    this._numParticles = particleRes * particleRes;

    const start = this.mercatorCoordinateFromLngLat(
      [[startLon, startLat]],
      this.minHeight
    );
    const end = this.mercatorCoordinateFromLngLat(
      [[endLon, endLat]],
      this.maxHeight
    );

    this.particlePartOptions.startLon01 = start[0];
    this.particlePartOptions.startLat01 = start[1];

    this.particlePartOptions.endLon01 = end[0];
    this.particlePartOptions.endLat01 = end[1];

    const lonSub = endLon - startLon;
    const latStep = endLat - startLat;
    const particlePosition = new Float32Array(this._numParticles! * 4);
    for (let i = 0; i < this._numParticles!; i++) {
      const lon = Math.random() * lonSub + startLon;
      const lat = Math.random() * latStep + startLat;

      let height = this.minHeight;
      if (levels?.length && this.data.uData.length > 1) {
        height = randomNum(this.minHeight, this.maxHeight);
      }

      let { x, y, z } = mapboxgl.MercatorCoordinate.fromLngLat(
        [lon, lat],
        height
      );

      if (this.data.uData.length === 1) {
        z = i === 0 ? z : particlePosition[2];
      }

      const ii = i * 4;
      particlePosition[ii] = x || 0;
      particlePosition[ii + 1] = y || 0;
      particlePosition[ii + 2] = z;
      particlePosition[ii + 3] = 1;
    }

    this.particleStateTexture0 = this.createPositionTexture(
      gl,
      gl.NEAREST,
      particlePosition,
      particleRes,
      particleRes
    );

    this.particleStateTexture1 = this.createPositionTexture(
      gl,
      gl.NEAREST,
      particlePosition,
      particleRes,
      particleRes
    );
    let particleIndices = new Float32Array(this._numParticles);
    for (let i = 0; i < this._numParticles; i++) {
      particleIndices[i] = i;
    }

    this.particleIndexBuffer = this.createBuffer(this.gl, particleIndices);
  }
  get numParticles() {
    return this._numParticles;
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

  createProgram(
    gl: WebGL2RenderingContext,
    vertexSource: string,
    fragmentSource: string
  ) {
    let program = gl.createProgram();

    let vertexShader = this.createShader(gl, gl.VERTEX_SHADER, vertexSource);
    let fragmentShader = this.createShader(
      gl,
      gl.FRAGMENT_SHADER,
      fragmentSource
    );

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
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        0,
        0,
        width,
        height,
        gl.RGBA,
        gl.FLOAT,
        data
      );
    } catch (error) {}

    return texture;
  }

  createTexture(
    gl: WebGL2RenderingContext,
    filter: number,
    data: Uint8Array,
    width: number,
    height: number
  ) {
    let texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    if (data instanceof Uint8Array) {
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        width,
        height,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        data
      );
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

  bindAttribute(
    gl: WebGL2RenderingContext,
    buffer: WebGLBuffer,
    attribute: any,
    numComponents: number
  ) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, numComponents, gl.FLOAT, false, 0, 0);
  }

  bindFramebuffer(
    gl: WebGL2RenderingContext,
    framebuffer: WebGLFramebuffer,
    texture?: WebGLTexture
  ) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    if (texture) {
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        texture,
        0
      );
    }
  }

  drawVert = `#version 300 es
      precision mediump float;
      in float a_index;
      uniform sampler2D u_particles;
      uniform float u_particles_res;
      uniform float u_point_size;
      out vec2 v_particle_pos;
      uniform mat4 u_matrix;  // update by limz
      void main() {
        vec4 color = texture(u_particles, vec2(
          fract(a_index / u_particles_res),
          floor(a_index / u_particles_res) / u_particles_res));
      
        v_particle_pos = color.xy;
  
        gl_PointSize = u_point_size;   
        
        gl_Position =  u_matrix * color;
      }
  
  `;
  drawFrag = `#version 300 es
    precision mediump float;
    precision highp sampler3D;
    uniform sampler2D u_wind;
    uniform vec2 u_wind_min;
    uniform vec2 u_wind_max;

    uniform sampler3D u_u_data; 
		uniform sampler3D u_v_data; 

    uniform vec2 u_start01;
    uniform vec2 u_end01;

    uniform vec2 u_range_value;
    uniform sampler2D u_color_ramp;
    in vec2 v_particle_pos;
    out vec4 outColor;

    void main() {
      vec2 xy = (v_particle_pos - u_start01) / (u_end01 - u_start01);

      float u = texture(u_u_data, vec3(xy, 0.0)).r;
      float v = texture(u_v_data, vec3(xy, 0.0)).r;

      float val = sqrt(u * u + v * v);

      float s = (val - u_range_value.x) / (u_range_value.y - u_range_value.x);

      outColor = texture(u_color_ramp, vec2(s, 0.5));
      // outColor = vec4(1.0, 0.0, 0.0, 1.0);
    }
  `;
  quadVert = `#version 300 es
    precision mediump float;
    in vec2 a_pos;
    out vec2 v_tex_pos;
    uniform mat4 u_matrix;
    void main() {
    v_tex_pos = a_pos;
    gl_Position =  vec4(1.0 - 2.0 * a_pos, 0, 1);
  }
  `;
  screenFrag = `#version 300 es
    precision mediump float;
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
    uniform vec2 u_wind_res;
    uniform vec2 u_wind_min;
    uniform vec2 u_wind_max;
    uniform vec2 u_start01;
    uniform vec2 u_end01;
    uniform float u_rand_seed;
    uniform float u_speed_factor;
    uniform float u_drop_rate;
    uniform float u_drop_rate_bump;

    uniform vec2 u_start_part;
    uniform vec2 u_end_part;

    out vec4 outColor;
    in vec2 v_tex_pos;
    

    const vec3 rand_constants = vec3(12.9898, 78.233, 4375.85453);
    float rand(const vec2 co) {
        float t = dot(rand_constants.xy, co);
        return fract(sin(t) * (rand_constants.z + t));
    }

    vec2 calOffset2(const vec3 xyz) {
			vec3 size = vec3(textureSize(u_u_data, 0));
      vec3 px = vec3(1.0) / size;
       
      vec3 vc = floor(xyz * size) * px;  
      vec3 f = fract(xyz * size);   

      float tl_u = texture(u_u_data, vc).r;    
      float tr_u = texture(u_u_data, vc + vec3(px.x, 0, 0)).r;    
      float bl_u = texture(u_u_data, vc + vec3(0, px.y, 0)).r;    
      float br_u = texture(u_u_data, vc + px).r;   

      float tl_v = texture(u_v_data, vc).r;    
      float tr_v = texture(u_v_data, vc + vec3(px.x, 0, 0)).r;    
      float bl_v = texture(u_v_data, vc + vec3(0, px.y, 0)).r;    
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
  
    bool isPointInRectangle(vec2 point, vec2 start, vec2 end) {
      return (
        point.x >= start.x && 
        point.x <= end.x &&
        point.y <= start.y &&
        point.y >= end.y
      );
    }
    
    void main() {
        vec4 color = texture(u_particles, v_tex_pos);
        
        vec2 pos = color.xy;
  
        vec2 xy = (pos - u_start01) / (u_end01 - u_start01);
  
        vec2 velocity = calOffset2(vec3(xy, 0.0));


        vec2 offset = vec2(velocity.x, velocity.y) * 0.000001 * u_speed_factor;
        
        pos = pos + vec2(offset.x, -offset.y);
        vec2 seed = (pos + v_tex_pos) * u_rand_seed;
        
        vec2 random_pos = getRandomPositionInRect(u_start_part, u_end_part, seed);
        if (!isPointInRectangle(pos, u_start_part, u_end_part)) {
          outColor = vec4(random_pos, color.z, 1.0);
            return;
        }
  
        float speed_t = length(velocity) / length(u_wind_max);
    
        float drop_rate = u_drop_rate + speed_t * u_drop_rate_bump;
        float drop = step(1.0 - drop_rate, rand(seed));
    
  
        if (drop >= 1.0) {
          pos= random_pos;
        } 
  
        outColor = vec4(pos, color.z, 1.0);
    }
    `;

  readFromFramebuffer = (
    gl: WebGL2RenderingContext,
    frameBuffer: WebGLFramebuffer,
    width: number,
    height: number
  ) => {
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

    this.map.removeLayer(this.id);

    this.gl.deleteTexture(this.screenTexture);
    this.gl.deleteTexture(this.colorRampTexture);
    this.gl.deleteTexture(this.backgroundTexture);
    this.gl.deleteTexture(this.uDataTexture);
    this.gl.deleteTexture(this.vDataTexture);
    // this.gl.deleteTexture(this.wDataTexture);

    this.gl.deleteFramebuffer(this.framebuffer);

    this.gl.deleteProgram(this.drawProgram.program);
    this.gl.deleteProgram(this.screenProgram.program);
    this.gl.deleteProgram(this.updateProgram.program);
    this.gl.clear(
      this.gl.COLOR_BUFFER_BIT |
        this.gl.DEPTH_BUFFER_BIT |
        this.gl.STENCIL_BUFFER_BIT
    );
  }
}
