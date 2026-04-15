/*
 * @Autor: lq
 * @Date: 2020-07-16 09:44:31
 * @LastEditTime: 2023-07-28 15:00:11
 * @Description: 
 */
export type dataType = number;

export type IDataType = dataType[][] | dataType[]

export interface IImageData {
  width: number;
  height: number;
  imageBuffer: Uint8ClampedArray;
}

export type ISourceData = dataType[][];

// export interface IGridOptions {
//   xDelta: number;
//   xEnd: number;
//   xSize: number;
//   xStart: number;
//   yDelta: number;
//   yEnd: number;
//   ySize: number;
//   yStart: number;
// }