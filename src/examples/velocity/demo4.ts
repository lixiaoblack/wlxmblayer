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
export const demo4 = () => {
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
    center: [113.82608332584601, 22.630897591017913],
    zoom: 12,
    isShowClickResult: true,
    // pitch: 65,
    // bearing: 179.58114366757923,
    load: async (smap: any) => {
      const index = Array.from({ length: 62 }, (_, i) => i * 20);
      const levels: number[] = [];
      const uu: string[] = [],
        vv: string[] = [],
        ww: string[] = [];
      index.forEach((item) => {
        levels.push(Number(item));
        uu.push(
          `https://wtxm.geovisearth.com/minio/low-altitude-economy/ads/xty_large_eddy_sz/2025/202505/09/u_202505090010_001.nc_wind_field_uu_u_20250509001000_20250509001000_${item}.0.png`
        );
        vv.push(
          `https://wtxm.geovisearth.com/minio/low-altitude-economy/ads/xty_large_eddy_sz/2025/202505/09/v_202505090010_001.nc_wind_field_vv_v_20250509001000_20250509001000_${item}.0.png`
        );
        ww.push(
          `https://wtxm.geovisearth.com/minio/low-altitude-economy/ads/xty_large_eddy_sz/2025/202505/09/w_202505090010_001.nc_wind_field_ww_w_20250509001000_20250509001000_${item}.0.png`
        );
      });

      const imageDataU = await getDataByImages(uu, new Map([[2555, 0]]));
      const imageDataV = await getDataByImages(vv, new Map([[2555, 0]]));
      const imageDataW = await getDataByImages(ww, new Map([[2555, 0]]));
      // debugger
      let layer = new VelocityLayer(
        {
          uData: imageDataU.data,
          vData: imageDataV.data,
          wData: imageDataW.data,
        },
        {
          gridOptions: {
            startLon: 113.801,
            endLon: 113.8398,
            startLat: 22.6476,
            endLat: 22.6116,
            lonStep: 0.0001,
            lonCount: 400,
            latStep: -0.0001,
            latCount: 400,
            altScale: 1,
            levels: levels,
          },
          maxValue: [imageDataU.maxValue, imageDataV.maxValue],
          minValue: [imageDataU.minValue, imageDataV.minValue],
          numParticles: 128 * 128,
          particleSize: 2,
          legend: wsLegend,
          velocityOptions: {
            opacity: 0.9,
            speed: 0.005,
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
