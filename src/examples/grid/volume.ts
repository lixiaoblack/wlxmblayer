/*
 * @FilePath: volume.ts
 * @Author: wanglx
 * @Date: 2025-02-26 17:32:28
 * @LastEditors: wanglx
 * @LastEditTime: 2025-04-18 15:40:21
 * @Description:
 */

import YMapbox from "../../components/index";
import { radarLegend } from "./config";
import dat from "dat.gui";
import VolumeLayer from "../../components/layers/grid/volume";
import { GUI } from "dat.gui";
import { temLegend } from "../../components/legend";
import BeidouLayer from "../../components/layers/beidou";
import ThreeLayer from "../../components/layers/three";
import { wsLegend } from "../../components/config";

let demo = 2;

// import VConsole from 'vconsole';

// const vConsole = new VConsole();

const smap = new YMapbox({
  style: "mapbox://styles/mapbox/light-v9",
  mapType: ["TianDiTu.Normal.Map"],
  // center: [0,0],
  // center: [116.05161016331277, 28.64739371634002],
  center: [114.05602813653121, 22.60203444410319],
  zoom: 7.7,
  isShowClickResult: true,
  load: async (map) => {
    if (demo === 1) {
      const urls: string[] = [];
      const levels: number[] = [];
      const levelsLabel: string[] = [];

      Array(15)
        .fill(0)
        .forEach((_item, index) => {
          const height = 1000 * (index + 1);
          levels.push(1000 * index);
          levelsLabel.push(1000 * index + "米");
          urls.push(`public/images/radar/${height}.png`);
        });

      let gui = new GUI();
      let guiControls = {
        高度系数: 10,
        显示图层: true,
        播放: false,
        更新数据: false,
        lonClip: 116.4,
        latClip: 31.2,
        altClip: levels[levels.length - 1] * 10,
        粒子系数: 64,
        最小值: 10,
        最大值: 70,
        building: false,
        beidou: false,
      };

      let lonClip = gui.add(guiControls, "lonClip", 116.4, 119.4, 0.1);
      let latClip = gui.add(guiControls, "latClip", 31.2, 34.2, 0.01);
      let altClip = gui.add(
        guiControls,
        "altClip",
        0,
        levels[levels.length - 1] * 10,
        100
      );
      let heightScale = gui.add(guiControls, "高度系数", 1, 10, 1);
      let particle = gui.add(guiControls, "粒子系数", 0, 1000, 10);
      let min = gui.add(guiControls, "最小值", 10, 70, 1);
      let max = gui.add(guiControls, "最大值", 10, 70, 1);
      let removeLayer = gui.add(guiControls, "显示图层");
      let beidou = gui.add(guiControls, "beidou");
      let building = gui.add(guiControls, "building");

      const imageData = await smap.getDataByImages(urls);

      new ThreeLayer().addTo();

      let layer = new VolumeLayer(imageData.data, {
        gridOptions: {
          startLon: 116.4,
          endLon: 119.4,
          lonStep: 100,
          lonCount: 301,
          startLat: 31.2,
          endLat: 34.2,
          latStep: 100,
          latCount: 301,
          altitude: 0,
          altScale: 10,
          levels,
        },
        legend: radarLegend,
        range: [10, 70],
      });
      layer.addTo();

      removeLayer.onChange((val) => {
        if (val) {
          layer.addTo();
        } else {
          layer.removeLayer();
        }
      });

      lonClip.onChange((val) => {
        layer.lonClip = val;
      });

      latClip.onChange((val) => {
        layer.latClip = val;
      });

      altClip.onChange((val) => {
        layer.altClip = val;
      });

      heightScale.onChange((val) => {
        layer.altScale = val;
      });

      particle.onChange((val) => {
        layer.particle = val;
      });

      min.onChange((val) => {
        layer.range = [val, max.getValue()];
      });

      max.onChange((val) => {
        layer.range = [min.getValue(), val];
      });

      const { geojson, gridCells } = BeidouLayer.generateGeoJSON(
        [117.29514288069873, 31.832761985414194],
        4,
        4
      );

      // const blayer = new BeidouLayer(geojson, {
      //   color: [0, 0, 0]
      // })

      // beidou.onChange(val => {
      //   if (val) {
      //     blayer.addTo();
      //   } else {
      //     blayer.removeLayer()
      //   }
      // })

      let hasBuilding = false;
      let showBuilding = false;

      building.onChange((val) => {
        if (val && !hasBuilding) {
          smap.addBuildingByGeojson("hf-building", {
            url: "public/data/jianzhu/hefei.geojson",
          });
          hasBuilding = true;
          showBuilding = true;
        } else {
          if (showBuilding) {
            smap.hiddenBuilding("hf-building");
          } else {
            smap.showBuilding("hf-building");
          }
        }
        // map.moveLayer('m-custom-volume','hf-building')
      });
    } else if (demo === 2) {
      const urls: string[] = [];
      let levelsList = [
        "3000.0",
        "2940.0",
        "2880.0",
        "2820.0",
        "2760.0",
        "2700.0",
        "2640.0",
        "2580.0",
        "2520.0",
        "2460.0",
        "2400.0",
        "2340.0",
        "2280.0",
        "2220.0",
        "2160.0",
        "2100.0",
        "2040.0",
        "1980.0",
        "1920.0",
        "1860.0",
        "1800.0",
        "1740.0",
        "1680.0",
        "1620.0",
        "1560.0",
        "1500.0",
        "1440.0",
        "1380.0",
        "1320.0",
        "1260.0",
        "1200.0",
        "1140.0",
        "1080.0",
        "1020.0",
        "960.0",
        "900.0",
        "840.0",
        "780.0",
        "720.0",
        "660.0",
        "600.0",
        "540.0",
        "480.0",
        "420.0",
        "360.0",
        "300.0",
        "240.0",
        "180.0",
        "120.0",
        "60.0",
        "0.0",
      ];
      const levels: number[] = [];
      // const heights: number[] = [];
      levelsList
        .reverse()
        .slice(0, 10)
        .forEach((item, index) => {
          levels.push(Number(item));
          urls.push(
            `https://wtxm.geovisearth.com/minio/low-altitude-economy/forecast-sz-500m/2025/202504/03/002.nc_wndVel_wndVel_20250403080000_20250403100000_${item}.png`
          );
        });

      let startLat = 22.8700008392334;
      let endLat = 22.299999237060547;
      let latCount = 115;
      let latStep = -0.004999999888241291;
      let startLon = 113.5;
      let endLon = 114.62000274658203;
      let lonCount = 225;
      let lonStep = 0.004999999888241291;
      let altitude = 0;
      let altScale = 50;

      let gui = new GUI();
      let guiControls = {
        高度系数: 20,
        删除图层: false,
        播放: false,
        更新数据: false,
        lonClip: startLon,
        latClip: endLat,
        altClip: levels[levels.length - 1] * altScale,
        粒子系数: 100,
        最小值: wsLegend[0].value,
        最大值: wsLegend[wsLegend.length - 1].value,
        building: false,
        color: "#fff",
        showVolumn: true,
        showEvtol: false,
        fly: false,
        网格: true,
        文本: true,
        opacity: 1,
      };

      let lonClip = gui.add(guiControls, "lonClip", startLon, endLon, 0.01);
      let latClip = gui.add(guiControls, "latClip", endLat, startLat, 0.01);
      let altClip = gui.add(
        guiControls,
        "altClip",
        0,
        levels[levels.length - 1] * altScale,
        100
      );
      let heightScale = gui.add(guiControls, "高度系数", 1, altScale, 1);
      let opacity = gui.add(guiControls, "opacity", 0, 1, 0.1);
      let particle = gui.add(guiControls, "粒子系数", 1, 100, 1);
      let min = gui.add(
        guiControls,
        "最小值",
        wsLegend[0].value,
        wsLegend[wsLegend.length - 1].value,
        1
      );
      let max = gui.add(
        guiControls,
        "最大值",
        wsLegend[0].value,
        wsLegend[wsLegend.length - 1].value,
        1
      );
      let removeLayer = gui.add(guiControls, "删除图层", false);
      let building = gui.add(guiControls, "building");
      let showVolumn = gui.add(guiControls, "showVolumn");
      let showEvtol = gui.add(guiControls, "showEvtol");
      let fly = gui.add(guiControls, "fly");
      let cell = gui.add(guiControls, "网格");
      let label = gui.add(guiControls, "文本");

      const imageData = await smap.getDataByImages(urls);

      const gridData = imageData.data;
      let cellsInfo: number[] = [];

      new ThreeLayer().addTo();

      let layer = new VolumeLayer(gridData, {
        gridOptions: {
          startLat,
          endLat,
          latCount,
          latStep,
          startLon,
          endLon,
          lonCount,
          lonStep,
          altitude,
          levels,
          altScale,
        },
        showCell: true,
        particle: 100,
        opacity: 0.9,
        cellColor: [64, 158, 255],
        showLabel: true,
        labelInfo: {
          color: "#f00",
          value: levels,
        },
        legend: wsLegend,
        range: [wsLegend[0].value, wsLegend[wsLegend.length - 1].value],
      }).addTo();

      showVolumn.onChange((val) => {
        if (val) {
          layer.addTo();
        } else {
          layer.removeLayer();
        }
      });

      cell.onChange((val) => {
        if (val) {
          layer.addCell();
        } else {
          layer.removeCell();
        }
      });

      label.onChange((val) => {
        if (val) {
          layer.addLabel();
        } else {
          layer.removeLabel();
        }
      });

      lonClip.onChange((val) => {
        layer.lonClip = val;
      });

      latClip.onChange((val) => {
        layer.latClip = val;
      });

      altClip.onChange((val) => {
        layer.altClip = val;
      });

      heightScale.onChange((val) => {
        layer.altScale = val;
      });

      particle.onChange((val) => {
        layer.particle = val;
      });

      min.onChange((val) => {
        layer.range = [val, max.getValue()];
      });

      max.onChange((val) => {
        layer.range = [min.getValue(), val];
      });

      opacity.onChange((val) => {
        layer.opacity = val;
      });

      let hasBuilding = false;
      let showBuilding = false;

      building.onChange((val) => {
        if (val && !hasBuilding) {
          smap.addBuilding("hf-building", {
            url: "http://10.1.108.214:8888/geoserver/gwc/service/tms/1.0.0/lowAltitude%3Ashenzhen_mask@EPSG%3A900913@pbf/{z}/{x}/{y}.pbf",
            sourceLayer: "shenzhen_mask",
            minzoom: 10,
          });
          hasBuilding = true;
          showBuilding = true;
        } else {
          if (showBuilding) {
            smap.hiddenBuilding("hf-building");
          } else {
            smap.showBuilding("hf-building");
          }
        }
      });
    }
  },
});
