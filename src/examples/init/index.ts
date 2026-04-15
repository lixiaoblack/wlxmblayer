/*
 * @Autor: lq
 * @Date: 2022-02-08 17:46:06
 * @LastEditTime: 2025-11-12 19:20:28
 * @Description:
 */

import { Marker } from "mapbox-gl";
import sMapbox from "../../components/index";
// import { BaseLayer, GridDataLayer } from "../../main";
import { randomNum } from "../../components/utils";
import { Feature } from "geojson";
import dat from "dat.gui";
// import "dat.gui/src/dat/";
import fly from "flyio";
// import {
//   addGeovisVectorTilesNoteLayer,
//   addGeovisWhiteModelLayer,
//   initGeovisEarth,
//   addGeovis3dTilesLayer
// } from "@gvol-org/geovis-mapbox-sdk";

// import { geovisWorker } from "@gvol-org/geovis-mapbox-sdk/geovis-worker-v3.js";
// import mapboxgl from "mapbox-gl";
// import { Matrix4 } from "@math.gl/core";
import ThreeLayer from "../../components/layers/three";

let demo = 3; // 1: 聚合 2: 空中线 3: 高保真建筑 4: 新增地图 5: 集团全国白膜 6: wmts 7: pbf 白膜 8: 超图 9: 集团地球的矢量瓦片

let gui = new dat.GUI();

// initGeovisEarth(
//   mapboxgl,
//   geovisWorker,
//   "pk.eyJ1IjoibDA0MDYwMyIsImEiOiJja3pkeHFuZGcwYnVhMnFucjBieDU0d282In0.pxXFUyyALaSiPNzm3QjEgw"
// );

(async () => {
  const response = await fetch(
    "https://lac.geovisearth.com/gridmapengine/api/v1/basemapsetting/getDatacloudSign"
  );
  const geovisTokenInfo = await response.json();

  const smap = new sMapbox({
    mapType: ["GeovisImage", "GeovisImageNote"],
    isShowClickResult: true,
    center: [114.11167014888264, 22.530118854207416],
    zoom: 10,
    // geovisTokenInfo,
    // projection: {
    //   name: "globe",
    // },
    // singleStyle: getGeovisInitStyle(),
    //   mapSource: {
    //     "myMap": "https://tiles2.geovisearth.com/base/v1/img/{z}/{x}/{y}?format=webp&token=484ff6ef3f36b52a74ff6bb825885f8edff5bcb6295f1cb639be379d92b219e8",
    // "GeovisImageNote":"https://tiles2.geovisearth.com/base/v1/cia/{z}/{x}/{y}?format=png&tmsIds=w&token=484ff6ef3f36b52a74ff6bb825885f8edff5bcb6295f1cb639be379d92b219e8",
    //   },
    // useGeovisMap: true,
    // projection: 'globe',
    // antialias: true,
    // singleStyle: 'mapbox://styles/mapbox/light-v11',
    // accessToken: 'pk.eyJ1IjoibDA0MDYwMyIsImEiOiJja3pkeG12Ym4zMjdvMm9yMTJ4Ymg3bHNoIn0.RcHbpc99fCm03jQsP-HcAA',
    load: async (map) => {
      //聚合
      if (demo === 1) {
        map.addSource("earthquakes", {
          type: "geojson",
          data: "https://docs.mapbox.com/mapbox-gl-js/assets/earthquakes.geojson",
          cluster: false,
          clusterMaxZoom: 14,
          clusterRadius: 50,
        });

        map.addLayer({
          id: "clusters",
          type: "circle",
          source: "earthquakes",
          filter: ["has", "point_count"],
          paint: {
            "circle-color": [
              "step",
              ["get", "point_count"],
              "#51bbd6",
              100,
              "#f1f075",
              750,
              "#f28cb1",
            ],
            "circle-radius": [
              "step",
              ["get", "point_count"],
              20,
              100,
              30,
              750,
              40,
            ],
          },
        });

        map.addLayer({
          id: "cluster-count",
          type: "symbol",
          source: "earthquakes",
          filter: ["has", "point_count"],
          layout: {
            "text-field": ["get", "point_count_abbreviated"],
            "text-size": 12,
          },
        });

        const oldMarkers: Marker[] = [];
        map.on("data", (e: any) => {
          //清除上次绘制的marker
          oldMarkers.forEach((item) => {
            item.remove();
          });
          const features = map.querySourceFeatures("earthquakes");
          features.forEach((item: { properties: any; geometry: any }) => {
            const { properties, geometry } = item;
            if (properties) {
              if (!properties.cluster) {
                //绘制九宫格
                const el = document.createElement("div");
                el.innerHTML = '<p style="color: #fff">haha</p>';
                const marker = new Marker(el).setLngLat(geometry.coordinates);
                marker.addTo(map);
                oldMarkers.push(marker);
              }
            }
          });
        });
      }
      //空中线
      else if (demo === 2) {
        let radarFolder = gui.addFolder("轨迹");
        radarFolder.open();
        // 雷达
        let guiControls = {
          播放: false,
          跟随: false,
          回到原点: false,
          删除图层: false,
        };
        let play = radarFolder.add(guiControls, "播放", false);
        let follow = radarFolder.add(guiControls, "跟随", true);
        let stop = radarFolder.add(guiControls, "回到原点", false);
        let remove = radarFolder.add(guiControls, "删除图层", false);

        map.addSource("geojson", {
          type: "geojson",
          lineMetrics: true,
          data: {
            type: "Feature",
            properties: {
              // add an array of elevation values.
              // the number of values doesn't need to match the number of coordinates.
              elevation: [
                4600, 4600, 4600, 4599, 4598, 4596, 4593, 4590, 4584, 4578,
                4569, 4559, 4547, 4533, 4516, 4497, 4475, 4450, 4422, 4390,
                4355, 4316, 4275, 4227, 4177, 4124, 4068, 4009, 3946, 3880,
                3776, 3693, 3599, 3502, 3398, 3290, 3171, 3052, 2922, 2786,
                2642, 2490, 2332, 2170, 1994, 1810, 1612, 1432, 1216, 1000,
              ],
            },
            geometry: {
              coordinates: [
                [6.862885, 45.833563],
                [6.863605, 45.846851],
                [6.859783, 45.862445],
                [6.848727, 45.876361],
                [6.827155, 45.892361],
                [6.802194, 45.905032],
                [6.780023, 45.909602],
                [6.753605, 45.906074],
                [6.728807, 45.89912],
                [6.700449, 45.883872],
                [6.683772, 45.863866],
                [6.684058, 45.841619],
                [6.691115, 45.825417],
                [6.704446, 45.813349],
                [6.720959, 45.807886],
                [6.748477, 45.809517],
                [6.775554, 45.817254],
                [6.791236, 45.828871],
                [6.801289, 45.838797],
                [6.806307, 45.849788],
                [6.803161, 45.866159],
                [6.794599, 45.880461],
                [6.769846, 45.890231],
                [6.744712, 45.889576],
                [6.722788, 45.881677],
                [6.708097, 45.868556],
                [6.699435, 45.851973],
                [6.707324, 45.83298],
                [6.723743, 45.822384],
                [6.739347, 45.818626],
                [6.756019, 45.822069],
                [6.773963, 45.832436],
                [6.78592, 45.848229],
                [6.786155, 45.860521],
                [6.77443, 45.870586],
                [6.749012, 45.87567],
                [6.731251, 45.868501],
                [6.716033, 45.853689],
                [6.714748, 45.84697],
                [6.714635, 45.838934],
                [6.71785, 45.832829],
                [6.72401, 45.828151],
                [6.730551, 45.827333],
                [6.733951, 45.8299],
                [6.735957, 45.834154],
                [6.735286, 45.839871],
                [6.734471, 45.843933],
                [6.730893, 45.847233],
                [6.72855, 45.847899],
                [6.72659, 45.847822],
                [6.724876, 45.846455],
                [6.725096, 45.8439],
                [6.726635, 45.841201],
                [6.728074, 45.837041],
                [6.727822, 45.834292],
              ],
              type: "LineString",
            },
          },
        });

        // add the elevated line layer
        map.addLayer({
          id: "elevated-line",
          type: "line",
          source: "geojson",
          layout: {
            "line-z-offset": [
              "at",
              [
                "*",
                ["line-progress"],
                ["-", ["length", ["get", "elevation"]], 1],
              ],
              ["get", "elevation"],
            ],
            "line-elevation-reference": "sea",
          },
          paint: {
            "line-emissive-strength": 1.0,
            "line-width": 8,
            "line-color": "royalblue",
          },
        });

        let height = 10000;

        const hLayer = map.addLayer({
          id: "elevated-symbol",
          type: "symbol",
          source: "geojson",
          layout: {
            "text-field": "haha",
          },
          paint: {
            "symbol-z-offset": height,
            // "line-elevation-reference": "sea",
          },
          // paint: {
          //   "line-emissive-strength": 1.0,
          //   "line-width": 8,
          //   "line-color": "royalblue",
          // },
        });

        let interval: any = 0;
        play.onChange((val) => {
          if (val) {
            interval = setInterval(() => {
              map.setPaintProperty(
                "elevated-symbol",
                "symbol-z-offset",
                (height -= 100)
              );
            }, 500);
          } else {
            clearInterval(interval);
          }
        });
      }
      //高保真建筑 3dtiles
      else if (demo === 3) {
        let url =
          "https://zouyaoji.top/vue-cesium/SampleData/Cesium3DTiles/Tilesets/dayanta/tileset.json";
          
        let url2 = "http://10.1.108.214:8888/tiles/luogang/tiles/tileset.json";
        
        let guiControls = {
          骆岗生态公园: false,
        };
        let show = gui.add(guiControls, "骆岗生态公园", false);
        show.onChange((val) => {
          if (val) {
            smap.load3DTiles("park", url2, (tileset) => {
              // tileset.setProps({ maximumScreenSpaceError: 1 });
              // const { cartographicCenter, zoom } = tileset;

              // let boundingBox = tileset.root?.boundingBox;

              // if (cartographicCenter && map) {
              //   map.jumpTo({
              //     center: [cartographicCenter[0], cartographicCenter[1]],
              //     zoom: zoom,
              //   });
              //   if (boundingBox) {
              //     const minZ = boundingBox[0][2];
              //     tileset.modelMatrix = new Matrix4().makeTranslation(
              //       0,
              //       0,
              //       minZ
              //     );
              //   }
              // }
            });
          } else {
            smap.remove3DTiles("park");
          }
        });

        const threeLayer = new ThreeLayer().addTo();
            let path = [
              [117.25482719793689, 31.7753530798496, 0],
              [117.25482719793689, 31.7753530798496, 10],
              [117.31038488971967, 31.785676673689935, 10],
              [117.31038488971967, 31.785676673689935, 0]
            ];
            // threeLayer.addLine(path)

            let horizontalLine = threeLayer.tb.line({
              geometry: path,
              color: "#f00",
              width: 2
            })

             threeLayer.tb.add(horizontalLine)

        
        // addGeovis3dTilesLayer({ id: 'park', url: '/3Dtiles/骆岗生态公园倾斜摄影202505/3dtilse1.1_ktx/tileset.json', map });
        // addGeovis3dTilesLayer({ id: 'park', url: '/3Dtiles/骆岗生态公园倾斜摄影202505/3dtilse1.1_ktx/tileset.json', map });
        // addGeovis3dTilesLayer({ id: 'park', url: 'http://10.1.108.214:8888/tiles/luogang/tiles/tileset.json', map });
      }
      // 新增地图
      else if (demo === 4) {
        map.addLayer({
          id: "custom-windy",
          type: "raster",
          source: {
            id: "custom-windy",
            type: "raster",
            // tiles: [`https://kgdl-admin.geovisearth.com/tiles/GeoQ_purplishBlue/` + '{z}/{y}/{x}.png', `http://10.1.108.214:8888/cloudpicture/202408062110/` + '{z}/{y}/{x}.png'],
            // tiles: [`http://10.1.108.214:8888/gis/tiles/tdt_ver_1008/` + '{z}/{y}/{x}.png'],
            // tiles: ['http://10.1.108.214:8888/gis/tiles/tiandituVec1003?T=vec_w&X={x}&Y={y}&L={z}'],
            // tiles: [`https://api.mapbox.com/v4/l040603.2jdwywt7/{z}/{x}/{y}.mvt?access_token=pk.eyJ1IjoibDA0MDYwMyIsImEiOiJja3pkeHFuZGcwYnVhMnFucjBieDU0d282In0.pxXFUyyALaSiPNzm3QjEgw`],
            tiles: [
              `http://10.1.108.214:8888/tiles/GeoQ_purplishBlue{z}/{x}/{y}.png`,
            ],
            // tileSize: 512
          },
        });
      }
      //集团全国白膜
      else if (demo === 5) {
        // addGeovisWhiteModelLayer({
        //   token:
        //     "484ff6ef3f36b52a74ff6bb825885f8edff5bcb6295f1cb639be379d92b219e8",
        //   map,
        //   type:'3dtiles_ter'
        // });
        // map.addLayer({
        //   id: "tdt259",
        //   type: "fill-extrusion",
        //   source: "zkxt-vector-tile",
        //   "source-layer": "A",
        //   minzoom: 16,
        //   maxzoom: 19,
        //   layout: {
        //     visibility: "visible",
        //   },
        //   paint: {
        //     "fill-extrusion-color": "rgba(255, 0, 0, 1)",
        //     "fill-extrusion-height": ["to-number", ["get", "a"]],
        //     "fill-extrusion-base": 0,
        //     "fill-extrusion-opacity": 0.1,
        //   },
        // });
        // map.addLayer({
        //   id: "tdt260",
        //   type: "fill-extrusion",
        //   source: "zkxt-vector-tile",
        //   "source-layer": "A",
        //   minzoom: 16,
        //   maxzoom: 19,
        //   layout: {
        //     visibility: "visible",
        //   },
        //   paint: {
        //     "fill-extrusion-color": "rgba(255, 255, 0, 1)",
        //     "fill-extrusion-height": ["to-number", ["get", "a"]],
        //     "fill-extrusion-base": ["to-number", ["get", "a"]],
        //     "fill-extrusion-opacity": 1,
        //   },
        // });
      }
      //wmts
      else if (demo === 6) {
        map.addSource("geovis-wmts", {
          type: "raster",
          tiles: [
            "https://hfsdkffpt.geovisearth.com/124_8180nginx/smartserver/tilecache/service/wmts?layer=3493A3BEF72D4CE1A6B59508E0917027&service=WMTS&request=GetTile&version=1.0.0&style=&format=image/webp&tilematrixset=EPSG:4490&tilematrix={z}&tilerow={y}&tilecol={x}",
          ],
          tileSize: 256,
        });

        // 添加WMTS图层
        map.addLayer({
          id: "geovis-layer",
          type: "raster",
          source: "geovis-wmts",
          minzoom: 0,
          maxzoom: 22,
          paint: {
            "raster-opacity": 0.9, // 可以调整透明度
          },
        });
      }
      //pbf 白膜
      else if (demo === 7) {
        smap.setFog();
        let guiControls = {
          add: false,
          show: true,
        };
        let add = gui.add(guiControls, "add");
        let show = gui.add(guiControls, "show");

        add.onChange((val) => {
          if (val) {
            smap.addBuilding("m-build", {
              // url: 'http://10.1.108.214:8888/geoserver/gwc/service/tms/1.0.0/lowAltitude%3Ahefei_mask3857@EPSG%3A900913@pbf/{z}/{x}/{y}.pbf',
              url: "http://10.1.108.214:8888/geoserver/gwc/service/tms/1.0.0/lowAltitude%3Ashenzhen_mask@EPSG%3A900913@pbf/{z}/{x}/{y}.pbf",
              sourceLayer: "shenzhen_mask",
              minzoom: 8,
              buildColor: [
                0,
                "rgba(245, 245, 245, 1)",
                50,
                "rgba(247, 184, 90, 1)",
                100,
                "rgba(255, 123, 51, 1)",
              ],
              opacity: 1,
            });
          } else {
            smap.removeBuilding("m-build");
          }
        });

        show.onChange((val) => {
          if (val) {
            smap.showBuilding("m-build");
          } else {
            smap.hiddenBuilding("m-build");
          }
        });

        // map.addSource('geovis-wmts', {
        //   type: 'vector',
        //   scheme: 'tms',
        //   tiles: [
        //     'http://10.1.109.141:28080/geoserver/gwc/service/tms/1.0.0/lowAltitude%3Ahefei_mask3857@EPSG%3A900913@pbf/{z}/{x}/{y}.pbf'
        //   ],
        // });

        // map.addLayer({
        //   'id': 'custom-buildings',
        //   'source': 'geovis-wmts',
        //   'source-layer': 'hefei_mask3857',
        //   'type': 'fill-extrusion',
        //   'minzoom': 10,
        //   'paint': {
        //       'fill-extrusion-color': '#ffffff',
        //       "fill-extrusion-height": [
        //         "interpolate",
        //         ["linear"],
        //         ["zoom"],
        //         10,
        //         0,
        //         10 + 1,
        //         ["*", ["to-number",["get", "Height"]], 1],
        //       ],
        //       "fill-extrusion-base": 0,
        //       'fill-extrusion-opacity': 1
        //   }
        // });
      }
      //超图
      else if (demo === 8) {
        map.addLayer({
          id: "custom-map",
          type: "raster",
          source: {
            id: "custom-map",
            type: "raster",           
            tiles: [`http://10.1.108.214:8888/tiles/hefei/JP_256_DE9CF9E1FIX/{z}/{y}/{x}.jpg`],
          },
        });
      }
      //集团地球的矢量瓦片
      else if (demo === 9) {
        // addGeovisVectorTilesNoteLayer({
        //   token:
        //     "484ff6ef3f36b52a74ff6bb825885f8edff5bcb6295f1cb639be379d92b219e8",
        //   map,
        // });

        // 添加第一个图层 tdt242
        // map.addLayer({
        //   id: "tdt242",
        //   type: "symbol",
        //   paint: {
        //     "text-color": "#f00",
        //     "text-halo-color": "rgba(255, 255, 255, 1)",
        //     "text-halo-width": 1,
        //   },
        //   filter: ["all", ["==", "b", "275004"], ["in", "u", "1"]],
        //   layout: {
        //     "text-font": ["Source Han Sans CN Bold"],
        //     "text-size": 14,
        //     "icon-image": "a_dijishi", // 确保这个图标已添加到地图
        //     "text-field": "{h}",
        //     visibility: "visible",
        //     "text-anchor": "top",
        //     "text-offset": [0, -1.8],
        //     "icon-padding": 2,
        //     "text-justify": "auto",
        //     "symbol-spacing": 250,
        //     "text-max-width": 11,
        //     "text-letter-spacing": 0.1,
        //   },
        //   source: "zkxt-vector-tile",
        //   maxzoom: 11,
        //   minzoom: 6,
        //   "source-layer": "ZG",
        // });

        // // 添加第二个图层 tdt241
        // map.addLayer({
        //   id: "tdt241",
        //   type: "symbol",
        //   paint: {
        //     "text-color": "#ff0",
        //     "text-halo-color": "rgba(255, 255, 255, 1)",
        //     "text-halo-width": 1,
        //   },
        //   filter: ["all", ["==", "b", "275004"], ["in", "u", "2", "3", "4"]],
        //   layout: {
        //     "text-font": ["Source Han Sans CN Bold"],
        //     "text-size": 14,
        //     "text-field": "{h}",
        //     visibility: "visible",
        //     "text-anchor": "top",
        //     "text-offset": [0, -1.8],
        //     "icon-padding": 2,
        //     "text-justify": "auto",
        //     "symbol-spacing": 250,
        //     "text-max-width": 9,
        //     "text-letter-spacing": 0.1,
        //   },
        //   source: "zkxt-vector-tile",
        //   maxzoom: 11,
        //   minzoom: 6,
        //   "source-layer": "ZG",
        // });

        // // 添加第三个图层 tdt243
        // map.addLayer({
        //   id: "tdt243",
        //   type: "symbol",
        //   paint: {
        //     "text-color": "#0f0",
        //     "text-halo-color": "rgba(255,255,255, 1)",
        //     "text-halo-width": 1,
        //   },
        //   filter: [
        //     "all",
        //     ["==", "b", "275004"],
        //     ["in", "u", "1", "2", "3", "4"],
        //   ],
        //   layout: {
        //     "text-font": ["WenQuanYi Micro Hei Mono"],
        //     "text-size": 14,
        //     "text-field": "{h}",
        //     visibility: "visible",
        //   },
        //   source: "zkxt-vector-tile",
        //   maxzoom: 14,
        //   minzoom: 11,
        //   "source-layer": "ZG",
        // });
      }
    },
  });
})();
