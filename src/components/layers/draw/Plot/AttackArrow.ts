import * as PlotUtils from './Plot.Util';
import * as Constants from './Plot.Const';

//  
export class AttackArrow {
  static headHeightFactor = 0.18;
  static headWidthFactor = 0.3;
  static neckHeightFactor = 0.85;
  static neckWidthFactor = 0.15;
  static headTailFactor = 0.8;
  /**  */
  static MaxPointCount: number = 999;
  /**  */
  static MinPointCount: number = 2;
  /**  */
  static points: number[][] = [];
  /**  */
  static shpPoints: number[][] = [];

  /**  */
  static generate = () => {
    try {
      if (this.points.length < 2) {
        return false;
      } else if (this.points.length === 2) {
        this.shpPoints = this.points;
      } else {
        let pts = this.getPoints();
        let [tailLeft, tailRight] = [pts[0], pts[1]];
        if (PlotUtils.isClockWise(pts[0], pts[1], pts[2])) {
          tailLeft = pts[1];
          tailRight = pts[0];
        }
        let midTail = PlotUtils.Mid(tailLeft, tailRight);
        let bonePts = [midTail].concat(pts.slice(2));
        let headPts = this.getArrowHeadPoints(bonePts, tailLeft, tailRight);
        let [neckLeft, neckRight] = [headPts[0], headPts[4]];
        let tailWidthFactor = PlotUtils.MathDistance(tailLeft, tailRight) / PlotUtils.getBaseLength(bonePts);
        let bodyPts = this.getArrowBodyPoints(bonePts, neckLeft, neckRight, tailWidthFactor);
        let count = bodyPts.length;
        let leftPts = [tailLeft].concat(bodyPts.slice(0, count / 2));
        leftPts.push(neckLeft);
        let rightPts = [tailRight].concat(bodyPts.slice(count / 2, count));
        rightPts.push(neckRight);
        leftPts = PlotUtils.getQBSplinePoints(leftPts);
        rightPts = PlotUtils.getQBSplinePoints(rightPts);
        this.shpPoints = leftPts.concat(headPts, rightPts.reverse());
      }
    } catch (e) {
      console.log(e);
    }
  };

  static getArrowHeadPoints(points: number[][], tailLeft: number[], tailRight: number[]): number[][] {
    try {
      let len = PlotUtils.getBaseLength(points);
      let headHeight = len * this.headHeightFactor;
      let headPnt = points[points.length - 1];
      len = PlotUtils.MathDistance(headPnt, points[points.length - 2]);
      let tailWidth = PlotUtils.MathDistance(tailLeft, tailRight);
      if (headHeight > tailWidth * this.headTailFactor) {
        headHeight = tailWidth * this.headTailFactor;
      }
      let headWidth = headHeight * this.headWidthFactor;
      let neckWidth = headHeight * this.neckWidthFactor;
      headHeight = headHeight > len ? len : headHeight;
      let neckHeight = headHeight * this.neckHeightFactor;
      let headEndPnt = PlotUtils.getThirdPoint(points[points.length - 2], headPnt, 0, headHeight, true);
      let neckEndPnt = PlotUtils.getThirdPoint(points[points.length - 2], headPnt, 0, neckHeight, true);
      let headLeft = PlotUtils.getThirdPoint(headPnt, headEndPnt, Constants.HALF_PI, headWidth, false);
      let headRight = PlotUtils.getThirdPoint(headPnt, headEndPnt, Constants.HALF_PI, headWidth, true);
      let neckLeft = PlotUtils.getThirdPoint(headPnt, neckEndPnt, Constants.HALF_PI, neckWidth, false);
      let neckRight = PlotUtils.getThirdPoint(headPnt, neckEndPnt, Constants.HALF_PI, neckWidth, true);
      return [neckLeft, headLeft, headPnt, headRight, neckRight];
    } catch (e) {
      console.log(e);
      return [];
    }
  }

  /**  */
  static getArrowBodyPoints(points: number[][], neckLeft: number[], neckRight: number[], tailWidthFactor: number) {
    let allLen = PlotUtils.wholeDistance(points);
    let len = PlotUtils.getBaseLength(points);
    let tailWidth = len * tailWidthFactor;
    let neckWidth = PlotUtils.MathDistance(neckLeft, neckRight);
    let widthDif = (tailWidth - neckWidth) / 2;
    let tempLen = 0,
      leftBodyPnts: number[][] = [],
      rightBodyPnts: number[][] = [];
    for (let i = 1; i < points.length - 1; i++) {
      let angle = PlotUtils.getAngleOfThreePoints(points[i - 1], points[i], points[i + 1]) / 2;
      tempLen += PlotUtils.MathDistance(points[i - 1], points[i]);
      let w = (tailWidth / 2 - (tempLen / allLen) * widthDif) / Math.sin(angle);
      let left = PlotUtils.getThirdPoint(points[i - 1], points[i], Math.PI - angle, w, true);
      let right = PlotUtils.getThirdPoint(points[i - 1], points[i], angle, w, false);
      leftBodyPnts.push(left);
      rightBodyPnts.push(right);
    }
    return leftBodyPnts.concat(rightBodyPnts);
  }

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
