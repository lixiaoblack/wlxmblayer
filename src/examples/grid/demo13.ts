//@ts-nocheck
import { GUI } from "dat.gui";

import GridCellLayer from "../../components/layers/gridCell/index";
import GridGroundLayer from "../../components/layers/grid/gridGround";
import GridDataLayer from "../../components/layers/grid";
import {
  calCRData,
  calculateGridInfo,
  getDataByImages,
  IGridData,
} from "../../components/utils";
import * as Cesium from "cesium";
import ContourLayer from "../../components/layers/contour";
// import dayjs from "dayjs";


export const turbLegend: ILegend[] = [
  { value: 0.2, color: [42,223,255, 1] },
  { value: 0.25, color: [0, 157, 255, 1] },
  { value: 0.3, color: [70, 56, 255, 1] },
  { value: 0.35, color: [0,0,255, 1] },
  { value: 0.4, color: [0,0,255, 1] },
  { value: 0.45, color: [0,0,255, 1] },
  { value: 0.5, color: [0,0,255, 1] },
];

export const demo13 = async () => {
  const ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["windy"],
    center: [116.05161016331277, 28.64739371634002],
    zoom: 3.7,
    isShowClickResult: true,
    load: async (map) => {
      let gui = new GUI();
      let guiControls = {
        播放: false,
        旋转: false,
        雷达: false,
        积冰: false,
        颠簸: false,
        欧洲: false,
        美洲: false,
        测试: false,
      };

      let allShow = gui.add(guiControls, "播放");
      let radarShow = gui.add(guiControls, "雷达");
      let icShow = gui.add(guiControls, "积冰");
      let turbShow = gui.add(guiControls, "颠簸");
      let rotate = gui.add(guiControls, "旋转");
      let europeShow = gui.add(guiControls, "欧洲");
      let americaShow = gui.add(guiControls, "美洲");
      let testShow = gui.add(guiControls, "测试");

      let step = 0.05;

      let height = {
        radar: 0,
        ic: 600,
        turb: 250,
      };

      let heightScale = {
        radar: 0,
        ic: 1000,
        turb: 1000,
      };

      let infoStr = "预报时间：";

      const showTimes = [];

      const info = {
        // "2025092200": ["108", "120", "132", "144", "156"],
        "2025092500": [
          "024",
          "036",
          "048",
          "060",
          "072",
          "084",
          "096",
          "108",
          "120",
          "132",
          "144",
          "156",
          "168",
          "180",
          "192",
          "204",
          "216",
          "228",
          "240",
        ],
      };

      const dbzUlrs = [],
        icUrls = [],
        turbUrls = [];
      Object.keys(info).forEach((key) => {
        info[key].forEach((time) => {
          dbzUlrs.push(`/data/global/dbz_${key}_${time}_000.0.png`);
          icUrls.push(`/data/global/ic_${key}_${time}_600.0.png`);
          turbUrls.push(`/data/global/turb_${key}_${time}_250.0.png`);
          // showTimes.push(
          //   dayjs(key, "YYYYMMDDHH")
          //     .add(Number(time), "hour")
          //     .format("YYYY-MM-DD HH:00")
          // );
        });
      });

      const turbData = await getDataByImages(
        turbUrls,
        undefined,
        4,
        4,
        1,
        false
      );

      const turbLayer = new GridDataLayer(turbData.data, {
        renderType: ["bitmap"],
        gridOptions: {
          startLon: -180,
          endLon: 179.875,
          lonStep: 0.125,
          lonCount: turbData.lonCount,
          startLat: -89.875,
          endLat: 89.875,
          latStep: 0.125,
          latCount: turbData.latCount,
          altitude: height.turb * heightScale.turb,
          // levels,
          // altScale: 500,
        },
        range: [turbLegend[0].value, turbLegend[turbLegend.length - 1].value],
        iosLevels: [0.2, 0.25, 0.3, 0.35],
        legend: turbLegend,
      });

      turbShow.onChange((v) => {
        i = 0;
        if (v) {
          turbLayer.addTo();
          turbLayer.animation({
            interval: 100,
            step: step,
            isQuit: false,
          });
          // interval = setInterval(() => {
          //   turbLayer.currentIndex = i
          //   i++
          // }, 5000)
        } else {
          // clearInterval(interval);
          turbLayer.stopAnimation();
          turbLayer.removeLayer();
        }
      });
    },
  });
};

// export const demo13 = async (sCesium: any) => {

// };
