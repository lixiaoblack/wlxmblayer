/*
 * @FilePath: config.ts
 * @Author: wanglx
 * @Date: 2024-03-28 15:23:41
 * @LastEditors: wanglx
 * @LastEditTime: 2024-09-04 15:17:12
 * @Description:
 */
export const drawDefaultoption = {
  textColor: "#fff",
  fontSize: 14,
  iconImage: "",
  iconSize: 5,
  lineWidth: 2,
  lineColor: "#ff0",
  fillColor: "#1890ff",
  fillOpacity: 0,
  isMeasure: false,
};

export interface IDrawOptions {
  analysisDrawMethod: "draw_rectangle" | "draw_polygon";
}

export type IDrawType =
  | "draw_line_string"
  | "draw_polygon"
  | "draw_point"
  | "draw_rectangle"
  | "draw_intersect"
  | "draw_arrow"
  | "draw_circle";

interface ILatLng {}
interface IUtils {
  distance: ([], []) => number;
  wholeDistance: ([]) => number;
  getBaseLength: (points: [number[], number[]]) => number;
  getThirdPoint: (
    startPnt: number[],
    endPnt: number[],
    angle: number,
    distance: number,
    clockWise: boolean,
    type?: string
  ) => number[];
  getAzimuth: (startPnt: number[], endPnt: number[]) => number;
}

const CustomDrawUtils: IUtils = {
  distance: (pnt1, pnt2) => {
    return Math.sqrt(
      Math.pow(pnt1[0] - pnt2[0], 2) + Math.pow(pnt1[1] - pnt2[1], 2)
    );
  },

  wholeDistance: (points) => {
    var distance = 0;
    for (var i = 0; i < points.length - 1; i++)
      distance += CustomDrawUtils.distance(points[i], points[i + 1]);
    return distance;
  },

  getBaseLength: (points) => {
    return Math.pow(CustomDrawUtils.wholeDistance(points), 0.99);
  },

  //获取第三点（起点到终点的连线上，以终点为轴，旋转angle后，距离终点distance的点）
  getThirdPoint: (startPnt, endPnt, angle, distance, clockWise) => {
    const azimuth = CustomDrawUtils.getAzimuth(startPnt, endPnt); //获取终点相对于起点的方位角
    const alpha = clockWise ? azimuth + angle : azimuth - angle;
    const dx = distance * Math.cos(alpha);
    const dy = distance * Math.sin(alpha);
    return [endPnt[0] + dx, endPnt[1] + dy];
  },

  getAzimuth: (startPnt, endPnt) => {
    let azimuth = 0;
    let angle = Math.asin(
      Math.abs(endPnt[1] - startPnt[1]) /
        CustomDrawUtils.distance(startPnt, endPnt)
    );
    if (endPnt[1] >= startPnt[1] && endPnt[0] >= startPnt[0])
      azimuth = angle + Math.PI;
    else if (endPnt[1] >= startPnt[1] && endPnt[0] < startPnt[0])
      azimuth = 2 * Math.PI - angle;
    else if (endPnt[1] < startPnt[1] && endPnt[0] < startPnt[0])
      azimuth = angle;
    else if (endPnt[1] < startPnt[1] && endPnt[0] >= startPnt[0])
      azimuth = Math.PI - angle;
    return azimuth;
  },
};

export default CustomDrawUtils;
