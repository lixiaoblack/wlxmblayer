/*
 * @Author: liuq
 * @Date: 2023-07-11 23:33:41
 * @LastEditors: wanglx
 * @LastEditTime: 2025-06-12 13:18:54
 * @Description:
 */

import { IGridOptions, ILegend, IStyleImage } from "../../config";
import { ISourceData, dataType } from "../../interface";

// bitmapNoLinear，不渐变的格点填色
export type renderType = "bitmap" | "bitmapNoLinear" | "pixel" | "contour";

export type refreshType = "all" | "vertex" | "color" | "index" | "data";

export type sectionType = "morePoint" | "rotate" | "cross";

/**
 * @Date: 2023-08-02 10:30:52
 * @renderType：渲染类型
 * @gridOptions: 栅格信息
 * @legend: 图例;
 * @opacity?: 透明度，默认0, 不使用透明度
 * @invalidVal?: 数据中的无效值;
 * @isLinear?: 图例是否渐变;
 * @range?: 图例的范围;
 * @sectionType?: 显示刨面，默认显示在正北、正西
 * @isSectionFollow?: 是否让刨面跟随鼠标点击位置显示
 * @isShowSectionProduct?: 是否显示刨面产品
 * @isMultipleHeight?: 是否显示多高度层
 * @isCR?: 雷达数据时，是否显示组合反射率
 * @isUpdownReverse?: 挤压时，是否反转，可用于显示云图台风
 * @clipGray?: 裁剪边界的灰度图
 * @return {*}
 */
export interface IOptions {
  renderType: renderType[];
  gridOptions: IGridOptions;
  legend: ILegend[];
  opacity?: number;
  isLinear?: boolean;
  invalidVal?: dataType[];
  range?: [number, number];
  sectionType?: sectionType;
  isMultipleHeight?: boolean;
  isShowHeightMarker?: boolean;
  isCR?: boolean;
  showCell?: boolean;
  showLabel?: boolean;
  cellColor?: number[];
  labelInfo?: {
    value?: (string | number)[];
    color?: string;
    fontSize?: number;
  };
  levelsLabel?: string[];
  isShowSectionProduct?: boolean;
  isUpdownReverse?: boolean;
  clipGray?: ImageBitmap;
  clipTexture?: ImageBitmap;
  pane?: number;
  fontColor?: string;
  fontSize?: string;
  shadowColor?: string;
  shadowBlur?: number;
  isSectionFollow?: boolean;
  clipLonlat?: number[][];
  cr?: ISourceData;
  isKernel?: boolean;
  maxValue?: number;
  minValue?: number;
  maxLevelValue?: number;
}

/**
 * @Date: 2023-09-21 11:08:29
 * @Description: 格点填值的参数
 * @ fontColor 未给定图例时的字体颜色，默认白色
 * @ fontSize 字体大小，默认 14px
 * @ shadowColor 字体阴影，默认 '#ccc'
 * @ shadowBlur 阴影，默认 2
 * @ samplingMode 采样模式: 'pixel' 基于像素 | 'lonlat' 基于经纬度 | 'grid' 基于格点数
 * @ samplingInterval 采样间隔:
 *    - pixel模式: 像素间隔(默认50)
 *    - lonlat模式: {lon: 经度间隔(度), lat: 纬度间隔(度)}
 *    - grid模式: {lon: 经向格点间隔, lat: 纬向格点间隔}
 * @return {*}
 */
export interface IGridValueOptions {
  gridOptions: IGridOptions;
  invalidVal?: number[];
  legend?: ILegend[];
  offset?: number;
  fontColor?: string;
  fontSize?: string;
  shadowColor?: string;
  shadowBlur?: number;
  range?: number[];
  clipLonlat?: number[] | number[][] | any; // 支持一维数组、二维数组或GeoJSON对象
  samplingMode?: "pixel" | "lonlat" | "grid"; // 采样模式
  samplingInterval?: number | { lon: number; lat: number }; // 采样间隔
}

export interface IGridValueStyle {
  fontColor?: string;
  fontSize?: string;
  shadowColor?: string;
  shadowBlur?: number;
}

export interface ISectionOptions {
  renderType: renderType[];
  gridOptions: Exclude<IGridOptions, "altitude">;
  legend: ILegend[];
  invalidVal?: dataType[];
}

export interface IImageData {
  [name: string]: HTMLImageElement;
}

export const demoGridData = new Uint8Array([
  255,
  0,
  0,
  255, //红
  255,
  255,
  0,
  255, //黄
  255,
  255,
  255,
  255, //白
  0,
  255,
  0,
  255, //绿
]);

export const fontInfo = {
  letterHeight: 8,
  spaceWidth: 8,
  spacing: -1,
  textureWidth: 64,
  textureHeight: 40,
  glyphInfos: {
    a: { x: 0, y: 0, width: 8 },
    b: { x: 8, y: 0, width: 8 },
    c: { x: 16, y: 0, width: 8 },
    d: { x: 24, y: 0, width: 8 },
    e: { x: 32, y: 0, width: 8 },
    f: { x: 40, y: 0, width: 8 },
    g: { x: 48, y: 0, width: 8 },
    h: { x: 56, y: 0, width: 8 },
    i: { x: 0, y: 8, width: 8 },
    j: { x: 8, y: 8, width: 8 },
    k: { x: 16, y: 8, width: 8 },
    l: { x: 24, y: 8, width: 8 },
    m: { x: 32, y: 8, width: 8 },
    n: { x: 40, y: 8, width: 8 },
    o: { x: 48, y: 8, width: 8 },
    p: { x: 56, y: 8, width: 8 },
    q: { x: 0, y: 16, width: 8 },
    r: { x: 8, y: 16, width: 8 },
    s: { x: 16, y: 16, width: 8 },
    t: { x: 24, y: 16, width: 8 },
    u: { x: 32, y: 16, width: 8 },
    v: { x: 40, y: 16, width: 8 },
    w: { x: 48, y: 16, width: 8 },
    x: { x: 56, y: 16, width: 8 },
    y: { x: 0, y: 24, width: 8 },
    z: { x: 8, y: 24, width: 8 },
    "0": { x: 16, y: 24, width: 8 },
    "1": { x: 24, y: 24, width: 8 },
    "2": { x: 32, y: 24, width: 8 },
    "3": { x: 40, y: 24, width: 8 },
    "4": { x: 48, y: 24, width: 8 },
    "5": { x: 56, y: 24, width: 8 },
    "6": { x: 0, y: 32, width: 8 },
    "7": { x: 8, y: 32, width: 8 },
    "8": { x: 16, y: 32, width: 8 },
    "9": { x: 24, y: 32, width: 8 },
    "-": { x: 32, y: 32, width: 8 },
    "*": { x: 40, y: 32, width: 8 },
    "!": { x: 48, y: 32, width: 8 },
    "?": { x: 56, y: 32, width: 8 },
  },
};

export interface IVolumeOptions {
  gridOptions: IGridOptions;
  legend: ILegend[];
  opacity?: number;
  range?: [number, number];
  showCell?: boolean;
  showLabel?: boolean;
  cellColor?: number[];
  labelInfo?: {
    value?: (string | number)[];
    color?: string;
    fontSize?: number;
  };
  particle?: number;
}
