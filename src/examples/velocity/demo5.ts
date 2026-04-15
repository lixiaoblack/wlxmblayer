import dat from "dat.gui";
import YMapbox from "../../components";
import { getDataByImages } from "../../components/utils";
import VelocityLayer from "../../components/layers/velocity/index";
import { ws1Legend, wsLegend } from "../../components/config";

/*
 * @FilePath: demo4.ts
 * @Author: wanglx
 * @Date: 2025-07-04 17:22:41
 * @LastEditors: wanglx
 * @LastEditTime: 2025-07-05 10:28:48
 * @Description:
 */
let gui = new dat.GUI();
export const demo5 = () => {
  let guiControls = {
    添加图层: true,
    label: false,
    cell: false,
    scale: 100,
    size: 2,
    speed: 1,
    opacity: 0.9,
    numParticles: 32 * 32,
  };

  let label = gui.add(guiControls, "label");
  let cell = gui.add(guiControls, "cell");
  let showLayer = gui.add(guiControls, "添加图层");
  let size = gui.add(guiControls, "size", 1, 10, 1);
  let speed = gui.add(guiControls, "speed", 0.01, 1, 0.001);
  let opacity = gui.add(guiControls, "opacity", 0, 1, 0.1);
  let scale = gui.add(guiControls, "scale", 1, 1000, 100);
  let numParticles = gui.add(
    guiControls,
    "numParticles",
    16 * 16,
    64 * 64,
    100
  );

  const ymap = new YMapbox({
    mapType: ["GeovisImage"],
    center: [116.40274890834974, 39.900265248735565],
    zoom: 10,
    isShowClickResult: true,
    // pitch: 65,
    // bearing: 179.58114366757923,
    load: async (smap: any) => {
      const uu: string[] = [],
        vv: string[] = [];

      uu.push(
        `http://10.1.109.140:9000/low-altitude-economy/2025/08/28/grey_wind_field_uu_u_20250828000000_20250828000000_2_2.0.png`
      );
      vv.push(
        `http://10.1.109.140:9000/low-altitude-economy/2025/08/28/grey_wind_field_vv_v_20250828000000_20250828000000_2_2.0.png`
      );

      const imageDataU = await getDataByImages(uu, new Map([[2555, 0]]));
      const imageDataV = await getDataByImages(vv, new Map([[2555, 0]]));

      let layer = new VelocityLayer(
        {
          uData: imageDataU.data,
          vData: imageDataV.data,
        },
        {
          gridOptions: {
            startLat: 39.8,
            endLat: 40,
            latCount: 384,
            latStep: 0.0005,
            startLon: 116.3,
            endLon: 116.5,
            lonCount: 384,
            lonStep: 0.0005,
          },
          maxValue: [imageDataU.maxValue, imageDataV.maxValue],
          minValue: [imageDataU.minValue, imageDataV.minValue],
          numParticles: 128 * 128,
          particleSize: 2,
          legend: wsLegend,
          velocityOptions: {
            opacity: 0.9,
            speed: 0.001,
          },
        }
      );

      layer.addTo();

      speed.onChange((val) => {
        layer.speed = val;
      });

      opacity.onChange((val) => {
        layer.opacity = val;
      });

      size.onChange((val) => {
        layer.particleSize = val;
      });

      numParticles.onChange((val) => {
        layer.numParticles = val;
      });
    },
  });
};
