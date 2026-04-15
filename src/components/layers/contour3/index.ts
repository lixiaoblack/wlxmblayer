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

export default class Contour3Layer extends BaseLayer {
  iso_level: number;
  vertexBuffer: WebGLBuffer;
  program: WebGLProgram;
  colorBuffer: WebGLBuffer;
  aPosition: number;
  aColor: number;
  constructor(public data: ISourceData, public options: IOptions) {
    super("Contour3");
    this.init();
  }

  init() {}

  mapId: string;

  addTo(mapId = "g-map") {
    this.bindMap(mapId);

    // this.marching_cubes(-1.5, 1.5, 0.08, 0, this.isosurface_function1, false);

    this.generateIsoSurfaces(
      this.data,
      this.options.gridOptions,
      this.options.iosLevel
    );
    this.addLayer();
    return this;
  }

  addLayer() {
    const normalizedVertices: number[] = [];
    for (let i = 0; i < this.vertices.length; i += 3) {
      const lon = this.vertices[i];
      const lat = this.vertices[i + 1];
      const z = this.vertices[i + 2];

      const merc = MercatorCoordinate.fromLngLat({ lng: lon, lat: lat }, z);

      normalizedVertices.push(merc.x, merc.y, merc.z);
    }

    this.map.addLayer({
      id: "m-contour3d",
      type: "custom",
      onAdd: (_map: any, gl: WebGL2RenderingContext) => {
        // 创建顶点缓冲区
        this.vertexBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array(normalizedVertices),
          gl.STATIC_DRAW
        );

        // 创建颜色缓冲区
        this.colorBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this.colorBuffer);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array(this.vertex_colors),
          gl.STATIC_DRAW
        );

        const vsSource = `
          attribute vec3 aPosition;
          attribute vec4 aColor;
          varying vec4 vColor;
          uniform mat4 uMatrix;
          void main() {
            gl_PointSize = 10.0;
            vColor = aColor;
            gl_Position = uMatrix * vec4(aPosition, 1.0);
          }
        `;
        const fsSource = `
          precision mediump float;
          varying vec4 vColor;
          void main() {
            gl_FragColor = vColor;
          }
        `;
        function compileShader(type: number, source: string) {
          const shader = gl.createShader(type)!;
          gl.shaderSource(shader, source);
          gl.compileShader(shader);
          return shader;
        }
        const vertexShader = compileShader(gl.VERTEX_SHADER, vsSource);
        const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fsSource);
        this.program = gl.createProgram()!;
        gl.attachShader(this.program, vertexShader);
        gl.attachShader(this.program, fragmentShader);
        gl.linkProgram(this.program);

        this.aPosition = gl.getAttribLocation(this.program, "aPosition");
        this.aColor = gl.getAttribLocation(this.program, "aColor");
      },
      render: (gl: WebGL2RenderingContext, matrix: number[]) => {
        gl.useProgram(this.program);
        const uMatrix = gl.getUniformLocation(this.program, "uMatrix");
        gl.uniformMatrix4fv(uMatrix, false, matrix);

        gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
        gl.enableVertexAttribArray(this.aPosition);
        gl.vertexAttribPointer(this.aPosition, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, this.colorBuffer);
        gl.enableVertexAttribArray(this.aColor);
        gl.vertexAttribPointer(this.aColor, 4, gl.FLOAT, false, 0, 0);

       

        gl.enable(gl.DEPTH_TEST);      // 开启深度测试
        gl.depthMask(false);           // 关闭深度写入，关键！
        gl.enable(gl.BLEND);           // 开启混合
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

        gl.drawArrays(gl.TRIANGLES, 0, this.vertices.length / 3);

        gl.depthMask(true);            // 恢复深度写入
        gl.disable(gl.BLEND);
      },
    });
  }

  Scalar_Point(x: number, y: number, z: number, value: any) {
    let id = x.toFixed(2) + y.toFixed(2) + z.toFixed(2);
    return {
      id,
      x,
      y,
      z,
      value,
    };
  }

  edge_intersection_interpolation(
    cube_va: { value: number; x: number; y: number; z: number },
    cube_vb: { value: number; x: number; y: number; z: number }
  ) {
    if (Math.abs(this.iso_level - cube_va.value) < 0.00001)
      return [cube_va.x, cube_va.y, cube_va.z];

    if (Math.abs(this.iso_level - cube_vb.value) < 0.00001)
      return [cube_vb.x, cube_vb.y, cube_vb.z];

    if (Math.abs(cube_va.value - cube_vb.value) < 0.00001)
      return [cube_va.x, cube_va.y, cube_va.z];

    var mean =
      (this.iso_level - cube_va.value) / (cube_vb.value - cube_va.value);

    var point = [];

    point.push(cube_va.x + mean * (cube_vb.x - cube_va.x));
    point.push(cube_va.y + mean * (cube_vb.y - cube_va.y));
    point.push(cube_va.z + mean * (cube_vb.z - cube_va.z));

    return point;
  }

  vertices: number[] = [];
  vertex_normals: number[] = [];
  vertex_colors: number[] = [];
  indices: number[] = [];

  getTriangle(
    p1: number[],
    p2: number[],
    p3: number[],
    isoLevel: number,
    isosurface_function: (arg0: number, arg1: number, arg2: number) => number,
    resolution: number,
    invert_normals: boolean
  ) {
    var invert_normal = 1;

    // if (invert_normals === true) invert_normal = -1;

    var vertext_color_alpha = 0.2;

    // vertex_normal_x =
    //   (0.5 *
    //     (isosurface_function(p3[0] + 1, p3[1], p3[2]) -
    //       isosurface_function(p3[0] - 1, p3[1], p3[2]))) /
    //   resolution;
    // vertex_normal_y =
    //   (0.5 *
    //     (isosurface_function(p3[0], p3[1] + 1, p3[2]) -
    //       isosurface_function(p3[0], p3[1] - 1, p3[2]))) /
    //   resolution;
    // vertex_normal_z =
    //   (0.5 *
    //     (isosurface_function(p3[0], p3[1], p3[2] + 1) -
    //       isosurface_function(p3[0], p3[1], p3[2] - 1))) /
    //   resolution;

    // vertex_normal_length = Math.sqrt(
    //   vertex_normal_x * vertex_normal_x +
    //     vertex_normal_y * vertex_normal_y +
    //     vertex_normal_z * vertex_normal_z
    // );

    // if (vertex_normal_length !== 0) {
    //   vertex_normal_x = vertex_normal_x / vertex_normal_length;
    //   vertex_normal_y = vertex_normal_y / vertex_normal_length;
    //   vertex_normal_z = vertex_normal_z / vertex_normal_length;
    // }

    // this.vertex_normals.push(invert_normal * vertex_normal_x);
    // this.vertex_normals.push(invert_normal * vertex_normal_y);
    // this.vertex_normals.push(invert_normal * vertex_normal_z);

    // Push the vertex colors for this triangle face point.
    //三角形面点的顶点颜色
    this.vertices.push(p1[0], p1[1], p1[2]);
    this.vertices.push(p2[0], p2[1], p2[2]);
    this.vertices.push(p3[0], p3[1], p3[2]);

    const color = this.calculateLegend(isoLevel, this.options.legend);
    this.vertex_colors.push(1.0);
    this.vertex_colors.push(0.0);
    this.vertex_colors.push(0.0);
    this.vertex_colors.push(1.0);
    // this.vertex_colors.push(1.0 - vertex_normal_x);
    // this.vertex_colors.push(1.0 - vertex_normal_y);
    // this.vertex_colors.push(1.0 - vertex_normal_z);
    // this.vertex_colors.push(vertext_color_alpha);

    // Point 2.

    // vertex_normal_x =
    //   (0.5 *
    //     (isosurface_function(p2[0] + 1, p2[1], p2[2]) -
    //       isosurface_function(p2[0] - 1, p2[1], p2[2]))) /
    //   resolution;
    // vertex_normal_y =
    //   (0.5 *
    //     (isosurface_function(p2[0], p2[1] + 1, p2[2]) -
    //       isosurface_function(p2[0], p2[1] - 1, p2[2]))) /
    //   resolution;
    // vertex_normal_z =
    //   (0.5 *
    //     (isosurface_function(p2[0], p2[1], p2[2] + 1) -
    //       isosurface_function(p2[0], p2[1], p2[2] - 1))) /
    //   resolution;

    // vertex_normal_length = Math.sqrt(
    //   vertex_normal_x * vertex_normal_x +
    //     vertex_normal_y * vertex_normal_y +
    //     vertex_normal_z * vertex_normal_z
    // );

    // if (vertex_normal_length !== 0) {
    //   vertex_normal_x = vertex_normal_x / vertex_normal_length;
    //   vertex_normal_y = vertex_normal_y / vertex_normal_length;
    //   vertex_normal_z = vertex_normal_z / vertex_normal_length;
    // }

    // this.vertex_normals.push(invert_normal * vertex_normal_x);
    // this.vertex_normals.push(invert_normal * vertex_normal_y);
    // this.vertex_normals.push(invert_normal * vertex_normal_z);

    // // Push the vertex colors for this triangle face point.

    // this.vertex_colors.push(1.0 - vertex_normal_x);
    // this.vertex_colors.push(1.0 - vertex_normal_y);
    // this.vertex_colors.push(1.0 - vertex_normal_z);
    // this.vertex_colors.push(vertext_color_alpha);

    // // Point 1.

    // var vertex_normal_x =
    //   (0.5 *
    //     (isosurface_function(p1[0] + 1, p1[1], p1[2]) -
    //       isosurface_function(p1[0] - 1, p1[1], p1[2]))) /
    //   resolution;
    // var vertex_normal_y =
    //   (0.5 *
    //     (isosurface_function(p1[0], p1[1] + 1, p1[2]) -
    //       isosurface_function(p1[0], p1[1] - 1, p1[2]))) /
    //   resolution;
    // var vertex_normal_z =
    //   (0.5 *
    //     (isosurface_function(p1[0], p1[1], p1[2] + 1) -
    //       isosurface_function(p1[0], p1[1], p1[2] - 1))) /
    //   resolution;

    // // Normalize.

    // var vertex_normal_length = Math.sqrt(
    //   vertex_normal_x * vertex_normal_x +
    //     vertex_normal_y * vertex_normal_y +
    //     vertex_normal_z * vertex_normal_z
    // );

    // if (vertex_normal_length !== 0) {
    //   vertex_normal_x = vertex_normal_x / vertex_normal_length;
    //   vertex_normal_y = vertex_normal_y / vertex_normal_length;
    //   vertex_normal_z = vertex_normal_z / vertex_normal_length;
    // }

    // this.vertex_normals.push(invert_normal * vertex_normal_x);
    // this.vertex_normals.push(invert_normal * vertex_normal_y);
    // this.vertex_normals.push(invert_normal * vertex_normal_z);

    // // Push the vertex colors for this triangle face point.

    // this.vertex_colors.push(1.0 - vertex_normal_x);
    // this.vertex_colors.push(1.0 - vertex_normal_y);
    // this.vertex_colors.push(1.0 - vertex_normal_z);
    // this.vertex_colors.push(vertext_color_alpha);
  }

  getIndex(lonIdx: number, latIdx: number, lonCount: number) {
    return latIdx * lonCount + lonIdx;
  }

  generateIsoSurfaces(
    data: number[][],
    options: IGridOptions,
    iso_levels: number[]
  ) {
    
    let { altScale, startLon, endLon, lonStep, startLat, endLat, latStep, levels } =
      options;
    altScale = altScale ?? 1;
    const levelCount = levels.length;
    const lonCount = Math.round((endLon - startLon) / lonStep) + 1;
    const latCount = Math.round((endLat - startLat) / latStep) + 1;

    // 获取点索引

    for (const iso_level of iso_levels) {
      this.iso_level = iso_level;
      // this.vertices = [];
      // this.vertex_normals = [];
      // this.vertex_colors = [];
      // 遍历每个立方体
      for (let k = 0; k < levelCount - 1; k++) {
        const z = levels[k] * altScale;
        const z1 = levels[k + 1] * altScale;
        for (let j = 0; j < latCount - 1; j++) {
          for (let i = 0; i < lonCount - 1; i++) {
            // 8个顶点
            const v0 = {
              x: startLon + i * lonStep,
              y: startLat + j * latStep,
              z,
              value: data[k][this.getIndex(i, j, lonCount)],
            };
            const v1 = {
              x: startLon + (i + 1) * lonStep,
              y: startLat + j * latStep,
              z,
              value: data[k][this.getIndex(i + 1, j, lonCount)],
            };
            const v2 = {
              x: startLon + (i + 1) * lonStep,
              y: startLat + (j + 1) * latStep,
              z,
              value: data[k][this.getIndex(i + 1, j + 1, lonCount)],
            };
            const v3 = {
              x: startLon + i * lonStep,
              y: startLat + (j + 1) * latStep,
              z,
              value: data[k][this.getIndex(i, j + 1, lonCount)],
            };
            const v4 = {
              x: startLon + i * lonStep,
              y: startLat + j * latStep,
              z: z1,
              value: data[k + 1][this.getIndex(i, j, lonCount)],
            };
            const v5 = {
              x: startLon + (i + 1) * lonStep,
              y: startLat + j * latStep,
              z: z1,
              value: data[k + 1][this.getIndex(i + 1, j, lonCount)],
            };
            const v6 = {
              x: startLon + (i + 1) * lonStep,
              y: startLat + (j + 1) * latStep,
              z: z1,
              value: data[k + 1][this.getIndex(i + 1, j + 1, lonCount)],
            };
            const v7 = {
              x: startLon + i * lonStep,
              y: startLat + (j + 1) * latStep,
              z: z1,
              value: data[k + 1][this.getIndex(i, j + 1, lonCount)],
            };

            let cube_index = 0;
            if (v0.value < iso_level) cube_index |= 1;
            if (v1.value < iso_level) cube_index |= 2;
            if (v2.value < iso_level) cube_index |= 4;
            if (v3.value < iso_level) cube_index |= 8;
            if (v4.value < iso_level) cube_index |= 16;
            if (v5.value < iso_level) cube_index |= 32;
            if (v6.value < iso_level) cube_index |= 64;
            if (v7.value < iso_level) cube_index |= 128;
            if (marching_cubes_edge_table[cube_index] === 0) continue;

            const vertices_of_intersection = Array.from({ length: 12 }, () => [0, 0, 0]);
            if (marching_cubes_edge_table[cube_index] & 1)
              vertices_of_intersection[0] =
                this.edge_intersection_interpolation(v0, v1);
            if (marching_cubes_edge_table[cube_index] & 2)
              vertices_of_intersection[1] =
                this.edge_intersection_interpolation(v1, v2);
            if (marching_cubes_edge_table[cube_index] & 4)
              vertices_of_intersection[2] =
                this.edge_intersection_interpolation(v2, v3);
            if (marching_cubes_edge_table[cube_index] & 8)
              vertices_of_intersection[3] =
                this.edge_intersection_interpolation(v3, v0);
            if (marching_cubes_edge_table[cube_index] & 16)
              vertices_of_intersection[4] =
                this.edge_intersection_interpolation(v4, v5);
            if (marching_cubes_edge_table[cube_index] & 32)
              vertices_of_intersection[5] =
                this.edge_intersection_interpolation(v5, v6);
            if (marching_cubes_edge_table[cube_index] & 64)
              vertices_of_intersection[6] =
                this.edge_intersection_interpolation(v6, v7);
            if (marching_cubes_edge_table[cube_index] & 128)
              vertices_of_intersection[7] =
                this.edge_intersection_interpolation(v7, v4);
            if (marching_cubes_edge_table[cube_index] & 256)
              vertices_of_intersection[8] =
                this.edge_intersection_interpolation(v0, v4);
            if (marching_cubes_edge_table[cube_index] & 512)
              vertices_of_intersection[9] =
                this.edge_intersection_interpolation(v1, v5);
            if (marching_cubes_edge_table[cube_index] & 1024)
              vertices_of_intersection[10] =
                this.edge_intersection_interpolation(v2, v6);
            if (marching_cubes_edge_table[cube_index] & 2048)
              vertices_of_intersection[11] =
                this.edge_intersection_interpolation(v3, v7);

            for (
              let a = 0;
              marching_cubes_triangle_table[cube_index][a] != -1;
              a += 3
            ) {
              const vtx1 =
                vertices_of_intersection[
                  marching_cubes_triangle_table[cube_index][a]
                ];
              const vtx2 =
                vertices_of_intersection[
                  marching_cubes_triangle_table[cube_index][a + 1]
                ];
              const vtx3 =
                vertices_of_intersection[
                  marching_cubes_triangle_table[cube_index][a + 2]
                ];
              this.vertices.push(vtx1[0], vtx1[1], vtx1[2]);
              this.vertices.push(vtx2[0], vtx2[1], vtx2[2]);
              this.vertices.push(vtx3[0], vtx3[1], vtx3[2]);

              const color = this.calculateLegend(
                iso_level,
                this.options.legend
              ) as [number, number, number, number];
              for (let i = 0; i < 3; i++) {
                this.vertex_colors.push(color[0] / 255);
                this.vertex_colors.push(color[1] / 255);
                this.vertex_colors.push(color[2] / 255);
                this.vertex_colors.push(this.options.opacity ?? color[3]);
              }
            }
          }
        }
      }
    }

    console.log(this.vertices, this.vertex_normals, this.vertex_colors);
  }
}
