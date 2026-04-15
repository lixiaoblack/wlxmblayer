/*
 * @Autor: lq
 * @Date: 2020-07-16 09:44:31
 * @LastEditTime: 2025-05-28 14:43:36
 * @Description:
 */

import { AnyPaint, Expression, MapboxOptions, Style } from "mapbox-gl";
import md5 from "md5";

export const salt = "zhangxiaomei";

export const nameList = [
  "这是未授权的项目",
  "江西省突发事件预警信息发布平台",
  "贵州智慧农业大屏系统",
  "近海污染物示踪与生态环境预警决策系统",
  "客观短临预报系统",
  "X气象要素监测预警",
  "农业气象大数据管理平台",
  "污染过程回溯系统",
  "海冰可视化",
  "时空数据检索与服务及大数据查询分析引擎系统",
  "气象情况展示平台",
  "应用集成系统",
  "航空气象要素监测预警系统",
  "气象水文分析",
  "数据查询系统",
  "综合分析系统",
  "典型气象灾害易发区风险预警服务系统",
  "面向多级用户军用一体化海洋环境信息应用平台",
  "气象水文态势融合和业务深化系统",
  "空军航空兵气象水文分析预报基础应用系统",
  "精细化管理与应急气象保障系统",
  "山东省气象服务综合分析应用平台",
  "天津市突发公共事件预警信息发布中心",
  "多源异构超融合支撑平台系统",
  "阿拉伯海航次任务综合分析系统",
  "环境影响分析通用基础算法工具",
  "气象预报系统",
  "黄河流域碳卫星本地化应用系统",
  "低空经济",
  "数智低空安全保障气象服务平台",
  "wtxmy",
  "业务模拟系统",
  "天信低空气象服务平台",
];
export const passKey = (() => {
  return nameList.map((item) => {
    return md5(item + salt);
  });
})();

export interface IGeoJSON {
  type: "fill-extrusion" | "fill" | "line";
  paint?: AnyPaint;
}

export interface ICallback {
  render?: (status: string) => void;
  animation?: (status: string) => void;
}

export interface ITextPos {
  pos: [number, number, number];
  text: string;
  icon?: ImageBitmap;
  wd?: number;
  color?: string;
  ttf?: string;
}

/**
 * color: '#8ecae6', // 天空颜色
 *  'high-color': '#219ebc', // 高度较高的颜色
 *  'space-color': '#023047', // 空间颜色（即星空）
 *  'star-intensity': 0.8, // 星星强度
 *   range: [-0.5, 1], // 深度范围
 *   horizon-blend: 0.1 // 地平线混合度
 */
export interface IFog {
  color?: string | Expression | undefined;
  horizonBlend?: number | Expression | undefined;
  range?: number[] | Expression | undefined;
  highColor?: string | Expression | undefined;
  spaceColor?: string | Expression | undefined;
  starIntensity?: number | Expression | undefined;
}

export const defaultFog = {
  range: [4, 7],
  color: "rgba(0, 0, 0, 1)",
  highColor: "rgba(36, 92, 223, 1)",
  horizonBlend: ["interpolate", ["linear"], ["zoom"], 4, 0.01, 7, 0.01],
  spaceColor: ["interpolate", ["linear"], ["zoom"], 4, "#010b19", 7, "#367ab9"],
  starIntensity: ["interpolate", ["linear"], ["zoom"], 4, 0.35, 7, 0],
};

export type mapType =
  //geovis 影像图层
  | "GeovisImage"
  //geovis 矢量图层
  | "GeovisMap"
  //geovis 地形注记
  | "GeovisImageNote"
  //geovis 地形晕渲
  | "GeovisTerrainShading"
  //geovis 地形
  | "GeovisTerrain"
  //geovis 矢量瓦片影像+标记图层
  | "GeovisVectorTiles"
  //geovis 矢量瓦片图层 - 绿色
  | "GeovisVectorTilesGreen"
  //geovis 矢量瓦片图层 - 蓝色
  | "GeovisVectorTilesBlue"

  //geovis 矢量瓦片标记地图
  | "GeovisVectorTilesNote"
  //geovis 矢量版地形注记
  | "GeovisTerrainNote"
  //geovis 白模图层,默认为矢量瓦片格式加载。当type参数为3dtiles_ter时，使用3dtiles格式有地形加载;当type参数为3dtiles时，使用3dtiles格式无地形加载。
  | "GeovisWhiteModel"

  //天地图电子地图
  | "TianDiTu.Normal.Map"
  //天地图电子地图标注
  | "TianDiTu.Normal.Annotion"
  //天地图等经纬度电子地图
  | "TianDiTu.Normal_Lonlat.Map"
  //天地图等经纬度电子地图
  | "TianDiTu.Normal_Lonlat.Annotion"
  //天地图卫星地图
  | "TianDiTu.Satellite.Map"
  //天地图卫星地图标注
  | "TianDiTu.Satellite.Annotion"
  //天地图地形图
  | "TianDiTu.Terrain.Map"
  //天地图地形图标注
  | "TianDiTu.Terrain.Annotion"
  //智图电子地图深蓝
  | "Geoq.Normal.PurplishBlue"
  //geovis矢量
  | "Geovis.Normal.Map"
  //geovis影像
  | "Geovis.Satellite.Map"
  //海图
  | "SeaMap"
  | "windy";

export interface IOptions extends MapboxOptions {
  accessToken?: any;
  mapType?: mapType[];
  tdtTk?: string;
  geovisTk?: string;
  isDem?: boolean;
  container: string;
  load?: (map: mapboxgl.Map) => void;
  mapLoad?: (map: mapboxgl.Map) => void;
  styleLoad?: (map: mapboxgl.Map) => void;
  isVectorMap?: boolean;
  isShowClickResult?: boolean;
  showMarker?: boolean;
  glyphs?: string;
  customStyle?: Partial<Style>;
  singleStyle?: any;
  geovisTokenInfo?: any;
  mapSource?: { [key: string]: string };
  clipGeoJSON?: string | GeoJSON.FeatureCollection | GeoJSON.Feature;
  clipMaskStyle?: {
    fillColor?: string;
    fillOpacity?: number;
  };
}
export const defaultOptions: IOptions = {
  container: "g-map",
  mapType: ["TianDiTu.Normal.Map", "windy", "TianDiTu.Normal.Annotion"],
  tdtTk: "b281531d9217518d07a7e809a610f7ae",
  center: [108.95957797765735, 34.34527639899417],
  zoom: 6,
  accessToken:
    "pk.eyJ1IjoibDA0MDYwMyIsImEiOiJja3pkeHFuZGcwYnVhMnFucjBieDU0d282In0.pxXFUyyALaSiPNzm3QjEgw",
  // minZoom: 3,
  style: "mapbox://styles/mapbox/streets-v11",
  // style: "mapbox://styles/mapbox/navigation-guidance-day-v2",
  isVectorMap: false,
  projection: {
    name: "mercator",
  },
  isShowClickResult: false,
  showMarker: false,
  mapSource: {},
};

export const mapSource = {
  GeovisImage:
    "https://tiles2.geovisearth.com/base/v1/img/{z}/{x}/{y}?format=webp&token=484ff6ef3f36b52a74ff6bb825885f8edff5bcb6295f1cb639be379d92b219e8",
  GeovisImageNote:
    "https://tiles2.geovisearth.com/base/v1/cia/{z}/{x}/{y}?format=png&tmsIds=w&token=484ff6ef3f36b52a74ff6bb825885f8edff5bcb6295f1cb639be379d92b219e8",
  GeovisMap:
    "https://tiles1.geovisearth.com/base/v1/vec/{z}/{x}/{y}?format=png&tmsIds=w&token=484ff6ef3f36b52a74ff6bb825885f8edff5bcb6295f1cb639be379d92b219e8",
  GeovisTerrainShading:
    "https://tiles2.geovisearth.com/base/v1/ter/{z}/{x}/{y}?format=webp&tmsIds=w&token=484ff6ef3f36b52a74ff6bb825885f8edff5bcb6295f1cb639be379d92b219e8",

  GeovisVectorTiles:
    "https://tiles1.geovisearth.com/base/v1/vector/{z}/{x}/{y}?format=pbf&isEncrypted=true&token=484ff6ef3f36b52a74ff6bb825885f8edff5bcb6295f1cb639be379d92b219e8",
  GeovisVectorTilesGreen:
    "https://tiles1.geovisearth.com/base/v1/vector/{z}/{x}/{y}?format=pbf&isEncrypted=true&token=484ff6ef3f36b52a74ff6bb825885f8edff5bcb6295f1cb639be379d92b219e8",
  GeovisVectorTilesBlue:
    "https://tiles2.geovisearth.com/base/v1/vector/{z}/{x}/{y}?format=pbf&isEncrypted=true&token=484ff6ef3f36b52a74ff6bb825885f8edff5bcb6295f1cb639be379d92b219e8",
  GeovisVectorTilesNote:
    "https://tiles2.geovisearth.com/base/v1/vector-label/{z}/{x}/{y}?format=pbf&isEncrypted=true&token=484ff6ef3f36b52a74ff6bb825885f8edff5bcb6295f1cb639be379d92b219e8",

  GeovisTerrain:
    // "https://tiles1.geovisearth.com/base/v1/terrain-rgb/{z}/{x}/{y}?format=png&tmsIds=w&token=484ff6ef3f36b52a74ff6bb825885f8edff5bcb6295f1cb639be379d92b219e8",
    "https://tiles1.geovisearth.com/base/v1/terrain-rgb/{z}/{x}/{y}?format=png&tmsIds=w&token=484ff6ef3f36b52a74ff6bb825885f8edff5bcb6295f1cb639be379d92b219e8",

  GeovisTerrainNote:
    "https://tiles2.geovisearth.com/base/v1/terrain-label/{z}/{x}/{y}?format=pbf&isEncrypted=true&token=484ff6ef3f36b52a74ff6bb825885f8edff5bcb6295f1cb639be379d92b219e8",

  GeovisWhiteModel:
    "https://tiles.geovisearth.com/base/v1/whitemodel/earth_flat/tileset.json?token=484ff6ef3f36b52a74ff6bb825885f8edff5bcb6295f1cb639be379d92b219e8",

  windy: "https://tiles.windy.com/tiles/v10.0/darkmap/{z}/{x}/{y}.png",
  "TianDiTu.Normal.Map":
    "https://t0.tianditu.gov.cn/DataServer?T=vec_w&X={x}&Y={y}&L={z}&tk=",
  "TianDiTu.Normal.Annotion":
    "https://t0.tianditu.gov.cn/DataServer?T=cva_w&X={x}&Y={y}&L={z}&tk=",
  "TianDiTu.Satellite.Map":
    "https://t0.tianditu.gov.cn/DataServer?T=img_w&x={x}&y={y}&l={z}&tk=",
  "TianDiTu.Satellite.Annotion":
    "https://t0.tianditu.gov.cn/DataServer?T=cia_w&x={x}&y={y}&l={z}&tk=",
  "TianDiTu.Terrain.Map":
    "https://t0.tianditu.gov.cn/DataServer?T=ter_w&X={x}&Y={y}&L={z}&tk=",
  "TianDiTu.Terrain.Annotion":
    "https://t0.tianditu.gov.cn/DataServer?T=cta_w&X={x}&Y={y}&L={z}&tk=",
  "TianDiTu.Normal_Lonlat.Map":
    "https://t0.tianditu.gov.cn/DataServer?T=vec_c&X={x}&Y={y}&L={z}&tk=",
  "TianDiTu.Normal_Lonlat.Annotion":
    "https://t0.tianditu.gov.cn/DataServer?T=cva_c&X={x}&Y={y}&L={z}&tk=",
  "Geoq.Normal.PurplishBlue": `https://wtxm.geovisearth.com/tiles/GeoQ_purplishBlue/{z}/{y}/{x}.png`,
  "Geovis.Satellite.Map": `https://tiles0.geovisearth.com/base/v1/img/{z}/{x}/{y}?format=pbf&isEncrypted=true&`,
  "Geovis.Normal.Map": `https://tiles1.geovisearth.com/base/v1/vector/{z}/{x}/{y}?format=pbf&isEncrypted=true&`,
  // https://tiles1.geovisearth.com/base/v1/vector/5/24/12?format=pbf&isEncrypted=true&sign=31e5f5f5ff70dc9aa12f2fff5caf30cca7ada110b46afc2e2a6ceb7745bf8d00&clientId=ld7jREjxN9x-Pt52yO4d2&secretId=35MHZujwHzmAHejOczfQeaZLnrw&expireTime=1749173535
  "Geovis.Building.Map": `https://tiles0.geovisearth.com/base/v1/vec/{z}/{x}/{y}?format=webp&`,
  SeaMap: "https://m12.shipxy.com/tile.c?l=na&m=o&z={z}&y={y}&x={x}",
};

export const maxzoomList: { [key: string]: number } = {
  "Geovis.Satellite.Map": 15,
  "Geoq.Normal.PurplishBlue": 10,
};

export interface ILegend {
  value: number;
  color: [number, number, number, number?];
  filter?: boolean;
  label?: string;
  isHiddenValue?: boolean;
}

export type colorType = "rgba" | "data" | "all";

export interface IStyleImage {
  width: number;
  height: number;
  data: Uint8Array | Uint8ClampedArray;
  onAdd: (param: any) => void;
  render: (param: any) => void;
}

/**
 *
 * updownScale，色斑挤压图层专用
 * @export
 * @interface IGridOptions
 */
export interface IGridOptions {
  startLon: number;
  endLon: number;
  lonCount: number;
  lonStep: number;
  startLat: number;
  endLat: number;
  latCount: number;
  latStep: number;
  levelList?: number[];
  levels?: number[];
  altitude?: number;
  altScale?: number;
  updownScale?: number;
}

export interface IContourOptions {
  xDelta: number;
  xEnd: number;
  xSize: number;
  xStart: number;
  yDelta: number;
  yEnd: number;
  ySize: number;
  yStart: number;
}

//风速
export const wsLegend: ILegend[] = [
  {
    value: 0,
    color: [0, 0, 0, 0],
  },
  {
    value: 2,
    color: [92, 254, 0, 1],
  },
  {
    value: 4,
    color: [215, 252, 2, 1],
  },
  {
    value: 6,
    color: [245, 255, 2, 1],
  },
  {
    value: 8,
    color: [255, 203, 4, 1],
  },
  {
    value: 10,
    color: [249, 143, 0, 1],
  },
  {
    value: 12,
    color: [254, 79, 1, 1],
  },
  {
    value: 14,
    color: [250, 1, 4, 1],
  },
  {
    value: 16,
    color: [178, 79, 25, 1],
  },
  {
    value: 18,
    color: [119, 6, 2, 1],
  },
  {
    value: 20,
    color: [87, 30, 3, 1],
  },
];

export const ws1Legend: ILegend[] = [
  {
    value: 0,
    color: [0, 0, 0, 0],
  },
  {
    value: 5,
    color: [92, 254, 0, 1],
  },
  {
    value: 6,
    color: [215, 252, 2, 1],
  },
  {
    value: 7,
    color: [245, 255, 2, 1],
  },
  {
    value: 8,
    color: [255, 203, 4, 1],
  },
  {
    value: 9,
    color: [249, 143, 0, 1],
  },
  {
    value: 10,
    color: [254, 79, 1, 1],
  },
  {
    value: 11,
    color: [250, 1, 4, 1],
  },
  {
    value: 12,
    color: [178, 79, 25, 1],
  },
  {
    value: 13,
    color: [119, 6, 2, 1],
  },
  {
    value: 14,
    color: [87, 30, 3, 1],
  },
];
