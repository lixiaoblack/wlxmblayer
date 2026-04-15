/*
 * @Autor: lq
 * @Date: 2023-07-26 11:21:40
 * @LastEditTime: 2025-01-03 10:26:43
 * @Description: 
 */
// import L from "leaflet";
import BaseLayer from "../../baseLayer";
import { defaultVelocityOptions, IOptions } from "./config";
import { IGridOptions } from '../../config';

class FormatVelocityData extends BaseLayer {
  constructor(
    public u: (number | string)[][],
    public v: (number | string)[][],
    public options: IOptions
  ) {
    super("velocity");
    this.options.velocityOptions = {
      ...defaultVelocityOptions,
      ...this.options.velocityOptions!
    }
    this.init();
  }

  velocityOptions: any

  init() {
    this.isGo();
    const velocityData = this.createVelocityData(this.u, this.v, this.options.gridOptions);
    this.velocityOptions = this.createOptions(velocityData);
  }



  private createVelocityData(u: (number | string)[][], v: (number | string)[][], options: IGridOptions) {
    let { lonStep: dx, latStep: dy, startLat: la1, endLat: la2, startLon: lo1, endLon: lo2, lonCount: nx, latCount: ny } = options;
    if (dy > 0) {
      la1 = options.endLat;
      la2 = options.startLat;
      u = this.u.reverse();
      v = this.v.reverse();
    }
    dx = Math.abs(dx);
    dy = Math.abs(dy);
    const flatU = this.flatArr(u);
    const flatV = this.flatArr(v);
    this.isGo();
    return [
      {
        header: {
          parameterUnit: "m.s-1",
          parameterNumber: 2,
          parameterCategory: 2,
          parameterNumberName: "eastward_wind",
          dx,
          dy,
          la1,
          la2,
          lo1,
          lo2,
          nx,
          ny,
          refTime: "",
        },
        data: flatU,
      },
      {
        header: {
          parameterUnit: "m.s-1",
          parameterNumber: 3,
          dx,
          dy,
          parameterNumberName: "northward_wind",
          la1,
          la2,
          parameterCategory: 2,
          lo2,
          nx,
          ny,
          refTime: "",
          lo1,
        },
        data: flatV,
      },
    ];
  }

  private createOptions(header: any) {
    const { legend } = this.options;
    let {
      minVelocity,
      maxVelocity,
      velocityScale,
      lineWidth,
      colorScale,
      particleAge,
      particleMultiplier,
      frameRate,
    } = this.options.velocityOptions!;
    if (legend) {
      colorScale = []
      for (let item of legend) {
        if (maxVelocity! < item.value) maxVelocity = item.value as number;
        if (minVelocity! > item.value) minVelocity = item.value as number;
        colorScale.push(this.getRgba(item.color));
      }
    }
    this.isGo();
    return {
      displayValues: true,
      displayOptions: {
        velocityType: "流场",
        position: "bottomleft",
        emptyString: "暂无数据",
        angleConvention: "bearingCW",
        displayPosition: "bottomleft",
        displayEmptyString: "暂无数据",
        speedUnit: "m/s",
        directionString: "方向",
        speedString: "速度",
      },
      data: header,
      minVelocity, 
      maxVelocity,
      velocityScale,
      lineWidth, 
      colorScale, 
      particleAge, 
      particleMultiplier, 
      frameRate
    };
  }
}

export default FormatVelocityData;
