/*
 * @Autor: lq
 * @Date: 2023-08-27 10:32:49
 * @LastEditTime: 2025-12-29 15:27:08
 * @Description:
 */
import fly from "flyio";
import YMapbox from "../../components/index";
import { radarLegend } from "./config";
import dat from "dat.gui";
import { calCRData, splitArr } from "../../components/utils/index";
import GridValueLayer from "../../components/layers/grid/gridValue";
import GridDataLayer from "../../components/layers/grid/indexData";

let demo = 5;

const getBorder = (borderJson: any) => {
  const result: any = borderJson.geometry.coordinates.map(
    (coordinates: any) => {
      return coordinates.flat();
    }
  );
  return result;
};

if (demo === 1) {
  new YMapbox({
    center: [116.12567994901428, 28.875976511840634],
    zoom: 5,
    mapType: ["TianDiTu.Normal.Map"],
    // projection: {
    //   name: "globe",
    // },
    isShowClickResult: true,
    load: () => {
      let data2 = Array(361 * 172)
        .fill(0)
        .map((item, index) => {
          return index;
        });

      const layer = new GridValueLayer([data2], {
        gridOptions: {
          startLat: -81,
          endLat: 90,
          latStep: 1,
          latCount: 172,
          startLon: -180,
          endLon: 180.0,
          lonStep: 1,
          lonCount: 361,
        },
        offset: 200,
        // range: [107.50584461560476, 26.627768715178078, 112.45598128092689, 29.520539916395705],
        legend: radarLegend,
      }).addTo();

      // setTimeout(() => {
      //   layer.range = [107.50584461560476, 26.627768715178078, 112.45598128092689, 29.520539916395705];
      // }, 5000)

      // new GridDataLayer([data2], {
      //   gridOptions: {
      //     "startLat":30.0,
      //     "endLat": 70.0,
      //     "latStep": 0.25,
      //     "latCount": 161,
      //     "startLon": 100.0,
      //     "endLon": 120.0,
      //     "lonStep": 0.25,
      //     "lonCount": 80,
      //   },
      //   renderType: ['bitmap'],
      //   legend: radarLegend
      // }).addTo();
    },
  });
} else if (demo === 2) {
  new YMapbox({
    center: [116.12567994901428, 28.875976511840634],
    zoom: 5,
    load: () => {
      fly
        .get("public/data/grid/Z_RADR_I_Z9517_20190706080100_O_DOR_SA_CAP.json")
        .then((res) => {
          const radarData = res.data;
          const {
            Bottom,
            Datas,
            Height,
            Left,
            Right,
            Top,
            Width,
            LevelValue,
            Levels,
            Resolution_x,
            Resolution_y,
          } = radarData;
          let dataArr = splitArr(Datas, Width, Height, Levels).reverse();
          console.log(dataArr);

          let layer = new GridValueLayer(dataArr.slice(1, 2), {
            gridOptions: {
              lonCount: Width,
              latCount: Height,
              startLon: Left,
              startLat: Bottom,
              lonStep: Resolution_x,
              latStep: Resolution_y,
              endLon: Right,
              endLat: Top,
              altitude: 0,
              // levelList: LevelValue,
              altScale: 100,
            },
            offset: 50,
            legend: radarLegend,
            fontColor: "#f00",
          }).addTo();

          setTimeout(() => {
            // layer.removeLayer()
          }, 5000);
        });
    },
  });
}
//解决显示不全
else if (demo === 3) {
  let gui = new dat.GUI();
  let guiControls = {
    changeStyle: false,
  };
  let style = gui.add(guiControls, "changeStyle", false);

  const ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["TianDiTu.Normal.Map"],
    center: [123.00265701960626, 46.513273397],
    pitch: 0,
    bearing: 0,
    zoom: 3.4,
    isShowClickResult: true,
    load: async (map) => {
      const imageData = await ymap.getDataByImages([
        "http://10.1.108.214:8888/met-database-backed/picture/nwpMctrEcmf/target/2025/03/10/20/W_NAFP_C_ECMF_20250310171243_P_C1D03101200031012011_tem2_0.0.png",
      ]);

      debugger;
      const layer = new GridValueLayer(imageData.data, {
        gridOptions: {
          startLat: 90,
          latCount: 1441,
          endLat: -90,
          startLon: -180,
          endLon: 179.875,
          lonStep: 0.125,
          lonCount: 2880,
          latStep: -0.125,
        },
        offset: 100,
        fontColor: "#000",
      });
      layer.addTo();

      style.onChange((val) => {
        if (val) {
          layer.setStyle({
            fontSize: "20px",
            fontColor: "#f00",
          });
        } else {
          layer.setStyle({
            fontSize: "14px",
          });
        }
      });
    },
  });
} else if (demo === 4) {
  let gui = new dat.GUI();
  let guiControls = {
    changeStyle: false,
  };
  let style = gui.add(guiControls, "changeStyle", false);

  const ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["TianDiTu.Normal.Map"],
    center: [123.00265701960626, 46.513273397],
    pitch: 0,
    bearing: 0,
    zoom: 3.4,
    isShowClickResult: true,
    load: async (map) => {
      const imageData = await ymap.getDataByImages([
        "http://10.1.108.214:8888/met-database-backed/picture/nwpMctrEcmf/target/2025/03/10/20/W_NAFP_C_ECMF_20250310171243_P_C1D03101200031012011_tem2_0.0.png",
      ]);

      const res = await fetch("/anhui.geojson");
      const borderJson = await res.json();
      const clipLonlat = getBorder(borderJson);
      // console.log("[ clipLonlat ] >", clipLonlat);
      const layer = new GridValueLayer(imageData.data, {
        gridOptions: {
          startLat: 90,
          latCount: 1441,
          endLat: -90,
          startLon: -180,
          endLon: 179.875,
          lonStep: 0.125,
          lonCount: 2880,
          latStep: -0.125,
        },

        offset: 100,
        fontColor: "#000",
      });
      layer.addTo();

      style.onChange((val) => {
        if (val) {
          layer.setStyle({
            fontSize: "20px",
            fontColor: "#f00",
          });
        } else {
          layer.setStyle({
            fontSize: "14px",
          });
        }
      });
    },
  });
}

// 新增: 演示三种采样模式
else if (demo === 5) {
  let gui = new dat.GUI();

  const ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["TianDiTu.Normal.Map"],
    center: [116, 35],
    pitch: 0,
    bearing: 0,
    zoom: 4,
    isShowClickResult: true,
    load: async (map) => {
      const imageData = await ymap.getDataByImages([
        "http://10.1.108.214:8888/met-database-backed/picture/nwpMctrEcmf/target/2025/03/10/20/W_NAFP_C_ECMF_20250310171243_P_C1D03101200031012011_tem2_0.0.png",
      ]);

      let layer: GridValueLayer;

      const createLayer = () => {
        const mode = guiControls.mode as "pixel" | "lonlat" | "grid";
        let samplingInterval: number | { lon: number; lat: number };

        if (mode === "pixel") {
          samplingInterval = guiControls.pixelOffset;
        } else if (mode === "lonlat") {
          samplingInterval = {
            lon: guiControls.lonInterval,
            lat: guiControls.latInterval,
          };
        } else {
          samplingInterval = {
            lon: guiControls.gridLonStep,
            lat: guiControls.gridLatStep,
          };
        }

        layer = new GridValueLayer(imageData.data, {
          gridOptions: {
            startLat: 90,
            latCount: 1441,
            endLat: -90,
            startLon: -180,
            endLon: 179.875,
            lonStep: 0.125,
            lonCount: 2880,
            latStep: -0.125,
          },
          samplingMode: mode,
          samplingInterval: samplingInterval,
          fontColor: "#000",
          shadowColor: "#ffffff",
          shadowBlur: 6,
        });
        layer.addTo();
      };

      let guiControls = {
        mode: "pixel" as "pixel" | "lonlat" | "grid",
        pixelOffset: 50,
        lonInterval: 1.0,
        latInterval: 1.0,
        gridLonStep: 5,
        gridLatStep: 5,
        apply: function () {
          if (layer) {
            layer.removeLayer();
          }
          createLayer();
        },
      };

      gui
        .add(guiControls, "mode", ["pixel", "lonlat", "grid"])
        .name("采样模式");
      gui.add(guiControls, "pixelOffset", 10, 200).name("pixel模式-像素间隔");
      gui
        .add(guiControls, "lonInterval", 0.1, 5)
        .name("lonlat模式-经度间隔(度)");
      gui
        .add(guiControls, "latInterval", 0.1, 5)
        .name("lonlat模式-纬度间隔(度)");
      gui
        .add(guiControls, "gridLonStep", 1, 20)
        .step(1)
        .name("grid模式-经向格点间隔");
      gui
        .add(guiControls, "gridLatStep", 1, 20)
        .step(1)
        .name("grid模式-纬向格点间隔");
      gui.add(guiControls, "apply").name("应用设置");

      createLayer();
    },
  });
}
