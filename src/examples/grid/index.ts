/*
 * @Autor: lq
 * @Date: 2022-02-08 17:46:06
 * @LastEditTime: 2026-01-31 20:15:26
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
import { rain24Legend, temLegend } from "../../components/legend";
import earcut from "earcut";
import { flatten } from "earcut";
import { getDataByImages, getDataByLonlat } from "../../components/utils/index";
import GridValueLayer from "../../components/layers/grid/gridValue";
import { demo12 } from "./demo12";
import { demo13 } from "./demo13";
import GridCorrection from "../../components/correction/index";
import { arrayData } from "./mock";

let demo = 15;

// import VConsole from 'vconsole';

// const vConsole = new VConsole();

export const getBorder = (borderJson: any) => {
  let result: any = [];
  let lonlat = borderJson.features[0].geometry.coordinates[0][0].forEach(
    (item: any) => {
      result.push(item[0], item[1]);
    }
  );
  return result;

  // return borderArray
};

//多高度层
if (demo === 1) {
  let gui = new dat.GUI();
  let guiControls = {
    高度系数: 0,
    显示标注: false,
    剖面: "关闭",
    多高度层: false,
    自定义剖面: false,
    任意区域多高度层: false,
    方式: "bitmap",
    切换图层: 0,
    播放: false,
    最小值: 0,
    切换z: -1,
  };
  let layerHeight = gui.add(guiControls, "高度系数", 0, 50, 5);
  let minValue = gui.add(guiControls, "最小值", 0, 2, 0.1);
  let isMarker = gui.add(guiControls, "显示标注", false);
  let isShowSection = gui.add(guiControls, "自定义剖面");
  let sectionType = gui.add(guiControls, "剖面", [
    "cross",
    "morePoint",
    "rotate",
    "关闭",
  ]);
  let isMultipleHeight = gui.add(guiControls, "多高度层", true);
  let isAreaMultipleHeight = gui.add(guiControls, "任意区域多高度层", true);
  let isPlay = gui.add(guiControls, "播放", false);
  let renderType = gui.add(guiControls, "方式", ["bitmap", "pixel", "contour"]);
  let gridZ = gui.add(guiControls, "切换z", 0, 120000, 1);
  let gridIndex = gui.add(guiControls, "切换图层", 0, 14, 1);
  const ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["windy"],
    center: [123.43050628860772, 29.667174594036652],
    // pitch: 61.499999999999964,
    // bearing: 49.599999,
    zoom: 5.45906,
    isShowClickResult: true,
    load: async () => {
      let urls: string[] = [];

      Array(12)
        .fill(0)
        .forEach((_item, index) => {
          urls.push(`/images/no3_2019/no3-1-${index}.png`);
        });

      let colors = [
        "#0003cc",
        "#1f53fd",
        "#4da2ff",
        "#79ccff",
        "#aff5ff",
        "#ddfcd2",
        "#fff21d",
        "#ffc400",
        "#ff7a00",
        "#ff1b00",
        "#d80000",
      ];
      const legend: ILegend[] = [
        {
          value: 0,
          color: [75, 14, 181, 1],
        },
        {
          value: 0.4,
          color: [88, 90, 248, 1],
        },
        {
          value: 0.8,
          color: [58, 162, 224, 1],
        },
        {
          value: 1.2,
          color: [41, 186, 183, 1],
        },
        {
          value: 1.6,
          color: [255, 217, 26, 1],
        },
        {
          value: 2.0,
          color: [246, 89, 4, 1],
        },
      ];

      let req: any[] = [];
      let levels: number[] = [];
      let levelsLabel: any[] = [];
      const len = urls.length - 1;
      urls.forEach((item, index) => {
        levels.push(index);
        if (index % 2 === 0) {
          levelsLabel.push(-index + "米");
        } else {
          levelsLabel.push("");
        }
      });

      // let imageBit = await ymap.loadImageArr(urls);

      let imageData = await getDataByImages(urls);

      let layer = new GridDataLayer(imageData.data, {
        renderType: ["contour"],
        gridOptions: {
          startLon: 120.6,
          endLon: 124.0,
          lonStep: 0.006666,
          lonCount: 511,
          startLat: 32.5,
          endLat: 27.0,
          latStep: -0.006668,
          latCount: 826,
          levels,
          altScale: 10000,
          altitude: 0,
        },
        range: [0, 2.0],
        legend,
        levelsLabel: levelsLabel,
        maxLevelValue: 11,
        // range: [
        //   legend[0].value,
        //   legend[legend.length - 1].value
        // ],
      });
      layer.addTo();

      isPlay.onChange((val) => {
        if (val) {
          layer.animation();
        } else {
          layer.stopAnimation();
        }
      });

      isShowSection.onChange((val) => {
        // if (val) {
        //   layer.setSectionData([
        //     [122.13216190128941, 31.4406193412],
        //     [122.60113921893497, 30.704474383],
        //     [122.69001794387725, 29.9936982847],
        //     [122.43327977552383, 29.578019274]
        //   ])
        // } else {
        //   layer.removeSection();
        // }
      });

      gridIndex.onChange((val) => {
        layer.gridIndex = val;
      });

      gridZ.onChange((val) => {
        layer.z = val;
      });

      renderType.onChange((val) => {
        layer.updateRenderType([val]);
      });

      sectionType.onChange((val) => {
        if (val === "关闭") {
          layer.removeSection();
          0;
        } else {
          layer.addSection(val);
        }
      });

      isMarker.onChange((val) => {
        if (val) {
          layer.addText();
        } else {
          layer.removeText();
        }
      });

      isMultipleHeight.onChange((val) => {
        if (val) {
          layer.addMultipleHeight();
        } else {
          layer.removeMultipleHeight();
        }
      });

      isAreaMultipleHeight.onChange((val) => {
        if (val) {
          layer.addAreaMultipleHeight();
        } else {
          layer.removeAreaMultipleHeight();
        }
      });

      layerHeight.onChange((val) => {
        layer.updateHeight({
          altScale: val,
        });
      });
      minValue.onChange((val) => {
        // layer.updateRange([val, 2])
        layer.refreshLayer({
          options: {
            range: [val, 2],
          },
          refreshType: ["range"],
        });
      });
    },
  });
}
//雷达动画播放测试
else if (demo === 2) {
  let gui = new dat.GUI();
  let guiControls = {
    播放: false,
    切换z: -1,
  };

  let isPlay = gui.add(guiControls, "播放", false);
  let gridZ = gui.add(guiControls, "切换z", -1, 33000, 1);

  const ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["GeovisImage"],
    center: [116.05161016331277, 28.64739371634002],
    zoom: 7.7,
    isShowClickResult: true,
    load: async (map) => {
      const urls: string[] = [];
      const levels: number[] = [];
      const levelsLabel: string[] = [];
      Array(14)
        .fill(0)
        .forEach((_item, index) => {
          const height = 1000 * (14 - index);
          levels.push(1000 * index);
          levelsLabel.push(1000 * index + "米");
          urls.push(`/images/radar/${height}.png`);
        });

      // const imageBit = await ymap.loadImageArr(urls);
      debugger;
      const imageData = await ymap.getDataByImages(urls);

      let layer = new GridDataLayer(imageData.data, {
        renderType: ["contour"],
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
        levelsLabel: levelsLabel,
        maxLevelValue: 13000,
        range: [10, 60],
      });

      layer.addTo();

      gridZ.onChange((val) => {
        layer.z = val;
      });

      let i = 0;
      isPlay.onChange((val) => {
        if (val) {
          layer.updateAnimationData(imageData.data[10]);
          // layer.animation(50);
        } else {
          layer.stopAnimation();
        }
      });
    },
  });
}
//客观短临动画测试
else if (demo === 3) {
  let gui = new dat.GUI();
  let guiControls = {
    播放: false,
    切换z: -1,
  };

  let isPlay = gui.add(guiControls, "播放", false);
  let gridZ = gui.add(guiControls, "切换z", -1, 33000, 1);

  const ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["GeovisImage"],
    center: [116.05161016331277, 28.64739371634002],
    zoom: 7.7,
    isShowClickResult: true,
    load: async (map) => {
      const urls: string[] = [];
      const levels: number[] = [
        1000, 900, 800, 700, 600, 500, 400, 300, 280, 260, 240, 220, 200, 180,
        160, 140, 120, 110, 100, 90, 80, 70, 60, 50, 40, 30, 20, 10,
      ];
      const levelsLabel: string[] = [];
      levels.forEach((item) => {
        urls.push(
          `http://10.1.109.140:9000/low-altitude-economy/ads/hfsssj/2025/202505/27/hfsssj_wind_speed10_wind__20250527110000_${item}.0.png`
        );
      });

      // const imageBit = await ymap.loadImageArr(urls);
      const imageData = await ymap.getDataByImages(urls);

      let layer = new GridDataLayer(imageData.data, {
        renderType: ["contour"],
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
        levelsLabel: levelsLabel,
        maxLevelValue: 13000,
        range: [10, 60],
      });

      layer.addTo();

      gridZ.onChange((val) => {
        layer.z = val;
      });

      let i = 0;
      isPlay.onChange((val) => {
        if (val) {
          layer.updateAnimationData(imageData.data[10]);
          // layer.animation(50);
        } else {
          layer.stopAnimation();
        }
      });
    },
  });
}
// 测试色斑图位置
else if (demo === 4) {
  const ymap = new YMapbox({
    mapType: ["TianDiTu.Normal.Map"],
    center: [121.42765757958801, 33.589598606276354],
    zoom: 5.5,
    load: async (map) => {
      const urls = [
        "https://wtxm.geovisearth.com/minio/low-altitude-economy/rhsk/2025/202504/11/Z_NAFP_C_BABJ_20250411160000_P_CLDAS_RT_CHN_0P05_HOR-TEM-2025041116.GRB2_tem_Temperature_height_above_ground_20250411160000_20250411160000_0.0.png",
      ];

      const imageData = await getDataByImages(urls, undefined, 1, 1, 1, true);
      console.log(imageData);

      const gridOptions = {
        endLat: 60.04999923706055,
        startLat: 0.0,
        latCount: 1201,
        latStep: 0.05000000074505806,
        startLon: 70.0,
        endLon: 140.0500030517578,
        lonCount: 1401,
        lonStep: 0.05000000074505806,
      };

      const layer = new GridDataLayer(imageData.data, {
        renderType: ["bitmapNoLinear"],
        gridOptions,
        legend: [
          { value: -66, color: [2, 19, 44, 1] },
          { value: -65, color: [6, 30, 70, 1] },
          { value: -60, color: [0, 39, 97, 1] },
          { value: -55, color: [0, 0, 176, 1] },
          { value: -50, color: [9, 79, 183, 1] },
          { value: -45, color: [5, 112, 176, 1] },
          { value: -40, color: [50, 150, 180, 1] },
          { value: -35, color: [50, 166, 150, 1] },
          { value: -30, color: [83, 189, 159, 1] },
          { value: -25, color: [153, 240, 178, 1] },
          { value: -20, color: [205, 255, 205, 1] },
          { value: -15, color: [255, 255, 191, 1] },
          { value: -10, color: [254, 236, 130, 1] },
          { value: -5, color: [254, 217, 99, 1] },
          { value: 0, color: [245, 184, 49, 1] },
          { value: 5, color: [255, 170, 0, 1] },
          { value: 10, color: [228, 117, 15, 1] },
          { value: 15, color: [221, 83, 30, 1] },
          { value: 20, color: [182, 53, 18, 1] },
          { value: 25, color: [143, 29, 32, 1] },
          { value: 30, color: [111, 23, 25, 1] },
          { value: 35, color: [76, 0, 38, 1] },
          { value: 40, color: [159, 6, 83, 1] },
          { value: 45, color: [202, 5, 156, 1] },
          { value: 50, color: [239, 91, 156, 1] },
          { value: 55, color: [255, 146, 250, 1] },
        ],
        invalidVal: [2555],
      }).addTo();

      let layer2 = new GridValueLayer(imageData.data, {
        gridOptions: { ...gridOptions },
        invalidVal: [2555],
        fontColor: "#fff",
        shadowColor: "#000",
        shadowBlur: 10,
        fontSize: "16px",
        offset: 70,
      }).addTo();

      map.on("click", (e: any) => {
        const { lng, lat } = e.lngLat;
        // const val = layer?.getDataByLonlat(lng, lat);
        debugger;
        const val = getDataByLonlat(imageData.data[0], lng, lat, gridOptions);

        console.log(val);
      });
    },
  });
}
//截图
else if (demo === 5) {
  let gui = new dat.GUI();
  let guiControls = {
    截图: false,
  };

  let clip = gui.add(guiControls, "截图", false);

  const ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["TianDiTu.Normal.Map"],
    center: [120.63962630157693, 27.11207451924],
    isShowClickResult: true,
    zoom: 5.45906,
    load: async (map) => {},
  });
}
//contour最外一圈颜色
else if (demo === 6) {
  const ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["TianDiTu.Normal.Map"],
    center: [106.50423561328319, 26.569278447753618],
    isShowClickResult: true,
    zoom: 13.45906,
    load: async () => {
      const urls = [
        "https://kgdl-admin.geovisearth.com/minio/kgdl/product/radar/inversion/202102251722_C_ET.png",
      ];
      const imageData = await ymap.getDataByImages(
        urls,
        new Map([[2555, 2555]])
      );

      console.log(JSON.stringify(imageData));

      new GridDataLayer(imageData.data, {
        renderType: ["bitmap"],
        gridOptions: {
          startLon: 104.81,
          endLon: 108.17,
          startLat: 25.05,
          endLat: 28.05,
          lonCount: imageData.lonCount,
          latCount: imageData.latCount,
          lonStep: 0,
          latStep: 0,
        },
        range: [0, 11],
        legend: [
          {
            value: 0,
            color: [255, 255, 255, 1],
          },
          {
            value: 0.5,
            color: [218, 255, 244, 1],
          },
          {
            value: 1,
            color: [160, 235, 212, 1],
          },
          {
            value: 1.5,
            color: [134, 221, 221, 1],
          },
          {
            value: 2,
            color: [168, 232, 255, 1],
          },
          {
            value: 3,
            color: [120, 185, 223, 1],
          },
          {
            value: 4,
            color: [76, 142, 191, 1],
          },
          {
            value: 5,
            color: [77, 158, 132, 1],
          },
          {
            value: 6,
            color: [107, 186, 149, 1],
          },
          {
            value: 7,
            color: [202, 208, 103, 1],
          },
          {
            value: 8,
            color: [240, 165, 83, 1],
          },
          {
            value: 9,
            color: [235, 101, 57, 1],
          },
          {
            value: 10,
            color: [209, 59, 54, 1],
          },
          {
            value: 11,
            color: [177, 41, 47, 1],
          },
        ],
      }).addTo("g-map");

      new GridValueLayer(imageData.data, {
        gridOptions: {
          startLon: 104.81,
          endLon: 108.17,
          startLat: 25.05,
          endLat: 28.05,
          lonCount: imageData.lonCount,
          latCount: imageData.latCount,
          lonStep: (108.17 - 104.81) / imageData.lonCount,
          latStep: (28.05 - 25.05) / imageData.latCount,
        },
      }).addTo("g-map");
    },
  });
}
//滤波测试
else if (demo === 7) {
  let gui = new dat.GUI();
  let guiControls = {
    方式: "bitmap",
  };

  let renderType = gui.add(guiControls, "方式", ["bitmap", "pixel", "contour"]);

  const ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["TianDiTu.Normal.Map", "TianDiTu.Normal.Annotion"],
    center: [106.56768803714522, 27.19259622832479],
    // pitch: 61.499999999999964,
    // bearing: 49.599999,
    // projection: {
    //   name: "globe",
    // },
    zoom: 5.45906,
    isShowClickResult: true,
    load: async (map) => {
      // let res = await fly.get("public/images/radar/demo.png");
      // console.log(res.data);

      // let a = flatArr(res.data.data);
      // console.log(a);

      const imageData = await ymap.getDataByImages(
        ["public/images/radar/demo.png"],
        undefined,
        1,
        1,
        1,
        true
      );

      let layer1 = new GridDataLayer(imageData.data, {
        renderType: ["bitmap"],
        gridOptions: {
          startLon: 111,
          endLon: 123,
          lonStep: 0.01,
          lonCount: 1200,
          startLat: 46,
          endLat: 34,
          latStep: 0.01,
          latCount: 1200,
          altitude: 100,
        },
        range: [0, 70],
        legend: radarLegend as any,
      }).addTo("g-map");

      // let layerValue = new GridValueLayer([a], {
      //   gridOptions: {
      //     startLon: 114.4,
      //     endLon: 117.4,
      //     lonStep: 0.01,
      //     lonCount: 301,
      //     startLat: 27.2,
      //     endLat: 30.2,
      //     latStep: 0.01,
      //     latCount: 301,
      //     altitude: 100,
      //   },
      //   fontColor: '#000'
      //   // legend: radarLegend,
      // }).addTo()

      // renderType.onChange((val) => {
      //   layer1?.updateRenderType([val]);
      //   // layer1.updateRenderType([val]);
      // });
    },
  });
}
//测试 透明度
else if (demo === 8) {
  let gui = new dat.GUI();
  let guiControls = {
    opacity: 0.5,
  };
  let opacity = gui.add(guiControls, "opacity", 0, 1, 0.1);

  const ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["windy"],
    center: [122.6511959019677, 29.769697394137793],
    // pitch: 61.499999999999964,
    // bearing: 49.599999,
    zoom: 4.935104045826881,
    isShowClickResult: true,
    load: async (map) => {
      const urls = [
        "http://10.1.108.214:8888/minio/voyage-analysis-visual/2024/08/19/Cora2.region.2002010100.nczetazeta20020101000000-0.0.png",
      ];

      const legend = JSON.parse(
        '[{"value":0,"color":[8,23,219,0]},{"value":0.4,"color":[47,113,255,1]},{"value":0.8,"color":[99,184,255,1]},{"value":1.2,"color":[136,219,255,1]},{"value":1.6,"color":[172,244,255,1]},{"value":2.0,"color":[255,252,160,1]},{"value":2.4,"color":[255,237,16,1]},{"value":2.8,"color":[255,175,0,1]},{"value":3.2,"color":[255,79,0,1]},{"value":3.6,"color":[236,0,0,1]}]'
      );

      const imageData = await ymap.getDataByImages(
        urls,
        undefined,
        2,
        2,
        1,
        true
      );

      const layer = new GridDataLayer(imageData.data, {
        renderType: ["contour"],
        gridOptions: {
          startLat: -20.0,
          latCount: imageData.latCount,
          endLat: 66.0,
          startLon: 99.0,
          endLon: 170.0,
          levelList: [0.0],
          lonStep: 0.033317693,
          lonCount: imageData.lonCount,
          latStep: 0.03332042,
        },
        legend,
        opacity: 0.5,
      }).addTo();

      opacity.onChange((val) => {
        // layer.updateOpacity(val);
      });
    },
  });
}
//全球气温
else if (demo === 9) {
  const ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["windy", "TianDiTu.Normal.Annotion"],
    center: [122.6511959019677, 29.769697394137793],
    zoom: 4.935104045826881,
    isShowClickResult: true,
    // projection: {
    //   name: "globe",
    // },
    load: (map) => {
      fly.get("public/hefei.geojson").then(async (res) => {
        console.log(res);
        const clipLonlat = getBorder(res.data);
        const urls = ["public/images/globalTem.png"];
        const imageData = await ymap.getDataByImages(urls, undefined, 6, 6);

        debugger;
        let layer = new GridDataLayer(imageData.data, {
          renderType: ["pixel"],
          gridOptions: {
            startLat: -90.0,
            latCount: imageData.latCount,
            endLat: 90.0,
            startLon: -180.0,
            endLon: 180.0,
            lonStep: 0.25,
            lonCount: imageData.lonCount,
            latStep: 0.25,
          },
          // clipLonlat
          // :[clipLonlat]
          // : [
          //   [100.79607849785896, 39.85743978, 100.24391499857933, 26.611446872, 132.04853255709173, 29.052605760149]
          // ]
          // ,
          legend: temLegend,
        });
        layer.addTo();
      });
    },
  });
}
//测试渲染
else if (demo === 10) {
  const ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["TianDiTu.Normal.Map"],
    center: [117.48683428090806, 31.78352920423137],
    zoom: 7.7,
    isShowClickResult: true,
    load: async (map) => {
      const urls = [
        // '/test/hefei_rain_risk_grid.png',
        // "/test/risk_map_gray_scale2.png",
        "http://10.1.108.214:8888/minio/hefei-kzjz/2025/11/26/qxjc/13/2025/11/06/qxjcPre.png",
      ];

      const step = 1;
      const imageData = await ymap.getDataByImages(urls, undefined, step, step);
      debugger;
      new GridDataLayer(imageData.data, {
        renderType: ["pixel"],
        gridOptions: {
          startLat: 32.55,
          latCount: imageData.latCount,
          lonStep: 0.033317693,
          latStep: 0.03332042,
          endLon: 117.95,
          lonCount: imageData.lonCount,
          endLat: 30.94,
          startLon: 116.64,
        },
        legend: rain24Legend,
      }).addTo();
    },
  });
}
//全国雷达，分辨率高
else if (demo === 11) {
  const ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["windy"],
    center: [116.05161016331277, 28.64739371634002],
    zoom: 3.7,
    isShowClickResult: true,
    load: async (map) => {
      const urls = ["public/images/big-radar.png"];

      const imageData = await ymap.getDataByImages(urls, undefined, 1, 1);
      new GridDataLayer(imageData.data, {
        renderType: ["bitmap"],
        gridOptions: {
          startLon: 100,
          endLon: 136.6,
          lonCount: 366,
          lonStep: 0.1,
          startLat: 40,
          endLat: 84.1,
          latCount: 441,
          latStep: 0.1,
        },
        legend: [
          {
            value: -1,
            color: [75, 176, 30, 1],
            label: "无影响",
          },
          {
            value: 0,
            color: [51, 102, 255, 1],
            label: "稍有影响",
          },
          {
            value: 2,
            color: [222, 242, 30, 1],
            label: "一定影响",
          },
          {
            value: 3,
            color: [255, 152, 22, 1],
            label: "较大影响",
          },
          {
            value: 4,
            color: [252, 25, 29, 1],
            label: "严重影响",
          },
        ],
      }).addTo();

      new GridValueLayer(imageData.data, {
        gridOptions: {
          startLon: 100,
          endLon: 136.6,
          lonCount: 366,
          lonStep: 0.1,
          startLat: 40,
          endLat: 84.1,
          latCount: 441,
          latStep: 0.1,
        },
        fontColor: "#000",
        // legend: radarLegend,
      }).addTo();
    },
  });
} else if (demo === 12) {
  demo12();
} else if (demo === 13) {
  demo13();
}
//格点订正
//格点订正功能
else if (demo === 14) {
  const ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["TianDiTu.Normal.Map"],
    center: [117.48683428090806, 31.78352920423137],
    zoom: 7.7,
    clipGeoJSON: "/geojson/省.geojson",
    clipMaskStyle: {
      fillColor: "#fff", // 黑色遮罩
      fillOpacity: 1, // 50% 透明度
    },
    isShowClickResult: true,
    load: async (map) => {
      const urls = [
        "http://10.1.109.98:11103/picture/product/gray/actual/2026/01/08/tem-20260108145239.png",
      ];

      // 不使用step参数，使用完整采样
      const imageData = await ymap.getDataByImages(urls, undefined);

      // 根据实际数据重新计算步长
      const startLon = 116.19;
      const endLon = 118.8;
      const startLat = 32.61;
      const endLat = 30.06;
      const lonStep = 0.01;
      const latStep = 0.01;

      let layer: any = new GridDataLayer(imageData.data, {
        renderType: ["pixel"],
        gridOptions: {
          startLat: startLat,
          latCount: imageData.latCount,
          lonStep: lonStep,
          latStep: latStep,
          endLon: endLon,
          lonCount: imageData.lonCount,
          endLat: endLat,
          startLon: startLon,
        },
        legend: rain24Legend,
      }).addTo();

      let correction: any = new GridCorrection(
        imageData.data,
        layer.initOptions.gridOptions
      );

      let gui = new dat.GUI();
      let guiControls = {
        绘制模式: "draw_rectangle",
        操作类型: "replace",
        数值: 50,
        连续订正: false,
        线条颜色: "#ff0",
        线条宽度: 2,
        开始绘制: function () {
          correction.start({
            drawMode: guiControls.绘制模式 as any,
            continuous: guiControls.连续订正,
            drawStyle: {
              lineColor: guiControls.线条颜色,
              lineWidth: guiControls.线条宽度,
              fillOpacity: 0,
            },
            onDrawComplete: (geojson: any) => {},
            onCorrectionComplete: (newData: any) => {
              layer.updateData(newData);
            },
            onHistoryChange: (canUndo: boolean, canRedo: boolean) => {
              guiControls.撤销可用 = canUndo;
              guiControls.重做可用 = canRedo;
            },
          });
        },
        结束绘制: function () {
          if ((correction as any).drawLayer) {
            (correction as any).drawLayer.colseDraw("simple_select");
          }
        },
        执行订正: function () {
          const newData = correction.applyCorrection({
            type: guiControls.操作类型 as any,
            value: guiControls.数值,
          });
        },
        结束订正: function () {
          correction.endCorrection();
        },
        导出灰度图: function () {
          const res = correction.convertToGrayscaleImage(1);
          console.log(res);
        },
        撤销: function () {
          const data = correction.undo();
          if (data) layer.updateData(data);
        },
        重做: function () {
          const data = correction.redo();
          if (data) layer.updateData(data);
        },
        清空: function () {
          correction.clearHistory();
          layer.updateData(imageData.data);
        },
        撤销可用: false,
        重做可用: false,
      };

      gui.add(guiControls, "绘制模式", [
        "draw_rectangle",
        "draw_polygon",
        "draw_free_polygon",
        "drag_circle",
      ]);
      gui.add(guiControls, "操作类型", ["replace", "add", "subtract"]);
      gui.add(guiControls, "数值", -100, 100, 1);
      gui.add(guiControls, "连续订正");
      gui.addColor(guiControls, "线条颜色");
      gui.add(guiControls, "线条宽度", 1, 10, 1);
      gui.add(guiControls, "开始绘制");
      gui.add(guiControls, "结束绘制");
      gui.add(guiControls, "执行订正");
      gui.add(guiControls, "结束订正");
      gui.add(guiControls, "导出灰度图");
      gui.add(guiControls, "撤销");
      gui.add(guiControls, "重做");
      gui.add(guiControls, "清空");
    },
  });
} else if (demo === 15) {
  const ymap = new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    mapType: ["TianDiTu.Normal.Map"],
    center: [117.48683428090806, 31.78352920423137],
    zoom: 7.7,
    // clipGeoJSON: "/geojson/省.geojson",
    // clipMaskStyle: {
    //   fillColor: "#fff", // 黑色遮罩
    //   fillOpacity: 1, // 50% 透明度
    // },
    isShowClickResult: true,
    load: async (map) => {
      // const urls = [
      //   "http://10.1.109.98:11103/picture/product/gray/actual/2026/01/08/tem-20260108145239.png",
      // ];

      // 不使用step参数，使用完整采样
      const imageData = await ymap.processGrid2DData(arrayData, undefined);

      // 根据实际数据重新计算步长
      const startLon = 104.25;
      const endLon = 107.7;
      const startLat = 35.23;
      const endLat = 39.41;
      const lonStep = 0.01;
      const latStep = 0.01;

      let layer: any = new GridDataLayer([imageData.data], {
        renderType: ["pixel"],
        gridOptions: {
          startLat: startLat,
          latCount: imageData.latCount,
          lonStep: lonStep,
          latStep: latStep,
          endLon: endLon,
          lonCount: imageData.lonCount,
          endLat: endLat,
          startLon: startLon,
        },
        legend: [
          {
            value: 0,
            label: "低",
            color: [85, 165, 50, 1],
          },
          {
            value: 2,
            label: "中",
            color: [255, 255, 0, 1],
          },
          {
            value: 4,
            label: "高",
            color: [255, 0, 0, 1],
          },
        ],
      }).addTo();

      let correction: any = new GridCorrection(
        [imageData.data],
        layer.initOptions.gridOptions
      );

      let gui = new dat.GUI();
      let guiControls = {
        绘制模式: "draw_rectangle",
        操作类型: "replace",
        数值: 50,
        连续订正: false,
        线条颜色: "#ff0",
        线条宽度: 2,
        开始绘制: function () {
          correction.start({
            drawMode: guiControls.绘制模式 as any,
            continuous: guiControls.连续订正,
            drawStyle: {
              lineColor: guiControls.线条颜色,
              lineWidth: guiControls.线条宽度,
              fillOpacity: 0,
            },
            onDrawComplete: (geojson: any) => {},
            onCorrectionComplete: (newData: any) => {
              layer.updateData(newData);
            },
            onHistoryChange: (canUndo: boolean, canRedo: boolean) => {
              guiControls.撤销可用 = canUndo;
              guiControls.重做可用 = canRedo;
            },
          });
        },
        结束绘制: function () {
          if ((correction as any).drawLayer) {
            (correction as any).drawLayer.colseDraw("simple_select");
          }
        },
        执行订正: function () {
          const newData = correction.applyCorrection({
            type: guiControls.操作类型 as any,
            value: guiControls.数值,
          });
        },
        结束订正: function () {
          correction.endCorrection();
        },
        导出灰度图: function () {
          const res = correction.convertToGrayscaleImage(1);
          console.log(res);
        },
        撤销: function () {
          const data = correction.undo();
          if (data) layer.updateData(data);
        },
        重做: function () {
          const data = correction.redo();
          if (data) layer.updateData(data);
        },
        清空: function () {
          correction.clearHistory();
          layer.updateData(imageData.data);
        },
        撤销可用: false,
        重做可用: false,
      };

      gui.add(guiControls, "绘制模式", [
        "draw_rectangle",
        "draw_polygon",
        "draw_free_polygon",
        "drag_circle",
      ]);
      gui.add(guiControls, "操作类型", ["replace", "add", "subtract"]);
      gui.add(guiControls, "数值", -100, 100, 1);
      gui.add(guiControls, "连续订正");
      gui.addColor(guiControls, "线条颜色");
      gui.add(guiControls, "线条宽度", 1, 10, 1);
      gui.add(guiControls, "开始绘制");
      gui.add(guiControls, "结束绘制");
      gui.add(guiControls, "执行订正");
      gui.add(guiControls, "结束订正");
      gui.add(guiControls, "导出灰度图");
      gui.add(guiControls, "撤销");
      gui.add(guiControls, "重做");
      gui.add(guiControls, "清空");
    },
  });
}
