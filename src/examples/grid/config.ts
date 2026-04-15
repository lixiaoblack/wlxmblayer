import { ILegend } from "../../components/config";

/*
 * @Autor: lq
 * @Date: 2022-03-10 18:05:55
 * @LastEditTime: 2025-03-04 14:29:58
 * @Description:
 */

export const windLegend: ILegend[] = [
  { value: 10, color: [255, 255, 255, 0] },
  { value: 15, color: [0, 160, 246, 1] },
  { value: 20, color: [0, 236, 236, 1] },
  { value: 25, color: [0, 216, 0, 1] },
  { value: 30, color: [0, 144, 0, 1] },
  { value: 35, color: [255, 255, 0, 1] },
  { value: 40, color: [231, 192, 0, 1] },
  { value: 45, color: [255, 144, 0, 1] },
  { value: 50, color: [255, 0, 0, 1] },
  { value: 55, color: [214, 0, 0, 1] },
  { value: 60, color: [192, 0, 0, 1] },
  { value: 65, color: [255, 0, 240, 1] },
  { value: 70, color: [150, 0, 180, 1], isHiddenValue: true },
];

export const icLegend: ILegend[] = [
  { value: 2, color: [147,147,147, 1] },
  { value: 5, color: [171, 171, 171, 1] },
  { value: 6, color: [189, 189, 189, 1] },
  { value: 7, color: [245,245,245, 1] },
];

export const radarLegend: ILegend[] = [
  // { value: 0, color: [255, 255, 255, 1], label: '我是零' },
  { value: 10, color: [255, 255, 0, 1], label: "我是零" },
  { value: 15, color: [0, 160, 246, 1] },
  { value: 20, color: [0, 236, 236, 1] },
  { value: 25, color: [0, 216, 0, 1] },
  { value: 30, color: [0, 144, 0, 1] },
  { value: 35, color: [255, 255, 0, 1] },
  { value: 40, color: [231, 192, 0, 1] },
  { value: 45, color: [255, 144, 0, 1] },
  { value: 50, color: [255, 0, 0, 1] },
  { value: 55, color: [214, 0, 0, 1] },
  { value: 60, color: [192, 0, 0, 1] },
  { value: 65, color: [255, 0, 240, 1] },
  { value: 70, color: [150, 0, 180, 1] },
  // { value: 200, color: [150, 0, 180, 1] },
];

export const radarLegend2 = [
  { label: "<10", value: 10, color: [0, 162, 254, 0] },
  { value: 15, color: [0, 240, 238, 1] },
  { value: 20, color: [0, 221, 0, 1] },
  { value: 25, color: [0, 148, 0, 1] },
  { value: 30, color: [254, 255, 0, 1] },
  { value: 35, color: [237, 191, 0, 1] },
  { value: 40, color: [172, 209, 228, 1] },
  { value: 45, color: [255, 0, 0, 1] },
  { value: 50, color: [233, 0, 0, 1] },
  { value: 55, color: [210, 0, 0, 1] },
  { value: 60, color: [255, 0, 248, 1] },
  { value: 65, color: [165, 0, 187, 1] },
  { label: ">70", value: 70, color: [180, 141, 247, 1] },
];

export const radarLegend1: ILegend[] = [
  { value: 5, color: [221, 221, 221, 1] },

  { value: 10, color: [0, 160, 246] },
  { value: 15, color: [0, 236, 236] },
  { value: 20, color: [0, 216, 0] },
  { value: 25, color: [0, 144, 0] },
  { value: 30, color: [255, 255, 0] },
  { value: 35, color: [231, 192, 0] },
  { value: 40, color: [255, 144, 0] },
  { value: 45, color: [255, 0, 0] },
  { value: 50, color: [214, 0, 0] },
  { value: 55, color: [192, 0, 0] },
  { value: 60, color: [255, 0, 240] },
  { value: 65, color: [150, 0, 180] },
  { value: 70, color: [173, 144, 240] },
];

export const sate_kjg_legend: ILegend[] = [
  {
    value: 1,
    color: [1, 1, 1, 1],
  },
  {
    value: 14,
    color: [15, 15, 15, 1],
  },
  {
    value: 29,
    color: [16, 16, 16, 1],
  },
  {
    value: 44,
    color: [26, 26, 26, 1],
  },
  {
    value: 59,
    color: [38, 38, 38, 1],
  },
  {
    value: 74,
    color: [51, 51, 51, 1],
  },
  {
    value: 89,
    color: [63, 63, 63, 1],
  },
  {
    value: 104,
    color: [77, 77, 77, 1],
  },
  {
    value: 121,
    color: [94, 94, 94, 1],
  },
  {
    value: 138,
    color: [113, 113, 113, 1],
  },
  {
    value: 155,
    color: [134, 134, 134, 1],
  },
  {
    value: 172,
    color: [155, 155, 155, 1],
  },
  {
    value: 189,
    color: [179, 179, 179, 1],
  },
  {
    value: 206,
    color: [206, 206, 206, 1],
  },
  {
    value: 223,
    color: [234, 234, 234, 1],
  },
  {
    value: 240,
    color: [242, 242, 242, 1],
  },
  {
    value: 256,
    color: [255, 255, 255, 1],
  },
];

export const sate_sq_legend1: ILegend[] = [
  { value: 160, color: [57, 156, 255, 1] },
  { value: 172, color: [79, 167, 255, 1] },
  { value: 184, color: [145, 200, 255, 1] },
  { value: 196, color: [189, 223, 255, 1] },
  { value: 208, color: [233, 244, 255, 1] },
  { value: 220, color: [255, 255, 255, 1] },
  { value: 230, color: [235, 235, 235, 1] },
  { value: 240, color: [220, 220, 220, 1] },
  { value: 245, color: [164, 164, 164, 1] },
  { value: 252, color: [138, 138, 138, 1] },
  { value: 256, color: [100, 100, 100, 1] },
  { value: 260, color: [56, 56, 56, 0] },
  { value: 264, color: [33, 33, 33, 0] },
  { value: 268, color: [3, 3, 3, 0] },
  { value: 282, color: [36, 0, 0, 0] },
  { value: 285, color: [58, 0, 0, 0] },
  { value: 288, color: [84, 0, 0, 0] },
  { value: 290, color: [110, 0, 0, 0] },
  { value: 292, color: [128, 0, 0, 0] },
  { value: 294, color: [150, 0, 0, 0] },
  { value: 296, color: [174, 0, 1, 0] },
  { value: 298, color: [199, 0, 1, 0] },
  { value: 300, color: [238, 0, 1, 0] },
];

export const sate_sq_legend2: ILegend[] = [
  { value: 160, color: [0, 0, 0, 1] },
  { value: 163, color: [29, 4, 0, 1] },
  { value: 166, color: [44, 6, 0, 1] },
  { value: 169, color: [61, 8, 0, 1] },
  { value: 172, color: [88, 12, 0, 1] },
  { value: 175, color: [124, 17, 0, 1] },
  { value: 178, color: [171, 23, 0, 1] },
  { value: 181, color: [228, 55, 28, 1] },
  { value: 184, color: [247, 82, 5, 1] },
  { value: 187, color: [255, 109, 19, 1] },
  { value: 190, color: [255, 146, 87, 1] },
  { value: 193, color: [255, 173, 86, 1] },
  { value: 195, color: [255, 199, 140, 1] },
  { value: 198, color: [255, 221, 185, 1] },
  { value: 201, color: [255, 242, 213, 1] },
  { value: 204, color: [255, 255, 255, 1] },
  { value: 207, color: [252, 255, 231, 1] },
  { value: 210, color: [250, 255, 209, 1] },
  { value: 213, color: [237, 255, 202, 1] },
  { value: 216, color: [211, 255, 228, 1] },
  { value: 219, color: [184, 255, 245, 1] },
  { value: 222, color: [151, 252, 255, 1] },
  { value: 225, color: [126, 227, 255, 1] },
  { value: 228, color: [88, 219, 255, 1] },
  { value: 231, color: [21, 204, 255, 1] },
  { value: 234, color: [32, 179, 247, 1] },
  { value: 237, color: [70, 166, 255, 1] },
  { value: 240, color: [21, 142, 255, 1] },
  { value: 243, color: [49, 125, 255, 1] },
  { value: 246, color: [102, 123, 255, 1] },
  { value: 249, color: [82, 104, 246, 1] },
  { value: 252, color: [44, 72, 252, 1] },
  { value: 255, color: [12, 42, 235, 1] },
  { value: 258, color: [0, 27, 202, 1] },
];

export const sate_sq_legend_new: ILegend[] = [
  { value: 200, color: [44, 44, 44, 0.8] },
  { value: 201, color: [65, 65, 65, 0.8] },
  { value: 202, color: [77, 77, 77, 0.8] },
  { value: 203, color: [88, 88, 88, 0.8] },
  { value: 204, color: [102, 102, 102, 0.8] },
  { value: 205, color: [109, 109, 109, 0.8] },
  { value: 206, color: [123, 123, 123, 0.8] },
  { value: 207, color: [134, 134, 134, 0.8] },
  { value: 208, color: [141, 141, 141, 0.8] },
  { value: 209, color: [161, 161, 161, 0.8] },
  { value: 210, color: [175, 175, 175, 0.8] },
  { value: 211, color: [190, 190, 190, 0.8] },
  { value: 212, color: [203, 203, 203, 0.8] },
  { value: 213, color: [217, 217, 217, 0.8] },
  { value: 214, color: [231, 231, 231, 0.8] },
  { value: 215, color: [241, 241, 241, 0.8] },
  { value: 216, color: [249, 249, 249, 0.8] },
  { value: 217, color: [255, 255, 255, 0.8] },
  { value: 218, color: [234, 249, 255, 0.8] },
  { value: 219, color: [182, 228, 249, 0.8] },
  { value: 220, color: [113, 192, 254, 0.8] },
  { value: 221, color: [92, 182, 252, 0.8] },
  { value: 222, color: [55, 167, 255, 0.8] },
  { value: 223, color: [20, 152, 255, 0.8] },
  { value: 224, color: [5, 145, 255, 0.8] },
  { value: 225, color: [6, 143, 255, 0.8] },
  { value: 226, color: [20, 126, 255, 0.8] },
  { value: 227, color: [4, 144, 238, 0.8] },
  { value: 228, color: [20, 164, 174, 0.8] },
  { value: 229, color: [20, 174, 152, 0.8] },
  { value: 230, color: [0, 194, 55, 0.8] },
  { value: 231, color: [0, 206, 78, 0.8] },
  { value: 232, color: [90, 213, 0, 0.8] },
  { value: 233, color: [110, 219, 0, 0.8] },
  { value: 234, color: [123, 237, 8, 0.8] },
  { value: 235, color: [155, 231, 3, 0.8] },
  { value: 236, color: [203, 237, 8, 0.8] },
  { value: 237, color: [226, 237, 8, 0.8] },
  { value: 238, color: [228, 255, 72, 0.8] },
  { value: 239, color: [255, 251, 17, 0.8] },
  { value: 240, color: [247, 236, 18, 0.8] },
  { value: 241, color: [255, 217, 5, 0.8] },
  { value: 242, color: [255, 211, 2, 0.8] },
  { value: 243, color: [255, 187, 0, 0.8] },
  { value: 244, color: [255, 178, 0, 0.8] },
  { value: 245, color: [246, 148, 0, 0.8] },
  { value: 246, color: [237, 126, 8, 0.8] },
  { value: 247, color: [232, 90, 13, 0.8] },
  { value: 248, color: [232, 90, 13, 0.8] },
  { value: 249, color: [214, 75, 0, 0.8] },
  { value: 250, color: [193, 3, 3, 0.8] },
];

export const sate_sq_legend3: ILegend[] = [
  { value: 160, color: [0, 0, 0, 0] },
  { value: 172, color: [0, 160, 246, 1] },
  { value: 184, color: [0, 236, 236, 1] },
  { value: 196, color: [0, 216, 0, 1] },
  { value: 208, color: [0, 144, 0, 1] },
  { value: 220, color: [255, 255, 0, 1] },
  { value: 230, color: [231, 192, 0, 1] },
  { value: 240, color: [255, 144, 0, 1] },
  { value: 245, color: [255, 0, 0, 1] },
  { value: 252, color: [214, 0, 0, 1] },
  { value: 256, color: [192, 0, 0, 1] },
  { value: 260, color: [255, 0, 240, 1] },
  { value: 264, color: [150, 0, 180, 1], isHiddenValue: true },
];

export const sate_sq_legend: ILegend[] = [
  { value: 160, color: [57, 156, 255, 1] },
  { value: 172, color: [79, 167, 255, 1] },
  { value: 184, color: [145, 200, 255, 1] },
  { value: 196, color: [189, 223, 255, 1] },
  { value: 208, color: [233, 244, 255, 1] },
  { value: 220, color: [255, 255, 255, 1] },
  { value: 230, color: [235, 235, 235, 1] },
  { value: 240, color: [220, 220, 220, 1] },
  { value: 245, color: [164, 164, 164, 1] },
  { value: 252, color: [138, 138, 138, 1] },
  { value: 256, color: [100, 100, 100, 1] },
  { value: 260, color: [56, 56, 56, 1] },
  { value: 264, color: [33, 33, 33, 1] },
  { value: 268, color: [3, 3, 3, 1] },
  { value: 282, color: [36, 0, 0, 1] },
  { value: 285, color: [58, 0, 0, 1] },
  { value: 288, color: [84, 0, 0, 1] },
  { value: 290, color: [110, 0, 0, 1] },
  { value: 292, color: [128, 0, 0, 1] },
  { value: 294, color: [150, 0, 0, 1] },
  { value: 296, color: [174, 0, 1, 1] },
  { value: 298, color: [199, 0, 1, 1] },
  { value: 300, color: [238, 0, 1, 1] },
];

export const sate_hw_legend: ILegend[] = [
  {
    value: 100,
    color: [10, 10, 10, 1],
  },
  {
    value: 120,
    color: [59, 56, 59, 1],
  },
  {
    value: 140,
    color: [108, 103, 108, 1],
  },
  {
    value: 160,
    color: [132, 127, 133, 1],
  },
  {
    value: 180,
    color: [157, 150, 157, 1],
  },
  {
    value: 190,
    color: [194, 185, 194, 1],
  },
  {
    value: 200,
    color: [231, 221, 232, 1],
  },
  {
    value: 210,
    color: [233, 182, 219, 1],
  },
  {
    value: 215,
    color: [241, 134, 147, 1],
  },
  {
    value: 220,
    color: [245, 55, 55, 1],
  },
  {
    value: 225,
    color: [205, 96, 77, 1],
  },
  {
    value: 230,
    color: [152, 116, 74, 1],
  },
  {
    value: 235,
    color: [193, 156, 81, 1],
  },
  {
    value: 240,
    color: [220, 183, 88, 1],
  },
  {
    value: 245,
    color: [241, 204, 93, 1],
  },
  {
    value: 250,
    color: [218, 208, 135, 1],
  },
  {
    value: 255,
    color: [196, 216, 188, 1],
  },
  {
    value: 260,
    color: [165, 215, 236, 1],
  },
  {
    value: 265,
    color: [154, 201, 227, 1],
  },
  {
    value: 270,
    color: [127, 197, 171, 1],
  },
  {
    value: 280,
    color: [97, 124, 176, 1],
  },
  {
    value: 290,
    color: [71, 90, 106, 1],
  },
  {
    value: 300,
    color: [42, 51, 126, 1],
  },
  {
    value: 310,
    color: [24, 29, 107, 1],
  },
  {
    value: 320,
    color: [9, 11, 91, 1],
  },
  {
    value: 328,
    color: [9, 9, 82, 1],
  },
  {
    value: 336,
    color: [0, 1, 66, 1],
  },
];

export const demoLegend: ILegend[] = [
  // { value: 0, color: [255, 255, 255, 0] },
  { value: 10, color: [255, 255, 255, 1] },
  { value: 33, color: [0, 255, 255, 1] },
  { value: 43, color: [255, 255, 0, 1] },
  { value: 63, color: [0, 255, 0, 1] },
  { value: 73, color: [225, 0, 0, 1] },
  { value: 93, color: [225, 0, 255, 1] },
  // { value: 70, color: [225, 0, 0, 1] },
];
