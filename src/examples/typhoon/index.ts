/*
 * @Autor: lq
 * @Date: 2023-01-29 16:00:08
 * @LastEditTime: 2025-06-18 16:32:49
 * @Description:
 */

import YMapbox from "../../components";
import TyphoonLayer from '../../components/layers/typhoon/index'
import mapboxgl from "mapbox-gl";
import dat from "dat.gui";
import fly from "flyio";

let demo = 1;

const ymap = new YMapbox({
  mapType: ['TianDiTu.Normal.Map'],
  center: [106.47564978, 32.4247252],
  zoom: 3.5,
  load: (map) => {

    let gui = new dat.GUI();
    let guiControls = {
      播放: true,
      添加: false,
    };
  
    let play = gui.add(guiControls, "播放", false);
    let remove = gui.add(guiControls, "添加", false);


    if (demo === 1) {


      let a = TyphoonLayer.addWarningLine(map)

      let layer1: TyphoonLayer | undefined 
      play.onChange(val => {
        if (val) {
          layer1?.play()
        } else {
          layer1?.pause()
        }
      })

      remove.onChange(async (val) => {
        if (val) {
          const res = await fly.get('data/typhoon/hudie.json')
          layer1 = new TyphoonLayer(res.data.data).addTo()
        } else {
          layer1.removeLayer()
          layer1 = undefined
        }
      })

      // let layer2: TyphoonLayer | undefined
      // isPlay2.onChange(val => {
      //   if (val) {
      //     layer2 = new TyphoonLayer({...demoTyphoon, tfid: 999}).addTo()
      //   } else {
      //     layer2 && layer2.removeLayer()
      //     TyphoonLayer.removeWarningLine(map, a)
      //   }
      // })

      // setTimeout(() => {
      //   layer.draw({...demoTyphoon, tfid: '222'} as any)
      // }, 5000)
    }
  },
});