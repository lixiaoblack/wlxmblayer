import * as PlotUtils from './Plot.Util';
import * as Constants from './Plot.Const';
import { FineArrow } from './FineArrow';

// 
export class StraightArrow {
  static tailWidthFactor = 0.05;
  static neckWidthFactor = 0.1;
  static headWidthFactor = 0.15;
  static headAngle = Math.PI / 4;
  static neckAngle = Math.PI * 0.17741;
  /** */
  static MaxPointCount: number = 2;
  /** */
  static MinPointCount: number = 2;
  /** */
  static points: number[][] = [];
  /** */
  static shpPoints: number[][] = [];

  /** */
  static generate = () => {
    try {
      let pnt1 = this.points[0];
      let pnt2 = this.points[1];
      let len = PlotUtils.getBaseLength(this.points);
      let tailWidth = len * this.tailWidthFactor;
      let neckWidth = len * this.neckWidthFactor;
      let headWidth = len * this.headWidthFactor;
      let tailLeft = PlotUtils.getThirdPoint(pnt2, pnt1, Constants.HALF_PI, tailWidth, true);
      let tailRight = PlotUtils.getThirdPoint(pnt2, pnt1, Constants.HALF_PI, tailWidth, false);
      let headLeft = PlotUtils.getThirdPoint(pnt1, pnt2, this.headAngle, headWidth, false);
      let headRight = PlotUtils.getThirdPoint(pnt1, pnt2, this.headAngle, headWidth, true);
      let neckLeft = PlotUtils.getThirdPoint(pnt1, pnt2, this.neckAngle, neckWidth, false);
      let neckRight = PlotUtils.getThirdPoint(pnt1, pnt2, this.neckAngle, neckWidth, true);
      this.shpPoints = [tailLeft, neckLeft, headLeft, pnt2, headRight, neckRight, tailRight];
    } catch (e) {
      console.log(e);
    }
  };

  /** */
  static getPoints() {
    return this.points;
  }

  /** */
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
