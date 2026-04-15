/*
 * @Autor: lq
 * @Date: 2021-01-21 14:47:13
 * @LastEditTime: 2021-08-20 11:19:35
 * @Description:
 */
import { IContourOptions, IGridOptions, ILegend } from '../../config'

export type TData =
  | (number | string)[][]
  | { [name: string]: number | string }[]

export type renderType = 'surface' | 'line' | 'value'
export type dataType = 'grid' | 'point'

/**
 *
 * @param renderType surface：等值面， line: 等值线
 * @param dataType grid: 栅格数据，不用插值， point: 离散点数据，要做插值处理
 * @param gridOptions 栅格参数，起始经纬度、步长等信息
 * @param analysisValues 以该数值进行分析绘制
 * @param scale 数据的缩放倍数，如果原始数据被乘以10，scale = 0.1
 * @param field 离散点数据时，取哪个字段的值
 * @param lonLatAlias 离散点数据时，经纬度的别名，默认是 [lon, lat]
 * @param legend 图例
 * @param clipData 对图层进行裁剪Polygon数据
 * @param isShowLabel 是否显示分析值
 * @param labelMaxDistance label显示的间隔
 * @param undef 无效数据
 * @param contourLineOption 等值线的样式
 * @param contourLabelOption label的样式
 * @export
 * @interface IOptions
 */
export interface IOptions {
  renderType: renderType[]
  dataType: dataType
  gridOptions: IContourOptions
  analysisValues: number[]
  scale?: number
  field?: string
  legend?: ILegend[]
  clipData?: GeoJSON.Polygon
  isShowLabel?: boolean
  labelMaxDistance?: number
  undef?: number
  lonLatAlias?: string[]
  contourLineOption?: IContourLineOption
  contourLabelOption?: ILabelOption
  pane?: string
}

/**
 *
 * @param font: "400 14px 微软雅黑",
 * @param fillColor: "#000",
 * @param strokeColor: "#fff",
 * @export
 * @interface ILabelOption
 */
export interface ILabelOption {
  font?: string
  fillColor?: string
  strokeColor?: string
}
/**
 *
 * @param color: "green",
 * @param weight: 1,
 * @export
 * @interface IContourLineOption
 */
export interface IContourLineOption {
  color?: string
  weight?: number
}
export const defaultOptions = {
  scale: 1,
  lonLatAlias: ['lon', 'lat'],
  isShowLabel: false,
  contourLineOption: {
    color: 'green',
    weight: 1,
  },
  labelMaxDistance: 400,
  contourLabelOption: {
    font: '400 14px 微软雅黑',
    fillColor: '#000',
    strokeColor: '#fff',
  },
  undef: 999999,
}
