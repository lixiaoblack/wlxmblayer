import { ILegend } from "./config";

/*
 * @Autor: lq
 * @Date: 2023-07-16 16:41:20
 * @LastEditTime: 2025-03-04 18:43:53
 * @Description: 
 */

export const temLegend: ILegend[] = [
  {
    value: -40,
    color: [3, 13, 28, 1],
  },
  {
    value: -36,
    color: [6, 30, 70, 1],
  },
  {
    value: -32,
    color: [6, 47, 107, 1],
  },
  {
    value: -28,
    color: [0, 0, 176, 1],
  },
  {
    value: -24,
    color: [9, 79, 183, 1],
  },
  {
    value: -20,
    color: [5, 112, 176, 1],
  },
  {
    value: -16,
    color: [50, 150, 180, 1],
  },
  {
    value: -12,
    color: [50, 166, 150, 1],
  },
  {
    value: -8,
    color: [83, 189, 159, 1],
  },
  {
    value: -4,
    color: [153, 240, 178, 1],
  },
  {
    value: 0,
    color: [205, 255, 205, 1],
  },
  {
    value: 4,
    color: [255, 255, 191, 1],
  },
  {
    value: 8,
    color: [254, 236, 130, 1],
  },
  {
    value: 12,
    color: [254, 217, 99, 1],
  },
  {
    value: 16,
    color: [245, 184, 49, 1],
  },
  {
    value: 20,
    color: [255, 170, 0, 1],
  },
  {
    value: 24,
    color: [228, 117, 15, 1],
  },
  {
    value: 28,
    color: [221, 83, 30, 1],
  },
  {
    value: 32,
    color: [182, 53, 18, 1],
  },
  {
    value: 35,
    color: [143, 29, 32, 1],
  },
  {
    value: 37,
    color: [111, 23, 25, 1],
  },
  {
    value: 40,
    color: [76, 0, 38, 1],
  }
]

export const temperatureLegend: ILegend[] = [
  { label: "<-4", value: -15, color: [1, 12, 100, 1] },
  { value: -4, color: [1, 12, 100, 1] },
  { value: -3, color: [7, 30, 120, 1] },
  { value: -2, color: [17, 49, 139, 1] },
  { value: -1, color: [38, 87, 178, 1] },
  { value: 0, color: [58, 125, 218, 1] },
  { value: 2, color: [96, 150, 223, 1] },
  { value: 4, color: [134, 174, 229, 1] },
  { value: 6, color: [154, 187, 231, 1] },
  { value: 8, color: [153, 196, 220, 1] },
  { value: 10, color: [152, 214, 196, 1] },
  { value: 12, color: [189, 254, 188, 1] },
  { value: 14, color: [129, 247, 121, 1] },
  { value: 16, color: [70, 252, 59, 1] },
  { value: 18, color: [0, 205, 50, 1] },
  { value: 20, color: [0, 181, 74, 1] },
  { value: 22, color: [0, 161, 94, 1] },
  { value: 24, color: [106, 162, 0, 1] },
  { value: 26, color: [180, 196, 18, 1] },
  { value: 28, color: [232, 232, 28, 1] },
  { value: 30, color: [232, 193, 31, 1] },
  { value: 32, color: [250, 175, 8, 1] }, 
  { value: 34, color: [250, 155, 10, 1] },
  { value: 35, color: [255, 129, 0, 1] },
  { value: 36, color: [254, 100, 92, 1] },
  { label: ">36", value: 50, color: [254, 100, 92, 1] },
];

export const windLegend: ILegend[] = [
  {
    color: [166, 242, 143, 0.6],
    value: 0.0,
  },
  {
    color: [166, 242, 143, 0.6],
    value: 3.4,
  },
  {
    color: [114, 241, 102, 0.6],
    value: 5.5,
  },
  {
    color: [61, 186, 61, 0.6],
    value: 8,
  },
  {
    color: [0, 0, 255, 0.6],
    value: 9,
  },
  {
    color: [255, 0, 0, 0.6],
    value: 10,
  },
  {
    color: [0, 255, 255, 0.6],
    value: 10.5,
  },
  {
    color: [70, 186, 109, 0.6],
    value: 10.8,
  },
  {
    color: [79, 185, 158, 0.6],
    value: 13.9,
  },
  {
    color: [97, 142, 255, 0.6],
    value: 17.2,
  },
  {
    color: [49, 92, 240, 0.6],
    value: 20.8,
  },
  {
    color: [125, 0, 237, 0.6],
    value: 24.5,
  },
  {
    color: [250, 0, 250, 0.6],
    value: 28.5,
  },
  {
    color: [189, 0, 157, 0.6],
    value: 32.6,
  },
  {
    color: [128, 0, 64, 0.6],
    value: 44.7,
  }
];

export const rain24Legend: ILegend[] = [
  {
    value: 0,
    color: [236, 233, 218, 0],
  },
  {
    value: 1,
    color: [168, 240, 147, 1],
  },
  {
    value: 7,
    color: [66, 184, 68, 1],
  },
  {
    value: 15,
    color: [101, 185, 252, 1],
  },
  {
    value: 35,
    color: [12, 36, 251, 1],
  },
  {
    value: 70,
    color: [248, 39, 247, 1],
  },
  {
    value: 150,
    color: [255, 100, 100, 1],
  },
  {
    value: 150.1,
    color: [128, 6, 64, 1],
    isHiddenValue: true
  },
]