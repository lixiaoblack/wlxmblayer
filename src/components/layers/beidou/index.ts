/*
 * @FilePath: index.ts
 * @Author: wanglx
 * @Date: 2025-03-05 15:53:53
 * @LastEditors: wanglx
 * @LastEditTime: 2025-04-11 11:26:56
 * @Description:
 */
import mapboxgl, { MercatorCoordinate } from "mapbox-gl";
import {
  BeidouOptions,
  cellH,
  cellLat,
  cellLon,
  GridCell,
  isLineIntersectCell,
  isLineIntersectCube,
  perHeight,
  splitArr,
  ViewType,
  type TGridType,
} from "./config";
import BaseLayer from "../../baseLayer";
import { FeatureCollection } from "geojson";
import { IGridOptions } from "../../config";

const defaultOptions: BeidouOptions = {
  gridCells: [],
  type: "both",
  color: [255, 0, 0],
  cellColor: [0, 255, 0],
};
class BeidouGridLayer extends BaseLayer {
  gl!: WebGL2RenderingContext; // WebGL2渲染上下文
  drawProgramInfo: any = {}; // 存储着色器程序和相关属性信息
  verticeInfo!: { linePos: Float32Array; lineCount: number }; // 存储顶点信息
  gridCells: GridCell[];
  gridCellInfo: { linePos: Float32Array; lineCount: number }; // 存储顶点信息
  options: BeidouOptions;

  /**
   * 构造函数
   * @param data GeoJSON FeatureCollection 数据
   */
  constructor(public data: GeoJSON.FeatureCollection, options?: BeidouOptions) {
    super("beidou");
    this.options = Object.assign(defaultOptions, options);
    this.options.color = this.options.color.map((item) => {
      return item / 255;
    });
    this.options.cellColor = this.options.cellColor.map((item) => {
      return item / 255;
    });
    this.gridCells = this.options.gridCells;
    this.init(); // 初始化方法
  }

  /**
   * 初始化方法，计算顶点信息
   */
  private init() {
    this.verticeInfo = this.calculatVertices();
    this.gridCellInfo = this.calculatGridCellVertices();
    return this;
  }

  /**
   * 添加自定义图层到地图
   */
  addLayer() {
    this.isGo();
    this.map.addLayer({
      id: this.id,
      type: "custom",
      onAdd: (_map: mapboxgl.Map, gl: WebGL2RenderingContext) => {
        this.gl = gl;
        const lineShaderSource = this.lineShaderSource();
        this.drawProgramInfo = {
          ...this.drawProgramInfo,
          ...this.createProgram(
            gl,
            lineShaderSource.vertexSource,
            lineShaderSource.fragmentSource
          ),
        };

        this.drawProgramInfo.lineVao = this.createVao1(
          gl,
          this.verticeInfo.linePos,
          this.drawProgramInfo.a_Position
        );
        this.drawProgramInfo.lineCount = this.verticeInfo.lineCount;

        if (["both", "original"].includes(this.options.type)) {
          gl.useProgram(this.drawProgramInfo.program);
          gl.uniform4fv(this.drawProgramInfo.u_color, [
            ...this.options.color,
            1,
          ]);
        }

        const cellProgramInfo = this.createProgram(
          gl,
          lineShaderSource.vertexSource,
          lineShaderSource.fragmentSource
        );
        this.drawProgramInfo.cellProgramInfo = cellProgramInfo;
        this.drawProgramInfo.cellVao = this.createVao1(
          gl,
          this.gridCellInfo.linePos,
          cellProgramInfo.a_Position
        );
        this.drawProgramInfo.cellCount = this.gridCellInfo.lineCount;

        if (["both", "intersect"].includes(this.options.type)) {
          gl.useProgram(this.drawProgramInfo.cellProgramInfo.program);
          gl.uniform4fv(this.drawProgramInfo.cellProgramInfo.u_color, [
            ...this.options.cellColor,
            1,
          ]);
        }
      },
      render: (gl: WebGL2RenderingContext, matrix: number[]) => {
        if (["both", "original"].includes(this.options.type)) {
          gl.useProgram(this.drawProgramInfo.program);
          gl.uniformMatrix4fv(this.drawProgramInfo.u_matrix, false, matrix);
          gl.bindVertexArray(this.drawProgramInfo.lineVao);
          gl.uniform4fv(this.drawProgramInfo.u_color, [
            ...this.options.color,
            1,
          ]);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          // gl.enable(gl.DEPTH_TEST);

          gl.drawArrays(gl.LINES, 0, this.drawProgramInfo.lineCount);

          gl.disable(gl.BLEND);
          // gl.disable(gl.DEPTH_TEST);
        }

        if (["both", "intersect"].includes(this.options.type)) {
          gl.useProgram(this.drawProgramInfo.cellProgramInfo.program);
          gl.uniformMatrix4fv(
            this.drawProgramInfo.cellProgramInfo.u_matrix,
            false,
            matrix
          );
          gl.bindVertexArray(this.drawProgramInfo.cellVao);
          gl.uniform4fv(this.drawProgramInfo.cellProgramInfo.u_color, [
            ...this.options.cellColor,
            1,
          ]);

          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          gl.drawArrays(gl.LINES, 0, this.drawProgramInfo.cellCount);
          gl.disable(gl.BLEND);
        }
      },
    });
  }
  // 移除图层
  removeLayer(): void {
    this.map.getLayer(this.id) && this.map.removeLayer(this.id);
  }
  /**
   * 将图层添加到地图中
   * @param mapId 地图ID（可选）
   */
  addTo(mapId?: string) {
    this.bindMap(mapId); // 绑定地图
    this.addLayer(); // 添加图层
    return this;
  }

  set color(val: number[]) {
    this.options.color = val;
    this.gl.useProgram(this.drawProgramInfo.program);
    this.gl.uniform4fv(this.drawProgramInfo.u_color, [
      val[0] / 255,
      val[1] / 255,
      val[2] / 255,
      val.length == 4 ? val[3] : 1,
    ]);
    this.map.triggerRepaint();
  }

  set cellColor(val: number[]) {
    this.options.cellColor = val;
    this.gl.useProgram(this.drawProgramInfo.cellProgramInfo.program);
    this.gl.uniform4fv(this.drawProgramInfo.cellProgramInfo.u_color, [
      val[0] / 255,
      val[1] / 255,
      val[2] / 255,
      val.length == 4 ? val[3] : 1,
    ]);
    this.map.triggerRepaint();
  }
  /**
   * 创建立方体的GeoJSON数据
   * @param min 最小角点坐标 [经度, 纬度, 高度]
   * @param maxCorner 最大角点坐标 [经度, 纬度, 高度]
   * @param levels 可选的高度层级数组
   * @param properties 可选的属性对象
   * @returns GeoJSON FeatureCollection
   */
  static createCubeGeoJSON(
    min: [number, number, number],
    max: [number, number, number],
    levels?: number[],
    properties?: any
  ) {
    debugger;
    const [minLon, minLat, minZ] = min;
    const [maxLon, maxLat, maxZ] = max;

    const vertices: any = {
      A: [minLon, minLat, minZ], // 底面左下
      B: [maxLon, minLat, minZ], // 底面右下
      C: [maxLon, maxLat, minZ], // 底面右上
      D: [minLon, maxLat, minZ], // 底面左上
      E: [minLon, minLat, maxZ], // 顶面左下
      F: [maxLon, minLat, maxZ], // 顶面右下
      G: [maxLon, maxLat, maxZ], // 顶面右上
      H: [minLon, maxLat, maxZ], // 顶面左上
    };

    const edges = [
      ["A", "B"],
      ["B", "C"],
      ["C", "D"],
      ["D", "A"], // 底面四边
      ["E", "F"],
      ["F", "G"],
      ["G", "H"],
      ["H", "E"], // 顶面四边
      ["A", "E"],
      ["B", "F"],
      ["C", "G"],
      ["D", "H"], // 垂直四边
    ];

    const features = edges.map(([start, end], index) => ({
      type: "Feature",
      id: `edge_${index + 1}`,
      properties,
      geometry: {
        type: "LineString",
        coordinates: [vertices[start], vertices[end]],
      },
    }));

    if (levels) {
      const levelEdges = levels.flatMap((z) => {
        return [
          [
            [minLon, minLat, z],
            [maxLon, minLat, z],
          ],
          [
            [maxLon, minLat, z],
            [maxLon, maxLat, z],
          ],
          [
            [maxLon, maxLat, z],
            [minLon, maxLat, z],
          ],
          [
            [minLon, maxLat, z],
            [minLon, minLat, z],
          ],
        ].map((coords) => ({
          type: "Feature",
          id: `edge_${z + 1}`,
          properties,
          geometry: {
            type: "LineString",
            coordinates: coords,
          },
        }));
      });
      features.push(...levelEdges);
    }

    return features;
  }

  /**
   * 根据范围创建立方体的GeoJSON数据,以线的形式绘制
   * @param data 包含范围信息的数组，每个对象包含 minLon, minLat, minAlt, maxLon, maxLat, maxAlt, levels, gger 等属性
   * @returns GeoJSON FeatureCollection
   */
  static calCelByRange(
    data: {
      minLon: number;
      minLat: number;
      minAlt: number;
      maxLon: number;
      maxLat: number;
      maxAlt: number;
      levels?: number[];
      gger?: string;
    }[]
  ): FeatureCollection {
    let fetures: any = [];
    for (let i = 0, len = data.length; i < len; i++) {
      let { minLon, minLat, minAlt, maxLon, maxLat, maxAlt, gger, levels } =
        data[i];
      fetures.push(
        ...this.createCubeGeoJSON(
          [minLon, minLat, minAlt],
          [maxLon, maxLat, maxAlt],
          levels,
          {
            gger,
          }
        )
      );
    }

    return {
      type: "FeatureCollection",
      features: fetures,
    };
  }

  /**
   * @Date: 2025-03-21 14:36:43
   * @Description: 设置显示方式
   * @param {ViewType} type
   * @return {*}
   */
  setViewType(type: ViewType) {
    this.options.type = type;
    this.map.triggerRepaint();
  }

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

  /**
   * 计算顶点信息
   * @returns 包含顶点位置和顶点数量的对象
   */
  calculatVertices() {
    let linePos = [];
    for (let i = 0; i < this.data.features.length; i++) {
      //@ts-expect-error
      const coord = this.data.features[i].geometry.coordinates;
      const start = mapboxgl.MercatorCoordinate.fromLngLat(
        [coord[0][0], coord[0][1]],
        coord[0][2]
      );
      const end = mapboxgl.MercatorCoordinate.fromLngLat(
        [coord[1][0], coord[1][1]],
        coord[1][2]
      );
      linePos.push(start.x, start.y, start.z, end.x, end.y, end.z);
    }

    return {
      linePos: new Float32Array(linePos),
      lineCount: this.data.features.length * 2,
    };
  }

  /**
   * @Date: 2025-03-21 14:25:28
   * @Description: 计算碰撞顶点
   * @return {*}
   */
  calculatGridCellVertices() {
    let linePos = [];
    for (let i = 0; i < this.gridCells.length; i++) {
      let bounds = this.gridCells[i].bounds;
      const lb = mapboxgl.MercatorCoordinate.fromLngLat(
        [bounds[0], bounds[1]],
        bounds[4]
      );
      const rb = mapboxgl.MercatorCoordinate.fromLngLat(
        [bounds[2], bounds[3]],
        bounds[4]
      );
      const lt = mapboxgl.MercatorCoordinate.fromLngLat(
        [bounds[0], bounds[1]],
        bounds[5]
      );
      const rt = mapboxgl.MercatorCoordinate.fromLngLat(
        [bounds[2], bounds[3]],
        bounds[5]
      );
      linePos.push(
        // 下四条线
        lb.x,
        lb.y,
        lb.z,
        rb.x,
        lb.y,
        lb.z,

        rb.x,
        lb.y,
        lb.z,
        rb.x,
        rb.y,
        lb.z,

        rb.x,
        rb.y,
        lb.z,
        lb.x,
        rb.y,
        lb.z,

        lb.x,
        rb.y,
        lb.z,
        lb.x,
        lb.y,
        lb.z,

        // 上四条线
        lt.x,
        lt.y,
        lt.z,
        rt.x,
        lt.y,
        lt.z,

        rt.x,
        lt.y,
        lt.z,
        rt.x,
        rt.y,
        lt.z,

        rt.x,
        rt.y,
        lt.z,
        lt.x,
        rt.y,
        lt.z,

        lt.x,
        rt.y,
        lt.z,
        lt.x,
        lt.y,
        lt.z,

        // 边四条线
        lb.x,
        lb.y,
        lb.z,
        lb.x,
        lb.y,
        lt.z,

        rb.x,
        lb.y,
        lb.z,
        rt.x,
        lt.y,
        lt.z,

        rb.x,
        rb.y,
        lb.z,
        rt.x,
        rt.y,
        lt.z,

        lb.x,
        rb.y,
        lb.z,
        lt.x,
        rt.y,
        lt.z
      );
    }

    return {
      linePos: new Float32Array(linePos),
      lineCount: this.gridCells.length * 24,
    };
  }

  /**
   * 将经纬度转换为北斗网格编码
   * @param gridLevel 网格级别
   * @param Lng 经度（可选）
   * @param Lat 纬度（可选）
   * @returns 北斗网格编码
   */
  static convertToBeidouGridCode(
    gridLevel: number,
    Lng?: number,
    Lat?: number
  ): string {
    return `${gridLevel}_${Lng?.toFixed(6)}_${Lat?.toFixed(6)}`;
  }
  /**
   * 计算划分的块数
   * @param level 网格级别
   * @returns 包含经度、纬度和高度块数的对象
   */
  static calSplitNum(level: number): {
    lonNum: number;
    latNum: number;
    hNum: number;
  } {
    let lonNum = 1; // 经度块数
    let latNum = 1; // 纬度块数
    let hNum = 1; // 高度块数
    for (let i = 0; i < level; i++) {
      lonNum *= splitArr[i][0]; // 计算经度块数
      latNum *= splitArr[i][1]; // 计算纬度块数
      hNum *= splitArr[i][2]; // 计算高度块数
    }
    return { lonNum, latNum, hNum };
  }
  /**
   * 计算步长数组
   * @param level 网格级别
   * @returns 包含经度步长、纬度步长和高度步长的数组
   */
  static getStepByLevel(level: number): [number, number, number] {
    const stepArr: [number, number, number][] = Array.from(
      { length: level },
      (_, index) => {
        const { lonNum, latNum, hNum } = this.calSplitNum(index + 1);
        return [cellLon / lonNum, cellLat / latNum, (cellH / hNum) * perHeight];
      }
    );
    return stepArr[level - 1];
  }

  /**
   * 生成网格的GeoJSON数据
   * @param center 地图中心点位置
   * @param gridLevel 网格级别，默认为2级
   * @param gridNum 以中心点为基准，绘制的格子的个数
   * @param maxHeight 格子的最高高度
   * @returns GeoJSON FeatureCollection
   */
  static generateGeoJSON(
    center: [number, number] = [117, 32],
    gridLevel: number = 2,
    gridNum: number = 5,
    maxHeight?: number
  ): { geojson: GeoJSON.FeatureCollection; gridCells: GridCell[] } {
    const featuresArr: GeoJSON.Feature[] = []; // 存储生成的要素
    const gridCells: GridCell[] = [];
    const [lonStep, latStep, hStep] = this.getStepByLevel(gridLevel); // 解构步长数组
    let [xMin, yMin, xMax, yMax] = [
      center[0] - gridNum * lonStep,
      center[1] - gridNum * latStep,
      center[0] + gridNum * lonStep,
      center[1] + gridNum * latStep,
    ]; // 解构地理范围

    //经纬度向外取整
    const lonMin = Math.floor(xMin / lonStep) * lonStep;
    const latMin = Math.floor(yMin / latStep) * latStep;
    const lonMax = Math.ceil(xMax / lonStep) * lonStep;
    const latMax = Math.ceil(yMax / latStep) * latStep;
    //高度向上取整
    const totalLayers = Math.pow(2, gridLevel - 1); // 计算总层数
    let hMax = maxHeight
      ? Math.ceil(maxHeight / hStep) * hStep
      : totalLayers * hStep;
    let xIndex = 0,
      yIndex = 0;
    // 绘制经线
    for (let z = 0; z <= hMax; z += hStep) {
      for (let x = lonMin; x <= lonMax; x += lonStep) {
        featuresArr.push({
          type: "Feature",
          geometry: {
            type: "LineString",
            coordinates: [
              [x, latMin, z],
              [x, latMax, z],
            ], // 经线
          },
          properties: { "code-id": this.convertToBeidouGridCode(gridLevel) },
        });
        if (z == 0 && x !== lonMax) {
          yIndex = 0;
          for (let y = latMin; y <= latMax; y += latStep) {
            if (y !== latMax) {
              let grid: GridCell = {
                id: `${xIndex}-${yIndex}`,
                bounds: [x, y, x + lonStep, y + latStep],
              };
              gridCells.push(grid);
              yIndex++;
            }
          }
          xIndex++;
        }
      }
      // 绘制纬线
      for (let y = latMin; y <= latMax; y += latStep) {
        featuresArr.push({
          type: "Feature",
          geometry: {
            type: "LineString",
            coordinates: [
              [lonMin, y, z],
              [lonMax, y, z],
            ], // 纬线
          },
          properties: { "code-id": this.convertToBeidouGridCode(gridLevel) },
        });
      }
    }

    // 绘制垂直线（从地面到最高层）
    for (let x = lonMin; x <= lonMax; x += lonStep) {
      for (let y = latMin; y <= latMax; y += latStep) {
        featuresArr.push({
          type: "Feature",
          geometry: {
            type: "LineString",
            coordinates: [
              [x, y, 0],
              [x, y, hMax],
            ], // 垂直线
          },
          properties: { "code-id": this.convertToBeidouGridCode(gridLevel) },
        });
      }
    }
    return {
      geojson: { type: "FeatureCollection", features: featuresArr },
      gridCells: gridCells,
    };
  }

  /**
   * 根据经纬度和高度，生成单个格子的geojson
   * @param gridLevel 网格级别，默认为2级
   * @param lon 经度
   * @param lat 纬度
   * @param height 高度
   * @returns GeoJSON FeatureCollection
   */
  static getGridByLonlatHeight(
    lon: number,
    lat: number,
    height: number,
    gridLevel: number = 2
  ): GeoJSON.FeatureCollection {
    // 解构步长数组
    const [lonStep, latStep, hStep] = this.getStepByLevel(gridLevel);
    //经纬度向外取整
    const startX = Math.floor(lon / lonStep) * lonStep;
    const startY = Math.floor(lat / latStep) * latStep;
    const startZ = Math.floor(height / hStep) * hStep;
    const endX = startX + lonStep;
    const endY = startY + latStep;
    const endZ = startZ + hStep;
    return {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          geometry: {
            type: "LineString",
            coordinates: [
              [startX, startY, startZ],
              [endX, startY, startZ],
              [endX, endY, startZ],
              [startX, endY, startZ],

              [startX, startY, endZ],
              [endX, startY, endZ],
              [endX, endY, endZ],
              [startX, endY, endZ],
            ],
          },
          properties: {},
        },
      ],
    };
  }

  /**
   * @Date: 2025-03-24 14:35:36
   * @Description: 检测线条相交的网格
   * @param line 线的coordinates数据，二维数组
   * @param cells 网格数据，由generateGeoJSON生成的
   * @return {*}
   */
  static detectIntersectedCells = (
    line: number[][],
    cells: GridCell[],
    options: {
      gridLevel: number;
      maxHeight?: number;
    } = {
      gridLevel: 2,
    }
  ) => {
    const [lonStep, latStep, hStep] = this.getStepByLevel(options.gridLevel); // 解构步长数组
    //高度向上取整
    const totalLayers = Math.pow(2, options.gridLevel - 1); // 计算总层数
    let hMax = options.maxHeight
      ? Math.ceil(options.maxHeight / hStep) * hStep
      : totalLayers * hStep;

    const intersectedCells = new Set<{ id: string; bounds: number[] }>();

    let maxH, minH;
    // 对线段的每个点对进行检查
    for (let i = 0; i < line.length - 1; i++) {
      const start = line[i];
      const end = line[i + 1];

      cells.forEach((cell) => {
        // 检查线段是否与网格相交
        if (isLineIntersectCell(start, end, cell)) {
          let id = cell.id;
          minH = start[2] > end[2] ? end[2] : start[2];
          maxH = start[2] > end[2] ? start[2] : end[2];
          let minL = Math.floor(minH / hStep);
          let maxL = Math.floor(maxH / hStep);
          for (let i = minL; i <= maxL; i++) {
            // 判断线和立方体相交
            if (
              isLineIntersectCube(start, end, {
                minX: cell.bounds[0],
                maxX: cell.bounds[2],
                minY: cell.bounds[1],
                maxY: cell.bounds[3],
                minZ: i * hStep,
                maxZ: (i + 1) * hStep,
              })
            ) {
              intersectedCells.add({
                id: `${id}-${i}`,
                bounds: [...cell.bounds, i * hStep, (i + 1) * hStep],
              });
            }
          }
        }
      });
    }

    return Array.from(intersectedCells);
  };
}

export default BeidouGridLayer;
