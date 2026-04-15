/*
 * @Autor: lq
 * @Date: 2022-02-08 17:46:06
 * @LastEditTime: 2025-05-29 23:19:07
 * @Description:
 */

import fly from "flyio";
import YMapbox from "../../components/index";
import GridLayer from "../../components/layers/grid/index";
import GridDataLayer from "../../components/layers/grid/indexData";
import { radarLegend, radarLegend1, radarLegend2, windLegend } from "./config";
import dat from "dat.gui";
// import "dat.gui/src/dat/";
import { ILegend, wsLegend } from "../../components/config";
import DomToImage from "../../components/layers/screenClip/screenShot";
//@ts-nocheck
// import domtoimage from "dom-to-image";
import { temLegend } from "../../components/legend";
import earcut from "earcut";
import { flatten } from "earcut";
import { calCRData, getDataByImages, getDataByLonlat } from "../../components/utils/index";
import GridValueLayer from "../../components/layers/grid/gridValue";
import GridGrayLayer from "../../components/layers/grid/gridGray";

let demo = 1;

// import VConsole from 'vconsole';

// const vConsole = new VConsole();

if (demo === 1) {
  const ymap = new YMapbox({
    mapType: ["GeovisImage", "windy"],
    center: [114.31948012688872,22.683610301036964],
    zoom: 8.5,
    isShowClickResult: true,
    load: async () => {
      let urls: string[] = [];
      Array(14)
        .fill(0)
        .forEach((_item, index) => {
          const height = 1000 * (14 - index);
          urls.push(`/images/radar/${height}.png`);
        });

      let step = 1;
      let imageData = await ymap.getDataByImages(
        [
          "1.png",
        ],
        undefined,
        step,
        step
      );
      // console.log(imageBit);

      let layer = new GridGrayLayer(imageData.data.slice(0, 1), {
        renderType: ["pixel"],
        gridOptions: {
          startLat: 22.299999237060547 ,
          endLat: 23.100000381469727,
          latCount: 161,
          latStep: 0.004999999888241291,
          startLon: 113.5,
          endLon: 115.0199966430664,
          lonCount: 305,
          lonStep: 0.004999999888241291,
        },
        legend: wsLegend,
        // range: [10, 60],
      }).addTo();
    },
  });
} else if (demo === 2) {
  const ymap = new YMapbox({
    mapType: ["GeovisImage", "windy"],
    center: [115.85711203602574, 28.88909142814427],
    zoom: 5.45906,
    isShowClickResult: true,
    load: async () => {
      let urls: string[] = [];
      Array(14)
        .fill(0)
        .forEach((_item, index) => {
          const height = 1000 * (14 - index);
          urls.push(`/images/radar/${height}.png`);
        });

      let imageData = await ymap.getDataByImages(urls);
      const crData = calCRData(imageData.data);
      // console.log(imageBit);

      let layer = new GridGrayLayer(imageData.data.slice(3, 4), {
        renderType: ["pixel"],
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
          // levels,
          altScale: 1,
        },
        legend: radarLegend,
        range: [10, 60],
      }).addTo();

      // setTimeout(() => {
      //   layer.updateData(imageData.data.slice(6, 7))
      // }, 5000)

      // setTimeout(() => {
      //   layer.removeLayer()
      // }, 10000)
    },
  });
}
