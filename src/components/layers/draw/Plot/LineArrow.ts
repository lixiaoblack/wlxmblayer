import * as PlotUtils from './Plot.Util';
import * as Constants from './Plot.Const';

// 
export class LineArrow {
  static arrowLengthScale = 5;
  static maxArrowLength = 3000000;
  /**  */
  static MaxPointCount: number = 2;
  /**  */
  static MinPointCount: number = 2;
  /**  */
  static points: number[][] = [];
  /**  */
  static shpPoints: number[][] = [];

  /**  */
  static generate = () => {
    try {
      let pList: number[][] = [];
      if (this.points.length < 2) {
        return false;
      } else {
        let pnts = this.getPoints();
        let [pnt1, pnt2] = [pnts[0], pnts[1]];
        let distance = PlotUtils.MathDistance(pnt1, pnt2);
        let len = distance / this.arrowLengthScale;
        len = len > this.maxArrowLength ? this.maxArrowLength : len;
        let leftPnt = PlotUtils.getThirdPoint(pnt1, pnt2, Math.PI / 6, len, false);
        let rightPnt = PlotUtils.getThirdPoint(pnt1, pnt2, Math.PI / 6, len, true);
        pList = [pnt1, pnt2, leftPnt, pnt2, rightPnt];
      }
      this.shpPoints = pList;
    } catch (e) {
      console.log(e);
    }
  };

  /**  */
  static getPoints() {
    return this.points;
  }

  /**  */
  static setPoints(points: number[][]) {
    this.points = points;
    if (this.points.length > 1) {
      this.generate();
    }
  }

  static getShape() {
    return this.shpPoints;
  }
}
