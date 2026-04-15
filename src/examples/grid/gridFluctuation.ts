/*
 * @Autor: lq
 * @Date: 2023-08-19 18:54:26
 * @LastEditTime: 2025-03-05 14:37:53
 * @Description:
 */

import YMapbox from "../../components/index";
import GridFluctuationLayer from "../../components/layers/grid/gridFluctuation";
import dat from "dat.gui";
// import "dat.gui/src/dat/";
import {
  radarLegend,
} from "./config";
import { calCRData, getDataByImages } from "../../components/utils";
import { rain24Legend } from "../../components/legend";

let gui = new dat.GUI();

let demo = 2;

if (demo === 1) {
  let ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    center: [108.84945841889083, 33.77849733721932],
    mapType: ['TianDiTu.Normal.Annotion', "windy"],
    zoom: 2,
    container: 'ssmap',
    load: async () => {
      let guiControls = {
        play: false,
        index: 0,
        index5: false,
        index6: false,
      };
      
      let layerPlay = gui.add(guiControls, "play", false);
      let index5 = gui.add(guiControls, "index5", false);
      let index6 = gui.add(guiControls, "index6", false);
      let indexGui = gui.add(guiControls, "index", 0, 13, 1);

      const urls: string[] = [];
      const levels: number[] = [];
      const levelsLabel: string[] = [];
      Array(14)
        .fill(0)
        .forEach((_item, index) => {
          const height = 1000 * (14 - index);
          levels.push(1000 * index);
          levelsLabel.push(1000 * index + "米");
          urls.push(`public/images/radar/${height}.png`);
        });

      const imageData = await ymap.getDataByImages(urls, new Map([[2555, 0]]));
      let cr = calCRData(imageData.data)

      let layer = new GridFluctuationLayer([cr], {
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
          altScale: 1,
          updownScale: 100000,
        },
        legend: radarLegend
      }).addTo();

      indexGui.onChange(val => {
        // layer.dataIndex = val
        layer.updateAnimationData(imageData.data[val])
      })

      layerPlay.onChange((val) => {
        if (val) {
          layer.animation();
        } else {
          layer.stopAnimation();
        }
      });

      index5.onChange(val => {
        if (val) {
          layer.updateAnimationData(imageData.data[5])
        }
      })

      index6.onChange(val => {
        if (val) {
          layer.updateAnimationData(imageData.data[6])
        }
      })
    },
  });
} else if (demo === 2) {
  let ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    center: [108.84945841889083, 33.77849733721932],
    zoom: 2,
    load: async (map) => {
      let guiControls = {
        添加图层: true,
      };
      
      let showLayer = gui.add(guiControls, "添加图层");
      const imageData = await getDataByImages(['http://10.1.109.140:9000/henan-climate/2025/03/04/lsjsyb_tpe_Total_precipitation_surface_20240526000000_20240527210000_45_0.0.png'], new Map([[2555, 0]]));
      let cr = calCRData(imageData.data)
      
      let layer = new GridFluctuationLayer([cr], {
        gridOptions: {
          "startLat": 30.5,
          "endLat": 32.75,
          "latCount": 18,
          "latStep": 0.125,
          "startLon": 116.375,
          "endLon": 118.125,
          "lonCount": 14,
          "lonStep": 0.125,
          altitude: 0,      
          updownScale: 2.4,
        },
        maxValue: imageData.maxValue,
        minValue: imageData.minValue,
        // isUpdownReverse: true,
        legend: rain24Legend
      }).addTo();

      showLayer.onChange(val => {
        if (val) {
          layer.addTo();
        } else {
          layer.removeLayer()
        }
      })
    },
  });
} else if (demo === 3) {
  let ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    center: [108.84945841889083, 33.77849733721932],
    zoom: 3,
    load: async (map) => {},
  });
} else if (demo === 4) {
  let ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    center: [108.84945841889083, 33.77849733721932],
    zoom: 3,
    load: async (map) => {},
  });
}
