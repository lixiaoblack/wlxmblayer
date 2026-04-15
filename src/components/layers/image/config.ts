/*
 * @Autor: lq
 * @Date: 2022-04-28 14:04:58
 * @LastEditTime: 2022-04-28 14:04:58
 * @Description: 
 */
import { IGridOptions, ILegend, IStyleImage } from "../../config";
import { dataType } from "../../interface";

/*
 * @Autor: lq
 * @Date: 2022-02-16 14:50:10
 * @LastEditTime: 2022-04-28 14:04:29
 * @Description:
 */
export type renderType = "bitmap" | "pixel";

export type refreshType = "all" | "vertex" | "color" | "index";

export interface IOptions {
  renderType: renderType[];
  gridOptions: Exclude<IGridOptions, "levelList">;
  legend: ILegend[];
  invalidVal?: dataType[];
}

export interface IBbox {
  startLon: number;
  endLon: number;
  startLat: number;
  endLat: number;
  altitude?: number;
  altScale?: number;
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
