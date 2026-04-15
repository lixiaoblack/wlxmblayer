import YMapbox from "../../components";
import { getDataByImages } from "../../components/utils";
import { GridDataLayer, VolumeLayer } from "../../main";
import { icLegend, radarLegend } from "./config";

export const demo12 = async () => {
  const ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["windy"],
    center: [116.05161016331277, 28.64739371634002],
    zoom: 3.7,
    isShowClickResult: true,
    load: async (map) => {
      const times = [108, 120, 132, 144];

      const levels = [
        100, 150, 200, 250, 300, 400, 500, 600, 700, 750, 800, 850, 900, 925,
        950, 975,
      ];

      const radarUlrs = times.map(
        (time) => `/data/global_img/dbz_2025092200_${time}_000.0.png`
      );

      const icUrls = levels.map(
        (level) => `/data/global_img/ic_2025092200_108_${level}.0.png`
      );

      const turbUrls = levels.map(
        (level) => `/data/global_img/turb_2025092200_108_${level}.0.png`
      );

      const icData = await getDataByImages(icUrls, undefined, 10, 10, 1, false);

      const turbData = await getDataByImages(
        turbUrls,
        undefined,
        10,
        10,
        1,
        false
      );

      const radarData = await getDataByImages(radarUlrs, undefined, 3, 3);

      const radarLayer = new GridDataLayer(radarData.data, {
        renderType: ["contour"],
        gridOptions: {
          startLon: -180,
          endLon: 179.875,
          lonStep: 0.125,
          lonCount: radarData.lonCount,
          startLat: -89.875,
          endLat: 89.875,
          latStep: 0.125,
          latCount: radarData.latCount,
          altitude: 0,
          altScale: 500,
        },
        range: [
          radarLegend[0].value,
          radarLegend[radarLegend.length - 1].value,
        ],
        legend: radarLegend,
      });

    //   radarLayer.addTo();


      const icLayer = new VolumeLayer(icData.data, {
        // renderType: ["contour"],
        gridOptions: {
          startLon: -180,
          endLon: 179.875,
          lonStep: 0.125,
          lonCount: radarData.lonCount,
          startLat: -85,
          endLat: 85,
          latStep: 0.125,
          latCount: radarData.latCount,
          altitude: 0,
          altScale: 500,
          levels,
        },
        range: [
          icLegend[0].value,
          icLegend[icLegend.length - 1].value,
        ],
        legend: icLegend,
      });

      icLayer.addTo();
    },
  });
};
