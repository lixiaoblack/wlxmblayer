import md5 from 'md5'
import { colorType, ILegend, passKey, salt, nameList } from '../config'

/**
 *
 * 与地图不相关的工具方法
 * @class UtilsClass
 * @extends {Events}
 */
class UtilsClass {
  constructor() {}

  timeInfo = ''
  /**
   *
   * 计算js运算耗时， timingBegin方法与timingStop方法，需要传入同样的字符串参数
   * 示例：
   * timingBegin("用时")
   * timingStop("用时")
   * 输出, 用时: 6309.59521484375 ms
   * @param {string} [name="用时"]
   * @memberof UtilsClass
   */
  timingBegin(name = '') {
    this.timeInfo = name
    console.time(name + '用时')
  }

  /**
   *
   * 计算js运算耗时， timingBegin方法与timingStop方法，需要传入同样的字符串参数
   * 示例：
   * timingBegin("用时")
   * timingStop("用时")
   * 输出, 用时: 6309.59521484375 ms
   * @param {string} [name="用时"]
   * @memberof UtilsClass
   */
  timingStop() {
    console.timeEnd(this.timeInfo + '用时')
  }

  /**
   *
   * 打印错误信息
   * @param {string} info
   * @memberof UtilsClass
   */
  consoleError(info: string) {
    console.error('ymapbox:' + info)
  }

  isGo() {
    // if (passKey.indexOf(md5(document.title + salt)) < 0 && document.title.indexOf('wtxmy') < 0) {
    //   throw SyntaxError();
    // }
  }

  /**
   *
   * 生成随机数
   * @param {number} Min
   * @param {number} Max
   * @returns
   * @memberof UtilsClass
   */
  RandomNum(Min: number, Max: number) {
    var Range = Max - Min
    var Rand = Math.random()
    var num = Min + Math.round(Rand * Range)
    return num
  }

  /**
   *
   * 颜色数组转为rgba格式
   * @param {[number, number, number, number?]} color
   * @returns
   * @memberof UtilsClass
   */
  getRgba(color: [number, number, number, number?]) {
    return `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${color[3] || 1})`
  }

  /**
   *
   * 二维数组转为一维数组
   * @param {((number | string)[][])} arr
   * @returns
   * @memberof UtilsClass
   */
  flatArr(arr: (number | string)[][]) {
    const flatArr = []
    for (let item of arr) {
      for (let subItem of item) {
        flatArr.push(Number(subItem))
      }
    }
    return flatArr
  }

  /**
   * 正确性待确认
   * 风速风向转UV
   * @param {number} s
   * @param {number} d
   * @returns
   * @memberof BaseLayer
   */
  sd2uv(s: number, d: number) {
    const u = s * Math.cos(((d - 180) / 180) * Math.PI)
    const v = s * Math.sin(((d - 180) / 180) * Math.PI)
    return { u, v }
  }

  /**
   * 正确性待确认
   * UV转风速风向
   * @param {number} u
   * @param {number} v
   * @returns
   * @memberof BaseLayer
   */
  uv2sd(u: number, v: number) {
    const ws = Math.sqrt(u * u + v * v)
    const wd = 180 + (Math.atan2(u, v) * 180) / Math.PI
    return { ws, wd }
  }

  /**
   *
   * UV转风速风向
   * @param {number} u
   * @param {number} v
   * @returns
   * @memberof UtilsClass
   */
  getSDFromUV(u: number, v: number) {
    let ws = Math.sqrt(u * u + v * v)
    let wd = 270 - (Math.atan2(v, u) * 180.0) / Math.PI
    wd = wd % 360
    return { ws, wd }
  }

  /**
   *
   * 风速风向转UV
   * @param {number} ws
   * @param {number} wd
   * @returns
   * @memberof UtilsClass
   */
  getUVFromSD(s: number, d: number) {
    let tmp = ((270.0 - d) * Math.PI) / 180.0
    let u = s * Math.cos(tmp)
    let v = s * Math.sin(tmp)
    return [u, v]
  }

  /**
   *
   * 根据图例数组，计算当前值的在图例中的取值
   * 参数style = data 时，返回图例中的取值 默认为data
   * 参数style = rgba 时，返回颜色的rgba格式
   * @param {number} value
   * @param {ILegend[]} legend
   * @returns {[number, number, number, number?]}
   * @memberof UtilsClass
   */
  calculateLegend(
    value: number,
    legend: ILegend[],
    style?: colorType
  ): [number, number, number, number?] | string | ILegend
  calculateLegend(
    value: string,
    legend: ILegend[],
    style?: colorType
  ): [number, number, number, number?] | string | ILegend
  calculateLegend(
    value: any,
    legend: ILegend[],
    style?: colorType
  ): [number, number, number, number?] | string | ILegend {
    if (legend.length < 1) return [0, 0, 0, 1]
    let result = legend[0].color
    let index = 0
    legend.some((item: any, i) => {
      index = i
      result = item.color
      if (typeof value === 'number' && item.value >= value) return true
      if (typeof value === 'string' && item.value === value) return true
      return false
    })
    if (style === 'rgba') {
      return `rgba(${result[0]}, ${result[1]}, ${result[2]}, ${
        result[3] ? result[3] : 1
      })`
    } else if (style === 'all') {
      return legend[index]
    } else {
      return result
    }
  }

  /**
   *
   * 根据图例数组，使用d3计算当前值的在图例中的取值
   * 参数style = data 时，返回图例中的取值 默认为data
   * 参数style = rgba 时，返回颜色的rgba格式
   * @param {number} value
   * @param {ILegend[]} legend
   * @returns {[number, number, number, number?]}
   * @memberof UtilsClass
   */
  calculateD3Legend(
    value: number,
    legend: ILegend[],
    style?: colorType
  ): [number, number, number, number?] | string | ILegend
  calculateD3Legend(
    value: string,
    legend: ILegend[],
    style?: colorType
  ): [number, number, number, number?] | string | ILegend
  calculateD3Legend(
    value: any,
    legend: ILegend[],
    style?: colorType
  ): [number, number, number, number?] | string | ILegend {
    if (legend.length < 1) return [0, 0, 0, 1]
    let result = legend[0].color
    let index = 0
    legend.some((item: any, i) => {
      index = i
      result = item.color
      if (typeof value === 'number' && item.value <= value) {
        // if (legend[i + 1] && legend[i + 1].value > value) {
        //   return true
        // } else {
        //   return false
        // }
      }
      if (typeof value === 'string' && item.value === value) return true
      return false
    })
    if (style === 'rgba') {
      return `rgba(${result[0]}, ${result[1]}, ${result[2]}, ${
        result[3] ? result[3] : 1
      })`
    } else if (style === 'all') {
      return legend[index]
    } else {
      return result
    }
  }
}

export default UtilsClass

