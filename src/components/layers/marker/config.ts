/*
 * @Autor: lq
 * @Date: 2023-07-24 00:08:21
 * @LastEditTime: 2025-02-08 18:47:18
 * @Description:
 */
import { ILegend } from '../../config'

export const defaultOption = {
  showPoint: false,
  isCluster: true,
  background: 'rgba(0,0,0,1)',
  color: '#fff',
  iconSize: [24, 24] as [number, number],
  lonLatAlias: ['lon', 'lat'],
}

export interface MarkerIOptions {
  type: 'image' | 'text' | 'windPlume' | 'point'
  field: string
  isCluster?: boolean
  clusterOptions?: {
    clusterRadius?: number | undefined
    clusterMaxZoom?: number | undefined
    clusterMinPoints?: number | undefined
    clusterProperties?: object | undefined
  }
  lonLatAlias?: string[]
  formatter?: (data: any) => void
  legend?: ILegend[]
  wd?: string
  ws?: string
  value?: number | string
  url?: string
  acUrl?: string
  iconSize?: [number, number]
  iconAnchor?: [number, number]
  className?: string
  //文字的背景色
  background?: string
  //文字的颜色
  color?: string
  textShadow?: string
  invalidVal?: (string | number)[]
  showPoint?: boolean
  pointSize?: number
  pointColor?: string
  suffix?: string
  suffixClassName?: string
  prefix?: string
  prefixClassName?: string
  windPlumePath?: string
  popUp?: { [name: string]: string[] } | string
  formatDataCallback?: (data: unknown) => unknown
  clickCallback?: (info: any) => void
  enterCallback?: (info: any) => void
  leaveCallback?: (info: any) => void
  moveCallback?: (info: any) => void
}

export const windSpeedIconName = [
  1,
  2,
  4,
  6,
  8,
  10,
  12,
  14,
  16,
  18,
  20,
  22,
  24,
  26,
  28,
  30,
  32
]
