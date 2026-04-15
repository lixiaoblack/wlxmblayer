//// @ts-nocheck
import mapboxgl, { MercatorCoordinate } from "mapbox-gl";
import * as turf from "@turf/turf";
import BaseLayer from "../../baseLayer";

import { dataType } from "../../interface";
import { randomNum } from "../../utils";
import BeidouLayer from "../beidou";
import {
  marching_cubes_edge_table,
  marching_cubes_triangle_table,
} from "./config";
import { IGridOptions, ILegend } from "../../config";

type ISourceData = number[][];

export interface IOptions {
  gridOptions: IGridOptions;
  iosLevel: number[];
  legend: ILegend[];
  opacity?: number;
}

export default class Contour3GlLayer extends BaseLayer {
  iso_level: number;
  vertexBuffer: WebGLBuffer;
  program: WebGLProgram;
  colorBuffer: WebGLBuffer;
  aPosition: number;
  aColor: number;
  drawProgram: { [key: string]: any };
  gl: WebGL2RenderingContext;
  vertices: void[];
  constructor(public data: ISourceData, public options: IOptions) {
    super("Contour3Gl");
    this.init();
  }

  vsSource = `#version 300 es 
    
    
    uniform highp usampler2D triTable;
    uniform highp usampler3D field;

    uniform float isolevel;
    uniform ivec3 dataSize;

    // out vec3 vPosition;
    // out vec3 vNormal;

    float getScalar(ivec3 p) {
      return float(texelFetch(field, ivec3(p.x, p.y, p.z), 0).x);
    }

    vec4 getValue(ivec3 p) {
      vec4 value;
      value.w = getScalar(p);
      value.x = getScalar(ivec3(p.x - 1, p.y, p.z)) - getScalar(ivec3(p.x + 1, p.y, p.z));
      value.y = getScalar(ivec3(p.x, p.y - 1, p.z)) - getScalar(ivec3(p.x, p.y + 1, p.z));
      value.z = getScalar(ivec3(p.x, p.y, p.z - 1)) - getScalar(ivec3(p.x, p.y, p.z + 1));
      return value;
    }

    // void main() {
    //   int width = dataSize[0] - 1;
    //   int height = dataSize[1] - 1;

    //   int z = gl_VertexID / (width * height * 15);
    //   int y = (gl_VertexID / (width * 15)) % height;
    //   int x = (gl_VertexID / 15) % width;
    //   int i = gl_VertexID % 15;

    //   ivec3 pos0 = ivec3(x, y, z);
    //   vec4 value0 = getValue(pos0);
    //   ivec3 pos1 = ivec3(x + 1, y, z);
    //   vec4 value1 = getValue(pos1);
    //   ivec3 pos2 = ivec3(x + 1, y, z + 1);
    //   vec4 value2 = getValue(pos2);
    //   ivec3 pos3 = ivec3(x, y, z + 1);
    //   vec4 value3 = getValue(pos3);
    //   ivec3 pos4 = ivec3(x, y + 1, z);
    //   vec4 value4 = getValue(pos4);
    //   ivec3 pos5 = ivec3(x + 1, y + 1, z);
    //   vec4 value5 = getValue(pos5);
    //   ivec3 pos6 = ivec3(x + 1, y + 1, z + 1);
    //   vec4 value6 = getValue(pos6);
    //   ivec3 pos7 = ivec3(x, y + 1, z + 1);
    //   vec4 value7 = getValue(pos7);

    //   int cubeindex = 0;
    //   if(value0.w < isolevel) {
    //     cubeindex += 1;
    //   }
    //   if(value1.w < isolevel) {
    //     cubeindex += 2;
    //   }
    //   if(value2.w < isolevel) {
    //     cubeindex += 4;
    //   }
    //   if(value3.w < isolevel) {
    //     cubeindex += 8;
    //   }
    //   if(value4.w < isolevel) {
    //     cubeindex += 16;
    //   }
    //   if(value5.w < isolevel) {
    //     cubeindex += 32;
    //   }
    //   if(value6.w < isolevel) {
    //     cubeindex += 64;
    //   }
    //   if(value7.w < isolevel) {
    //     cubeindex += 128;
    //   }

    //   uint tvIdx = texelFetch(triTable, ivec2(i, 255 - cubeindex), 0).x;

    //   if(tvIdx == 255u) {
    //     gl_Position = vec4(0, 0, 0, 0);
    //     vNormal = vec3(0, 0, 0);
    //   } else {
    //     ivec3 posA;
    //     ivec3 posB;
    //     vec4 valueA;
    //     vec4 valueB;
    //     switch(tvIdx) {
    //       case 0u:
    //         posA = pos0;
    //         posB = pos1;
    //         valueA = value0;
    //         valueB = value1;
    //         break;
    //       case 1u:
    //         posA = pos1;
    //         posB = pos2;
    //         valueA = value1;
    //         valueB = value2;
    //         break;
    //       case 2u:
    //         posA = pos2;
    //         posB = pos3;
    //         valueA = value2;
    //         valueB = value3;
    //         break;
    //       case 3u:
    //         posA = pos3;
    //         posB = pos0;
    //         valueA = value3;
    //         valueB = value0;
    //         break;
    //       case 4u:
    //         posA = pos4;
    //         posB = pos5;
    //         valueA = value4;
    //         valueB = value5;
    //         break;
    //       case 5u:
    //         posA = pos5;
    //         posB = pos6;
    //         valueA = value5;
    //         valueB = value6;
    //         break;
    //       case 6u:
    //         posA = pos6;
    //         posB = pos7;
    //         valueA = value6;
    //         valueB = value7;
    //         break;
    //       case 7u:
    //         posA = pos7;
    //         posB = pos4;
    //         valueA = value7;
    //         valueB = value4;
    //         break;
    //       case 8u:
    //         posA = pos0;
    //         posB = pos4;
    //         valueA = value0;
    //         valueB = value4;
    //         break;
    //       case 9u:
    //         posA = pos1;
    //         posB = pos5;
    //         valueA = value1;
    //         valueB = value5;
    //         break;
    //       case 10u:
    //         posA = pos2;
    //         posB = pos6;
    //         valueA = value2;
    //         valueB = value6;
    //         break;
    //       default:
    //         posA = pos3;
    //         posB = pos7;
    //         valueA = value3;
    //         valueB = value7;
    //         break;
    //     }

    //     float mu = (isolevel - valueA.w) / (valueB.w - valueA.w);
    //     vPosition = mix(vec3(posA), vec3(posB), mu);
    //     vNormal = normalize(mix(valueA.xyz, valueB.xyz, mu));
    //     gl_Position = uMatrix * vec4(vPosition, 1);
    //   }
    // }

    in vec3 aPosition;
    in vec4 aColor;
    out vec4 vColor;
    uniform mat4 uMatrix;
    void main() {
      int width = dataSize[0] - 1;
      int height = dataSize[1] - 1;

      int z = gl_VertexID / (width * height * 15);
      int y = (gl_VertexID / (width * 15)) % height;
      int x = (gl_VertexID / 15) % width;
      int i = gl_VertexID % 15;

      ivec3 pos0 = ivec3(x, y, z);
      vec4 value0 = getValue(pos0);
      ivec3 pos1 = ivec3(x + 1, y, z);
      vec4 value1 = getValue(pos1);
      ivec3 pos2 = ivec3(x + 1, y, z + 1);
      vec4 value2 = getValue(pos2);
      ivec3 pos3 = ivec3(x, y, z + 1);
      vec4 value3 = getValue(pos3);
      ivec3 pos4 = ivec3(x, y + 1, z);
      vec4 value4 = getValue(pos4);
      ivec3 pos5 = ivec3(x + 1, y + 1, z);
      vec4 value5 = getValue(pos5);
      ivec3 pos6 = ivec3(x + 1, y + 1, z + 1);
      vec4 value6 = getValue(pos6);
      ivec3 pos7 = ivec3(x, y + 1, z + 1);
      vec4 value7 = getValue(pos7);

      gl_PointSize = 10.0;
      vColor = aColor;
      gl_Position = uMatrix * vec4(aPosition, 1.0);
    }
  `;
  fsSource = `#version 300 es 
    precision mediump float;
    out vec4 outColor;
    void main() {
      outColor = vec4(1.0, 0.0, 0.0, 1.0);
    }
  `;

  init() {}

  initLayer() {
    this.drawProgram = this.createProgram(
      this.gl,
      this.vsSource,
      this.fsSource
    );
  }

  mapId: string;

  addTo(mapId = "g-map") {
    this.bindMap(mapId);

    this.addLayer();
    return this;
  }

  get minHeight() {
    const { altitude = 0, levels } = this.options.gridOptions;
    return altitude + levels[0];
  }

  get maxHeight() {
    const { altitude = 0, levels, altScale = 1 } = this.options.gridOptions;
    return altitude + levels[levels.length - 1] * altScale;
  }

  addLayer() {
    this.map.addLayer({
      id: "m-contour3-gl",
      type: "custom",
      onAdd: (_map: any, gl: WebGL2RenderingContext) => {
        this.gl = gl;
        this.initLayer();

        let { endLon, startLon, startLat, endLat, lonCount, latCount, levels } = this.options.gridOptions;

        let lonStep = endLon - startLon;
        let latStep = endLat - startLat;
        let heightStep = this.maxHeight - this.minHeight;
        let num = 1000;

        const particlePosition = new Float32Array(num * 4);
        let ii = 0;
        for (let i = 0; i < num; i++) {
          const lon = Math.random() * lonStep + startLon;
          const lat = Math.random() * latStep + startLat;

          let height = Math.random() * heightStep + this.minHeight;

          let { x, y, z } = mapboxgl.MercatorCoordinate.fromLngLat(
            [lon, lat],
            height
          );

          ii = i * 4;
          particlePosition[ii] = x || 0;
          particlePosition[ii + 1] = y || 0;
          particlePosition[ii + 2] = z;
          particlePosition[ii + 3] = 1;
        }

        this.vertices = Array(num * 3).map((item) => {
          return;
        });

        this.vertexBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array(particlePosition),
          gl.STATIC_DRAW
        );

        const { program } = this.drawProgram;

        this.aPosition = this.gl.getAttribLocation(program, 'aPosition');

        gl.uniform3iv(program.dataSize, [lonCount, latCount, levels.length]);
        gl.uniform1f(program.isolevel, 10);

        // 创建颜色缓冲区
        // this.colorBuffer = gl.createBuffer();
        // gl.bindBuffer(gl.ARRAY_BUFFER, this.colorBuffer);
        // gl.bufferData(
        //   gl.ARRAY_BUFFER,
        //   new Float32Array(this.vertex_colors),
        //   gl.STATIC_DRAW
        // );
      },
      render: (gl: WebGL2RenderingContext, matrix: number[]) => {
        gl.useProgram(this.drawProgram.program);
        const uMatrix = gl.getUniformLocation(this.drawProgram.program, "uMatrix");
        gl.uniformMatrix4fv(uMatrix, false, matrix);

        gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
        gl.enableVertexAttribArray(this.aPosition);
        gl.vertexAttribPointer(this.aPosition, 3, gl.FLOAT, false, 0, 0);

        // gl.bindBuffer(gl.ARRAY_BUFFER, this.colorBuffer);
        // gl.enableVertexAttribArray(this.aColor);
        // gl.vertexAttribPointer(this.aColor, 4, gl.FLOAT, false, 0, 0);

        gl.enable(gl.DEPTH_TEST); // 开启深度测试
        gl.depthMask(false); // 关闭深度写入，关键！
        gl.enable(gl.BLEND); // 开启混合
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

        gl.drawArrays(gl.POINTS, 0, this.vertices.length);
        // gl.drawArrays(gl.TRIANGLES, 0, this.vertices.length / 3);

        gl.depthMask(true); // 恢复深度写入
        gl.disable(gl.BLEND);
      },
    });
  }
}
