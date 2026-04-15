/*
 * @FilePath: index.ts
 * @Author: wanglx
 * @Date: 2025-03-05 16:00:20
 * @LastEditors: wanglx
 * @LastEditTime: 2025-03-29 13:27:09
 * @Description:
 */
/*
 * @FilePath: index.ts
 * @Author: wanglx
 * @Date: 2025-02-18 11:32:32
 * @LastEditors: wanglx
 * @LastEditTime: 2025-03-05 15:45:56
 * @Description:
 */
import YMapbox from "../../components/index";
import dat from "dat.gui";
import BeidouLayer from "../../components/layers/beidou";
import ThreeLayer from "../../components/layers/three";
import { demo1 } from "./demo1";

let demo = 1;

const smap = new YMapbox({
  mapType: ["TianDiTu.Normal.Map"],
  center: [116.53951986923732, 30.5100551941309],
  isShowClickResult: true,
  antialias: true,
  zoom: 12,
  pitch: 0,
  bearing: 0,
  load: async (map) => {
    if (demo === 1) {
      demo1(smap);
    } else if (demo === 2) {
    } else if (demo === 3) {
    } else if (demo === 4) {
    }
  },
});
