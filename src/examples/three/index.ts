/*
 * @FilePath: index.ts
 * @Author: wanglx
 * @Date: 2025-02-18 11:32:32
 * @LastEditors: wanglx
 * @LastEditTime: 2025-07-02 17:19:15
 * @Description:
 */
import YMapbox from "../../components/index";
import dat from "dat.gui";
import GridDataLayer from "../../components/layers/grid/indexData";
import ThreeLayer from "../../components/layers/three/index";
import GlowLine from "../../components/layers/three/glowLine";
import fly from "flyio";
import { getCubeGridRange, getDataByImages } from "../../components/utils";
import { radarLegend } from "../grid/config";
import * as THREE from "three";
import CircleWave from "../../components/layers/three/circleWave";
import { demo6 } from "./demo6";
import { demo2 } from "./demo2";
import { demo1 } from "./demo1";
import { demo5 } from "./demo5";
import { demo7 } from "./demo7";

let demo = 7;

const smap = new YMapbox({
  mapType: ["TianDiTu.Normal.Map"],
  center: [117.2400347222574, 31.87576388893649],
  isShowClickResult: true,
  antialias: true,
  zoom: 14,
  pitch: 0,
  bearing: 0,
  load: async (map) => {
    //  点击任意点，生成网格，向外扩散若干格子
    if (demo === 1) {
      demo1(smap);
    }
    //剖面 + 飞行
    else if (demo === 2) {
      demo2(smap);
    }
    // 测试色斑图和等值线
    else if (demo === 3) {
    }
    //合肥建筑
    else if (demo === 4) {
    }
    // 飞行
    else if (demo === 5) {
      demo5(smap);
    }
    // 根据经纬度和步长绘制网格
    else if (demo === 6) {
      demo6(smap);
    }
    // 实时飞行
    else if (demo === 7) {
      demo7(smap);
    }
  },
});
