/*
 * @Autor: lq
 * @Date: 2022-04-13 11:55:46
 * @LastEditTime: 2025-04-11 22:02:18
 * @Description: 
 */
import { IGridOptions, ILegend, IStyleImage } from '../../config';

/**
 *
 * @param gridOptions 栅格参数，起始经纬度、步长等信息
 * @param velocityOptions 流场参数
 * @param legend 图例
 * @export
 * @interface IOptions
 */
export interface  IOptions{
  gridOptions: IGridOptions;
  velocityOptions?: IVelocityOptions;
  legend?: ILegend[];
  numParticles?: number;
}

export interface IVelocityOptions {
  gridOptions: IGridOptions;
  legend?: ILegend[];
  particleSize?: number;
  numParticles?: number;
  showCell?: boolean;
  showLabel?: boolean;
  cellColor?: number[];
   isBbox?: boolean;
  labelInfo?: {
    value?: (string | number)[];
    color?: string;
    fontSize?: number;
  }
  maxValue: number[];
  minValue: number[];
  velocityOptions?: {
    opacity?: number //  0.996; //决定了粒子轨迹随时间淡出的速度
    speed?: number; // 控制粒子移动的速度
    dropRate?: number; // 控制粒子移动到随机位置的频率
    dropRateBump?: number; // 相对于单个粒子速度的下降率增加量
  };
}

/**
 * 
 * @param minVelocity 粒子最小速度（ m/s ）
 * @param maxVelocity  粒子最大速度（ m/s ）
 * @param velocityScale 风速的比例 ( 粒子的小尾巴长度 )，任意默认为0.005
 * @param lineWidth 绘制粒子的线宽
 * @param particleAge 粒子在再生之前绘制的最大帧数
 * @param particleMultiplier 粒子计数标量（ 粒子密度 ）
 * @param frameRate 每秒所需的帧数
 * @export
 * @interface IVelocityOptions
 */
export interface IVelocityOptions {
  minVelocity?: number,
  maxVelocity?: number, //
  velocityScale?: number,
  lineWidth?: number,
  particleAge?: number,
  particleMultiplier?: number,
  frameRate?: number,
  colorScale?: string[]
}

export const defaultVelocityOptions = {
  minVelocity:  0, 
  maxVelocity:  10,
  velocityScale:  0.001,
  lineWidth:  1, 
  colorScale: ["rgba(255, 255, 255 ,1)"], 
  particleAge: 90, 
  particleMultiplier:  1 / 500, 
  frameRate: 1000,
}