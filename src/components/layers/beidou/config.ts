/*
 * @FilePath: config.ts
 * @Author: wanglx
 * @Date: 2025-03-10 11:54:07
 * @LastEditors: wanglx
 * @LastEditTime: 2025-03-29 16:27:07
 * @Description:
 */
/*
 * @Author: your name
 * @Date: 2025-03-05 15:34:03
 * @LastEditTime: 2025-03-05 15:39:26
 * @LastEditors: quke
 * @Description: In User Settings Edit
 * @FilePath: config.ts
 */

// 网格类型
export type TGridType = "line" | "polygon";
// [经度、纬度、高度]
export type TStep = [number, number, number][];
// 第一级网格在经度方向上的大小（单位：度）（GB/T 39409-2020规范）
export const cellLon = 6.0;
// 第一级网格在纬度方向上的大小（单位：度）（GB/T 39409-2020规范）
export const cellLat = 4.0;
// 第一级网格在高度方向上的经度大小（单位：度）（GB/T 39409-2020规范）
export const cellH = 4.0;
// 赤道上1°经度对应的实际距离（单位：米）
export const perHeight = 111.32 * 1000;
// 每一等级的等分份数（GB/T 39409-2020规范）
export const splitArr: TStep = [
  [1, 1, 1], //第一级网格
  [12, 8, 8], //第二级网格
  [2, 3, 2], //第三级网格
  [15, 10, 15],
  [15, 15, 15],
  [2, 2, 2],
  [8, 8, 8],
  [8, 8, 8],
  [8, 8, 8],
  [8, 8, 8],
];
// 网格id和经纬范围和高度
export interface GridCell {
  id: string;
  bounds: number[];
}
// 显示，both-两者都显示 original-原始网格 intersect-碰撞网格 plane- 矩形面
export type ViewType = "both" | "original" | "intersect" | "plane";
// 北斗网格配置
export interface BeidouOptions {
  type?: ViewType;
  gridCells?: GridCell[];
  // 网格颜色
  color?: number[];
  // 碰撞网格颜色
  cellColor?: number[];
}

// Cohen-Sutherland算法的区域编码
const INSIDE = 0; // 0000
const LEFT = 1; // 0001
const RIGHT = 2; // 0010
const BOTTOM = 4; // 0100
const TOP = 8; // 1000

// Cohen-Sutherland算法检查线段是否与网格相交
export const isLineIntersectCell = (
  start: number[],
  end: number[],
  cell: GridCell
) => {
  let x1 = start[0],
    y1 = start[1];
  let x2 = end[0],
    y2 = end[1];

  // 计算端点的区域编码
  let code1 = computeCode(x1, y1, cell);
  let code2 = computeCode(x2, y2, cell);
  let accept = false;

  while (true) {
    // 两个端点都在矩形内部
    if (!(code1 | code2)) {
      accept = true;
      break;
    }
    // 线段完全在矩形外部
    else if (code1 & code2) {
      break;
    }
    // 线段可能与矩形相交，需要裁剪
    else {
      // 选择矩形外的一个点
      let code = code1 ? code1 : code2;
      let x, y;

      // 计算与边界的交点
      if (code & TOP) {
        x = x1 + ((x2 - x1) * (cell.bounds[3] - y1)) / (y2 - y1);
        y = cell.bounds[3];
      } else if (code & BOTTOM) {
        x = x1 + ((x2 - x1) * (cell.bounds[1] - y1)) / (y2 - y1);
        y = cell.bounds[1];
      } else if (code & RIGHT) {
        y = y1 + ((y2 - y1) * (cell.bounds[2] - x1)) / (x2 - x1);
        x = cell.bounds[2];
      } else if (code & LEFT) {
        y = y1 + ((y2 - y1) * (cell.bounds[0] - x1)) / (x2 - x1);
        x = cell.bounds[0];
      }

      // 更新端点和编码
      if (code === code1) {
        x1 = x;
        y1 = y;
        code1 = computeCode(x1, y1, cell);
      } else {
        x2 = x;
        y2 = y;
        code2 = computeCode(x2, y2, cell);
      }
    }
  }

  return accept;
};

// 计算点的区域编码
export const computeCode = (x: number, y: number, cell: GridCell) => {
  let code = INSIDE;

  if (x < cell.bounds[0]) code |= LEFT;
  else if (x > cell.bounds[2]) code |= RIGHT;
  if (y < cell.bounds[1]) code |= BOTTOM;
  else if (y > cell.bounds[3]) code |= TOP;

  return code;
};

// 射线-立方体相交检测
export const isLineIntersectCube = (
  start: number[],
  end: number[],
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
  }
): boolean => {
  // 计算射线方向和原点
  const dirX = end[0] - start[0];
  const dirY = end[1] - start[1];
  const dirZ = end[2] - start[2];

  // 计算射线的倒数，避免除法运算
  const invDirX = dirX === 0 ? Number.MAX_VALUE : 1.0 / dirX;
  const invDirY = dirY === 0 ? Number.MAX_VALUE : 1.0 / dirY;
  const invDirZ = dirZ === 0 ? Number.MAX_VALUE : 1.0 / dirZ;

  // 计算与每个轴对齐平面的相交参数
  let t1 = (bounds.minX - start[0]) * invDirX;
  let t2 = (bounds.maxX - start[0]) * invDirX;
  let t3 = (bounds.minY - start[1]) * invDirY;
  let t4 = (bounds.maxY - start[1]) * invDirY;
  let t5 = (bounds.minZ - start[2]) * invDirZ;
  let t6 = (bounds.maxZ - start[2]) * invDirZ;

  // 确保 t1 <= t2
  if (invDirX < 0) [t1, t2] = [t2, t1];
  if (invDirY < 0) [t3, t4] = [t4, t3];
  if (invDirZ < 0) [t5, t6] = [t6, t5];

  // 找到进入时间和离开时间
  const tmin = Math.max(Math.max(t1, t3), t5);
  const tmax = Math.min(Math.min(t2, t4), t6);

  // 检查线段是否与立方体相交
  // 1. tmax >= tmin（射线穿过立方体）
  // 2. tmax >= 0（立方体在射线正方向）
  // 3. tmin <= 1（相交点在线段范围内）
  return tmax >= tmin && tmax >= 0 && tmin <= 1;

  // const [x1, y1, z1] = start.length === 3 ? start : [...start, 0];
  // const [x2, y2, z2] = end.length === 3 ? end : [...end, 0];

  // // 计算方向向量
  // const dirX = x2 - x1;
  // const dirY = y2 - y1;
  // const dirZ = z2 - z1;

  // // 计算与每个轴平行平面的相交参数
  // const txMin = dirX === 0 ? -Infinity : (bounds.minX - x1) / dirX;
  // const txMax = dirX === 0 ? Infinity : (bounds.maxX - x1) / dirX;
  // const tyMin = dirY === 0 ? -Infinity : (bounds.minY - y1) / dirY;
  // const tyMax = dirY === 0 ? Infinity : (bounds.maxY - y1) / dirY;
  // const tzMin = dirZ === 0 ? -Infinity : (bounds.minZ - z1) / dirZ;
  // const tzMax = dirZ === 0 ? Infinity : (bounds.maxZ - z1) / dirZ;

  // // 确保 tMin <= tMax
  // const [tMinX, tMaxX] = dirX >= 0 ? [txMin, txMax] : [txMax, txMin];
  // const [tMinY, tMaxY] = dirY >= 0 ? [tyMin, tyMax] : [tyMax, tyMin];
  // const [tMinZ, tMaxZ] = dirZ >= 0 ? [tzMin, tzMax] : [tzMax, tzMin];

  // // 计算进入时间和离开时间
  // const tEnter = Math.max(tMinX, tMinY, tMinZ);
  // const tExit = Math.min(tMaxX, tMaxY, tMaxZ);

  // // 判断是否相交：
  // // 1. 离开时间大于等于进入时间
  // // 2. 离开时间大于等于0（立方体在射线正方向）
  // // 3. 进入时间小于等于1（相交点在线段范围内）
  // return tExit >= tEnter && tExit >= 0 && tEnter <= 1;
};
