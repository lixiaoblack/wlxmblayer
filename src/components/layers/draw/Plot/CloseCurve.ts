import * as PlotUtils from './Plot.Util';
import * as Constants from './Plot.Const';

//  
export class ClosedCurve {
  /** */
  static t: number = 0.3;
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
      let points = this.points.length;
      if (points < 2) {
        return false;
      } else if (points === 2) {
        this.shpPoints = this.points;
      } else {
        let pts = this.getPoints();
        pts.push(pts[0], pts[1]);
        let normals: any[] = [];
        let pList = [];
        for (let i = 0; i < pts.length - 2; i++) {
          let normalPoints = PlotUtils.getBisectorNormals(this.t, pts[i], pts[i + 1], pts[i + 2]);
          normals = normals.concat(normalPoints);
        }
        let count = normals.length;
        normals = [normals[count - 1]].concat(normals.slice(0, count - 1));
        for (let i = 0; i < pts.length - 2; i++) {
          let pnt1 = pts[i];
          let pnt2 = pts[i + 1];
          pList.push(pnt1);
          for (let t = 0; t <= Constants.FITTING_COUNT; t++) {
            let pnt = PlotUtils.getCubicValue(t / Constants.FITTING_COUNT, pnt1, normals[i * 2], normals[i * 2 + 1], pnt2);
            pList.push(pnt);
          }
          pList.push(pnt2);
        }
        this.shpPoints = pList;
      }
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
