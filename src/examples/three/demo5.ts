/*
 * @FilePath: demo5.ts
 * @Author: wanglx
 * @Date: 2025-05-23 21:35:00
 * @LastEditors: wanglx
 * @LastEditTime: 2025-07-02 17:17:08
 * @Description:
 */

import dat from "dat.gui";
import ThreeLayer from "../../components/layers/three";
import {
  generateGrids,
  generateSubGrids,
  getCubeGridRange,
  intersectLatLngBounds,
  refinePath,
} from "../../components/utils";
import * as THREE from "three";
import mapboxgl from "mapbox-gl";

export function demo5(smap: any) {
  let gui = new dat.GUI();

  let guiControls = {
    showEvtol: false,
    play: false,
    control: false,
    range: false,
    glowLine: false,
    circleWave: false,
    changeColor: false,
    show: true,
    scale: 1,
    showCell: false,
  };
  // let showEvtol = gui.add(guiControls, "showEvtol");
  let play = gui.add(guiControls, "play");
  // let control = gui.add(guiControls, "control");
  // let range = gui.add(guiControls, "range");
  // let glowLineFlag = gui.add(guiControls, "glowLine");
  // let circleWaveFlag = gui.add(guiControls, "circleWave");
  // let changeColor = gui.add(guiControls, "changeColor");
  // let show = gui.add(guiControls, "show");
  // let showCell = gui.add(guiControls, "showCell");
  // let scale = gui.add(guiControls, "scale", 1, 10000, 100);

  smap.map.jumpTo({
    center: [114.10345308052422, 22.564884527021434],
    zoom: 14.001268887943635,
    pitch: 54.06907476652726,
    bearing: 0,
  });

  const threeLayer = new ThreeLayer().addTo();

  let initPath = [
    [114.10345308052422, 22.564884527021434, 0],
    [114.10345308052422, 22.564884527021434, 1000],
    [114.23319453078636, 22.602410423756467, 1000],
    [114.33448724553881, 22.536180265104562, 1000],
    [114.33448724553881, 22.536180265104562, 0],
  ];
  let path = refinePath(initPath, 10);

  let evtol: any;

  let roamId = "";
  threeLayer.addModel(
    {
      obj: "/images/model/evtol.glb",
      type: "gltf",
      scale: 1000,
      coords: [114.10345308052422, 22.564884527021434, 0],
    },
    (model: any) => {
      evtol = model;

      threeLayer.addLine(path);
      // roamId = threeLayer.addRoam({
      //   model: roam,`
      //   path,
      //   isBearing: false,`
      //   speed: 0.03,
      //   cb: (model: any, status: string, time: any) => {},
      // });
    }
  );

  play.onChange((val) => {
    if (val) {
      threeLayer.startRoam(evtol, path, {
        cb: (status: string) => {
          console.log(status);
        },
        isFollow: true,
        duration: 1000 * 10,
        currentTime: 5000,
      });
    } else {
      threeLayer.stopRoam(evtol);
    }
  });
}
