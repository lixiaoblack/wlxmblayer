import { Feature, GeoJsonProperties, Geometry } from "geojson";
import { colorType, IGridOptions, ILegend } from "../config";
import { dataType, IDataType, ISourceData } from "../interface";
import { div, minus } from "./math";
import mapboxgl from "mapbox-gl";
import * as turf from "@turf/turf";
/*
 * @Autor: lq
 * @Date: 2022-03-10 15:50:02
 * @LastEditTime: 2025-04-29 09:44:11
 * @Description:
 */

interface RequestParameters {
  url: string;
  headers?: { [name: string]: any };
  method?: "GET" | "POST" | "PUT";
  body?: string;
  type?: "string" | "json" | "arrayBuffer";
  credentials?: "same-origin" | "include";
  collectResourceTiming?: boolean;
}

/**
 * 求和
 *
 * @export
 * @param {number[]} kernel
 * @returns
 */
export function computeKernelWeight(kernel: number[]) {
  var weight = kernel.reduce(function (prev, curr) {
    return prev + curr;
  });
  return weight <= 0 ? 1 : weight;
}

/**
 * 获取随机数
 *
 * @export
 * @param {number} minNum
 * @param {number} maxNum
 * @returns
 */
export function randomNum(minNum: number, maxNum: number) {
  switch (arguments.length) {
    case 1:
      return parseInt(Math.random() * minNum + 1 + "", 10);
    case 2:
      return parseInt(Math.random() * (maxNum - minNum + 1) + minNum + "", 10);
    default:
      return 0;
  }
}

/**
 * 二维数据转为一维数组
 *
 * @export
 * @param {IDataType} arr
 * @returns
 */
export function flatArr(arr: IDataType) {
  if (arr[0] instanceof Array) {
    let flatArr: dataType[] = [];
    for (let item of arr) {
      for (let subItem of item as dataType[]) {
        flatArr.push(subItem);
      }
    }
    return flatArr;
  } else {
    return arr as dataType[];
  }
}

/**
 *
 * 多高度层数据时，一维数组转为二维数据
 * @export
 * @param {dataType[]} data
 * @param {number} width
 * @param {number} height
 * @param {number} level
 * @returns
 */
export function splitArr(data: dataType[], width: number, height: number, level: number = 1) {
  const res = [];
  for (let i = 0; i < level; i++) {
    let tem = [];
    for (let j = 0, len = height * width; j < len; j++) {
      tem.push(data[j + i * len]);
    }
    res.push(tem);
  }
  return res;
}

/**
 *
 * 一维数组转为二维数据
 * @export
 * @param {dataType[]} data
 * @param {number} width
 * @param {number} height
 * @param {number} level
 * @returns
 */
export function splitArray(data: dataType[], width: number, height: number) {
  const res = [];
  for (let i = 0; i < height; i++) {
    let tem = data.slice(i * width, (i + 1) * width);
    res.push(tem);
  }
  return res;
}

/**
 *
 * 归一化
 * @export
 * @param {number} val
 * @param {number} min
 * @param {number} differ
 * @returns
 */
export function normalize(val: number, min: number, differ: number) {
  return div(minus(val, min), differ);
}

/**
 *
 * 返回最大值和最小值
 * @export
 * @param {dataType[]} arr
 * @param {dataType[]} [invalidVal]
 * @returns
 */
export function calArrMaxMin(arr: number[], invalidVal?: number[]) {
  let result = [];
  for (let i = 0, len = arr.length; i < len; i++) {
    if (invalidVal && invalidVal.indexOf(arr[i]) > -1) continue;
    result.push(Number(arr[i]));
  }
  result.sort((a, b) => (a - b > 0 ? -1 : 1));
  return [result[0], result[result.length - 1]];
}

/**
 *
 * 通过多个高度层数据计算组合反射率数据,返回一维数组
 * @export
 * @param {ISourceData} data
 * @returns
 */
export const calCRData = (data: ISourceData) => {
  let result = Array(data[0].length).fill(0);
  for (let i = 0; i < data.length; i++) {
    for (let j = 0; j < data[i].length; j++) {
      if (data[i][j] > result[j]) {
        result[j] = data[i][j];
      }
    }
  }
  return result;
};

/**
 *
 * UV转风速风向
 * @param {number} u
 * @param {number} v
 * @returns
 * @memberof UtilsClass
 */
export const getSDFromUV = (u: number, v: number) => {
  let ws = Math.sqrt(u * u + v * v);
  let wd = 270 - (Math.atan2(v, u) * 180.0) / Math.PI;
  wd = wd % 360;
  return { ws, wd };
};

interface IFormatWindData extends IGridOptions {
  data: number[];
}
// 风场数据转为风色斑数据
export const formatWind2GridData = (data: { data: number[]; header: any }[]) => {
  const uData = data[0].data;
  const vData = data[1].data;
  const header = data[0].header;
  let result: IFormatWindData = {
    data: [],
    startLon: header.lo1,
    endLon: header.lo2,
    lonStep: header.dx,
    lonCount: header.nx,
    startLat: header.la2,
    endLat: header.la1,
    latStep: header.dy,
    latCount: header.ny,
  };
  for (let i = 0, len = uData.length; i < len; i++) {
    let ws = Math.sqrt(uData[i] * uData[i] + vData[i] * vData[i]);
    result.data.push(ws);
  }
  return result;
};

//16进制转rgb
export const color2rgbArray = (color16: string, isRgb = false) => {
  let reg = /^#([0-9a-fA-f]{3}|[0-9a-fA-f]{6})$/;

  let color = color16.toLowerCase();
  if (reg.test(color)) {
    if (color.length === 4) {
      let colorNew = "#";
      for (let i = 1; i < 4; i += 1) {
        colorNew += color.slice(i, i + 1).concat(color.slice(i, i + 1));
      }
      color = colorNew;
    }

    let colorChange = [];
    for (let i = 1; i < 7; i += 2) {
      colorChange.push(parseInt("0x" + color.slice(i, i + 2)));
    }
    if (isRgb) {
      return "RGB(" + colorChange.join(",") + ")";
    } else {
      return colorChange;
    }
  } else {
    return color;
  }
};

// 计算小数位置
export function countDecimalPlaces(val: number) {
  var str = val.toString();
  var pointIndex = str.indexOf(".");
  if (pointIndex < 0) {
    return 0;
  } else {
    return str.length - pointIndex - 1;
  }
}

/**
 *
 * 计算指定经纬度在网格中的索引
 * @param {number} current
 * @param {number} start
 * @param {number} step
 * @param {number} length
 * @returns
 * @memberof GridValueLayer
 */
export function calIndexByLonlat(current: number, start: number, step: number, length: number) {
  const index = Math.floor((current - start) / step);
  if (index < 0) {
    return 0;
  } else if (index > length) {
    return length - 1;
  } else {
    return index;
  }
}
//  /**
//    *
//    * 根据经纬度得到值
//    * @param {number} current
//    * @param {number} start
//    * @param {number} step
//    * @param {number} length
//    * @returns
//    * @memberof GridValueLayer
//    */
// export function getDataByLonlat(data: number[], lon: number, lat: number, options: {
//   startLon: number,
//   lonStep: number,
//   lonCount: number,
//   startLat: number,
//   latStep: number,
//   latCount: number,
//   endLon: number,
//   endLat: number,
// }) {
//   const { latStep, startLat, startLon, endLon, endLat, lonCount, latCount, lonStep } = options;
//   if (lon < startLon || lon > endLon || lat < startLat || lat  > endLat) return;
//   const lonIndex = calIndexByLonlat(lon, startLon, lonStep, lonCount);
//   const latIndex = calIndexByLonlat(lat, startLat, latStep, latCount);
//   let val = data[latIndex * lonCount + lonIndex];
//   return val;
// }
export function getDataByLonlat(
  data: number[],
  lon: number,
  lat: number,
  options: {
    startLon: number;
    lonStep: number;
    lonCount: number;
    startLat: number;
    latStep: number;
    latCount: number;
    endLon: number;
    endLat: number;
  }
): number | undefined {
  const { startLon, lonStep, lonCount, endLon, startLat, latStep, latCount, endLat } = options;

  // 处理浮点精度误差
  const EPSILON = 1e-9;

  // 动态计算经度实际范围
  const minLon = Math.min(startLon, endLon);
  const maxLon = Math.max(startLon, endLon);
  if (lon < minLon - EPSILON || lon > maxLon + EPSILON) {
    return undefined;
  }

  // 动态计算纬度实际范围
  const minLat = Math.min(startLat, endLat);
  const maxLat = Math.max(startLat, endLat);
  if (lat < minLat - EPSILON || lat > maxLat + EPSILON) {
    return undefined;
  }

  // 计算经度索引（兼容正/负步长）
  let lonIndex: number;
  if (lonStep === 0) {
    return undefined; // 防止除以零
  } else if (lonStep > 0) {
    lonIndex = Math.floor((lon - startLon) / lonStep);
  } else {
    lonIndex = Math.floor((startLon - lon) / -lonStep);
  }

  // 计算纬度索引（兼容正/负步长）
  let latIndex: number;
  if (latStep === 0) {
    return undefined;
  } else if (latStep > 0) {
    latIndex = Math.floor((lat - startLat) / latStep);
  } else {
    latIndex = Math.floor((startLat - lat) / -latStep);
  }

  // 检查索引是否越界
  if (lonIndex < 0 || lonIndex >= lonCount || latIndex < 0 || latIndex >= latCount) {
    return undefined;
  }

  // 计算一维数组索引（行优先存储）
  const index = latIndex * lonCount + lonIndex;
  return data[index];
}

/**
 *
 * 数据处理成GeoJSON
 */
export const getGeojsonData = (
  data: { [name: string]: any }[],
  options = {
    lonField: "lon",
    latField: "lat",
  }
) => {
  const list: any[] = [];
  let lon = options["lonField"];
  let lat = options["latField"];
  if (!data) return;
  data.forEach((item) => {
    list.push({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [Number(item[lon]), Number(item[lat])],
      },
      properties: {
        ...item,
      },
    });
  });
  return {
    type: "FeatureCollection",
    features: list,
  };
};

/**
 * @Date: 2023-08-02 19:47:21
 * @Description: 加载图片
 * @param {string} url
 * @return {*}
 */
export function loadImage(url: string) {
  return new Promise((resolve: (img: ImageBitmap | HTMLElement | null) => void) => {
    fetch(url).then((res) => {
      res.blob().then((blob) => {
        createImageBitmap(blob).then((imgBitmap) => {
          resolve(imgBitmap);
        });
      });
    });
  });
}

/**
 * @Date: 2023-08-04 18:20:46
 * @Description: 从灰度图获取原始数据，并抽稀
 * @param {string} urlArr 灰度图的url地址
 * @param {number[]} replace 替换无效值
 * @param {number[]} xOffset 经度方向数据抽稀间隔
 * @param {number[]} yOffset 纬度方向数据抽稀间隔
 * @param {number[]} isReverse 是否上下反转
 * @return {*} 返回抽稀后的数据及经纬度方向的栅格数
 */
export async function getDataByImages(
  urlArr: string[],
  replace?: Map<number, number>,
  xOffset = 1,
  yOffset = 1,
  scale = 1,
  isReverse = false
) {
  let data: any = [];
  let lonCount = 0;
  let latCount = 0;
  let minValue = 0;
  let maxValue = 0;
  for (let i = 0, len = urlArr.length; i < len; i++) {
    let tem: any = [];
    await loadImage(urlArr[i])
      .then((imgBitmap) => {
        let canvas = document.createElement("canvas");
        let ctx = canvas.getContext("2d");
        const { width, height } = imgBitmap as ImageBitmap;
        canvas.width = width;
        canvas.height = height;
        ctx?.clearRect(0, 0, width, height);
        ctx?.drawImage(imgBitmap as ImageBitmap, 0, 0);
        let imageData = ctx?.getImageData(0, 0, width, height)!;

        for (let y = 0; y < height; y += yOffset) {
          let subTem: number[] = [];
          if (i === 0) {
            latCount++;
          }
          for (let x = 0; x < width; x += xOffset) {
            if (y === 0 && i === 0) {
              lonCount++;
            }
            const index = (y * width + x) * 4;
            let val =
              (imageData.data[index] ? 1 : -1) *
              (imageData.data[index + 1] * 10 + imageData.data[index + 2] / 10) *
              scale;
            if (replace && replace.has(val)) {
              val = replace.get(val)!;
            }
            if (minValue > val) {
              minValue = val;
            }
            if (maxValue < val) {
              maxValue = val;
            }
            subTem.push(val);
          }
          if (isReverse) {
            tem.unshift(...subTem);
          } else {
            tem.push(...subTem);
          }
        }
        data.push(tem);
      })
      .catch((url) => {
        console.warn(url + " 图片加载失败!");
      });
  }
  return {
    data,
    lonCount,
    latCount,
    minValue,
    maxValue,
  };
}
/**
 *
 * 根据图例数组，计算当前值的在图例中的取值
 * 参数style = data 时，返回图例中的取值 默认为data
 * 参数style = rgba 时，返回颜色的rgba格式
 * @param {number} value
 * @param {ILegend[]} legend
 * @returns {[number, number, number, number?]}
 * @memberof UtilsClass
 */
export function calculateLegend(value: number, legend: ILegend[], style?: colorType): any;
export function calculateLegend(value: string, legend: ILegend[], style?: colorType): any;
export function calculateLegend(value: any, legend: ILegend[], style?: colorType): any {
  if (legend.length < 1) return [0, 0, 0, 1];
  let result = legend[0].color;
  let index = 0;
  legend.some((item: any, i) => {
    index = i;
    result = item.color;
    if (typeof value === "number" && item.value >= value) return true;
    if (typeof value === "string" && item.value === value) return true;
    return false;
  });
  if (style === "rgba") {
    return `rgba(${result[0]}, ${result[1]}, ${result[2]}, ${result[3] ? result[3] : 1})`;
  } else if (style === "all") {
    return legend[index];
  } else {
    return result;
  }
}

//判断数组内容是否相同
export const arraysEqual = (arr1: any[], arr2: any[]) => {
  if (arr1.length !== arr2.length) return false;

  for (let i = 0; i < arr1.length; i++) {
    if (Array.isArray(arr1[i]) && Array.isArray(arr2[i])) {
      if (!arraysEqual(arr1[i], arr2[i])) return false;
    } else if (typeof arr1[i] === "object" && typeof arr2[i] === "object") {
      if (JSON.stringify(arr1[i]) !== JSON.stringify(arr2[i])) return false;
    } else if (arr1[i] !== arr2[i]) {
      return false;
    }
  }
  return true;
};

/**
 * 生成网格的函数
 * @param {number} bottomLeftLon - 左下角经度
 * @param {number} bottomLeftLat - 左下角纬度
 * @param {number} bottomLeftHeight - 左下角高度
 * @param {number} topRightLon - 右上角经度
 * @param {number} topRightLat - 右上角纬度
 * @param {number} topRightHeight - 右上角高度
 * @param {number} lonStep - 经度方向的步长
 * @param {number} latStep - 纬度方向的步长
 * @param {number} heightStep - 高度方向的步长
 * @returns   - 三维数组，每个元素包含小网格的左下角和右上角经纬度及高度
 * @throws {Error} 如果输入参数不合法
 */
export function generateGrids(
  pos: [number, number, number][],
  step: {
    lonStep: number;
    latStep: number;
    heightStep: number;
  }
) {
  const [minLon, minLat, minHeight] = pos[0];
  const [maxLon, maxLat, maxHeight] = pos[1];
  const { lonStep, latStep, heightStep } = step;

  if (
    lonStep <= 0 ||
    latStep <= 0 ||
    heightStep <= 0 ||
    minLon >= maxLon ||
    minLat >= maxLat ||
    minHeight >= maxHeight
  ) {
    throw new Error("Invalid input parameters");
  }

  const grids: number[][][] = [];

  // 计算每个维度的分割点
  const getSplitPoints = (min: number, max: number, step: number) => {
    const points = [];
    let current = min;
    while (current < max) {
      points.push(current);
      current = Number((current + step).toFixed(10)); // 控制浮点精度
    }
    points.push(max); // 确保包含终点
    return points;
  };

  const lonPoints = getSplitPoints(minLon, maxLon, lonStep);
  const latPoints = getSplitPoints(minLat, maxLat, latStep);
  const heightPoints = getSplitPoints(minHeight, maxHeight, heightStep);

  // 生成网格
  for (let i = 0; i < lonPoints.length - 1; i++) {
    for (let j = 0; j < latPoints.length - 1; j++) {
      for (let k = 0; k < heightPoints.length - 1; k++) {
        grids.push([
          [lonPoints[i], latPoints[j], heightPoints[k]],
          [lonPoints[i + 1], latPoints[j + 1], heightPoints[k + 1]],
        ]);
      }
    }
  }

  return grids;
}

/**
 *  给定左下角和右上角的范围，以及高度层数和总的网格数量，生成子网格
 *
 * @param pos - 包含两个三维坐标的数组，分别表示左下角和右上角的位置
 *             [ [lon1, lat1, h1], [lon2, lat2, h2] ]
 * @param step - 包含划分参数的对象
 *              { nLon?: number, nLat?: number, nHeight: number }
 * @returns 生成的子网格数组，每个子网格由两个三维坐标表示 [ [lon1, lat1, h1], [lon2, lat2, h2] ]
 */

export function generateSubGrids(
  pos: [number, number, number][],
  step: {
    nHeight: number;
    totalSubgrids: number;
  }
) {
  // 输入验证
  if (pos.length !== 2) {
    throw new Error("pos 数组必须包含两个三维坐标");
  }

  const [lon1, lat1, h1] = pos[0];
  const [lon2, lat2, h2] = pos[1];

  if (lon2 <= lon1 || lat2 <= lat1 || h2 <= h1) {
    throw new Error("右上角坐标必须大于左下角坐标");
  }

  let { nHeight, totalSubgrids } = step;

  if (nHeight <= 0 || totalSubgrids <= 0) {
    throw new Error("nHeight 和 totalSubgrids 必须为正整数");
  }

  // 确保高度层数不超过总子网格数
  nHeight = Math.min(nHeight, totalSubgrids);

  // 计算每层理想的子网格数量
  let subgridsPerLayer = Math.round(totalSubgrids / nHeight);
  subgridsPerLayer = Math.max(1, subgridsPerLayer); // 至少每层1个子网格

  // 寻找最佳的二维划分方式
  const findBestDivision = (target: number) => {
    let bestN = target;
    let bestDiff = Infinity;

    // 尝试在目标值附近寻找最佳划分
    for (let n = Math.max(1, target - 5); n <= target + 5; n++) {
      for (let lonDiv = 1; lonDiv <= n; lonDiv++) {
        if (n % lonDiv === 0) {
          const latDiv = n / lonDiv;
          const diff = Math.abs(n - target);

          if (diff < bestDiff || (diff === bestDiff && n > target)) {
            bestDiff = diff;
            bestN = n;
          }
        }
      }
    }

    // 如果没有找到完美划分，使用近似值
    if (bestDiff > 0) {
      let lonDiv = Math.ceil(Math.sqrt(target));
      let latDiv = Math.ceil(target / lonDiv);
      bestN = lonDiv * latDiv;
    }

    return bestN;
  };

  // 调整每层子网格数，使其能完美二维划分
  subgridsPerLayer = findBestDivision(subgridsPerLayer);

  // 计算实际总子网格数
  const adjustedTotalSubgrids = subgridsPerLayer * nHeight;

  // 计算二维划分方式
  let nLon = Math.ceil(Math.sqrt(subgridsPerLayer));
  let nLat = Math.ceil(subgridsPerLayer / nLon);

  // 调整确保nLon × nLat = subgridsPerLayer
  while (nLon * nLat > subgridsPerLayer) {
    nLon--;
    nLat = Math.ceil(subgridsPerLayer / nLon);
  }

  // 计算步长
  const heightStep = (h2 - h1) / nHeight;
  const lonStep = (lon2 - lon1) / nLon;
  const latStep = (lat2 - lat1) / nLat;

  const subgrids: [number, number, number][][] = [];

  // 生成子网格
  for (let h = 0; h < nHeight; h++) {
    const currentH1 = h1 + h * heightStep;
    const currentH2 = h1 + (h + 1) * heightStep;

    for (let i = 0; i < nLon; i++) {
      for (let j = 0; j < nLat; j++) {
        const subLon1 = lon1 + i * lonStep;
        const subLat1 = lat1 + j * latStep;
        const subLon2 = lon1 + (i + 1) * lonStep;
        const subLat2 = lat1 + (j + 1) * latStep;

        subgrids.push([
          [parseFloat(subLon1.toFixed(4)), parseFloat(subLat1.toFixed(4)), parseFloat(currentH1.toFixed(4))],
          [parseFloat(subLon2.toFixed(4)), parseFloat(subLat2.toFixed(4)), parseFloat(currentH2.toFixed(4))],
        ]);
      }
    }
  }

  // 排序逻辑
  subgrids.sort((a, b) => {
    const [aLon1, aLat1, aH1] = a[0];
    const [bLon1, bLat1, bH1] = b[0];

    if (aH1 !== bH1) return aH1 - bH1;
    if (aLat1 !== bLat1) return bLat1 - aLat1;
    return aLon1 - bLon1;
  });

  return {
    subgrids, // 返回不超过请求数量的子网格
    adjustedTotalSubgrids, // 实际生成的子网格总数
    count: [nLon, nLat, nHeight], // 每层的划分数量
  };
}

//判断是否相交
export function intersectLatLngBounds(range1: number[][], range2: number[][]) {
  const southWest1 = range1[0];
  const northEast1 = range1[1];

  const southWest2 = range2[0];
  const northEast2 = range2[1];

  // 计算交集的西南角和东北角
  const intersectSouthWest = [Math.max(southWest1[0], southWest2[0]), Math.max(southWest1[1], southWest2[1])];

  const intersectNorthEast = [Math.min(northEast1[0], northEast2[0]), Math.min(northEast1[1], northEast2[1])];

  // 如果交集有效（西南角的经纬度小于东北角），返回新的 LatLngBounds
  if (intersectSouthWest[0] <= intersectNorthEast[0] && intersectSouthWest[1] <= intersectNorthEast[1]) {
    return [intersectSouthWest, intersectNorthEast];
  }

  // 如果没有交集，返回 null
  return null;
}

/**
 * 细分路径函数
 * @param {Array} path - 原始路径数组，每个元素是 [x, y, z] 或 {x, y, z}
 * @param {number} segments - 每两个点之间要插入的中间点数量
 * @returns {Array} - 细分后的新路径数组
 */
export function refinePath(path: number[][], segments = 5) {
  if (!Array.isArray(path) || path.length < 2) return path;

  const newPath = [];

  for (let i = 0; i < path.length - 1; i++) {
    const start = path[i];
    const end = path[i + 1];

    // 将当前起点加入新路径
    newPath.push(start);

    // 在两个点之间插入细分点
    for (let j = 1; j <= segments; j++) {
      const ratio = j / (segments + 1);

      // 线性插值计算中间点
      const x = start[0] + (end[0] - start[0]) * ratio;
      const y = start[1] + (end[1] - start[1]) * ratio;
      const z = start[2] + (end[2] - start[2]) * ratio;

      newPath.push([x, y, z]);
    }
  }

  // 添加最后一个点
  newPath.push(path[path.length - 1]);

  return newPath;
}

/**
 * 以目标位置向周边扩若干格子
 * 根据目标位置和范围配置，计算出立方体网格的范围
 * 该函数主要用于根据一个目标位置和预定义的范围规则，计算出一个包含多个小立方体网格的列表，
 * 这些网格覆盖了目标位置周围一定范围和高度内的区域
 *
 * @param target 目标位置的经纬度和高度数组，格式为 [经度, 纬度, 高度]
 * @param range 定义网格范围的对象，包含经纬度范围、高度层、纬度和经度的步长、以及纬度和经度的网格数量
 * @param extend 可选参数，定义在每个维度上扩展网格的数量，默认为 [1, 1, 1]
 * @returns 返回一个包含所有扩展网格的数组，每个网格由左下角和右上角坐标表示
 */
export function getCubeGridRange(
  target: number[],
  range: {
    startLon: number;
    endLon: number;
    startLat: number;
    endLat: number;
    levels: number[];
    latStep: number;
    lonStep: number;
    latCount: number;
    lonCount: number;
  },
  extend: [number, number, number] = [1, 1, 1]
) {
  const { startLon, endLon, startLat, endLat, levels, latStep, lonStep, latCount, lonCount } = range;

  const lon = target[0];
  const lat = target[1];
  const alt = target[2];

  const lonCountExtend = extend[0];
  const latCountExtend = extend[1];
  const altExtend = extend[2];

  // 找到目标纬度所在的网格索引
  let latIndex = Math.floor((lat - startLat) / latStep);
  // 找到目标经度所在的网格索引
  let lngIndex = Math.floor((lon - startLon) / lonStep);

  // 找到目标高度所在的网格索引
  let heightIndex = levels.findIndex((h, i) => alt >= h && (i === levels.length - 1 || alt < levels[i + 1]));

  // 如果超出范围，取边界值
  if (latIndex < 0) latIndex = 0;
  if (lngIndex < 0) lngIndex = 0;
  if (heightIndex < 0) heightIndex = 0;

  // 计算扩展后的网格索引范围
  const extendedBottomLeftLatIndex = Math.max(latIndex - latCountExtend, 0);
  const extendedBottomLeftLngIndex = Math.max(lngIndex - lonCountExtend, 0);
  const extendedTopRightLatIndex = Math.min(latIndex + latCountExtend, latCount - 1);
  const extendedTopRightLngIndex = Math.min(lngIndex + lonCountExtend, lonCount - 1);

  const extendedBottomHeightIndex = Math.max(heightIndex - altExtend, 0);
  const extendedTopHeightIndex = Math.min(heightIndex + altExtend, levels.length - 1);

  // 收集所有扩展后的网格
  const grids = [];
  for (let levelIdx = extendedBottomHeightIndex; levelIdx <= extendedTopHeightIndex; levelIdx++) {
    for (let latIdx = extendedBottomLeftLatIndex; latIdx <= extendedTopRightLatIndex; latIdx++) {
      for (let lngIdx = extendedBottomLeftLngIndex; lngIdx <= extendedTopRightLngIndex; lngIdx++) {
        // 计算当前小网格的左下角和右上角坐标，并保留四位小数
        const bottomLeftLat = parseFloat((startLat + latIdx * latStep).toFixed(4));
        const bottomLeftLng = parseFloat((startLon + lngIdx * lonStep).toFixed(4));
        const topRightLat = parseFloat((startLat + (latIdx + 1) * latStep).toFixed(4));
        const topRightLng = parseFloat((startLon + (lngIdx + 1) * lonStep).toFixed(4));

        const bottomHeight = parseFloat(levels[levelIdx].toFixed(4));
        const topHeight = parseFloat((levels[levelIdx + 1] || bottomHeight).toFixed(4));

        // 将当前小网格加入结果列表
        grids.push([
          [bottomLeftLng, topRightLat, bottomHeight], // 左下角
          [topRightLng, bottomLeftLat, topHeight], // 右上角
        ]);
      }
    }
  }

  // 对网格进行排序
  grids.sort((a, b) => {
    const aBottomHeight = a[0][2]; // a 的底部高度
    const bBottomHeight = b[0][2]; // b 的底部高度

    // 按高度从低到高排序
    if (aBottomHeight !== bBottomHeight) {
      return aBottomHeight - bBottomHeight;
    }

    // 按纬度从高到低排序（左上角优先）
    const aTopLat = a[1][1]; // a 的顶部纬度
    const bTopLat = b[1][1]; // b 的顶部纬度
    if (aTopLat !== bTopLat) {
      return bTopLat - aTopLat;
    }

    // 按经度从左到右排序（横向排列）
    const aLeftLng = a[0][0]; // a 的左部经度
    const bLeftLng = b[0][0]; // b 的左部经度
    return aLeftLng - bLeftLng;
  });

  return grids;
}

/**
 * 计算折线经过的所有网格单元
 * @param {Object} gridInfo 网格信息对象
 * @param {Array} polyline 折线，包含多个坐标点 [[lon1, lat1, alt1], [lon2, lat2, alt2], ...]
 * @returns {Array} 经过的网格单元数组，每个元素为 [lonIndex, latIndex, levelIndex]
 */
export function getPathGrids(gridInfo: any, polyline: string | any[]) {
  if (polyline.length < 2) {
      return [];
  }

  const passedGrids = new Set(); // 使用Set避免重复
  const stringify = (lonIdx: any, latIdx: any, lvlIdx: any) => `${lonIdx},${latIdx},${lvlIdx}`;


  if (gridInfo.latStep < 0) {
    gridInfo.latStep = -gridInfo.latStep;
    let tem = gridInfo.startLat;
    gridInfo.startLat = gridInfo.endLat;
    gridInfo.endLat = tem
  }

  // 处理每一段线段
  for (let i = 0; i < polyline.length - 1; i++) {
      const startPoint = polyline[i];
      const endPoint = polyline[i + 1];
      
      const segmentGrids = calculateSegmentGrids(gridInfo, startPoint, endPoint);
      
      // 将结果添加到集合中
      segmentGrids.forEach(([lonIdx, latIdx, lvlIdx]) => {
          passedGrids.add(stringify(lonIdx, latIdx, lvlIdx));
      });
  }

  // 转换回数组格式
  return Array.from(passedGrids).map((str: any) => {
      const [lonIdx, latIdx, lvlIdx] = str.split(',').map(Number);
      return [lonIdx, latIdx, lvlIdx];
  });
}

/**
* 计算单个线段经过的网格单元
*/
function calculateSegmentGrids(gridInfo: { startLon: any; lonStep: any; lonCount: any; startLat: any; latStep: any; latCount: any; levels: any; }, startPoint: [any, any, any], endPoint: [any, any, any]) {
  const [startLon, startLat, startAlt] = startPoint;
  const [endLon, endLat, endAlt] = endPoint;
  
  // 获取网格参数
  const {
      startLon: gridStartLon,
      lonStep,
      lonCount,
      startLat: gridStartLat,
      latStep,
      latCount,
      levels
  } = gridInfo;


  
  // 计算网格边界
  const gridEndLon = gridStartLon + (lonCount - 1) * lonStep;
  const gridEndLat = gridStartLat - (latCount - 1) * latStep; // 纬度是递减的
  
  // 确保线段在网格范围内
  if (startLon < gridStartLon || startLon > gridEndLon ||
      endLon < gridStartLon || endLon > gridEndLon ||
      startLat > gridStartLat || startLat < gridEndLat ||
      endLat > gridStartLat || endLat < gridEndLat) {
      console.warn('线段部分或全部在网格范围外');
      return [];
  }
  
  // 找到起点和终点的网格索引
  const startLonIndex = Math.floor((startLon - gridStartLon) / lonStep);
  const startLatIndex = Math.floor((gridStartLat - startLat) / latStep);
  const startAltIndex = findLevelIndex(startAlt, levels);
  
  const endLonIndex = Math.floor((endLon - gridStartLon) / lonStep);
  const endLatIndex = Math.floor((gridStartLat - endLat) / latStep);
  const endAltIndex = findLevelIndex(endAlt, levels);
  
  // 如果起点和终点在同一个网格单元，直接返回
  if (startLonIndex === endLonIndex && startLatIndex === endLatIndex && startAltIndex === endAltIndex) {
      return [[startLonIndex, startLatIndex, startAltIndex]];
  }
  
  // 使用3D Bresenham算法计算经过的网格
  return bresenham3D(
      startLonIndex, startLatIndex, startAltIndex,
      endLonIndex, endLatIndex, endAltIndex
  );
}

/**
* 找到高度值对应的层级索引
*/
function findLevelIndex(alt: number, levels: string | any[]) {
  for (let i = 0; i < levels.length - 1; i++) {
      if (alt >= levels[i] && alt < levels[i + 1]) {
          return i;
      }
  }
  // 如果高度超过最高层级，返回最后一个索引
  return levels.length - 1;
}

/**
* 3D Bresenham算法，计算两点之间的直线经过的所有网格单元
*/
function bresenham3D(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
  const points = [];
  points.push([x0, y0, z0]);
  
  let dx = Math.abs(x1 - x0);
  let dy = Math.abs(y1 - y0);
  let dz = Math.abs(z1 - z0);
  
  let xs = x0 < x1 ? 1 : -1;
  let ys = y0 < y1 ? 1 : -1;
  let zs = z0 < z1 ? 1 : -1;
  
  // 主导轴是x轴
  if (dx >= dy && dx >= dz) {
      let p1 = 2 * dy - dx;
      let p2 = 2 * dz - dx;
      
      while (x0 !== x1) {
          x0 += xs;
          if (p1 >= 0) {
              y0 += ys;
              p1 -= 2 * dx;
          }
          if (p2 >= 0) {
              z0 += zs;
              p2 -= 2 * dx;
          }
          p1 += 2 * dy;
          p2 += 2 * dz;
          points.push([x0, y0, z0]);
      }
  }
  // 主导轴是y轴
  else if (dy >= dx && dy >= dz) {
      let p1 = 2 * dx - dy;
      let p2 = 2 * dz - dy;
      
      while (y0 !== y1) {
          y0 += ys;
          if (p1 >= 0) {
              x0 += xs;
              p1 -= 2 * dy;
          }
          if (p2 >= 0) {
              z0 += zs;
              p2 -= 2 * dy;
          }
          p1 += 2 * dx;
          p2 += 2 * dz;
          points.push([x0, y0, z0]);
      }
  }
  // 主导轴是z轴
  else {
      let p1 = 2 * dy - dz;
      let p2 = 2 * dx - dz;
      
      while (z0 !== z1) {
          z0 += zs;
          if (p1 >= 0) {
              y0 += ys;
              p1 -= 2 * dz;
          }
          if (p2 >= 0) {
              x0 += xs;
              p2 -= 2 * dz;
          }
          p1 += 2 * dy;
          p2 += 2 * dx;
          points.push([x0, y0, z0]);
      }
  }
  
  return points;
}


/**
 * 查找路径中距离给定点最近的点的索引
 * @param path 路径数组，格式为[[lon, lat, alt], ...]
 * @param point 查询点，格式为[lon, lat, alt]
 * @returns 最近点的数组索引，如果路径为空返回-1
 */
export function findClosestPointIndex(path: number[][], point: number[]): number {
  if (path.length === 0) return -1;
  
  const [x, y, z] = point;
  let minDist = Infinity;
  let closestIdx = 0;
  
  for (let i = 0; i < path.length; i++) {
    const [px, py, pz] = path[i];
    const dist = (px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2;
    
    if (dist < minDist) {
      minDist = dist;
      closestIdx = i;
      // 如果找到完全匹配的点，提前返回
      if (minDist === 0) break;
    }
  }
  
  return closestIdx;
}

/**
 * 获取路径在特定时间点的位置（包含高度）
 * @param path 路径点数组，每个点可以是[x,y]或[x,y,z]格式
 * @param totalDuration 总时长（毫秒）
 * @param currentTime 当前查询时间（毫秒）
 * @returns 当前时间点对应的坐标[x,y,z]，如果没有高度值则z=0
 */
export const getPositionAtTime = (path: number[][], totalDuration: number, currentTime: number): number[] => {
    if (!path || path.length === 0) return [0, 0, 0];
    if (currentTime <= 0) return ensure3DCoordinate(path[0]);
    if (currentTime >= totalDuration) return ensure3DCoordinate(path[path.length - 1]);

    // 计算总路径长度和各段信息
    const segments: {
        start: number[];
        end: number[];
        length: number;
        accumulatedLength: number;
    }[] = [];
    
    let totalLength = 0;
    for (let i = 1; i < path.length; i++) {
        const start = ensure3DCoordinate(path[i - 1]);
        const end = ensure3DCoordinate(path[i]);
        const dx = end[0] - start[0];
        const dy = end[1] - start[1];
        const dz = end[2] - start[2];
        const segmentLength = Math.sqrt(dx * dx + dy * dy + dz * dz);
        
        segments.push({
            start,
            end,
            length: segmentLength,
            accumulatedLength: totalLength
        });
        
        totalLength += segmentLength;
    }

    // 计算当前时间对应的路径长度
    const targetLength = (currentTime / totalDuration) * totalLength;
    
    // 找到当前所在的路径段
    const currentSegment = segments.find(seg => 
        seg.accumulatedLength <= targetLength && 
        (seg.accumulatedLength + seg.length) >= targetLength
    ) || segments[0];

    // 计算在该段中的比例
    const segmentRatio = (targetLength - currentSegment.accumulatedLength) / currentSegment.length;
    
    // 三维线性插值计算当前位置
    const [x1, y1, z1] = currentSegment.start;
    const [x2, y2, z2] = currentSegment.end;
    return [
        x1 + (x2 - x1) * segmentRatio,
        y1 + (y2 - y1) * segmentRatio,
        z1 + (z2 - z1) * segmentRatio
    ];
}

/**
 * 确保坐标是三维的[x,y,z]，如果没有z值则设为0
 * @param coord 坐标数组
 * @returns 三维坐标
 */
const ensure3DCoordinate = (coord: number[]): number[] => {
    if (coord.length >= 3) return coord.slice(0, 3);
    if (coord.length === 2) return [...coord, 0];
    return [0, 0, 0]; // 默认值
}


export function generateSubGridsWithData(
  pos: [number, number, number][],
  step: {
    nHeight: number;
    totalSubgrids: number;
  },
  data: number[][],
  gridParams: {
    startLon: number;
    startLat: number;
    endLon: number;
    endLat: number;
    lonStep: number;
    latStep: number;
    lonCount: number;
    latCount: number;
    levels: number[];
  }
) {
  // 输入验证
  if (pos.length !== 2) {
    throw new Error("pos 数组必须包含两个三维坐标");
  }

  const [lon1, lat1, h1] = pos[0];
  const [lon2, lat2, h2] = pos[1];

  if (lon2 <= lon1 || lat2 <= lat1 || h2 <= h1) {
    throw new Error("右上角坐标必须大于左下角坐标");
  }

  let { nHeight, totalSubgrids } = step;

  if (nHeight <= 0 || totalSubgrids <= 0) {
    throw new Error("nHeight 和 totalSubgrids 必须为正整数");
  }

  // 确保高度层数不超过总子网格数
  nHeight = Math.min(nHeight, totalSubgrids);

  // 计算每层理想的子网格数量
  let subgridsPerLayer = Math.round(totalSubgrids / nHeight);
  subgridsPerLayer = Math.max(1, subgridsPerLayer); // 至少每层1个子网格

  // 寻找最佳的二维划分方式
  const findBestDivision = (target: number) => {
    let bestN = target;
    let bestDiff = Infinity;

    for (let n = Math.max(1, target - 5); n <= target + 5; n++) {
      for (let lonDiv = 1; lonDiv <= n; lonDiv++) {
        if (n % lonDiv === 0) {
          const latDiv = n / lonDiv;
          const diff = Math.abs(n - target);

          if (diff < bestDiff || (diff === bestDiff && n > target)) {
            bestDiff = diff;
            bestN = n;
          }
        }
      }
    }

    if (bestDiff > 0) {
      let lonDiv = Math.ceil(Math.sqrt(target));
      let latDiv = Math.ceil(target / lonDiv);
      bestN = lonDiv * latDiv;
    }

    return bestN;
  };

  // 调整每层子网格数，使其能完美二维划分
  subgridsPerLayer = findBestDivision(subgridsPerLayer);

  // 计算实际总子网格数
  const adjustedTotalSubgrids = subgridsPerLayer * nHeight;

  // 计算二维划分方式
  let nLon = Math.ceil(Math.sqrt(subgridsPerLayer));
  let nLat = Math.ceil(subgridsPerLayer / nLon);

  // 调整确保nLon × nLat = subgridsPerLayer
  while (nLon * nLat > subgridsPerLayer) {
    nLon--;
    nLat = Math.ceil(subgridsPerLayer / nLon);
  }

  // 计算步长
  const heightStep = (h2 - h1) / nHeight;
  const lonStep = (lon2 - lon1) / nLon;
  const latStep = (lat2 - lat1) / nLat;

  const subgrids: Array<{
    coords: [number, number, number][];
    value: number;
  }> = [];

  // 生成子网格
  for (let h = 0; h < nHeight; h++) {
    const currentH1 = h1 + h * heightStep;
    const currentH2 = h1 + (h + 1) * heightStep;

    for (let i = 0; i < nLon; i++) {
      for (let j = 0; j < nLat; j++) {
        const subLon1 = lon1 + i * lonStep;
        const subLat1 = lat1 + j * latStep;
        const subLon2 = lon1 + (i + 1) * lonStep;
        const subLat2 = lat1 + (j + 1) * latStep;

        // 计算当前子网格对应的数据值
        const value = calculateGridValue(
          subLon1,
          subLat1,
          currentH1,
          subLon2,
          subLat2,
          currentH2,
          data,
          gridParams
        );

        subgrids.push({
          coords: [
            [parseFloat(subLon1.toFixed(4)), parseFloat(subLat1.toFixed(4)), parseFloat(currentH1.toFixed(4))],
            [parseFloat(subLon2.toFixed(4)), parseFloat(subLat2.toFixed(4)), parseFloat(currentH2.toFixed(4))],
          ],
          value,
        });
      }
    }
  }

  // 排序逻辑
  subgrids.sort((a, b) => {
    const [aLon1, aLat1, aH1] = a.coords[0];
    const [bLon1, bLat1, bH1] = b.coords[0];

    if (aH1 !== bH1) return aH1 - bH1;
    if (aLat1 !== bLat1) return bLat1 - aLat1;
    return aLon1 - bLon1;
  });

  return {
    subgrids, // 返回包含值和坐标的子网格
    adjustedTotalSubgrids, // 实际生成的子网格总数
    count: [nLon, nLat, nHeight], // 每层的划分数量
  };
}

// 计算子网格对应的数据值
function calculateGridValue(
  lon1: number,
  lat1: number,
  h1: number,
  lon2: number,
  lat2: number,
  h2: number,
  data: number[][],
  gridParams: {
    startLon: number;
    startLat: number;
    endLon: number;
    endLat: number;
    lonStep: number;
    latStep: number;
    lonCount: number;
    latCount: number;
    levels: number[];
  }
): number {
  const {
    startLon,
    startLat,
    lonStep: dataLonStep,
    latStep: dataLatStep,
    levels,
  } = gridParams;

  // 找到包含当前子网格的数据点
  const startLonIdx = Math.floor((lon1 - startLon) / dataLonStep);
  const endLonIdx = Math.ceil((lon2 - startLon) / dataLonStep);
  const startLatIdx = Math.floor((lat1 - startLat) / dataLatStep);
  const endLatIdx = Math.ceil((lat2 - startLat) / dataLatStep);

  // 找到高度层
  let hLevel = 0;
  for (let i = 0; i < levels.length; i++) {
    if (h1 <= levels[i] && h2 > levels[i]) {
      hLevel = i;
      break;
    }
  }

  // 计算平均值
  let sum = 0;
  let count = 0;

  for (let i = Math.max(0, startLonIdx); i <= Math.min(endLonIdx, gridParams.lonCount - 1); i++) {
    for (let j = Math.max(0, startLatIdx); j <= Math.min(endLatIdx, gridParams.latCount - 1); j++) {
      if (data[hLevel] && data[hLevel][i * gridParams.latCount + j] !== undefined) {
        sum += data[hLevel][i * gridParams.latCount + j];
        count++;
      }
    }
  }

  return count > 0 ? sum / count : 0;
}


export default {
  generateSubGridsWithData,
  getPositionAtTime,
  findClosestPointIndex,
  getPathGrids,
  getCubeGridRange,
  refinePath,
  intersectLatLngBounds,
  generateSubGrids,
  generateGrids,
  formatWind2GridData,
  getSDFromUV,
  calCRData,
  calArrMaxMin,
  splitArray,
  splitArr,
  randomNum,
  arraysEqual,
  calculateLegend,
  getDataByImages,
  loadImage,
  getGeojsonData,
  countDecimalPlaces,
  color2rgbArray,
  getDataByLonlat,
  calIndexByLonlat,
};
