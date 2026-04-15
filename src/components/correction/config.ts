/*
 * @Author: correction
 * @Date: 2026-01-05
 * @Description: 格点订正配置接口
 */

import { dataType } from "../interface";
import { IGridOptions } from "../config";

export type DrawMode =
  | "draw_rectangle"
  | "draw_polygon"
  | "drag_circle"
  | "draw_free_polygon";
export type OperationType = "replace" | "add" | "subtract";

export interface ICorrectionOperation {
  type: OperationType;
  value: number;
  skipInvalidValue?: boolean;
}

export interface IDrawStyleOptions {
  lineColor?: string;
  lineWidth?: number;
  fillColor?: string;
  fillOpacity?: number;
}

export interface ICorrectionStartOptions {
  drawMode: DrawMode;
  continuous?: boolean; // 是否连续绘制
  drawStyle?: IDrawStyleOptions; // 绘制样式配置
  onDrawComplete?: (geojson: GeoJSON.Feature) => void; // 绘制完成回调
  onCorrectionComplete?: (newImageData: dataType[][]) => void; // 订正完成回调
  onHistoryChange?: (canUndo: boolean, canRedo: boolean) => void;
  onPreview?: (previewData: dataType[][]) => void;
}

export interface IExtractedData {
  indices: number[];
  values: number[];
  lonlats: [number, number][];
}

export interface ICorrectedData {
  indices: number[];
  newValues: number[];
  operation: ICorrectionOperation;
}

export interface IHistoryRecord {
  imageData: dataType[][]; // 保持二维结构，但订正只操作第一层
  operation: ICorrectionOperation;
  geojson: GeoJSON.Feature;
  affectedIndices: number[];
  timestamp: number;
}
