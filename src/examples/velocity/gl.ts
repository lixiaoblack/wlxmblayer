/*
 * @Autor: lq
 * @Date: 2022-02-08 17:46:06
 * @LastEditTime: 2025-07-05 09:23:55
 * @Description:
 *
 */

import fly from "flyio";
import YMapbox from "../../components/index";
import dat from "dat.gui";
// import "dat.gui/src/dat/";
import { calArrMaxMin, flatArr, getDataByImages, randomNum } from "../../components/utils/index";
// import VelocityLayer from "../../components/layers/velocity";
import VelocityLayer from "../../components/layers/velocity";
import CfdLayer from "../../components/layers/velocity/cfd";
import { ws1Legend, wsLegend } from "../../components/config";
import { windLegend } from "../grid/config";
// import { GridDataLayer } from "../../main";
import BeidouLayer from "../../components/layers/beidou";
import { ThreeLayer } from "../../main";
import { demo4 } from "./demo4";
import { demo5 } from "./demo5";
import { demo6 } from "./demo6";

let gui = new dat.GUI();
let guiControls = {
  height: 0,
  maxWind: 40,
  play: false,
  moveSecLon: 0,
  moveSecLat: 0,
  beidou: false,
  log: false
};
// let layerHeight = gui.add(guiControls, "height", 0, 100000, 3000);
// let maxWind = gui.add(guiControls, "maxWind", 0, 40, 1);
// let layerPlay = gui.add(guiControls, "play", false);
// let beidou = gui.add(guiControls, "beidou", false);

// import VConsole from 'vconsole';

// const vConsole = new VConsole();

let demo = 6;

if (demo === 1) {

  let guiControls = {
    添加图层: true,
    label: false,
    cell: false,
    scale: 100,
    size: 2,
    speed: 13,
    opacity: 0.9,
    numParticles: 32 * 32
  };
  
  let label = gui.add(guiControls, "label");
  let cell = gui.add(guiControls, "cell");
  let showLayer = gui.add(guiControls, "添加图层");
  let size = gui.add(guiControls, "size", 1, 10, 1);
  let speed = gui.add(guiControls, "speed", 0.001, 100, 10);
  let opacity = gui.add(guiControls, "opacity", 0, 1, 0.1);
  let scale = gui.add(guiControls, "scale", 1, 1000, 100);
  let numParticles = gui.add(guiControls, "numParticles", 16 * 16, 64 * 64, 100);

  const smap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["windy"],
    center: [114.51119688724839,22.78815956789127],
    // center: [116.96417567835493, 31.62085331904],
    zoom: 8,
    isShowClickResult: true,
    // pitch: 65,
    // bearing: 179.58114366757923,
    load: async () => {

      // smap.setFog()

      const index = [
        "3000.0",
        "2900.0",
        "2800.0",
        "2700.0",
        "2600.0",
        "2500.0",
        "2400.0",
        "2300.0",
        "2200.0",
        "2100.0",
        "2000.0",
        "1900.0",
        "1800.0",
        "1700.0",
        "1600.0",
        "1500.0",
        "1400.0",
        "1300.0",
        "1200.0",
        "1100.0",
        "1000.0",
        "900.0",
        "800.0",
        "700.0",
        "600.0",
        "500.0",
        "400.0",
        "300.0",
        "200.0",
        "100.0",
        "0.0"
    ]
      const levels: number[] = []
      const levelsValue: string[] = []
      const uu: string[] = [],
        vv: string[] = [],
        ww: string[] = [];
      index.reverse().slice(0, 1).forEach((item) => {
        levels.push(Number(item))
        levelsValue.push(item + "米")
        uu.push(`https://wtxm.geovisearth.com/minio/low-altitude-economy/ads/forecast-sz-500m/2025/202504/29/cast_2025042906_20250429_1115.nc_wndVel_wndVel_20250429140000_20250429191500_${item}.png`);
        vv.push(`https://wtxm.geovisearth.com/minio/low-altitude-economy/ads/forecast-sz-500m/2025/202504/29/cast_2025042906_20250429_1115.nc_wndVel_wndVel_20250429140000_20250429191500_${item}.png`);
        ww.push(`https://wtxm.geovisearth.com/minio/low-altitude-economy/ads/forecast-sz-500m/2025/202504/29/cast_2025042906_20250429_1115.nc_wndVel_wndVel_20250429140000_20250429191500_${item}.png`);
        // https://wtxm.geovisearth.com/minio/low-altitude-economy/ads/forecast-sz-500m/2025/202504/29/cast_2025042906_20250429_1115.nc_wndVel_wndVel_20250429140000_20250429191500_100.0.png
      });


      const imageDataU = await getDataByImages(uu, new Map([[2555, 0]]), 1, 1, 1, true);
      const imageDataV = await getDataByImages(vv, new Map([[2555, 0]]), 1, 1, 1, true);
      const imageDataW = await getDataByImages(ww, new Map([[2555, 0]]), 1, 1, 1, true);

      new ThreeLayer().addTo()
      const layer = new VelocityLayer({
        uData: imageDataU.data,
        vData: imageDataV.data,
        // wData: imageDataW.data,
      }, {
        gridOptions: {
          "startLat": 23.100000381469727,
          "endLat": 22.299999237060547,
          "latCount": 161,
          "latStep": -0.004999999888241291,
          "startLon": 113.5,
          "endLon": 115.0199966430664,
          "lonCount": 305,
          "lonStep": 0.004999999888241291,
          levels: levels,
          altScale: 100,
          altitude: 1
        },
        maxValue: [imageDataU.maxValue, imageDataV.maxValue],
        minValue: [imageDataU.minValue, imageDataV.minValue],
        numParticles: 64 * 64,
        particleSize: 4,
        // showCell: true,
        // cellColor: [255, 0, 0],
        // labelInfo: {
        //   // value: levelsValue,
        //   color: '#f00',
        //   // fontSize: 12
        // },
        legend: wsLegend,
        velocityOptions: {
          opacity: 0.8,
          speed: 0.2
        }
      })
      layer.addTo();

      scale.onChange(val => {
        layer.scale = val
      })

      cell.onChange(val => {
        if (val) {
          layer.addCell()
        } else {
          layer.removeCell()
        }
      })

      label.onChange(val => {
        if (val) {
          layer.addLabel()
        } else {
          layer.removeLabel()
        }
      })

      showLayer.onChange(val => {
        if (val) {
          layer.addTo();
        } else {
          layer.removeLayer();
        }
      })

      speed.onChange(val => {
        layer.speed = val
      })

      opacity.onChange(val => {
        layer.opacity = val
      })

      size.onChange(val => {
        layer.particleSize = val;
      })

      numParticles.onChange(val => {
        layer.numParticles = val;
      })
    },
  });
} else if (demo === 2) {
  new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["Geoq.Normal.PurplishBlue"],
    center: [117.07362136028041, 31.5870104464417],
    zoom: 8.5,
    isShowClickResult: true,
    // pitch: 65,
    // bearing: 179.58114366757923,
    load: async (map: any) => {

      const index = ["0.0","50.0","100.0","150.0","200.0","250.0","300.0","400.0","500.0","750.0","1000.0","1500.0","2000.0","2500.0","3000.0"]
      const levels: number[] = []
      const uu: string[] = [],
        vv: string[] = [],
        ww: string[] = [];
      index.forEach((item) => {
        levels.push(Number(item))
        uu.push(`public/data/3dwind/forecast_u_u_20250310000000_20250310010000_0_${item}.png`);
        vv.push(`public/data/3dwind/forecast_v_v_20250310000000_20250310010000_0_${item}.png`);
        // ww.push(`public/data/3dwind/forecast_w_w_20250310000000_20250310010000_0_${item}.png`);
      });

      const imageDataU = await getDataByImages(uu, new Map([[2555, 0]]), 1, 1, 1, true);
      const imageDataV = await getDataByImages(vv, new Map([[2555, 0]]), 1, 1, 1, true);


      let layer = new VelocityLayer({
        uData: imageDataU.data.slice(0, 1),
        vData: imageDataV.data.slice(0, 1),
      }, {
        gridOptions: {
          "startLon": 116.51,
          "endLon": 117.635,
          "startLat": 31.23,
          "endLat": 31.895,
          "lonStep": 0.005,
          "lonCount": 225,
          "latStep": 0.005,
          "latCount": 115,
          altScale: 10,
          // levels: levels

        },
        maxValue: [imageDataU.maxValue, imageDataV.maxValue],
        minValue: [imageDataU.minValue, imageDataV.minValue],
        numParticles: 32 * 32,
        legend: ws1Legend,
        velocityOptions: {
          opacity: 0.9,
          speed: 0.25
        }
      })

      layer.addTo();
    },
  });
} else if (demo === 3) {
  let guiControls = {
    添加图层: true,
    size: 2,
    speed: 13,
    opacity: 0.9,
    numParticles: 32 * 32
  };
  
  let showLayer = gui.add(guiControls, "添加图层");
  let size = gui.add(guiControls, "size", 1, 10, 1);
  let speed = gui.add(guiControls, "speed", 0.001, 100, 10);
  let opacity = gui.add(guiControls, "opacity", 0.1, 1, 0.1);
  let numParticles = gui.add(guiControls, "numParticles", 16 * 16, 64 * 64, 100);
  const ymap = new YMapbox({
    // style: "mapbox://styles/mapbox/light-v9",
    mapType: ["Geoq.Normal.PurplishBlue"],
    center: [106.65682036618784, 31.9009838978375],
    zoom: 2,
    isShowClickResult: true,
    // pitch: 65,
    // bearing: 179.58114366757923,
    load: async () => {
      fly.get(`/data/velocity/wind_china.json`).then((windRes) => {
        const { startLon, startLat, endLon, endLat, latCount, lonCount, lonStep, latStep, DS, DS1 } = windRes.data;
        // console.log(windRes.data);
        // debugger
        console.log(calArrMaxMin(ymap.flatArr(DS.reverse())));
        console.log(calArrMaxMin(ymap.flatArr(DS1.reverse())));
         
        const layer = new VelocityLayer({
          uData: [ymap.flatArr(DS)],
          vData: [ymap.flatArr(DS1)],
        }, {
          gridOptions: {
            startLon: 73.5,
            endLon: 135,
            startLat: 53,
            endLat: 4,
            latCount: 99,
            lonCount: 124,
            lonStep: 0.5,
            latStep: -0.5,
            // altitude: 1000
          },
          numParticles: 32 * 32,
          maxValue: [29.210665, 22.264965],
          minValue: [-13.539335, -28.703785],
          // legend: ws1Legend,
          legend: wsLegend,
          velocityOptions: {
            opacity: 0.4,
            speed: 20,
            dropRate: 0.003,
            dropRateBump: 0.001 
          }
        })

        layer.addTo();

        showLayer.onChange(val => {
          if (val) {
            layer.addTo();
          } else {
            layer.removeLayer();
          }
        })

        speed.onChange(val => {
          layer.speed = val / 100
        })

        opacity.onChange(val => {
          layer.opacity = val
        })

        size.onChange(val => {
          layer.particleSize = val;
        })

        numParticles.onChange(val => {
          layer.numParticles = val;
        })
      })

    },
  })
} else if (demo === 4) {
  demo4()
} else if (demo ===5) {
  demo5()
} 
else if (demo === 6) {
  demo6()
}
