/*
 * @FilePath: velocity-gl.ts
 * @Author: wanglx
 * @Date: 2024-11-22 13:39:29
 * @LastEditors: wanglx
 * @LastEditTime: 2025-03-27 11:32:34
 * @Description:
 */
import { ISourceData } from "../../interface";
import BaseLayer from "../../baseLayer";
import { randomNum } from "../../utils";
import { IVelocityOptions } from "./config";
import mapboxgl, { LngLatBounds } from "mapbox-gl";
import * as turf from "@turf/turf";

enum TextureNumber {
  particlePositionTexture = 1,
  colorRampTexture = 2,
  screenTexture = 3,
  // TEXCOORD_LOCATION = 1,
  // COLOR_LOCATION = 2,
  // PARTICLE_INDEX_LOCATION = 3,
}

class VectorLayer extends BaseLayer {
  constructor(
    public gl: WebGL2RenderingContext,
    public data: {
      uData: ISourceData;
      vData: ISourceData;
      wData?: ISourceData;
    },
    public options: IVelocityOptions
  ) {
    super("velocity");
    this.init();
  }

  //绘制粒子
  drawVert = `#version 300 es
    precision highp float;

    in float a_index;
    uniform mediump sampler2D u_particles_pos;
    uniform float u_particles_dim;
    uniform float u_PointSize;
    
    uniform mat4 u_matrix;  

    out vec3 v_particle_pos;

    void main() {   
      vec4 a_pos = texture(u_particles_pos, vec2(
        fract(a_index / u_particles_dim),
        floor(a_index / u_particles_dim) / u_particles_dim
      ));

      v_particle_pos = a_pos.xyz;

      gl_PointSize = u_PointSize;

      gl_Position =  u_matrix * a_pos;
     
		}
	`;
  drawFrag = `#version 300 es
		precision highp float;
    precision highp sampler3D;

    #define PI 3.1415926535897932384626433832795
    #define earthCircumference 2.0 * PI * 6371008.8

		uniform sampler3D u_u_data; 
		uniform sampler3D u_v_data; 
		uniform sampler3D u_w_data; 

    uniform vec2 u_range_value;

    uniform vec3 u_start;
    uniform vec3 u_end;

    uniform vec3 u_MaxValue;
    uniform vec3 u_MinValue;
    
    uniform sampler2D u_color_ramp;
    
		in vec3 v_particle_pos;
    out vec4 outColor;

    vec3 mkt2lonlat(vec3 mkt){
      float lon = mkt.x * 360.0 - 180.0;
      float y2 = 180.0 - mkt.y * 360.0;
      float lat =  360.0 / PI * atan(exp(y2 * PI / 180.0)) - 90.0;
      float height = mkt.z * earthCircumference * cos(lat * PI / 180.0);
      return vec3(lon, lat, height);
    }

		void main() {
   
      vec3 current = mkt2lonlat(v_particle_pos);

      vec3 xyz = (current - u_start) / (u_end - u_start);

      // vec3 size = vec3(textureSize(u_u_data, 0));
      
      float u = texture(u_u_data, xyz).r;
      float v = texture(u_v_data, xyz).r;
     
      // float val = sqrt(u * u + v * v);

      // val = (val - u_range_value.x) / (u_range_value.y - u_range_value.x);

      vec2 velocity = mix(u_MinValue.xy, u_MaxValue.xy, vec2(u, v));
      float speed_t = length(velocity) / length(u_MaxValue.xy);
      // float speed_t = 0.0;

      vec2 ramp_pos = vec2(
        fract(16.0 * speed_t),
        floor(16.0 * speed_t) / 16.0);

      outColor = texture(u_color_ramp, vec2(ramp_pos));
		}
	`;
  //绘制屏幕
  quadVert = `#version 300 es
		precision highp float;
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
		uniform mediump sampler2D u_screen;
		uniform float u_opacity;

   
		in vec2 v_tex_pos;
    out vec4 outColor;
		void main() {
      // vec4 color = texture(u_screen, 1.0 - v_tex_pos);   
      // // vec4 color = vec4(0.125);
      // vec4 color2 = vec4(floor(255.0 * color * 0.8) / 255.0); 
     
      // outColor = vec4(color2.xyz, color2.w);
      // // outColor = vec4(0.1019);

      vec4 color = texture(u_screen, 1.0 - v_tex_pos);
				// a hack to guarantee opacity fade out even with a value close to 1.0
			outColor = vec4(floor(255.0 * color * u_opacity) / 255.0);
		}
	`;

  updateFrag = `#version 300 es
    precision highp float;
    precision highp sampler3D;

    #define PI 3.1415926535897932384626433832795
    #define earthCircumference 2.0 * PI * 6371008.8

		uniform sampler2D u_particles_pos;
    uniform sampler3D u_u_data; 
		uniform sampler3D u_v_data; 
		uniform sampler3D u_w_data; 

		uniform sampler2D u_wind;
		uniform vec2 u_wind_res;
		// uniform vec2 u_wind_min;
		// uniform vec2 u_wind_max;
		uniform float u_rand_seed;
		uniform float u_speed_factor;
		uniform float u_drop_rate;
		uniform float u_drop_rate_bump;

    uniform vec3 u_MaxValue;
    uniform vec3 u_MinValue;

    uniform vec3 u_start;
    uniform vec3 u_end;

    uniform vec3 u_start01;
    uniform vec3 u_end01;

    uniform float u_step;

		in vec2 v_tex_pos;

    out vec4 outColor;

    vec3 mkt2lonlat(vec3 mkt){
      float lon = mkt.x * 360.0 - 180.0;
      float y2 = 180.0 - mkt.y * 360.0;
      float lat =  360.0 / PI * atan(exp(y2 * PI / 180.0)) - 90.0;
      float height = mkt.z * earthCircumference * cos(lat * PI / 180.0);
      return vec3(lon, lat, height);
    }
		
		const vec3 rand_constants = vec3(12.9898, 78.233, 4375.85453);

		float rand(const vec2 co) {
			float t = dot(rand_constants.xy, co);
			return fract(sin(t) * (rand_constants.z + t));
		}

    float rand1(vec2 co, vec2 seed) {
      return fract(sin(dot(co.xy + seed, vec2(12.9898, 78.233))) * 43758.5453);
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

    
		
		vec3 calOffset3(const vec3 xyz) {
			vec3 size = vec3(textureSize(u_u_data, 0));
      vec3 onePixel = vec3(1) / size;
      vec3 pos = xyz;
      vec3 integralPart = floor(pos);  
      vec3 fractionalPart = fract(pos);   

      vec3 p000 = (xyz + onePixel * vec3(0.0, 0.0, 0.0));
      vec3 p100 = (xyz + onePixel * vec3(1.0, 0.0, 0.0));
      vec3 p010 = (xyz + onePixel * vec3(0.0, 1.0, 0.0));
      vec3 p110 = (xyz + onePixel * vec3(1.0, 1.0, 0.0));
      vec3 p001 = (xyz + onePixel * vec3(0.0, 0.0, 1.0));
      vec3 p101 = (xyz + onePixel * vec3(1.0, 0.0, 1.0));
      vec3 p011 = (xyz + onePixel * vec3(0.0, 1.0, 1.0));
      vec3 p111 = (xyz + onePixel * vec3(1.0, 1.0, 1.0));

      float c000_u = texture(u_u_data, p000).r;
      float c100_u = texture(u_u_data, p100).r;
      float c010_u = texture(u_u_data, p010).r;
      float c110_u = texture(u_u_data, p110).r;
      float c001_u = texture(u_u_data, p001).r;
      float c101_u = texture(u_u_data, p101).r;
      float c011_u = texture(u_u_data, p011).r;
      float c111_u = texture(u_u_data, p111).r;

      float c000_v = texture(u_v_data, p000).r;
      float c100_v = texture(u_v_data, p100).r;
      float c010_v = texture(u_v_data, p010).r;
      float c110_v = texture(u_v_data, p110).r;
      float c001_v = texture(u_v_data, p001).r;
      float c101_v = texture(u_v_data, p101).r;
      float c011_v = texture(u_v_data, p011).r;
      float c111_v = texture(u_v_data, p111).r;

      float c000_w = texture(u_w_data, p000).r;
      float c100_w = texture(u_w_data, p100).r;
      float c010_w = texture(u_w_data, p010).r;
      float c110_w = texture(u_w_data, p110).r;
      float c001_w = texture(u_w_data, p001).r;
      float c101_w = texture(u_w_data, p101).r;
      float c011_w = texture(u_w_data, p011).r;
      float c111_w = texture(u_w_data, p111).r;

      float uInterpolated = mix(mix(mix(c000_u, c100_u, fractionalPart.x),
        mix(c010_u, c110_u, fractionalPart.x), fractionalPart.y),
        mix(mix(c001_u, c101_u, fractionalPart.x),
        mix(c011_u, c111_u, fractionalPart.x), fractionalPart.y),
      fractionalPart.z);

      float vInterpolated = mix(mix(mix(c000_v, c100_v, fractionalPart.x),
        mix(c010_v, c110_v, fractionalPart.x), fractionalPart.y),
        mix(mix(c001_v, c101_v, fractionalPart.x),
        mix(c011_v, c111_v, fractionalPart.x), fractionalPart.y),
      fractionalPart.z);

      float wInterpolated = mix(mix(mix(c000_w, c100_w, fractionalPart.x),
        mix(c010_w, c110_w, fractionalPart.x), fractionalPart.y),
        mix(mix(c001_w, c101_w, fractionalPart.x),
        mix(c011_w, c111_w, fractionalPart.x), fractionalPart.y),
      fractionalPart.z);

      return vec3(uInterpolated, vInterpolated, wInterpolated);
      // return vec3(c000_u, c000_v, wInterpolated);
      // return onePixel;
		}

    vec3 getRandomPositionInCube(vec3 cubeMin, vec3 cubeMax, vec3 seed) {
      vec3 cubeSize = cubeMax - cubeMin;

      float randomX = rand1(seed.xy, vec2(1.0, 0.0));
      float randomY = rand1(seed.yz, vec2(0.0, 1.0));
      float randomZ = rand1(seed.xz, vec2(1.0, 1.0)); 

      vec3 randomPos = cubeMin + vec3(randomX, randomY, randomZ) * cubeSize;

      return randomPos;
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
        point.y >= start.y && 
        point.y <= end.y
      );
    }

    bool isPointInCube(vec3 point, vec3 start, vec3 end) {
      return (
        point.x >= start.x && 
        point.x <= end.x && 
        point.y >= start.y && 
        point.y <= end.y &&
        point.z >= start.z &&
        point.z <= end.z
      );
    }

    uniform vec3 u_startParticle;
    uniform vec3 u_endParticle;

		
		void main() {
			vec3 pos = texture(u_particles_pos, v_tex_pos).rgb;
			
      vec3 current = mkt2lonlat(pos);

      vec3 xyz = (current - u_start) / (u_end - u_start);

      outColor = vec4(0);

      vec3 size = vec3(textureSize(u_u_data, 0));

      if (size.z == 1.0) {
        vec2 velocity = vec2(0);
        velocity = calOffset2(xyz);

        vec2 offset = velocity * 0.0001 * u_speed_factor;
  
        vec2 pos1 = fract(pos.xy + vec2(offset.x, -offset.y)); 
        float speed_t = length(velocity) / length(u_MaxValue.xy);   
  
        vec2 seed = (pos1 + v_tex_pos) * u_rand_seed;   
  
        vec2 random_pos = getRandomPositionInRect(u_startParticle.xy, u_endParticle.xy, seed);

        if (!isPointInRectangle(pos1.xy, u_startParticle.xy, u_endParticle.xy)) {
          outColor = vec4(random_pos, pos.z, 1.0);
          return;
        }

  
        float drop_rate = u_drop_rate + speed_t * u_drop_rate_bump; 
  
        float drop = step(1.0 - drop_rate, rand(seed.xy));    
  
        if (drop == 1.0) {
          pos1 = random_pos;
        } 
  
        outColor = vec4(pos1.xy, pos.z, 1.0);

      } else {
        vec3 velocity = vec3(0);
        // velocity = calOffset3(xyz).xy;
        float u = texture(u_u_data, xyz).r;
        float v = texture(u_v_data, xyz).r;
        float w = texture(u_w_data, xyz).r;
        velocity = vec3(u, v, w);

        vec3 offset = velocity * 0.0000001 * u_speed_factor;
  
        vec3 pos1 = fract(pos + vec3(offset.x, -offset.y, offset.z )); 
  
        vec3 seed = (pos1) * u_rand_seed;   
  
        float speed_t = length(velocity.xy) / length(u_MaxValue.xy);     
  
        float drop_rate = u_drop_rate + speed_t * u_drop_rate_bump; 
  
        float drop = step(1.0 - drop_rate, rand(seed.xy));    
  
        vec3 random_pos = getRandomPositionInCube(u_startParticle, u_endParticle, seed);
  
        if (drop == 1.0 || !isPointInCube(pos1, u_startParticle, u_endParticle)) {
          pos1 = random_pos;
        } 
  
        outColor = vec4(pos1, 1.0);
      }
		}
	`;

  //绘制粒子的着色器
  drawProgram = this.createProgram(this.gl, this.drawVert, this.drawFrag);
  //屏幕纹理
  screenProgram = this.createProgram(this.gl, this.quadVert, this.screenFrag);
  //更新粒子的着色器
  updateProgram = this.createProgram(this.gl, this.quadVert, this.updateFrag);

  colorRampTexture: WebGLTexture | null = null;
  backgroundTexture: WebGLTexture | null = null;
  screenTexture: WebGLTexture | null = null;
  particlePositionTexture0: WebGLTexture | null = null;
  particlePositionTexture1: WebGLTexture | null = null;
  windTexture: WebGLTexture | null = null;
  uDataTexture: WebGLTexture | null = null;
  vDataTexture: WebGLTexture | null = null;
  wDataTexture: WebGLTexture | null = null;

  temFramebuffer = this.gl.createFramebuffer();
  posFramebuffer = this.gl.createFramebuffer();
  quadBuffer = this.createBuffer(
    this.gl,
    new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1])
  );

  posBuffer: WebGLBuffer | null = null;

  windData: any;
  newmatrix: number[] | undefined;
  _numParticles = 0;
  particleStateResolution = 0;

  particleIndexBuffer: WebGLBuffer | null = null;

  lonlatRange01: any = {};

  opacity = 0;
  _speed = 0;
  _particleSize = 2.0;
  dropRate = 0;
  dropRateBump = 0;

  particleGridOptions: any = { ...this.options.gridOptions };

  init() {
    const gl = this.gl;
    this.opacity = this.options.velocityOptions?.opacity || 0.98; //  0.8; //决定了粒子轨迹随时间淡出的速度
    this.speed = this.options.velocityOptions?.speed || 0.025; // 0.025 控制粒子移动的速度
    this.dropRate = this.options.velocityOptions?.dropRate || 0.3; // 控制粒子移动到随机位置的频率
    this.dropRateBump = this.options.velocityOptions?.dropRateBump || 0.01; // 相对于单个粒子速度的下降率增加量

    this.options = this.defaultOptions(this.options);

    const { startLon, startLat, endLon, endLat } = this.options.gridOptions;

    if (this.options.gridOptions.startLat == 90) {
      this.options.gridOptions.startLat = 89.9;
    }

    if (this.options.gridOptions.endLat == -90) {
      this.options.gridOptions.endLat = -89.9;
    }

    this.uDataTexture = this.createRenderTexture({
      width: this.options.gridOptions.lonCount,
      height: this.options.gridOptions.latCount,
      imageBuffer: this.data.uData,
    });

    this.vDataTexture = this.createRenderTexture({
      width: this.options.gridOptions.lonCount,
      height: this.options.gridOptions.latCount,
      imageBuffer: this.data.vData,
    });

    if (this.data.wData) {
      this.wDataTexture = this.createRenderTexture({
        width: this.options.gridOptions.lonCount,
        height: this.options.gridOptions.latCount,
        imageBuffer: this.data.wData,
      });
    }

    const legend01 = this.normalizeLegend(this.options.legend!);
    const colorRamp = this.calColorRamp(
      this.options.legend!,
      legend01.step,
      false
    );
    this.setColorRamp(colorRamp);

    this.posBuffer = this.createBuffer(
      this.gl,
      new Float32Array([1.0, 1.0, -1.0, 1.0, 1.0, -1.0, -1.0, -1.0])
    );

    this.resize();

    this.gl.getExtension("EXT_color_buffer_float");

    let min = mapboxgl.MercatorCoordinate.fromLngLat(
      [startLon, startLat],
      this.minHeight
    );
    let max = mapboxgl.MercatorCoordinate.fromLngLat(
      [endLon, endLat],
      this.maxHeight
    );

    this.particleGridOptions.startLon01 = min.x;
    this.particleGridOptions.startLat01 = min.y;
    this.particleGridOptions.startAlt01 = min.z;
    this.particleGridOptions.endLon01 = max.x;
    this.particleGridOptions.endLat01 = max.y;
    this.particleGridOptions.endAlt01 = max.z;

    this.lonlatRange01 = [
      [min.x, min.y, min.z],
      [max.x, max.y, max.z],
    ];

    const program = this.drawProgram;
    gl.useProgram(program.program);
    gl.activeTexture(gl.TEXTURE0 + 3);
    gl.bindTexture(gl.TEXTURE_3D, this.uDataTexture);
    gl.uniform1i(program.u_u_data, 3);

    gl.activeTexture(gl.TEXTURE0 + 4);
    gl.bindTexture(gl.TEXTURE_3D, this.vDataTexture);
    gl.uniform1i(program.u_v_data, 4);

    if (this.wDataTexture) {
      gl.activeTexture(gl.TEXTURE0 + 5);
      gl.bindTexture(gl.TEXTURE_3D, this.wDataTexture);
      gl.uniform1i(program.u_w_data, 5);
    }

    gl.uniform3fv(program.u_start, [startLon, startLat, this.minHeight]);
    gl.uniform3fv(program.u_end, [endLon, endLat, this.maxHeight]);
    gl.uniform2f(
      program.u_range_value,
      this.options.legend![0].value,
      this.options.legend![this.options.legend!.length - 1].value
    );
  }

  set speed(val: number) {
    this._speed = val;
    const program = this.updateProgram;
    this.gl.useProgram(program.program);
    this.gl.uniform1f(program.u_speed_factor, this.speed);
    this.map.triggerRepaint();
  }

  get speed() {
    return this._speed;
  }

  _log = false;
  set log(val: boolean) {
    this._log = val;
  }
  get log() {
    return this._log;
  }

  set particleSize(val) {
    this._particleSize = val;
    const program = this.drawProgram;
    this.gl.useProgram(program.program);
    this.gl.uniform1f(program.u_PointSize, this._particleSize);
    this.map.triggerRepaint();
  }

  get particleSize() {
    return this._particleSize;
  }

  get minHeight() {
    const { altitude } = this.options.gridOptions;
    return altitude;
  }

  get maxHeight() {
    const { altitude, levels, altScale } = this.options.gridOptions;
    return altitude! + levels![levels!.length - 1] * altScale!;
  }

  draw(matrix: number[]) {
    this.newmatrix = matrix;

    // this.gl.disable(this.gl.DEPTH_TEST);
    // this.gl.disable(this.gl.STENCIL_TEST);

    this.bindTexture(
      this.gl,
      this.particlePositionTexture0,
      TextureNumber.particlePositionTexture
    );

    this.drawScreen();
    this.updateParticles();
  }

  drawScreen() {
    this.bindFramebuffer(this.gl, this.temFramebuffer, this.screenTexture);
    this.gl.viewport(0, 0, this.gl.canvas.width, this.gl.canvas.height);

    this.drawScreenTexture(this.backgroundTexture, this.opacity);

    this.drawParticles();

    this.bindFramebuffer(this.gl, null);

    // this.gl.enable(this.gl.BLEND);
    // this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA);
    this.drawScreenTexture(this.screenTexture, 1.0);

    this.gl.disable(this.gl.BLEND);

    let temp = this.backgroundTexture;
    this.backgroundTexture = this.screenTexture;
    this.screenTexture = temp;
    if (this.log) {
      this.readFromFramebufferByte(
        this.gl,
        this.temFramebuffer!,
        this.gl.canvas.width,
        this.gl.canvas.height
      );
    }
  }

  i = 0;

  updateParticles() {
    const gl = this.gl;
    const { startLon, startLat, endLon, endLat, altitude } =
      this.options.gridOptions;
    const { startLon01, startLat01, endLon01, endLat01, startAlt01, endAlt01 } =
      this.particleGridOptions;
    this.bindFramebuffer(
      gl,
      this.posFramebuffer,
      this.particlePositionTexture1
    );

    gl.viewport(
      0,
      0,
      this.particleStateResolution,
      this.particleStateResolution
    );

    const program = this.updateProgram;
    gl.useProgram(program.program);

    this.bindAttribute(gl, this.posBuffer, program.a_pos, 2);

    gl.uniform1f(program.u_step, Math.random());

    gl.uniform1i(program.u_wind, 0);
    gl.uniform1i(
      program.u_particles_pos,
      TextureNumber.particlePositionTexture
    );

    gl.activeTexture(gl.TEXTURE0 + 3);
    gl.bindTexture(gl.TEXTURE_3D, this.uDataTexture);
    gl.uniform1i(program.u_u_data, 3);

    gl.activeTexture(gl.TEXTURE0 + 4);
    gl.bindTexture(gl.TEXTURE_3D, this.vDataTexture);
    gl.uniform1i(program.u_v_data, 4);

    if (this.wDataTexture) {
      gl.activeTexture(gl.TEXTURE0 + 5);
      gl.bindTexture(gl.TEXTURE_3D, this.vDataTexture);
      gl.uniform1i(program.u_w_data, 5);
    }

    gl.uniform1f(program.u_rand_seed, Math.random());

    gl.uniform3fv(program.u_start, [startLon, startLat, this.minHeight!]);
    gl.uniform3fv(program.u_end, [endLon, endLat, this.maxHeight]);

    gl.uniform3fv(program.u_MaxValue, [...this.options.maxValue, 0]);
    gl.uniform3fv(program.u_MinValue, [...this.options.minValue, 0]);

    gl.uniform3fv(program.u_start01, this.lonlatRange01[0]);
    gl.uniform3fv(program.u_end01, this.lonlatRange01[1]);

    gl.uniform3fv(program.u_startParticle, [
      startLon01,
      startLat01,
      startAlt01,
    ]);
    gl.uniform3fv(program.u_endParticle, [endLon01, endLat01, endAlt01]);

    gl.uniform1f(program.u_speed_factor, this.speed);
    gl.uniform1f(program.u_drop_rate, this.dropRate);
    gl.uniform1f(program.u_drop_rate_bump, this.dropRateBump);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (this.log) {
      // this.readFromFramebuffer(this.gl, this.posFramebuffer!, this.particleStateResolution, this.particleStateResolution)
    }

    const temp = this.particlePositionTexture0;
    this.particlePositionTexture0 = this.particlePositionTexture1;
    this.particlePositionTexture1 = temp;
  }

  drawParticles() {
    const { startLon, startLat, endLon, endLat } = this.options.gridOptions;

    const gl = this.gl;
    const program = this.drawProgram;
    gl.useProgram(program.program);

    this.gl.uniform1f(program.u_PointSize, this._particleSize);

    gl.uniform1f(program.u_particles_dim, this.particleStateResolution);

    gl.uniform1i(
      program.u_particles_pos,
      TextureNumber.particlePositionTexture
    );

    this.bindTexture(gl, this.colorRampTexture, TextureNumber.colorRampTexture);
    gl.uniform1i(program.u_color_ramp, TextureNumber.colorRampTexture);

    if (this.newmatrix)
      gl.uniformMatrix4fv(program.u_matrix, false, this.newmatrix);
    this.bindAttribute(gl, this.particleIndexBuffer, program.a_index, 1);
    gl.drawArrays(gl.POINTS, 0, this._numParticles);
  }

  drawScreenTexture(texture: WebGLTexture | null, opacity: number) {
    const programWrap = this.screenProgram;

    this.gl.useProgram(programWrap.program);

    this.bindAttribute(this.gl, this.quadBuffer, programWrap.a_pos, 2);
    this.bindTexture(this.gl, texture, TextureNumber.screenTexture);

    if (this.newmatrix)
      this.gl.uniformMatrix4fv(programWrap.u_matrix, false, this.newmatrix);

    this.gl.uniform1i(programWrap.u_screen, TextureNumber.screenTexture);
    this.gl.uniform1f(programWrap.u_opacity, opacity);

    this.gl.drawArrays(this.gl.TRIANGLES, 0, 6);
  }

  set numParticles(numParticles: number) {
    const { startLon, endLon, startLat, endLat, levels, altScale, altitude } =
      this.particleGridOptions;
    const particlePosition = new Float32Array(numParticles! * 4);
    const lonSub = endLon - startLon;
    const latStep = endLat - startLat;

    const tem1 = this.mercatorCoordinateFromLngLat(
      [[startLon, startLat]],
      this.minHeight
    );
    const tem2 = this.mercatorCoordinateFromLngLat(
      [[endLon, endLat]],
      this.maxHeight
    );

    this.particleGridOptions.startLon01 = tem1[0];
    this.particleGridOptions.startLat01 = tem1[1];
    this.particleGridOptions.startAlt01 = tem1[2];
    this.particleGridOptions.endLon01 = tem2[0];
    this.particleGridOptions.endLat01 = tem2[1];
    this.particleGridOptions.endAlt01 = tem2[2];

    for (let i = 0; i < numParticles!; i++) {
      const lon = Math.random() * lonSub + startLon;
      const lat = Math.random() * latStep + startLat;
      let height = this.minHeight;
      if (levels?.length && this.data.uData.length > 1) {
        height = randomNum(this.minHeight, this.maxHeight);
      }

      let [x, y, z] = this.mercatorCoordinateFromLngLat([[lon, lat]], height);
      if (this.data.uData.length === 1) {
        z = i === 0 ? z : particlePosition[2];
      }
      const ii = i * 4;
      particlePosition[ii] = x || 0;
      particlePosition[ii + 1] = y || 0;
      particlePosition[ii + 2] = z;
      particlePosition[ii + 3] = 1;
    }

    let particleRes = Math.ceil(Math.sqrt(numParticles));

    this.particleStateResolution = particleRes;

    this._numParticles = particleRes * particleRes;

    this.particlePositionTexture0 = this.createPositionTexture(
      this.gl,
      this.gl.NEAREST,
      particlePosition,
      particleRes,
      particleRes
    );

    this.particlePositionTexture1 = this.createPositionTexture(
      this.gl,
      this.gl.NEAREST,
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

      this.particleGridOptions.startLon = bbox[0];
      this.particleGridOptions.endLon = bbox[2];
      this.particleGridOptions.startLat = bbox[3];
      this.particleGridOptions.endLat = bbox[1];

      this.numParticles = numParticles;
    }
  }

  resize() {
    const emptyPixels = new Uint8Array(
      this.gl.canvas.width * this.gl.canvas.height * 4
    );
    this.backgroundTexture = this.createCommonTexture(
      this.gl,
      this.gl.NEAREST,
      emptyPixels,
      this.gl.canvas.width,
      this.gl.canvas.height
    );
    this.screenTexture = this.createCommonTexture(
      this.gl,
      this.gl.NEAREST,
      emptyPixels,
      this.gl.canvas.width,
      this.gl.canvas.height
    );
  }

  createBuffer(gl: WebGL2RenderingContext, data: Float32Array) {
    var buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return buffer;
  }

  bindAttribute(
    gl: WebGL2RenderingContext,
    buffer: WebGLBuffer | null,
    attribute: number,
    numComponents: number
  ) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, numComponents, gl.FLOAT, false, 0, 0);
  }

  bindFramebuffer(
    gl: WebGL2RenderingContext,
    framebuffer: WebGLFramebuffer | null,
    texture?: WebGLTexture | null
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

  createCommonTexture(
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
    } else if (data instanceof Float32Array) {
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        width,
        height,
        0,
        gl.RGBA,
        gl.FLOAT,
        data
      );
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, data);
    }
    gl.bindTexture(gl.TEXTURE_2D, null);
    return texture;
  }

  createRenderTexture(dataInfo: {
    width: number;
    height: number;
    imageBuffer: ISourceData;
  }) {
    const gl = this.gl;
    let texture = gl.createTexture();

    gl.bindTexture(gl.TEXTURE_3D, texture);

    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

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

  bindTexture(
    gl: WebGL2RenderingContext,
    texture: WebGLTexture | null,
    unit: number
  ) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
  }

  setColorRamp(info: {
    width: number;
    height: number;
    imageBuffer: Uint8Array;
  }) {
    this.colorRampTexture = this.createCommonTexture(
      this.gl,
      this.gl.LINEAR,
      info.imageBuffer,
      16,
      16
    );
  }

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

    console.log(canvas.toDataURL());

    return new Uint8Array(ctx.getImageData(0, 0, 256, 1).data);
  }

  createProgram(
    gl: WebGL2RenderingContext,
    vertexSource: string,
    fragmentSource: string
  ) {
    let program = gl.createProgram()!;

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
      throw new Error(gl.getProgramInfoLog(program)!);
    }
    let wrapper: { [key: string]: any } = {
      program,
    };

    let numAttributes = gl.getProgramParameter(program, gl.ACTIVE_ATTRIBUTES);
    for (let i = 0; i < numAttributes; i++) {
      let attribute = gl.getActiveAttrib(program, i)!;
      wrapper[attribute.name] = gl.getAttribLocation(program, attribute.name);
    }
    let numUniforms = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < numUniforms; i++) {
      let uniform = gl.getActiveUniform(program, i)!;
      wrapper[uniform.name] = gl.getUniformLocation(program, uniform.name);
    }

    return wrapper;
  }

  createShader(gl: WebGL2RenderingContext, type: number, source: string) {
    let shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);

    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader)!);
    }

    return shader;
  }

  removeLayer() {
    this.gl.deleteTexture(this.screenTexture);
    this.gl.deleteTexture(this.colorRampTexture);
    this.gl.deleteTexture(this.backgroundTexture);
    this.gl.deleteTexture(this.windTexture);
    this.gl.deleteTexture(this.uDataTexture);
    this.gl.deleteTexture(this.vDataTexture);
    this.gl.deleteTexture(this.wDataTexture);

    this.gl.deleteFramebuffer(this.temFramebuffer);
    this.gl.deleteFramebuffer(this.posFramebuffer);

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

export default VectorLayer;
