/*
 * @FilePath: main.ts
 * @Author: wanglx
 * @Date: 2025-02-14 13:44:43
 * @LastEditors: wanglx
 * @LastEditTime: 2026-02-05 22:07:40
 * @Description:
 */

import "./styles/common.scss";
import mapboxgl from "mapbox-gl";
// import { Threebox } from 'threebox-plugin';
import sMapbox from "./components/index";
import BaseLayer from "./components/baseLayer";
import GridLayer from "./components/layers/grid/index";
import GridGrayLayer from "./components/layers/grid/gridGray";
import GridDataLayer from "./components/layers/grid/indexData";
import GridValueLayer from "./components/layers/grid/gridValue";
import EchartsLayer from "./components/layers/echarts";
import DrawLayer from "./components/layers/draw";
import WindArrowLayer from "./components/layers/wind/windArrow";
import TyphoonLayer from "./components/layers/typhoon";
import MarkerLayer from "./components/layers/marker";
import RoamLayer from "./components/layers/roam";
import ThreeLayer from "./components/layers/three";
import VolumeLayer from "./components/layers/grid/volume";
import GridFluctuationLayer from "./components/layers/grid/gridFluctuation";
import VelocityLayer from "./components/layers/velocity/windy";
import VelocityGlLayer from "./components/layers/velocity/index";
// import { windyMap } from "./components/layers/velocity/windy";
import FormatVelocityData from "./components/layers/velocity/formatData";
// import earcut from "earcut";
import utils from "./components/utils/index";
import BeidouGridLayer from "./components/layers/beidou";
import GridCorrection from "./components/correction/index";

import CircleWave from "./components/layers/three/circleWave";
import GlowLine from "./components/layers/three/glowLine";
import FenceLayer from "./components/layers/three/fence";

const threeEffect = {
  CircleWave,
  GlowLine,
  FenceLayer,
};

// import './examples/grid/gridFluctuation'
// import "./examples/grid";
// import './examples/grid/gridGray'
// import './examples/beidou'
// import "./examples/grid/gridValue";
// import './examples/grid/volume'
// import './examples/wind'
// import './examples/contour3'
// import './examples/roam/index'
// import './examples/typhoon/index'

// import './examples/init'
// import './examples/marker'
// import './examples/velocity/gl'
// import './examples/velocity'
// import './examples/draw'
// import './examples/three'
// // import './examples/echarts'

export default sMapbox;
export {
  mapboxgl,
  BeidouGridLayer,
  VolumeLayer,
  threeEffect,
  GridGrayLayer,
  VelocityGlLayer,
  BaseLayer,
  GridDataLayer,
  GridValueLayer,
  MarkerLayer,
  DrawLayer,
  WindArrowLayer,
  FormatVelocityData,
  VelocityLayer,
  TyphoonLayer,
  EchartsLayer,
  RoamLayer,
  GridFluctuationLayer,
  GridLayer,
  ThreeLayer,
  GridCorrection,
  utils,
};
