/*
 * @Autor: lq
 * @Date: 2022-02-08 17:46:06
 * @LastEditTime: 2025-11-12 20:39:26
 * @Description:
 *
 */

import fly from "flyio";
import YMapbox from "../../components/index";
import WindArrowLayer from "../../components/layers/wind/windArrow";
import dat from "dat.gui";
import {
  calCRData,
  flatArr,
  getDataByImages,
  splitArr,
  splitArray,
} from "../../components/utils/index";
import { ILegend, wsLegend } from "../../components/config";
// const radarData = require("/public/data/grid/radar.js").gridData;
import GridDataLayer from "../../components/layers/grid/indexData";
// import { GridValueLayer } from "../../main";
import { windLegend } from "../../components/legend";
import GridLayer from "../../components/layers/grid/index";
import formatData from "../../components/layers/velocity/formatData";
import { windyMap } from "../../components/layers/velocity/windy";
import DrawLayer from "../../components/layers/draw";
import * as turf from "@turf/turf";

let demo = 2;

// 测试中断绘制
if (demo === 1) {
  let gui = new dat.GUI();
  let guiControls = {
    间距: 50,
    播放: false,
    changeStyle: false,
    range1: false,
    range2: false,
  };
  let offset = gui.add(guiControls, "间距", 0, 200, 10);
  let play = gui.add(guiControls, "播放", false);
  let range1 = gui.add(guiControls, "range1", false);
  let range2 = gui.add(guiControls, "range2", false);

  const ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["windy"],
    center: [123.43050628860772, 29.667174594036652],
    pitch: 0,
    bearing: 0,
    zoom: 5.45906,
    isShowClickResult: true,
    load: async (map) => {
      const url = [
        "http://10.1.109.140:9000/low-altitude-economy/ads/hfwgyb/2025/202508/25/mul_for_202508251200.nc_wind_speed10_spd_20250825120000_20250825140000_10.0.png",
        "http://10.1.109.140:9000/low-altitude-economy/ads/hfwgyb/2025/202508/25/mul_for_202508251200.nc_wind_u10_u_wind_20250825120000_20250825140000_10.0.png",
        "http://10.1.109.140:9000/low-altitude-economy/ads/hfwgyb/2025/202508/25/mul_for_202508251200.nc_wind_v10_v_wind_20250825120000_20250825140000_10.0.png",
      ];

      const data = await getDataByImages(url);

      let layer = new WindArrowLayer(data.data.slice(1), {
        dataType: "uv",
        gridOptions: {
          startLat: 32.61,
          endLat: 30.6,
          latCount: 202,
          latStep: -0.009999999776482582,
          startLon: 116.19,
          endLon: 118.8,
          lonCount: 262,
          lonStep: 0.009999999776482582,
        },
        offset: 50,
        isShowText: true,
        range: [116.69718019439159, 30.83704724700307, 117.18699540727812, 31.142829773661106],
        legend: [
          {
            color: [255, 0, 0, 1],
            value: 100,
          },
        ],
      });

      layer.addTo();

      const gridLayer = new GridDataLayer(data.data.slice(0, 1), {
        renderType: ["bitmap"],
        gridOptions: {
          startLat: 32.61,
          endLat: 30.6,
          latCount: 202,
          latStep: -0.009999999776482582,
          startLon: 116.19,
          endLon: 118.8,
          lonCount: 262,
          lonStep: 0.009999999776482582,
        },
        legend: windLegend,
      });
      gridLayer.addTo();

      let drawLayer = new DrawLayer({
        drawOver: (feature) => {
          let range = turf.bbox(feature)
          layer.range = range
        },
      }).addTo();

      range1.onChange((val) => {
        drawLayer.draw("draw_rectangle");
      });

      range2.onChange((val) => {
        layer.range = [
          118.094257001117, 31.865017556780842, 118.55350311878533,
          32.13380302946655,
        ];
      });
    },
  });
}
//测试应用集成风羽
else if (demo === 2) {
  const ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["GeovisImage"],
    center: [123.43050628860772, 29.667174594036652],
    pitch: 0,
    bearing: 0,
    zoom: 5.45906,
    isShowClickResult: true,
    load: async (map) => {
      // const urls = ["public/images/wind/u.png", "public/images/wind/v.png"];

      // let imageData = await ymap.getDataByImages(
      //   urls,
      //   new Map([[2555, 0]]),
      //   1,
      //   1,
      //   1,
      //   true
      // );

      // let windIconBitmap = await ymap.loadImageArr([
      //   "public/assets/windArrow/0.png",
      // ]);

      const res = await fly.get('/met-database-backed/met-database-backend-main-api/satellite/getUv?elem=wind10&z=0&typeId=3&dataTime=2025-03-10%2020%3A00%3A00')
      debugger
      const data = res.data

      // let layer = new WindArrowLayer([imageData.data[0], imageData.data[1]], {
      //   dataType: "uv",
      //   gridOptions: {
      //     startLat: -20.0,
      //     latCount: imageData.latCount,
      //     endLat: 66.0,argo/met-database-backedargo
      //     startLon: 99.0,
      //     endLon: 170.0,
      //     levelList: [],
      //     lonStep: 0.03333,
      //     lonCount: imageData.lonCount,
      //     latStep: 0.03333282,
      //   },
      //   offset: 50,
      //   isShowText: true,
      //   windIconBitmap: windIconBitmap[0],
      // });
      // layer.addTo();
    },
  });
}
//近海海流
else if (demo === 3) {
  const ymap = new YMapbox({
    mapType: ["TianDiTu.Normal.Map"],
    center: [117.28124, 31.75765],
    // center: [123.43050628860772, 29.667174594036652],
    pitch: 0,
    bearing: 0,
    zoom: 15.45906,
    isShowClickResult: true,
    load: async (map) => {},
  });
}

//近海风场
else if (demo === 4) {
  const ymap = new YMapbox({
    mapType: ["TianDiTu.Normal.Map"],
    center: [123.43050628860772, 29.667174594036652],
    pitch: 0,
    bearing: 0,
    zoom: 5.45906,
    isShowClickResult: true,
    load: async (map) => {
      const urls = [
        "http://10.1.108.214:8888/minio/offshore/201701/2_u.png",
        "http://10.1.108.214:8888/minio/offshore/201701/2_v.png",
      ];

      let imageData = await ymap.grayImage2DataRgb(
        urls,
        new Map([[2555, 0]]),
        1,
        1,
        1
      );
      // let windIconBitmap = await ymap.loadImageArr(["public/assets/windArrow/0.png"]);

      let format = new formatData(
        splitArray(imageData[0], 511, 826),
        splitArray(imageData[1], 511, 826),
        {
          gridOptions: {
            startLon: 120.5999984741211,
            endLon: 124.0,
            lonCount: 511,
            lonStep: 0.006666669658586091,
            startLat: 27.0,
            endLat: 32.5,
            latCount: 826,
            latStep: 0.006666666666666667,
          },
        }
      );

      let data = format.velocityOptions.data;
      console.log(JSON.stringify(data));

      windyMap.initWindy(data, map, {
        minVelocity: 0,
        maxVelocity: 10,
        velocityScale: 0.003,
        lineWidth: 1,
        // colorScale: ["rgba(255, 255, 255 ,1)"],
        particleAge: 90,
        particleMultiplier: 1 / 200,
        frameRate: 15,
      });
    },
  });
}
//风杆动画、风杆字体
else if (demo === 5) {
  let gui = new dat.GUI();
  let guiControls = {
    间距: 50,
    播放: false,
    changeStyle: false,
    range: false,
  };
  let offset = gui.add(guiControls, "间距", 0, 200, 10);
  let play = gui.add(guiControls, "播放", false);
  let range = gui.add(guiControls, "range", false);
  let style = gui.add(guiControls, "changeStyle", false);
  const ymap = new YMapbox({
    customStyle: {
      glyphs: "/assets/fonts/mapbox/{fontstack}/{range}.pbf",
    },
    mapType: ["GeovisImage"],
    center: [113.15993910153736, 34.90605514067494],
    pitch: 0,
    bearing: 0,
    zoom: 4.5,
    isShowClickResult: true,
    load: async (map) => {
      const imageData2 = await ymap.getDataByImages(
        [
          "https://kgdl-admin.geovisearth.com/minio/kgdl/product/wrf/model/2024072614/202407270200_0_u10_IFOV_5.png",
          "https://kgdl-admin.geovisearth.com/minio/kgdl/product/wrf/model/2024072614/202407270200_0_v10_IFOV_5.png",
        ],
        new Map([[2555, 0]]),
        1,
        1,
        1,
        true
      );

      const imageData = await ymap.getDataByImages(
        [
          "https://kgdl-admin.geovisearth.com/minio/kgdl/product/wrf/model/2024072614/202407261530_0_u10_IFOV_5.png",
          "https://kgdl-admin.geovisearth.com/minio/kgdl/product/wrf/model/2024072614/202407261530_0_v10_IFOV_5.png",
        ],
        new Map([[2555, 0]]),
        1,
        1,
        1,
        true
      );

      let layer = new WindArrowLayer(imageData.data, {
        dataType: "uv",
        gridOptions: {
          startLat: 27.483543,
          latCount: imageData.latCount,
          endLat: 44.033543,
          startLon: 101.8132,
          endLon: 124.4132,
          lonStep: (124.4132 - 101.8132) / imageData.lonCount,
          lonCount: imageData.lonCount,
          latStep: (44.033543 - 27.483543) / imageData.latCount,
        },
        //间隔
        offset: 50,
        //绘制范围
        // range: [107.53553994844754, 31.30198565617873, 114.62041843963362, 35.9064594536912];
        legend: wsLegend,
        //显示箭头，默认显示凤羽
        isArrow: true,
        fontSize: "14px",
        //显示风速，默认不显示
        isShowText: true,
      });

      layer.addTo();

      range.onChange((val) => {
        layer.range = [
          107.53553994844754, 31.30198565617873, 114.62041843963362,
          35.9064594536912,
        ];
      });

      play.onChange((val) => {
        if (val) {
          layer.updateAnimationData(imageData2.data);
        } else {
          layer.updateAnimationData(imageData.data);
        }
      });

      style.onChange((val) => {
        if (val) {
          layer.setStyle({
            fontSize: "50px",
            legend: [
              {
                value: 0,
                color: [255, 0, 255, 1],
              },
            ],
          });
        } else {
          layer.setStyle({
            fontSize: "100px",
            legend: [
              {
                value: 0,
                color: [255, 255, 0, 1],
              },
            ],
          });
        }
      });

      offset.onChange((val) => {
        layer.updateOffset(val);
      });
    },
  });
}
//全球数据
else if (demo === 6) {
  let gui = new dat.GUI();
  let guiControls = {
    间距: 50,
    播放: false,
    changeStyle: false,
    range: false,
  };
  let offset = gui.add(guiControls, "间距", 0, 200, 10);
  let play = gui.add(guiControls, "播放", false);
  let range = gui.add(guiControls, "range", false);
  let style = gui.add(guiControls, "changeStyle", false);
  const ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["TianDiTu.Normal.Map"],
    center: [113.15993910153736, 34.90605514067494],
    pitch: 0,
    bearing: 0,
    zoom: 4.5,
    isShowClickResult: true,
    load: async (map) => {
      const imageData = await ymap.getDataByImages(
        [
          "https://wtxm.geovisearth.com/minio/satellite-weather-forecast/GFS/wind10_U/202501211658/GFS_wind10_U_20211217080000_20211217080000_0.0.png",
          "https://wtxm.geovisearth.com/minio/satellite-weather-forecast/GFS/wind10_V/202501211658/GFS_wind10_V_20211217080000_20211217080000_0.0.png",
        ],
        new Map([[2555, 0]]),
        1,
        1,
        1,
        true
      );

      let layer = new WindArrowLayer(imageData.data, {
        dataType: "uv",
        gridOptions: {
          startLat: -90,
          latCount: 721,
          endLat: 90,
          startLon: -180,
          endLon: 180,
          lonStep: 0.25,
          lonCount: 1440,
          latStep: 0.25,
        },
        offset: 100,
        legend: [
          {
            value: -100,
            color: [255, 0, 0, 1],
          },
        ],
        // isArrow: true,
        fontSize: "24px",
        isShowText: true,
      });

      layer.addTo();

      range.onChange((val) => {
        layer.range = [
          107.53553994844754, 31.30198565617873, 114.62041843963362,
          35.9064594536912,
        ];
      });
    },
  });
}
