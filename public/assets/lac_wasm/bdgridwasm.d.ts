// TypeScript bindings for emscripten-generated code.  Automatically generated at compile time.
declare namespace RuntimeExports {
    let HEAPF32: any;
    let HEAPF64: any;
    let HEAP_DATA_VIEW: any;
    let HEAP8: any;
    let HEAPU8: any;
    let HEAP16: any;
    let HEAPU16: any;
    let HEAP32: any;
    let HEAPU32: any;
    let HEAP64: any;
    let HEAPU64: any;
}
interface WasmModule {
}

type EmbindString = ArrayBuffer|Uint8Array|Uint8ClampedArray|Int8Array|string;

export type EMGridCellCode2D = {
  code: bigint,
  level: number,
  gger: EmbindString
};

export type EMGridCellCode3D = {
  code: bigint,
  zCode: number,
  level: number,
  gger: EmbindString
};

/**
 * 数组中的值依次为 [经度、维度]
 */
export type GeoPoint2DA = [ number, number ];

export type GeoBoundingBox2DF = {
  min: GeoPoint2DA,
  max: GeoPoint2DA
};

export type EMGridCell2D = {
  code: EMGridCellCode2D,
  bbox: GeoBoundingBox2DF
};

/**
 * 数组中的值依次为 [经度、维度、高度]
 */
export type GeoPoint3DA = [ number, number, number ];

export type GeoBoundingBox3DF = {
  min: GeoPoint3DA,
  max: GeoPoint3DA
};

export type EMGridCell3D = {
  code: EMGridCellCode3D,
  bbox: GeoBoundingBox3DF
};

export type Grids = {
  count: number,
  minLevel: number,
  detailLevel: number,
  is3D: boolean,
  cells: EMGridCell2D[] | EMGridCell3D[]
};

export type EMMesh = {
  vertexs: GeoPoint3DA[],
  indices: number[]
};

interface EmbindModule {

  /**
   * 授权验证
   * 建议在程序初始化时，调用一次，进行验证
   * 如果没有验证通过，调用其他接口时，会提示验证失败
   * @param host 授权管理服务器地址，格式为 http{s}://{ip}:{port} 或 http{s}://{hostname}
   */
  authorize(host: EmbindString): void;

  /**
   * 通过gridCellCode，获取gridCell的详细信息，包括包围盒
   * @param gridCellCode 
   */
  getGridCell2(gridCellCode: EMGridCellCode2D): EMGridCell2D;
  getGridCell3(gridCellCode: EMGridCellCode3D): EMGridCell3D;

  /**
   * 获取多个gridCell的详细信息，包围盒
   * @param gridCellCodes 
   */
  getGridCells2(gridCellCodes: EMGridCellCode2D[]): EMGridCell2D[];
  getGridCells3(gridCellCodes: EMGridCellCode3D[]): EMGridCell3D[];

  /**
   * 通过gger码获取网格
   * @param gger 
   */
  getGridCellFromGGER(gger: EmbindString): EMGridCell2D | EMGridCell3D | null;
  getGridCellsFromGGER(ggers: EmbindString[]): (EMGridCell2D | EMGridCell3D | null)[];

  /**
   * 通过网格编码获取GGER编码
   */
  getGGERFromCode2(code: bigint, level: number): string;
  getGGERFromCode3(code: bigint, zCode: number, level: number): string;

  /**
   * 点打码
   * @param point 点坐标，二维的点或三维的点 
   * @param level 打码层级
   */
  createGridsByPoint2(point: GeoPoint2DA, level: number): Grids;
  createGridsByPoint3(point: GeoPoint3DA, level: number): Grids;

  /**
   * 多个点打码
   * @param points 顶点坐标
   * @param level 打码层级
   * @param agg 是否进行合并
   */
  createGridsByPoints2(points: GeoPoint2DA[], level: number, agg: boolean): Grids;
  createGridsByPoints3(points: GeoPoint3DA[], level: number, agg: boolean): Grids;

  /**
   * 线打码
   * @param points 线段的顶点坐标
   * @param level 打码层级
   * @param agg 是否进行合并
   */
  createGridsByPolyline2(points: GeoPoint2DA[], level: number, agg: boolean): Grids;
  createGridsByPolyline3(points: GeoPoint3DA[], level: number, agg: boolean): Grids;

  /**
   * 面打码
   * @param points 面的顶点坐标，按照顺序给出，不需要考虑是否顺时针、逆时针等
   * @param level 打码层级
   * @param agg 是否对网格进行合并
   */
  createGridsByPolygon2(points: GeoPoint2DA[], level: number, agg: boolean): Grids;
  createGridsByPolygon3(points: GeoPoint3DA[], level: number, agg: boolean): Grids;

  /**
   * tin mesh 打码
   * @param points 顶点坐标
   * @param indices 顶点索引，每三个索引对应的顶点组成一个三角面
   * @param level 打码层级
   * @param agg 是否对网格进行合并
   */
  createGridsByMesh(points: GeoPoint3DA[], indices: number[], level: number, agg: boolean): Grids;

  /**
   * tin mesh 打码，把mesh当作实心
   * @param points 顶点坐标
   * @param indices 顶点索引，每三个索引对应的顶点组成一个三角面
   * @param level 打码层级
   * @param agg 是否对网格进行合并
   */
  createGridsBySolidMesh(points: GeoPoint3DA[], indices: number[], level: number, agg: boolean): Grids;

  /**
   * 获取网格指定层级的子网格，并按照XYZ顺序排序
   * @param ggerCode 网格GGER编码
   * @param childrenLevel 要获取的子网格层级
   */
  getChildrenByGGER(ggerCode: EmbindString, childrenLevel: number): EmbindString[] | null;

  /**
   * 获取点的球形缓冲区
   * @param point 点经纬度坐标
   * @param radius 半径
   * @param stacks 精细度
   */
  pointSphereBuffer(point: GeoPoint3DA, radius: number, stacks: number): EMMesh;

  /**
   * 获取点的立方体缓冲区
   * @param point 点经纬度坐标
   * @param lenX 宽
   * @param lenY 高
   * @param lenZ 深
   */
  pointCubeBuffer(point: GeoPoint3DA, lenX: number, lenY: number, lenZ: number): EMMesh;

  /**
   * 后去点的截锥体(柱体)缓冲区
   * @param point 点的经纬度
   * @param dirPoint 方向点的经纬度 方向 = dirPoint - point
   * @param height 高度
   * @param topRadius 顶面半径
   * @param bottomRadius 底面半径，如果和顶面半径相等，则为圆柱体
   * @param slices 精细度
   */
  pointTruncatedConeBuffer(point: GeoPoint3DA, dirPoint: GeoPoint3DA, height: number, topRadius: number, bottomRadius: number, slices: number): EMMesh;

  /**
   * 获取点的圆锥体缓冲区
   * @param point 点的经纬度
   * @param dirPoint 方向点的经纬度 方向 = dirPoint - point
   * @param height 高度
   * @param radius 半径
   * @param slices 精细度
   */
  pointConeBuffer(point: GeoPoint3DA, dirPoint: GeoPoint3DA, height: number, radius: number, slices: number): EMMesh;

  /**
   * 获取线段的圆柱体缓冲区
   * @param p1 线段起点的经纬度
   * @param p2 线段终点的经纬度
   * @param radius 半径
   * @param slices 精细度
   */
  lineSegCylinderBuffer(p1: GeoPoint3DA, p2: GeoPoint3DA, radius: number, slices: number): EMMesh;

  /**
   * 获取线段的立方体缓冲区
   * @param p1 线段起点的经纬度
   * @param p2 线段终点的经纬度
   * @param width 宽
   * @param height 高
   */
  lineSegCubeBuffer(p1: GeoPoint3DA, p2: GeoPoint3DA, width: number, height: number): EMMesh;

  /**
   * 获取线的圆柱缓冲区
   * @param points 线坐标
   * @param radius 半径
   * @param slices 精细度
   */
  lineStringCylinderBuffer(points: GeoPoint3DA[], radius: number, slices: number): EMMesh;

  /**
   * 生成多面体
   * @param bottomLineString 底面边线 
   * @param topLineString 顶面边线，顺序需要和底面边线一致
   */
  extrudeMesh(bottomLineString: GeoPoint3DA[], topLineString: GeoPoint3DA): EMMesh;
}

export type MainModule = WasmModule & typeof RuntimeExports & EmbindModule;
