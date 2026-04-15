/*
 * @FilePath: interface.ts
 * @Author: wanglx
 * @Date: 2024-04-19 17:38:15
 * @LastEditors: wanglx
 * @LastEditTime: 2025-02-14 15:38:50
 * @Description:
 */

import { Feature } from "geojson";

export interface SelectFeaturesType {
  features: Feature[];
  points: [number, number][];
  type: string;
}

/**
 * @param textColor 字体颜色
 * @param fontSize 字体大小
 * @param iconImage icon图片，可以为imagedom或者地址字符串
 * @param lineWidth 线条粗细
 * @param lineColor 线条颜色
 * @param fillColor 填充面颜色
 * @param fillOpacity 填充面透明度
 */

export interface DrawStyleOptionsType {
  isMeasure?: boolean;
  textColor?: string;
  fontSize?: number;
  iconImage?: HTMLImageElement | string;
  iconSize?: number;
  lineWidth?: number;
  lineColor?: string;
  fillColor?: string;
  fillOpacity?: number;
}
