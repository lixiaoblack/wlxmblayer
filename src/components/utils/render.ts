/*
 * @Autor: lq
 * @Date: 2022-02-17 14:12:03
 * @LastEditTime: 2022-03-15 11:22:44
 * @Description: 
 */
//@ts-nocheck
import { Stats } from "../../lib/Stats"
/**
 * Initialize the statistics domelement
 *
 * @param {Number} type 0: fps, 1: ms, 2: mb, 3+: custom
 * @returns stats javascript object
 */
export function initStats(type: number = 0) {
  var stats = new Stats()

  stats.showPanel(type); // 0: fps, 1: ms, 2: mb, 3+: custom
  document.body.appendChild(stats.dom);

  return stats;
}