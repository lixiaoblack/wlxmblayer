/*
 * @Autor: lq
 * @Date: 2023-01-29 16:00:08
 * @LastEditTime: 2025-07-05 09:46:15
 * @Description:
 */

import fly from "flyio";
import YMapbox from "../../components";
import VelocityLayer from "../../components/layers/velocity/windy";
import formatData from "../../components/layers/velocity/formatData";
import WindArrowLayer from "../../components/layers/wind/windArrow";
import { getDataByImages, splitArray } from "../../components/utils";
import { wsLegend } from "../../components/config";

let demo = 2;

if (demo === 1) {
  const ymap = new YMapbox({
    mapType: ["Geoq.Normal.PurplishBlue"],
    center: [106.47564978, 32.4247252],
    zoom: 3.5,
    load: (map) => {
      fly.get(`/data/velocity/wind_china.json`).then((windRes) => {
        const { startLon, startLat, endLon, endLat, latCount, lonCount, lonStep, latStep, DS, DS1 } = windRes.data;
        let format = new formatData(DS, DS1, {
          gridOptions: {
            startLon,
            startLat,
            endLon,
            endLat,
            latCount,
            lonCount,
            lonStep,
            latStep,
          },
        });

        const uv = [ymap.flatArr(DS.reverse()), ymap.flatArr(DS1.reverse())];

        // let layer = new WindArrowLayer(uv, {
        //   dataType: 'uv',
        //   gridOptions: {
        //     startLon,
        //     startLat: endLat,
        //     endLon,
        //     endLat: startLat,
        //     latCount,
        //     lonCount,
        //     lonStep,
        //     latStep: -latStep,
        //   },
        //   offset: 50,

        // });
        // layer.addTo();
        // debugger

        const legend = wsLegend.map(item => {
          return `rgba(${item.color.join(',')})`
        })

        let data = format.velocityOptions.data;
        console.log(JSON.stringify(data));

        VelocityLayer.initWindy(data, map, {
          minVelocity: 0,
          maxVelocity: 20,
          // velocityScale: 0.003,
          // lineWidth: 1,
          colorScale: legend,
          // particleAge: 90,
          // particleMultiplier: 1 / 200,
          // frameRate: 15,
        });
      });
    },
  });
} else if (demo === 2) {
  const ymap = new YMapbox({
    mapType: ["TianDiTu.Normal.Map"],
    center: [106.47564978, 32.4247252],
    zoom: 3.5,

    load: async (map) => {
     
      // const index = [1, 2, 4,7,10,20,40,70,100,200,300,500,700,1000].slice(0, 10);
      
      // const uu: string[] = [],
      //   vv: string[] = [],
      //   ww: string[] = [];

      // index.forEach((item) => {
      //   uu.push(`http://10.1.109.140:9000/henan-climate/2025/01/04/gfs.t00z.pgrb2.0p25.f003_windU_u-component_of_wind_isobaric_20250103000000_20250103030000_${item}.0_sxgfs_.png`);
      //   vv.push(`http://10.1.109.140:9000/henan-climate/2025/01/04/gfs.t00z.pgrb2.0p25.f003_windV_v-component_of_wind_isobaric_20250103000000_20250103030000_${item}.0_sxgfs_.png`);
      //   ww.push(`http://10.1.109.140:9000/henan-climate/2025/01/04/gfs.t00z.pgrb2.0p25.f003_vv_Vertical_velocity_geometric_isobaric_20250103000000_20250103030000_${item}.0_sxgfs_.png`);
      // });

      const step = 1;

      const uu: string[] = ['/data/velocity/u.png'];
      const vv: string[] = ['data/velocity/v.png'];

      const imageDataU = await getDataByImages(uu, new Map([[2555, 0]]), step, step, 1);
      const imageDataV = await getDataByImages(vv, new Map([[2555, 0]]), step, step, 1);
      // const imageDataW = await getDataByImages(ww, new Map([[2555, 0]]), step, step, 1);

      debugger

      let format = new formatData(splitArray(imageDataU.data[0], imageDataU.lonCount, imageDataU.latCount), splitArray(imageDataV.data[0], imageDataU.lonCount, imageDataU.latCount), {
        gridOptions: {
         "startLat": 90.0,
            "endLat": -90.0,
            "latCount": 1441,
            "latStep": -0.125,
            "startLon": -180.0,
            "endLon": 179.875,
            "lonCount": 2880,
            "lonStep": 0.125,
        },
      });

      let data = format.velocityOptions.data;

      // debugger

      VelocityLayer.initWindy(data, map, {
        // minVelocity: 0,
        // maxVelocity: 10,
        // velocityScale: 0.3,
        // lineWidth: 1,
        colorScale: ["rgba(255, 0, 0 ,1)"],
        // particleAge: 90,
        // particleMultiplier: 1 / 200,
        // frameRate: 15,
      });

      // setTimeout(() => {
      //   VelocityLayer.setColorScale(["rgba(255, 255, 0 ,1)"]);
      // }, 5000);
    },
  });
} else if (demo === 3) {
  const ymap = new YMapbox({
    mapType: ["TianDiTu.Normal.Map"],
    center: [106.47564978, 32.4247252],
    zoom: 3.5,

    load: async (map) => {
      debugger;

      const imageData = await ymap.getDataByImages(
        [
          `https://wtxm.geovisearth.com/minio/low-altitude-economy/ads/xty_large_eddy_sz/2025/202505/09/u_202505090010_001.nc_wind_field_uu_u_20250509001000_20250509001000_20.0.png`,
          `https://wtxm.geovisearth.com/minio/low-altitude-economy/ads/xty_large_eddy_sz/2025/202505/09/v_202505090010_001.nc_wind_field_vv_v_20250509001000_20250509001000_20.0.png`,
        ],
        new Map([[2555, 0]]),
        1,
        1,
        1
      );

      let format = new formatData(
        splitArray(imageData.data[0], imageData.lonCount, imageData.latCount),
        splitArray(imageData.data[1], imageData.lonCount, imageData.latCount),
        {
          gridOptions: {
            startLon: 113.801,     
            endLon: 113.8398,
            startLat: 22.6476,
            endLat: 22.6116  ,
            lonStep: 0.0001,
            lonCount: 400,
            latStep: -0.0001,
            latCount: 400,
            altScale: 1,
          },
        }
      );

      let data = format.velocityOptions.data;

      VelocityLayer.initWindy(data, map, {
        // minVelocity: 0,
        // maxVelocity: 10,
        // velocityScale: 0.3,
        // lineWidth: 1,
        colorScale: ["rgba(255, 0, 0 ,1)"],
        // particleAge: 90,
        // particleMultiplier: 1 / 200,
        // frameRate: 15,
      });

      //   setTimeout(() => {

      //     VelocityLayer.setColorScale(["rgba(255, 255, 0 ,1)"]);
      //   }, 5000);
    },
  });
}
