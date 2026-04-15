import dat from "dat.gui";
import ThreeLayer from "../../components/layers/three";

import BeidouLayer from "../../components/layers/beidou";

export function demo1(smap: any) {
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
  let showEvtol = gui.add(guiControls, "showEvtol");
  let play = gui.add(guiControls, "play");
  let control = gui.add(guiControls, "control");
  let range = gui.add(guiControls, "range");
  let glowLineFlag = gui.add(guiControls, "glowLine");
  let circleWaveFlag = gui.add(guiControls, "circleWave");
  let changeColor = gui.add(guiControls, "changeColor");
  let show = gui.add(guiControls, "show");
  let showCell = gui.add(guiControls, "showCell");
  let scale = gui.add(guiControls, "scale", 1, 10000, 100);

  // const { geojson, gridCells } = BeidouLayer.generateGeoJSON([117.29281708686125, 31.86284011526], 2, 4)
  const { geojson, gridCells } = BeidouLayer.generateGeoJSON(
    [117.29, 31.46],
    4,
    4
  );

  debugger
//   debugger; 
  // console.log(gridCells);

  // console.time('相交计算')
  // const intersectedCells = BeidouLayer.detectIntersectedCells(lineGeoJSON.geometry.coordinates, gridCells, {
  //   gridLevel: 4
  // })
  // console.log(intersectedCells);
  // console.timeEnd('相交计算')

  const aa = BeidouLayer.calCelByRange([
    {
      minLon: 116.4899955619,
      minLat: 30.477069428,
      minAlt: 0,
      maxLon: 116.578572832,
      maxLat: 30.53903793,
      maxAlt: 1000,
      levels: [1000, 2000, 3000, 4000],
    },
  ]);

  console.log(aa);

  const layer = new BeidouLayer(geojson, {
    color: [0, 255, 0],
  });
  layer.addTo();

}
