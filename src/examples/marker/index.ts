/*
 * @Autor: lq
 * @Date: 2022-04-02 16:58:13
 * @LastEditTime: 2025-12-05 15:07:42
 * @Description:
 */
import YMapbox from "../../components";
import fly from "flyio";
import MarkerLayer from "../../components/layers/marker/index";
import { formatData } from "../../components/provider/grid";
import { formatMarker } from "../../components/utils/marker";
import mapboxgl from "mapbox-gl";
import { getGeojsonData, randomNum } from "../../components/utils";
const positionImage = require("./point-position.png").default;
const acPosImage = require("./s.png").default;
let demo = 1;
let lastMarkerList: any[] = [];
if (demo === 1) {
  new YMapbox({
    mapType: ["TianDiTu.Normal.Map"],
    center: [109.03008563484872, 34.3149760837457],
    zoom: 5,
    load: (map) => {
      const data = [
        {
          id: 1,
          city: "杭州",
          river: "钱塘江",
          section: "七堡",
          dv: 0,
          dataYear: 2016,
          dataType: "no3",
          lon: 120.20993,
          lat: 30.22496,
          ws: 10,
          wd: 0,
          active: true,
        },
        {
          id: 6,
          city: "宁波",
          river: "甬江",
          section: "游山",
          dv: 3.1,
          dataYear: 2016,
          dataType: "no3",
          lon: 121.76421,
          lat: 29.97942,
          ac: "1",
          ws: 10,
          wd: 90,
        },
        {
          id: 11,
          city: "宁波",
          river: "四灶浦",
          section: "四灶浦闸",
          dv: 2.34,
          dataYear: 2016,
          dataType: "no3",
          lon: 121.41076,
          lat: 30.32473,
          ws: 10,
          wd: 180,
        },
        {
          id: 16,
          city: "宁波",
          river: "白溪",
          section: "水车",
          dv: 1.5,
          dataYear: 2016,
          dataType: "no3",
          lon: 121.69664,
          lat: 29.56185,
        },
        {
          id: 21,
          city: "宁波",
          river: "大嵩江",
          section: "大嵩",
          dv: 2.43,
          dataYear: 2016,
          dataType: "no3",
          lon: 121.84941,
          lat: 29.69065,
        },
        {
          id: 26,
          city: "宁波",
          river: "大塘港",
          section: "浮礁渡",
          dv: 3.5,
          dataYear: 2016,
          dataType: "no3",
          lon: 121.79546,
          lat: 29.23773,
        },
        {
          id: 31,
          city: "嘉兴",
          river: "长山河",
          section: "长山闸一号桥",
          dv: 3.36,
          dataYear: 2016,
          dataType: "no3",
          lon: 120.909004,
          lat: 30.37096,
        },
        {
          id: 36,
          city: "嘉兴",
          river: "上塘河",
          section: "上塘河排涝闸",
          dv: 4.11,
          dataYear: 2016,
          dataType: "no3",
          lon: 120.53901,
          lat: 30.40182,
        },
        {
          id: 41,
          city: "嘉兴",
          river: "盐官下河",
          section: "盐官排涝枢纽",
          dv: 4.15,
          dataYear: 2016,
          dataType: "no3",
          lon: 120.51346,
          lat: 30.40361,
        },
        {
          id: 46,
          city: "嘉兴",
          river: "海盐塘",
          section: "南台头闸一号桥",
          dv: 3.45,
          dataYear: 2016,
          dataType: "no3",
          lon: 120.95581,
          lat: 30.50934,
        },
        {
          id: 51,
          city: "绍兴",
          river: "曹娥江",
          section: "曹娥江大闸闸前",
          dv: 3.3,
          dataYear: 2016,
          dataType: "no3",
          lon: 120.75551,
          lat: 30.23489,
        },
        {
          id: 56,
          city: "舟山",
          river: "临城河",
          section: "临城",
          dv: 2.77,
          dataYear: 2016,
          dataType: "no3",
          lon: 122.20424,
          lat: 29.98435,
        },
      ];


      let layer = new MarkerLayer(
        data,
        [
          {
            type: "text",
            field: "dv",
            invalidVal: [1],
            formatter: (data) => {
              return 111
            }
          },
          {
            type: "text",
            field: "section",
            color: '#000'
          },
          {
            type: 'windPlume',
            field: 'ws'
          }
        ],
        {
          // legend: [
          //   {
          //     color: [255, 0, 255, 1],
          //     value: 1
          //   },
          //   {
          //     color: [255, 255, 0, 1],
          //     value: 3
          //   },
          // ],
          clickCallback: (info) => {
            console.log(info);
            layer.updateMarkerActive([info], lastMarkerList);
            lastMarkerList = [info];
            new mapboxgl.Popup()
              .setLngLat([info.props.lon, info.props.lat])
              .setHTML("<p>popuphaha</p>")
              .addTo(map);
          },
          enterCallback: (info) => {
            // console.log("enter");
          },
          leaveCallback: (info) => {
            // console.log("leave");
          },
          moveCallback: (info) => {
            // console.log("leave");
          },
          isCluster: true,
          className: "customClass",
          clusterOptions: {
            clusterRadius: 30,
            // clusterMaxZoom: 4,
          },
        }
      ).addTo();

      setTimeout(() => {
        // layer.remove()
        // debugger
        // layer.refresh(data.slice(0, 4));
      }, 5000);
    },
  });
} else if (demo === 2) {
  new YMapbox({
    style: "mapbox://styles/mapbox/light-v9",
    // center: [108.56229466362845, 33.418361237318905],
    mapType: ["Geoq.Normal.PurplishBlue"],
    center: [104.04657367393878, 31.14737018698247],
    zoom: 6,
    // pitch: 40,
    load: () => {
      fly.get("public/data/grid.txt").then((res) => {
        let formatRes = formatData(res.data);
        const markerData = formatMarker(formatRes);
        let markerLayer = new MarkerLayer(
          markerData,
          [
            {
              type: "text",
              field: "name",
              iconSize: [10, 24],
              iconAnchor: [0, 0],
              color: "#ffffff",
            },
          ],
          {
            isCluster: true,
            clusterOptions: {
              clusterRadius: 30,
            },
          }
        ).addTo();
      });
    },
  });
} else if (demo === 3) {
  let ymap = new YMapbox({
    mapType: ["TianDiTu.Normal.Map"],
    center: [109.0257627856908, 34.31163701003828],
    zoom: 6,
    isShowClickResult: true,
    load: () => {
      fly.get("public/data/wind.json").then((res) => {
        console.log(`res`, res);
        const data = res.data;
        console.log(data);
        data.forEach((item: { wdd: number }) => (item.wdd = randomNum(0, 360)));
        // ymap.loadDem()
        new MarkerLayer(
          // data,
          [
            {
              lon: 106.42421272661016,
              lat: 26.925306568645226,
              name: "haha",
            },
          ],
          // [{
          //   id: 10000,
          //   lon: 106.42429272661016,
          //   lat: 26.925306568645226,
          //   name: 'haha',
          //   // type: 0
          // },{
          //   id: 10001,
          //   lon: 106.52429272661016,
          //   lat: 26.925306568645226,
          //   name: 'xixi',
          //   // type: 1
          // }],
          [
            // {
            //   type: 'image',
            //   field: 'name',
            //   value: 'xixi',
            //   url: positionImage,
            //   iconSize: [180, 24],
            //   // pointColor: '#f00'
            // },
            {
              type: "windPlume",
              field: "wind_speed",
              wd: "wdd",
              pointColor: "#f00",
              // value: 'xixi',
              // iconSize: [120, 24],
              // iconAnchor: [20, -10],
              // color: '#f00'
            },
            {
              type: "text",
              field: "temp",
              pointColor: "#f00",
              // value: 'xixi',
              // iconSize: [120, 24],
              // iconAnchor: [20, -10],
              // color: '#f00'
            },
            {
              type: "text",
              field: "text",
              pointColor: "#ff0",
              // value: 'haha',
              // iconSize: [120, 24],
              // iconAnchor: [20, -10],
              // color: '#f00'
            },
          ]
        ).addTo();

        // setTimeout(() => {
        //   // layer.removeLayer()
        //   layer.refresh(data.slice(0, 10))
        // }, 5000)
      });
    },
  });
}
//geojson symbol
else if (demo === 4) {
  let ymap = new YMapbox({
    mapType: ["TianDiTu.Normal.Map"],
    center: [109.0257627856908, 34.31163701003828],
    zoom: 5,
    isShowClickResult: true,
    load: () => {
      fly.get("public/data/marker/index.json").then(async (res) => {
        console.log(res);
        const data = res.data.data;
        const imgBitmap = await ymap.loadImageArr([
          "public/images/car.png",
          "public/images/ship.png",
        ]);
        ymap.map.addImage("car", imgBitmap[0]);
        ymap.map.addImage("ship", imgBitmap[1]);

        const geojson = getGeojsonData(data) as any;
        console.log(geojson);
        ymap.map.addSource("custom-icons-source", {
          type: "geojson",
          data: geojson,
        });

        ymap.map.addLayer({
          id: "custom-icons-layer",
          type: "symbol",
          source: "custom-icons-source",
          minzoom: 0,
          layout: {
            "icon-image": ["match", ["get", "type"], 1, "car", "ship"],
            "icon-size": {
              stops: [
                [5, 0.5],
                [10, 0.5],
              ],
            },
            "text-field": ["get", "name"],
            "text-size": [
              "interpolate",
              ["exponential", 2],
              ["zoom"],
              5,
              10,
              10,
              10,
            ],
            "text-offset": [0, 2],
            // 'text-anchor': 'bottom',
            "icon-allow-overlap": false,
            "text-allow-overlap": false,
          },
        });
      });
    },
  });
}
//geojson 聚合
else if (demo === 5) {
  let ymap = new YMapbox({
    mapType: ["TianDiTu.Normal.Map"],
    center: [109.0257627856908, 34.31163701003828],
    zoom: 5,
    isShowClickResult: true,
    load: (map) => {
      fly.get("public/data/marker/index.json").then(async (res) => {
        console.log(res);
        const data = res.data.data;
        const imgBitmap = await ymap.loadImageArr([
          "public/images/car.png",
          "public/images/ship.png",
        ]);
        ymap.map.addImage("car", imgBitmap[0]);
        ymap.map.addImage("ship", imgBitmap[1]);

        const geojsonData = getGeojsonData(data);

        map.addSource("f-cluster-source", {
          type: "geojson",
          data: geojsonData as any,
          cluster: true,
          clusterMaxZoom: 14,
          clusterRadius: 50,
        });

        map.addLayer({
          id: "y-clusters",
          type: "circle",
          source: "f-cluster-source",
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
              10,
              100,
              15,
              750,
              20,
            ],
          },
        });

        map.addLayer({
          id: "y-cluster-count",
          type: "symbol",
          source: "f-cluster-source",
          filter: ["has", "point_count"],
          layout: {
            "text-field": ["get", "point_count_abbreviated"],
            "text-size": 12,
          },
        });

        const oldMarkers: any[] = [];
        const cachePoint: any = {};
        map.on("data", () => {
          oldMarkers.forEach((item) => {
            item.remove();
          });
          const features = map.querySourceFeatures("f-cluster-source");
          features.forEach((item: { properties: any; geometry: any }) => {
            const { properties, geometry } = item;
            if (properties) {
              if (!properties.cluster) {
                let img = null;
                if (cachePoint[properties.id]) {
                  img = cachePoint[properties.id];
                } else {
                  img = document.createElement("img");
                  img.width = 20;
                  img.height = 20;
                  img.src =
                    properties.type === 0
                      ? "public/images/car.png"
                      : "public/images/ship.png";
                  cachePoint[properties.id] = img;
                }
                const marker = new mapboxgl.Marker({
                  element: img,
                }).setLngLat(geometry.coordinates);
                marker.addTo(map);
                oldMarkers.push(marker);
              }
            }
          });
        });
      });
    },
  });
}
