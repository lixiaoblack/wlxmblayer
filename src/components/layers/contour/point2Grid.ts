/**
 * startDate: 2021年1月19日
 * author: lq
 * description: 站点数据差值成格点数据
 */
import { IContourOptions } from '../../config'
import { Interpolate } from '../../lib/wContour/Interpolate'
import UtilsClass from '../../utils/UtilsClass'
interface IOptions {
  valueName: string
  gridOptions: IContourOptions
  lonAlias?: string
  latAlias?: string
  undef?: number
  scale?: number
}

class Point2Grid extends UtilsClass {
  /**
   * 离散点数据差值成栅格数据
   * @param {IData[]} data eg: [{lon: 92, lat: 28, tem: 12}]
   * @param {IOptions} options
   * @memberof Point2Grid
   */
  constructor(
    public data: { [name: string]: number }[],
    public options: IOptions
  ) {
    super()
    this.options = {
      lonAlias: 'lon',
      latAlias: 'lat',
      undef: 999999,
      ...this.options,
    }
    this.init()
  }

  private NumberOfNearestNeighbors = 5
  gridData: number[][] = []
  gridXY_Undef: number[][] = []

  init() {
    const formatData = this.formatData()
    this.gridXY_Undef = this.createGridXY_Undef()
    this.timingBegin('站点插值')
    this.gridData = this.interpolation_IDW_Neighbor_Undef(formatData)
    this.timingStop()
  }

  /**
   *
   * 格式化数据
   * @returns {[number, number, number][]}
   * @memberof Point2Grid
   */
  private formatData(): [number, number, number][] {
    const formatData: [number, number, number][] = []
    const { lonAlias, latAlias, valueName, scale } = this.options
    for (let point of this.data) {
      formatData.push([
        1 * point[lonAlias!],
        1 * point[latAlias!],
        point[valueName] * scale!,
      ])
    }
    return formatData
  }

  /**
   *
   * 根据栅格参数进行经度/纬度方向的等距离细分
   * @private
   * @returns {[number[], number[]]}
   * @memberof Point2Grid
   */
  private createGridXY_Undef(): [number[], number[]] {
    const {
      xStart,
      xEnd,
      yStart,
      yEnd,
      xSize,
      ySize,
    } = this.options.gridOptions
    let x: number[] = []
    let y: number[] = []
    x.length = xSize
    y.length = ySize
    Interpolate.createGridXY_Num(xStart, yStart, xEnd, yEnd, x, y)
    return [x, y]
  }

  /**
   *
   * 用反距离加权法插值
   * @param {number[][]} data
   * @returns
   * @memberof Point2Grid
   */
  interpolation_IDW_Neighbor_Undef(data: [number, number, number][]) {
    return Interpolate.interpolation_IDW_Neighbor_Undef(
      data,
      this.gridXY_Undef[0],
      this.gridXY_Undef[1],
      this.NumberOfNearestNeighbors,
      this.options.undef!
    )
  }

  getGridData() {
    return this.gridData
  }

  getGridXy() {
    return this.gridXY_Undef
  }
}

export default Point2Grid
