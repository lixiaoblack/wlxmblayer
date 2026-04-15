/*
 * @FilePath: Plot.Types.ts
 * @Author: wanglx
 * @Date: 2025-02-14 15:09:35
 * @LastEditors: wanglx
 * @LastEditTime: 2025-02-14 15:40:19
 * @Description:
 */
import { LngLat } from "mapbox-gl";
import * as turf from "@turf/turf";

export type PlotEventType = "end" | "start" | "update";

export interface PlotPoint {
  id: string;
  lngLat: LngLat;
}

export type MouseEventType = "mousemove" | "click";

export interface PlotResult {
  /**  */
  points: PlotPoint[];
  /**  */
  shape: any;
}

/**  */
export enum PlotTypes {
  /**  */
  CLOSED_CURVE,
  /**  */
  GATHERING_PLACE,
  /**  */
  DOUBLE_ARROW,
  /**  */
  FINE_ARROW,
  /**  */
  STRAIGHT_ARROW,
  /**  */
  TAILED_FINE_ARROW,
  /**  */
  ATTACK_ARROW,
  /**  */
  TAILED_ATTACK_ARROW,
  /**  */
  LINE_ARROW,
}
