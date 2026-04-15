import * as PlotUtils from './Plot.Util';
import * as Constants from './Plot.Const';

//  
export class GatheringPlace {
  /** */
  static t: number = 0.4;
  /**  */
  static MaxPointCount: number = 3;
  /**  */
  static MinPointCount: number = 2;
  /**  */
  static points: number[][] = [];
  /**  */
  static shpPoints: number[][] = [];

  /**  */
  static generate = () => {
    try {
      let pList = [];
      if (this.points.length < 2) {
        return false;
      } else {
        if (this.points.length === 2) {
          let mid = PlotUtils.Mid(this.points[0], this.points[1]);
          let d = PlotUtils.MathDistance(this.points[0], mid) / 0.9;
          let pnt = PlotUtils.getThirdPoint(this.points[0], mid, Constants.HALF_PI, d, true);
          this.points = [this.points[0], pnt, this.points[1]];
        }
        let mid = PlotUtils.Mid(this.points[0], this.points[2]);
        this.points.push(mid, this.points[0], this.points[1]);
        let normals: any[] = [],
          pnt1 = [],
          pnt2 = [],
          pnt3 = [];
        for (let i = 0; i < this.points.length - 2; i++) {
          pnt1 = this.points[i];
          pnt2 = this.points[i + 1];
          pnt3 = this.points[i + 2];
          let normalPoints = PlotUtils.getBisectorNormals(this.t, pnt1, pnt2, pnt3);
          normals = normals.concat(normalPoints);
        }
        let count = normals.length;
        normals = [normals[count - 1]].concat(normals.slice(0, count - 1));
        for (let i = 0; i < this.points.length - 2; i++) {
          pnt1 = this.points[i];
          pnt2 = this.points[i + 1];
          pList.push(pnt1);
          for (let t = 0; t <= Constants.FITTING_COUNT; t++) {
            let pnt = PlotUtils.getCubicValue(t / Constants.FITTING_COUNT, pnt1, normals[i * 2], normals[i * 2 + 1], pnt2);
            pList.push(pnt);
          }
          pList.push(pnt2);
        }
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
