/*
 * @FilePath: demo7.ts
 * @Author: wanglx
 * @Date: 2025-05-23 21:35:00
 * @LastEditors: wanglx
 * @LastEditTime: 2025-07-31 11:42:42
 * @Description:
 */

import dat from "dat.gui";
import ThreeLayer from "../../components/layers/three";
import {
  generateGrids,
  generateSubGrids,
  getCubeGridRange,
  intersectLatLngBounds,
  randomNum,
  refinePath,
} from "../../components/utils";
import * as THREE from "three";
import mapboxgl from "mapbox-gl";
import fly from "flyio";

export const demo7 = async (smap: any) => {
  let gui = new dat.GUI();

  let guiControls = {
    play: false,
    show: true,
  };

  let play = gui.add(guiControls, "play");
  let show = gui.add(guiControls, "show");

  smap.map.jumpTo({
    center: [114.09920027652646, 22.564710635786923],
    zoom: 14.001268887943635,
    pitch: 0,
    bearing: 0,
  });

  const threeLayer = new ThreeLayer().addTo();

  let evtol: any = null;

  // const res = await fly.get(`/low-altitude-economys/low-altitude-economy-main-api/uav/selectFlightInfo`)

  threeLayer.addModel(
    {
      obj: "/images/model/evtol1.glb",
      type: "gltf",
      scale: 300,
      fixedZoom: 18,
      coords: [114.09920027652646, 22.564710635786923, 100],
      anchor: "top",
    },
    (model: any) => {
      evtol = model;
    }
  );

  threeLayer.addModel(
    {
      obj: "/images/model/evtol1.glb",
      type: "gltf",
      scale: 300,
      minZoom: 14,
      fixedZoom: 18,
      coords: [114.10828482266987, 22.564088111675787, 100],
      anchor: "top",
    },
    (model: any) => {
      evtol = model;
    }
  );

  show.onChange((val) => {
    if (val) {
      threeLayer.addTo();
    } else {
      threeLayer.removeLayer();
    }
  });

  play.onChange((val) => {
    if (val) {
      evtol.visible = true;
      evtol.followPath({
        path: [
          [114.09920027652646, 22.564710635786923, 100],
          [114.10721268841269, 22.568721530289736, 100],
          [114.12123620447392, 22.56135550975992, 100],
        ],
        duration: 100 * 5,
        trackHeading: false,
      });
    } else {
      evtol.visible = false;
      evtol.stop();
    }
  });
};
