/*
 * @FilePath: flag.ts
 * @Author: wanglx
 * @Date: 2023-07-24 00:08:21
 * @LastEditors: wanglx
 * @LastEditTime: 2023-09-25 09:21:30
 * @Description:
 */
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
// // import * as THREE from "three";
// import mapboxgl from "mapbox-gl";
// import { IDataType } from "../../interface";
// // import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
// class GridLayer extends BaseLayer {
//   constructor() {
//     super("grid");
//     this.init();
//   }

//   protected stats: any;

//   init() {
//     if (process.env.NODE_ENV === "development") this.stats = initStats();
//     return this;
//   }

//   addTo(mapId?: string) {
//     this.bindMap(mapId);
//     this.addLayer();
//     return this;
//   }

//   addLayer() {
//     initStats();
//     let scene: THREE.Scene;
//     let camera: THREE.Camera;
//     let renderer: THREE.WebGLRenderer;
//     const position = mapboxgl.MercatorCoordinate.fromLngLat([120.6827139, 31.2970519], 0);
//     const rotationX = new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(1, 0, 0), Math.PI / 2);
//     const modelMatrix = new THREE.Matrix4()
//       .makeTranslation(position.x, position.y, position.z!)
//       .scale(new THREE.Vector3(5.41843220338983e-6, 5.41843220338983e-6, 5.41843220338983e-6))
//       .multiply(rotationX);
//     this.map.addLayer({
//       id: "custom_layer",
//       type: "custom",
//       renderingMode: "3d",
//       onAdd: (map: mapboxgl.Map, gl: WebGL2RenderingContext) => {
//         camera = new THREE.Camera();
//         scene = new THREE.Scene();

//         renderer = new THREE.WebGLRenderer({
//           canvas: map.getCanvas(),
//           context: gl,
//         });

//         let flagGroup = new THREE.Group();
//         let textureLoader = new THREE.TextureLoader();
//         let capitalNames = Object.keys(capitalLonlat);
//         let x = 0,
//           y = 0;
//         let flag = textureLoader.load("public/images/flag.jpg");
//         for (let name of capitalNames) {
//           let spriteMaterial = new THREE.SpriteMaterial({
//             map: flag
//           });
//           if (!spriteMaterial.map) return;
//           spriteMaterial.map.offset.set(x++ / 16, y / 14);
//           spriteMaterial.map.repeat = new THREE.Vector2(1 / 16, 1 / 14);

//           let sprite = new THREE.Sprite(spriteMaterial);
//           sprite.name = "flag";

//           let tem = mapboxgl.MercatorCoordinate.fromLngLat(capitalLonlat[name], 0);

//           sprite.position.set(tem.x, tem.y, tem.z!);
//           sprite.scale.set(0.05, 0.05, 0)
//           flagGroup.add(sprite);

//           if (x >= 15) {
//             x = 0;
//             y++;
//           }
//         }
//         scene.add(flagGroup);
//         renderer.autoClear = false;
//       },
//       render: (gl: WebGL2RenderingContext, matrix: Array<number>) => {
//         this.stats.update();
//         camera.projectionMatrix = new THREE.Matrix4().fromArray(matrix);
//         renderer.state.reset();
//         renderer.render(scene, camera);
//       },
//     });
//   }
// }

// export default GridLayer;
