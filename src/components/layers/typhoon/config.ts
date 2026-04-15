/*
 * @FilePath: config.ts
 * @Author: wanglx
 * @Date: 2024-07-22 18:01:44
 * @LastEditors: wanglx
 * @LastEditTime: 2025-06-21 08:43:56
 * @Description:
 */

import { MapboxGeoJSONFeature } from "mapbox-gl";

export interface TyphoonItemType {
  tfid: string;
  name: string;
  enname: string;
  isactive: 0 | 1;
  starttime: string;
  endtime: string;
  warnlevel: string;
  centerlat: number;
  centerlng: number;
}

export interface TyphoonDetailInfo extends TyphoonItemType {
  points: TyphoonPointType[];
}

export interface TyphoonForecastPointType {
  lng: number;
  lat: number;
  power: number;
  pressure: number;
  speed: number;
  strong: number;
  time: number;
}
export interface TyphoonPointForecastItemType {
  tm: "美国" | "中国" | "日本" | "欧洲" | "中国台湾";
  forecastpoints?: TyphoonForecastPointType[];
}
export interface TyphoonPointType {
  tfid: string;
  lng: number;
  lat: number;
  ckposition: string;
  jl: string;
  movedirection: string;
  movespeed: number;
  power: number;
  pressure: number;
  radius10: string;
  radius12: string;
  radius7: string;
  speed: number;
  strong: string;
  time: string;
  forecast?: TyphoonPointForecastItemType[];
}

export type ClickFnc = (
  e: MapEvent,
  features?: MapboxGeoJSONFeature[]
) => void | Boolean;

export type MapEvent = mapboxgl.MapMouseEvent & {
  features?: any[] | undefined;
} & any;

export const pointLegend: {
  value: string;
  color: [number, number, number, number];
}[] = [
  {
    value: "热带低压",
    color: [0, 251, 73, 1],
  },
  {
    value: "热带风暴",
    color: [19, 114, 249, 1],
  },
  {
    value: "强热带风暴",
    color: [242, 245, 27, 1],
  },
  {
    value: "台风",
    color: [239, 178, 65, 1],
  },
  {
    value: "强台风",
    color: [244, 137, 240, 1],
  },
  {
    value: "超强台风",
    color: [241, 42, 54, 1],
  },
];

export const forecasLineLegend: {
  value: string;
  color: [number, number, number, number];
}[] = [
  {
    value: "中央气象台",
    color: [57, 209, 91, 1],
  },
  {
    value: "中国香港",
    color: [251, 124, 255, 1],
  },
  {
    value: "日本",
    color: [174, 174, 250, 1],
  },
  {
    value: "欧洲",
    color: [140, 197, 241, 1],
  },
  {
    value: "美国",
    color: [22, 129, 255, 1],
  },
];
