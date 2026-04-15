import dat from "dat.gui";
import YMapbox from "../../components";
import utils, { getDataByImages } from "../../components/utils";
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
export const demo6 = () => {
  let guiControls = {
    添加图层: true,
    size: 2,
    speed: 13,
    opacity: 0.9,
    numParticles: 32 * 32,
  };

  let showLayer = gui.add(guiControls, "添加图层");
  let size = gui.add(guiControls, "size", 1, 10, 1);
  let speed = gui.add(guiControls, "speed", 0.001, 100, 10);
  let opacity = gui.add(guiControls, "opacity", 0.1, 1, 0.1);
  let numParticles = gui.add(
    guiControls,
    "numParticles",
    16 * 16,
    64 * 64,
    100
  );
  const ymap = new YMapbox({
    // style: "mapbox://styles/mapbox/light-v9",
    mapType: ["Geoq.Normal.PurplishBlue"],
    center: [117.29625913574569, 31.769938750440872],
    zoom: 12.4,
    isShowClickResult: true,
    // pitch: 65,
    // bearing: 179.58114366757923,
    load: async () => {
      let levels = [
        "295.0",
        "290.0",
        "286.0",
        "281.0",
        "276.0",
        "271.0",
        "267.0",
        "262.0",
        "257.0",
        "253.0",
        "248.0",
        "243.0",
        "238.0",
        "234.0",
        "229.0",
        "224.0",
        "219.0",
        "215.0",
        "210.0",
        "205.0",
        "201.0",
        "196.0",
        "191.0",
        "186.0",
        "182.0",
        "177.0",
        "172.0",
        "167.0",
        "163.0",
        "158.0",
        "153.0",
        "149.0",
        "144.0",
        "139.0",
        "134.0",
        "130.0",
        "125.0",
        "120.0",
        "115.0",
        "111.0",
        "106.0",
        "101.0",
        "97.0",
        "92.0",
        "87.0",
        "82.0",
        "78.0",
        "73.0",
        "68.0",
        "63.0",
        "59.0",
        "54.0",
        "49.0",
        "45.0",
        "40.0",
        "35.0",
        "30.0",
        "26.0",
        "21.0",
        "16.0",
        "11.0",
        "7.0",
        "2.0",
      ]
        .map((item) => Number(item))
        .reverse()
        .slice(0, 15);

      let u: string[] = [];
      let v: string[] = [];
      let w: string[] = [];

      levels.forEach((item) => {
        u.push(
          `http://10.1.109.140:9000/low-altitude-economy/ads/hfsk3dWind/2025/202509/19/uvw-hefei_20250919061000.nc_wind_field_uu_u_20250919141000_20250919141000_${item}.0.png`
        );
        v.push(
          `http://10.1.109.140:9000/low-altitude-economy/ads/hfsk3dWind/2025/202509/19/uvw-hefei_20250919061000.nc_wind_field_vv_v_20250919141000_20250919141000_${item}.0.png`
        );
        w.push(
          `http://10.1.109.140:9000/low-altitude-economy/ads/hfsk3dWind/2025/202509/19/uvw-hefei_20250919061000.nc_wind_field_ww_w_20250919141000_20250919141000_${item}.0.png`
        );
      });

      const uData = await utils.getDataByImages(u, new Map([[2555, 0]]));
      const vData = await utils.getDataByImages(v, new Map([[2555, 0]]));
      const wData = await utils.getDataByImages(w, new Map([[2555, 0]]));

      const layer = new VelocityLayer(
        {
          uData: uData.data,
          vData: vData.data,
          wData: wData.data,
        },
        {
          gridOptions: {
            startLat: 31.78993,
            endLat: 31.75,
            latCount: 938,
            latStep: -0.00004261473077349365,
            startLon: 117.28,
            endLon: 117.310135,
            lonCount: 601,
            lonStep: 0.000050225000450154766,
            levels: levels,
          },
          numParticles: 64 * 64,
          maxValue: [uData.maxValue, vData.maxValue],
          minValue: [vData.minValue, vData.minValue],
          // legend: ws1Legend,
          legend: wsLegend,
          velocityOptions: {
            opacity: 0.5,
            speed: 0.008,
            dropRate: 0.0001,
            dropRateBump: 0.001,
          },
        }
      );

      layer.addTo();

      showLayer.onChange((val) => {
        if (val) {
          layer.addTo();
        } else {
          layer.removeLayer();
        }
      });

      speed.onChange((val) => {
        layer.speed = val / 100;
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
