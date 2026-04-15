/*
 * @Author: lq
 * @LastEditors: Please set LastEditors
 * @Date: 2021-04-14 10:49:41
 * @LastEditTime: 2023-06-26 09:57:17
 * @Description: 计算
 */

import BigNumber from "bignumber.js";


/**
 *
 * 加法
 * @export
 * @param {number} a
 * @param {number} b
 * @returns
 */
export function plus(a: number, b: number) {
  const result = new BigNumber(a).plus(new BigNumber(b));
  return result.toNumber();
}


/**
 *
 * 减法
 * @export
 * @param {number} a
 * @param {number} b
 * @returns
 */
export function minus(a: number, b: number) {
  const result = new BigNumber(a).minus(new BigNumber(b));
  return result.toNumber();
}


/**
 *
 * 乘法
 * @export
 * @param {number} a
 * @param {number} b
 * @returns
 */
export function mul(a: number, b: number) {
  return new BigNumber(a).multipliedBy(new BigNumber(b)).toNumber();
}


/**
 *
 * 除法
 * @export
 * @param {number} a
 * @param {number} b
 * @returns
 */
export function div(a: number, b: number) {
  return new BigNumber(a).div(new BigNumber(b)).toNumber();
}


export function toFixed(a: number) {
  return new BigNumber(a).toFixed();
}
