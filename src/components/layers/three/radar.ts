// /*
//  * @Autor: lq
//  * @Date: 2023-03-08 10:29:04
//  * @LastEditTime: 2023-08-11 17:33:01
//  * @Description:
//  */
// /*
//  * @Autor: lq
//  * @Date: 2022-03-14 10:33:19
//  * @LastEditTime: 2022-04-12 14:33:16
//  * @Description:
//  */
// import BaseLayer from "../../baseLayer";
// import { initStats } from "../../utils/render";
// import { capitalLonlat, IOptions } from "./config";
// import { Threebox } from "threebox-plugin";
// import * as THREE from "three";
// import mapboxgl from "mapbox-gl";
// import { IDataType } from "../../interface";
// import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
// class GridLayer extends BaseLayer {
//   constructor() {
//     super("grid");
//     this.init();
//   }

//   protected stats: any

//   init() {
//     return this;
//   }

//   addTo(mapId?: string) {
//     this.bindMap(mapId);
//     this.addLayer();
//     return this;
//   }

//   addLayer() {
//     this.map.addLayer({
//       id: "custom_layer",
//       type: "custom",
//       renderingMode: "3d",
//       onAdd: (map: mapboxgl.Map, mbxContext: WebGL2RenderingContext) => {
//         window.tb = new Threebox(map, mbxContext, { defaultLights: true });

        
        
//         let geometry = new THREE.BoxGeometry(1000000, 1000000, 1000000);
//         let redMaterial = new THREE.MeshPhongMaterial({
//           color: '#f00',
//         });
//         let cube = new THREE.Mesh(geometry, redMaterial);
//         // 单位设置为米
//         cube = window.tb.Object3D({ obj: cube, units: "meters" }).setCoords([120.6827139, 31.2970519, 10]); // 经纬度，高度为米

//         window.tb.add(cube);
//       },
//       render: (gl: WebGL2RenderingContext, matrix: Array<number>) => {
//         window.tb.update();
//       },
//     });
//   }
// }

// export default GridLayer;
