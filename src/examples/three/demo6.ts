/*
 * @FilePath: demo6.ts
 * @Author: wanglx
 * @Date: 2025-04-17 13:22:16
 * @LastEditors: wanglx
 * @LastEditTime: 2025-06-12 14:31:40
 * @Description: 根据经纬度和步长绘制网格
 */
import dat from "dat.gui";
import ThreeLayer from "../../components/layers/three";
import {
  calculateLegend,
  generateGrids,
  generateSubGrids,
  generateSubGridsWithData,
  getDataByImages,
  getPathGrids,
  intersectLatLngBounds,
} from "../../components/utils";
import { wsLegend } from "../../components/config";

export function demo6(smap: any) {
  let gui = new dat.GUI();

  let guiControls = {
    showEvtol: true,
    play: false,
    lineCell: false,
    range: false,
    glowLine: false,
    circleWave: false,
    changeColor: false,
    show: true,
    showRay: true,
    showCell: false,
    x: 0,
    y: 0,
    z: 0,
  };
  let showEvtol = gui.add(guiControls, "showEvtol");
  let play = gui.add(guiControls, "play");
  let lineCell = gui.add(guiControls, "lineCell");
  let range = gui.add(guiControls, "range");
  let glowLineFlag = gui.add(guiControls, "glowLine");
  let circleWaveFlag = gui.add(guiControls, "circleWave");
  let changeColor = gui.add(guiControls, "changeColor");
  let show = gui.add(guiControls, "show");
  let showCell = gui.add(guiControls, "showCell");
  let showRay = gui.add(guiControls, "showRay");

  smap.map.jumpTo({
    center: [113.845199616665, 22.478173257406],
    pitch: 54.06907476652726,
    zoom: 9.187217340285702,
  });

  const layer = new ThreeLayer().addTo();

  let startLat = 22.8700008392334;
  let endLat = 22.299999237060547;
  let latCount = 115;
  let latStep = -0.004999999888241291;
  let startLon = 113.5;
  let endLon = 114.62000274658203;
  let lonCount = 225;
  let lonStep = 0.004999999888241291;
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
    });

  const path = [
    [114.06147391250613, 22.5659390705, 0],
    [114.06147391250613, 22.5659390705, 1000],
    [114.06772483221766, 22.575396649265684, 1000],
    [114.07580747435924, 22.5660719898783, 1000],
    [114.07580747435924, 22.5660719898783, 0],
  ];

  const range1 = [
    [113.91659360489814, 22.5259348361322],
    [114.18906580417007, 22.64326088711],
  ];

  const lineCube: any = [];
  lineCell.onChange((val) => {
    if (val) {
      const grid = getPathGrids(
        {
          startLat,
          endLat,
          latCount,
          latStep,
          startLon,
          endLon,
          lonCount,
          lonStep,
          levels,
        },
        path
      );
      grid.forEach((item: any) => {
        let tem = layer.addCube(item, {
          color: [255, 255, 255, 0.2],
          borderColor: [0, 255, 0, 1],
        });
        lineCube.push(tem);
      });
    } else {
      lineCube.forEach((item: any) => {
        layer.removeCube(item[0]);
        layer.removeCube(item[1]);
      });
    }
  });

  let roam: any;

  let roamId = "";
  layer.addModel(
    {
      obj: "/images/model/evtol.glb",
      type: "gltf",
      scale: 1000,
      coords: [114.0615402034818, 22.567786247800356, 100],
    },
    (model: any) => {
      roam = model;
      roamId = layer.addRoam({
        model: roam,
        path,
        isBearing: false,
        speed: 0.3,
        cb: (model: any, status: string, time: any) => {
          console.log("roam status", status, time);
        },
      });
    }
  );

  play.onChange((val) => {
    if (val) {
      layer.roamStart(roamId, false);
    } else {
      layer.roamStop(roamId);
    }
  });

  const dom = document.createElement("div");
  dom.innerHTML = `<span>haha</span>`;
  const label = layer.tb.label({
    htmlElement: dom,
    alwaysVisible: true,
    topMargin: 0,
  });
  layer.tb.add(label);
  ``;

  layer.addRay(undefined, (cube: any) => {
    let range = cube.mRange;
    let lon = (range[0][0] + range[1][0]) / 2;
    let lat = (range[0][1] + range[1][1]) / 2;
    let height = (range[0][2] + range[1][2]) / 2;

    label.setCoords([lon, lat, height]);
    label.label.element.innerHTML = `
      <div>
        <div>
          <div>网格码：${cube.mCode || "SEI2932048293032"}</div>
        </div>
        <div>
          <div>网格范围：${cube.mRange[0][0].toFixed(
            4
          )}˚, ${cube.mRange[0][1].toFixed(4)}˚</div>
          <div>${cube.mRange[1][0].toFixed(4)}˚, ${cube.mRange[1][1].toFixed(
      4
    )}˚</div>
        </div>
        <div>
          <div>风速：4.2m/s，风向：48˚</div>
        </div>
      </div>
    `;
  });

  let cubes: any[] = [];
  let xCount = 8,
    yCount = 10,
    zCount = 5;
  let curCube: any;

  let x = gui.add(guiControls, "x", 0, 7, 1);
  let y = gui.add(guiControls, "y", 0, 9, 1);
  let z = gui.add(guiControls, "z", 0, 4, 1);

  x.onChange((val) => {
    curCube && layer.setCubeColor(curCube[0], [255, 255, 255, 0.2]);
    let index =
      z.getValue() * (xCount * yCount) + y.getValue() * xCount + x.getValue();
    console.log(index);

    curCube = cubes[index];
    layer.setCubeColor(cubes[index][0], [255, 0, 0, 1]);
  });

  y.onChange((val) => {
    curCube && layer.setCubeColor(curCube[0], [255, 255, 255, 0.2]);
    let index =
      z.getValue() * (xCount * yCount) + y.getValue() * xCount + x.getValue();
    console.log(index);

    curCube = cubes[index];
    layer.setCubeColor(cubes[index][0], [255, 0, 0, 1]);
  });

  z.onChange((val) => {
    curCube && layer.setCubeColor(curCube[0], [255, 255, 255, 0.2]);
    let index =
      z.getValue() * (xCount * yCount) + y.getValue() * xCount + x.getValue();
    console.log(index);

    curCube = cubes[index];
    layer.setCubeColor(cubes[index][0], [255, 0, 0, 1]);
  });

  showRay.onChange((val) => {
    if (val) {
      cubes.forEach((item) => {
        item[0].visible = true;
      });
    } else {
      cubes.forEach((item) => {
        item[0].visible = false;
      });
    }
  });

  showCell.onChange(async (val) => {
    if (val) {
      debugger;
      const bounds = smap.map.getBounds();
      const sw = bounds.getSouthWest(),
        ne = bounds.getNorthEast();

      //range1，是规定的区域范围，比如深圳范围
      const intersection = intersectLatLngBounds(
        [
          [sw.lng, sw.lat],
          [ne.lng, ne.lat],
        ],
        range1
      );

      const southWest = intersection[0];
      const northEast = intersection[1];

      const range: any = [
        [southWest[0], southWest[1], 0],
        [northEast[0], northEast[1], 10000],
      ];

      const urls: string[] = [];
      const levels: number[] = [
        1000, 900, 800, 700, 600, 500, 400, 300, 280, 260, 240, 220, 200, 180,
        160, 140, 120, 110, 100, 90, 80, 70, 60, 50, 40, 30, 20, 10,
      ];

      debugger;
      levels.forEach((item) => {
        urls.push(
          `http://10.1.109.140:9000/low-altitude-economy/ads/xty_forecast_sz/2025/202507/01/WindSpeed_v_202507010800_multi.nc_wind_field_vv_v_20250701080000_20250701170000_${item}.0.png`
        );
      });

      const imageData = await getDataByImages(urls);

      const grids = generateSubGridsWithData(
        range,
        {
          nHeight: 20,
          totalSubgrids: 10000,
        },
        imageData.data,
        {
          endLat: 23.02,
          startLat: 22.45,
          latCount: 115,
          latStep: 0.004999999888241291,
          startLon: 113.76,
          endLon: 115.16,
          lonCount: 281,
          lonStep: 0.004999999888241291,
          levels: [
            1200.0, 1100.0, 1000.0, 900.0, 800.0, 700.0, 600.0, 500.0, 400.0,
            300.0, 280.0, 260.0, 240.0, 220.0, 200.0, 180.0, 160.0, 140.0,
            120.0, 110.0, 100.0, 90.0, 80.0, 70.0, 60.0, 50.0, 40.0, 30.0, 20.0,
            10.0, 0.0,
          ],
        }
      );

      let count = grids.count;
      console.log("grids", count);

      grids.subgrids.forEach((item: any, index: number) => {
        let color = calculateLegend(item.value, wsLegend);

        const cubeItem = layer.addCube(item.coords, {
          // color: [...color.slice(0, 3), 0.1] ,
          color:
            item.value > 9 && item.value < 10
              ? [1, 0, 0, 1]
              : [...color.slice(0, 3), 0],
          mIndex: index,
          borderColor: color,
          // borderColor: (item.value > 9 && item.value < 10) ? [1, 0, 0, 1] : [...color.slice(0, 3), 0],
        });
        cubes.push(cubeItem);
      });
      console.log(cubes);

      // layer.addLabelByGridOptions(
      //   {
      //     startLon: range[0][0],
      //     endLon: range[1][0],
      //     startLat: range[0][1],
      //     endLat: range[1][1],
      //     levels: Array(6)
      //       .fill(6)
      //       .map((item, index) => index * 2000),
      //   },
      //   // {
      //   //   value: Array(6)
      //   //     .fill(0)
      //   //     .map((item, index) => index * 2000 + "米"),
      //   // }
      // );
    } else {
      cubes.forEach((item) => {
        layer.removeMesh(item[0]);
        layer.removeMesh(item[1]);
      });
      cubes = [];
    }
  });
}
