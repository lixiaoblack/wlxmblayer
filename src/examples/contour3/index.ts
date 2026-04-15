/*
 * @Autor: lq
 * @Date: 2022-02-08 17:46:06
 * @LastEditTime: 2025-05-12 17:48:42
 * @Description:
 *
 */

import fly from "flyio";
import YMapbox from "../../components/index";
import dat from "dat.gui";
// import "dat.gui/src/dat/";
import {
  calArrMaxMin,
  flatArr,
  getDataByImages,
  randomNum,
} from "../../components/utils/index";
// import VelocityLayer from "../../components/layers/velocity";
import VelocityLayer from "../../components/layers/velocity";
import CfdLayer from "../../components/layers/velocity/cfd";
import { ws1Legend, wsLegend } from "../../components/config";
import { radarLegend, windLegend } from "../grid/config";
// import { GridDataLayer } from "../../main";
import BeidouLayer from "../../components/layers/beidou";
import { ThreeLayer } from "../../main";
import Contour3Layer from "../../components/layers/contour3";
import Contour3GlLayer from "../../components/layers/contour3/indexGl";
let gui = new dat.GUI();
let guiControls = {
  beidou: false,
};

let beidou = gui.add(guiControls, "beidou", false);

let demo = 2;

if (demo === 1) {
  const smap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["GeovisMap"],
    center: [116.11619693884654,28.69418060117718],
    // center: [116.96417567835493, 31.62085331904],
    zoom: 8.4,
    isShowClickResult: true,
    load: async (map) => {
      map.jumpTo({
        center: [116.11619693884654,28.69418060117718],
        zoom: 8.400000000000002, pitch: 73.4999999999999, bearing: 0,
      })
      const urls: string[] = [];
      const levels: number[] = [];
      Array(14)
        .fill(0)
        .forEach((_item, index) => {
          const height = 1000 * (14 - index);
          levels.push(1000 * index);
          urls.push(`/images/radar/${height}.png`);
        });

      const imageData = await getDataByImages(urls.reverse());

      const layer = new Contour3Layer(imageData.data, {
        gridOptions: {
          startLon: 114.4,
          endLon: 117.4,
          lonStep: 0.01,
          lonCount: 301,
          startLat: 27.2,
          endLat: 30.2,
          latStep: 0.01,
          latCount: 301,
          altitude: 0,
          levels,
          altScale: 10,
        },
        iosLevel: [13,23,33,432,53,63],
        legend: radarLegend,
        opacity: 0.8
      });
      layer.addTo();
    },
  });
} 
//用gl绘制
else if (demo === 2) {
  const smap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["GeovisMap"],
    center: [116.11619693884654,28.69418060117718],
    // center: [116.96417567835493, 31.62085331904],
    zoom: 8.4,
    isShowClickResult: true,
    load: async (map) => {
      map.jumpTo({
        center: [116.11619693884654,28.69418060117718],
        zoom: 8.400000000000002, pitch: 73.4999999999999, bearing: 0,
      })
      const urls: string[] = [];
      const levels: number[] = [];
      Array(14)
        .fill(0)
        .forEach((_item, index) => {
          const height = 1000 * (14 - index);
          levels.push(1000 * index);
          urls.push(`/images/radar/${height}.png`);
        });

      const imageData = await getDataByImages(urls.reverse());

      const layer = new Contour3GlLayer(imageData.data, {
        gridOptions: {
          startLon: 114.4,
          endLon: 117.4,
          lonStep: 0.01,
          lonCount: 301,
          startLat: 27.2,
          endLat: 30.2,
          latStep: 0.01,
          latCount: 301,
          // altitude: 0,
          levels,
          // altScale: 1000,
        },
        iosLevel: [13,23,33,432,53,63],
        legend: radarLegend,
        opacity: 0.8
      });
      layer.addTo();
    },
  });
}

