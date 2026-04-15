
import dat from "dat.gui";
import ThreeLayer from "../../components/layers/three";
import { generateGrids, generateSubGrids, getCubeGridRange, intersectLatLngBounds, refinePath } from "../../components/utils";
import * as THREE from "three";
import mapboxgl from "mapbox-gl";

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

  smap.map.jumpTo({
    center: [114.01265714135116, 22.553495650675615],
    zoom: 14.001268887943635,
    pitch: 54.06907476652726,
    bearing: 0,
  });

  const threeLayer = new ThreeLayer().addTo();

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
  
  levelsList
    .reverse()
    // .slice(0, 10)
    .forEach((item, index) => {
      levels.push(Number(item))
    });
  
    
  let cube: any = []
  smap.map.on("click", (e: any) => {
    cube.forEach((item: any) => {
      threeLayer.removeCube(item[0]);
      threeLayer.removeCube(item[1]);
    })
    const lnglat = e.lngLat;
    const grid = getCubeGridRange([lnglat.lng, lnglat.lat, 500], {
      startLat, 
      endLat, 
      latCount,
      latStep,
      startLon,
      endLon, 
      lonCount, 
      lonStep,
      levels
    }, [1, 1, 1]);
    grid.forEach(item => {
      let tem = threeLayer.addCube(item, {
        color: [255, 0, 0, 0.2],
        borderColor: [255, 255, 0, 1],
      })
      cube.push(tem)
    })

    console.log(grid);
    
  })
}
