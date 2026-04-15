/*
 * @Autor: lq
 * @Date: 2022-02-08 17:46:06
 * @LastEditTime: 2025-02-19 14:04:35
 * @Description:
 * @ts-nocheck
 */

import { ECOption } from "@naivemap/mapbox-gl-echarts-layer";
import YMapbox from "../../components/index";
import EchartsLayer from "../../components/layers/echarts";
import { addWarningInfoMock, airLineMock, colorList, data, geoCoordMap, warningLetter2Category } from "./config";
import fly from "flyio";
import { calculateLegend } from "../../components/utils";
import { temLegend } from "../../components/legend";
import { Draw } from "./draw";
import dat from "dat.gui";
// import "dat.gui/src/dat/";
import mapboxgl from "mapbox-gl";

let demo = 6;

if (demo === 1) {
  const convertData = function (data: string | any[]) {
    var res = [];
    for (var i = 0; i < data.length; i++) {
      var geoCoord = geoCoordMap[data[i].name];
      if (geoCoord) {
        res.push({
          name: data[i].name,
          value: geoCoord.concat(data[i].value),
        });
      }
    }
    return res;
  };
  console.log(convertData(data));

  const option: ECOption = {
    tooltip: {
      trigger: "item",
    },
    series: [
      {
        name: "pm2.5",
        type: "scatter",
        data: convertData(data),
        symbolSize: function (val: number[]) {
          return val[2] / 10;
        },
        encode: {
          value: 2,
        },
        label: {
          formatter: "{b}",
          position: "right",
          show: false,
        },
        emphasis: {
          label: {
            show: true,
          },
        },
      },
      {
        name: "报警",
        type: "effectScatter",
        data: convertData(
          data.sort(function (a, b) {
            return b.value - a.value;
          })
        ),
        symbolSize: function (val: number[]) {
          return val[2] / 4;
        },
        encode: {
          value: 2,
        },
        showEffectOn: "render",
        rippleEffect: {
          brushType: "stroke",
        },
        label: {
          formatter: "{b}",
          position: "right",
          show: true,
        },
        itemStyle: {
          shadowBlur: 10,
          shadowColor: "#333",
          color: "#f00",
        },
        emphasis: {
          scale: true,
        },
        zlevel: 1,
      },
    ],
  };

  new YMapbox({
    mapType: ["windy"],
    center: [120.6827139, 31.2970519],
    zoom: 4,
    pitch: 0,
    load: () => {
      new EchartsLayer(option);
    },
  });
} else if (demo === 2) {
  const option: any = {
    series: [
      // {
      //   type: "scatter",
      //   symbol: function (_value: any, params: { data: { level: any } }) {
      //     const level = params.data.level;
      //     return `image://public/images/echarts/${warningLetter2Category[level]}.png`;
      //   },
      //   showEffectOn: "render",
      //   data: airLineMock.citys,
      //   symbolSize: [100, 40],
      //   symbolOffset: [-4, -20],
      //   z: 998,
      //   label: {
      //     show: true,
      //     formatter: function (params: { data: any }) {
      //       const data = params.data;
      //       return `{cityName|${data.name}}`;
      //     },
      //     rich: {
      //       cityName: {
      //         fontSize: 14,
      //         color: "#fff",
      //         textBorderColor: "transparent",
      //         padding: [6, 0, 0, 30],
      //         fontWeight: 600,
      //       },
      //     },
      //   },
      // },
      // {
      //   type: "scatter",
      //   coordinateSystem: "arcgis",
      //   symbol: function (_value: any, params: any) {
      //     return `image://public/images/map/s.png`;
      //   },
      //   showEffectOn: "render",
      //   data: [{ name: "陕西省", level: "蓝色", value: [108.78, 34.09] }],
      //   symbolSize: [40, 52],
      //   symbolOffset: [0, -30],
      //   z: 999,
      // },
      {
        type: "lines",
        coordinateSystem: "arcgis",
        effect: {
          show: true,
          constantSpeed: 20,
          symbol: "arrow",
          symbolSize: 10,
        },
        lineStyle: {
          color: (params: { data: { level: string | number } }) => {
            return colorList[params.data.level];
          },
          width: 2,
          opacity: 0.8,
          curveness: 0.1,
        },
        data: airLineMock.moveLines,
      },
    ],
  };
  new YMapbox({
    mapType: ["windy"],
    center: [120.6827139, 31.2970519],
    style: "mapbox://styles/mapbox/light-v9",
    zoom: 4,
    pitch: 0,
    load: () => {
      new EchartsLayer(option);
    },
  });
} else if (demo === 3) {
  const convertData = function (data: string | any[]) {
    var res = [];
    for (var i = 0; i < data.length; i++) {
      var geoCoord = geoCoordMap[data[i].name];
      if (geoCoord) {
        res.push({
          name: data[i].name,
          value: geoCoord.concat(data[i].value),
        });
      }
    }
    return res;
  };
  console.log(convertData(data));

  const option1: ECOption = {
    tooltip: {
      trigger: "item",
    },
    series: [
      {
        name: "pm2.5",
        type: "scatter",
        data: convertData(data),
        symbolSize: function (val: number[]) {
          return val[2] / 10;
        },
        encode: {
          value: 2,
        },
        label: {
          formatter: "{b}",
          position: "right",
          show: false,
        },
        emphasis: {
          label: {
            show: true,
          },
        },
      },
      {
        name: "报警",
        type: "effectScatter",
        data: convertData(
          data.sort(function (a, b) {
            return b.value - a.value;
          })
        ),
        symbolSize: function (val: number[]) {
          return val[2] / 4;
        },
        encode: {
          value: 2,
        },
        showEffectOn: "render",
        rippleEffect: {
          brushType: "stroke",
        },
        label: {
          formatter: "{b}",
          position: "right",
          show: true,
        },
        itemStyle: {
          shadowBlur: 10,
          shadowColor: "#333",
          color: "#f00",
        },
        emphasis: {
          scale: true,
        },
        zlevel: 1,
      },
    ],
  };

  let rich: any = {};
  Object.entries(colorList).forEach((item) => {
    rich[warningLetter2Category[item[0]]] = {
      padding: 2,
      color: item[1],
      textBorderColor: "transparent",
      fontSize: 14,
      fontWeight: 600,
      width: 60,
    };
    rich[warningLetter2Category[item[0]] + "Point"] = {
      width: 4,
      height: 4,
      padding: 2,
      borderRadius: 5,
      backgroundColor: item[1],
    };
  });
  const option: any = {
    animation: true,
    series: [
      {
        name: "地点",
        type: "effectScatter",
        coordinateSystem: "arcgis",
        rippleEffect: {
          scale: 8,
          period: 10,
          number: 2,
          brushType: "fill",
        },
        showEffectOn: "render",
        symbol: "diamond",
        symbolSize: [10, 5],
        data: addWarningInfoMock,
        itemStyle: {
          color: (_params: any) => {
            return "#66e3ff";
          },
        },
      },
      {
        type: "scatter",
        coordinateSystem: "arcgis",
        symbol: function (_value: any, params: { data: { bgUrl: any } }) {
          return `image://${params.data.bgUrl}`;
        },
        label: {
          show: true,
          formatter: function (params: { data: any }) {
            const data = params.data;
            let total = data.info.reduce((total: any, val: any) => total + val);
            return `{cityName|${data.cityName}}  {total|总计：${total}} \n{nPoint|}{n|无级别：${data.info[0]}}\n{bPoint|}{b|蓝色：${data.info[1]}} {yPoint|}{y|黄色：${data.info[2]}}\n{oPoint|}{o|橙色：${data.info[3]}} {rPoint|}{r|红色：${data.info[4]}}`;
          },
          rich: {
            cityName: {
              fontSize: 14,
              color: "#66e3ff",
              textBorderColor: "transparent",
              padding: [6, 0, 0, 0],
              fontWeight: 600,
            },
            total: {
              color: "#66e3ff",
              textBorderColor: "transparent",
              fontSize: 14,
              padding: [6, 0, 0, 0],
              fontWeight: 600,
            },
            ...rich,
          },
        },
        symbolSize: [200, 120],
        symbolOffset: [0, -60],
        data: addWarningInfoMock,
      },
    ],
  };
  new YMapbox({
    mapType: ["windy"],
    center: [120.6827139, 31.2970519],
    zoom: 4,
    pitch: 0,
    load: () => {
      new EchartsLayer(option);
      new EchartsLayer(option1);
    },
  });
} else if (demo === 4) {
  let data = [
    {
      Station_Name: "haha",
      Lon: 120.6827139,
      Lat: 31.2970519,
      TEM: 40,
    },
  ];
  let seriesData: any = [];
  let seriesDataTopWarning: any = [];
  data.forEach((item: { Station_Name: any; Lon: any; Lat: any; TEM: any }) => {
    let color = calculateLegend(item.TEM * 1, temLegend);
    let tem = {
      name: item.Station_Name,
      value: [item.Lon, item.Lat, item.TEM, `rgb(${color[0]},${color[1]},${color[2]})`],
    };
    if (item.TEM > 40) {
      seriesDataTopWarning.push(tem);
    } else {
      seriesData.push(tem);
    }
  });

  const option: ECOption = {
    tooltip: {
      trigger: "item",
    },
    series: [
      {
        name: "数据异常",
        type: "effectScatter",
        data: seriesDataTopWarning,
        symbolSize: function (val: number[]) {
          return 14;
        },
        encode: {
          value: 2,
        },
        showEffectOn: "render",
        rippleEffect: {
          brushType: "stroke",
        },
        label: {
          formatter: "{b}",
          position: "right",
          show: true,
        },
        itemStyle: {
          shadowBlur: 10,
          shadowColor: "#333",
          color: "#f00",
        },
        emphasis: {
          scale: true,
        },
        zlevel: 1,
      },
      {
        name: "温度",
        type: "scatter",
        data: seriesData,
        symbolSize: function () {
          return 10;
        },
        encode: {
          value: 2,
        },
        label: {
          formatter: "{b}",
          position: "right",
          show: false,
        },
        emphasis: {
          label: {
            show: true,
          },
        },
        itemStyle: {
          shadowBlur: 10,
          shadowColor: "#333",
          color: (param: any) => {
            console.log(param);

            return param.value[3];
          },
        },
      },
    ],
  };

  new YMapbox({
    mapType: ["windy"],
    center: [120.6827139, 31.2970519],
    zoom: 4,
    pitch: 0,
    load: () => {
      new EchartsLayer(option);
    },
  });
} else if (demo === 5) {
  let gui = new dat.GUI();
  let guiControls = {
    禁飞区: false,
  };
  let stopArea = gui.add(guiControls, "禁飞区", false);

  const option: ECOption = {
    series: [
      {
        type: "effectScatter",
        coordinateSystem: "geo",
        showEffectOn: "render",
        zlevel: 1,
        symbol:
          "path://M409,271.9c0,40.2-69.6,73.8-155.5,73.8S98,313.1,98,272.9s69.6-72.8,155.5-72.8S409,231.7,409,271.9z M362,274.3c0,28.2-48.8,51.7-109,51.7s-109-22.8-109-51s48.8-51,109-51S362,246.1,362,274.3z M252.1,309.5c-37.9,0-67.6-14.7-67.6-33.5s29.7-33.5,67.6-33.5c17.7,0,34.3,3.2,46.8,8.9c13.4,6.2,20.8,14.8,20.8,24.2C319.7,294.6,290,309.5,252.1,309.5z M252.1,249.5c-32.9,0-60.6,12.1-60.6,26.5s27.8,26.5,60.6,26.5c16.6,0,32.1-3.1,43.8-8.7c10.7-5.1,16.8-11.7,16.8-18.3C312.7,261.4,285,249.5,252.1,249.5z M250.5,223h-2v-8h2V223z M258.5,215h-2v-8h2V215z M250.5,207h-2v-8h2V207z M258.5,199h-2v-8h2V199z M250.5,191h-2v-8h2V191z M258.5,183h-2v-8h2V183z M250.5,175h-2v-8h2V175z M258.5,167h-2v-8h2V167z M250.5,159h-2v-8h2V159z M258.5,151h-2v-8h2V151z M250.5,143h-2v-8h2V143z M258.5,135h-2v-8h2V135z M250.5,127h-2v-8h2V127z M258.5,119h-2v-8h2V119z M250.5,111h-2v-8h2V111z M258.5,103h-2v-8h2V103z M250.5,95h-2v-8h2V95z M258.5,87h-2v-8h2V87z M250.5,79h-2v-8h2V79z M258.5,71h-2v-8h2V71z M250.5,63h-2v-8h2V63z M258.5,55h-2v-8h2V55z M250.5,47h-2v-5h5v2h-3V47z",
        rippleEffect: {
          period: 15,
          scale: 4,
          brushType: "fill",
        },
        label: {
          formatter: "{b}",
          position: "bottom",
          offset: [0, 10],
          color: "#ff0",
          show: true,
        },
        itemStyle: {
          color: "#f00",
          shadowBlur: 10,
          shadowColor: "#333",
        },
        symbolSize: 20,
        data: [
          {
            name: "北京",
            value: [116.405285, 39.904989],
            itemStyle: {
              color: "rgba(255,0,255,1)",
            },
          },
          {
            name: "天津",
            value: [117.190182, 39.12559],
          },
          {
            name: "山西",
            value: [112.549248, 37.857014],
          },
          {
            name: "内蒙古",
            value: [111.670801, 40.818311],
          },
          {
            name: "辽宁",
            value: [123.429096, 41.796767],
          },
        ],
      },
    ],
  };

  new YMapbox({
    mapType: ["windy"],
    center: [120.6827139, 31.2970519],
    zoom: 4,
    pitch: 0,
    load: () => {
      const layer = new EchartsLayer(option);

      setTimeout(() => {
        layer.removeLayer();
      }, 5000);
    },
  });
} else if (demo === 6) {
  let gui = new dat.GUI();
  let guiControls = {
    禁飞区: false,
    机场: false,
    航线: false,
  };
  let stopArea = gui.add(guiControls, "禁飞区", false);
  let airport = gui.add(guiControls, "机场", false);
  let airportLine = gui.add(guiControls, "航线", false);

  const lonlats: any = [
    [102.2696279624983, 31.67180849],
    [112.37704983749757, 31.70920148],
    [109.68077862661119, 27.43451751977], 
  ]

  const lonlatLine: any = [
    [
      [102.2696279624983, 31.67180849],
      [112.37704983749757, 31.70920148],
      [109.68077862661119, 27.43451751977], 
    ],
    [
      [85.48251858749859, 26.92178182],
      [89.12997952499796, 34.10698886556],
      [97.8750967124983, 29.82130239], 
    ]
  ]

  const geojson: GeoJSON.FeatureCollection = {
    type: "FeatureCollection",
    features: lonlats.map((item: any) => {
      return {
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: item,
        },
        properties: {
          radius: 50,
          name: "机场一",
          height: '100m'
        },
      };
    }),
  }

  const geojsonPolygon: GeoJSON.FeatureCollection = {
    type: "FeatureCollection",
    features: lonlatLine.map((item: any) => {
      return {
        type: "Feature",
        geometry: {
          type: "Polygon",
          coordinates: [item],
        },
        properties: {
          radius: 50,
          name: "机场一",
          height: '100m'
        },
      };
    }),
  }

  const geojsonLine: GeoJSON.FeatureCollection = {
    type: "FeatureCollection",
    features: lonlatLine.map((item: any) => {
      return {
        type: "Feature",
        geometry: {
          type: "LineString",
          coordinates: item,
        },
        properties: {
          radius: 50,
          name: "机场一",
          height: '100m',
          color: '#f00'
        },
      };
    }),
  }

  let ymap = new YMapbox({
    mapType: ["windy"],
    center: [120.6827139, 31.2970519],
    zoom: 4,
    pitch: 0,
    isShowClickResult: true,
    load: async (map) => {


      const layer = new Draw()

      let fenceId = ''
      stopArea.onChange(val => {
        if (val) {
          fenceId = layer.addFence(geojsonPolygon)
        } else {
          layer.removeFence(fenceId)
        }
      })


      let ariportId = ''
      const imgBitmap = await ymap.loadImageArr([
        'public/assets/icon/airport.png'
      ])
      airport.onChange(val => {
        if (val) {
          ariportId = layer.addAirport(geojson, {
            icon: imgBitmap[0],
            // showBuffer: false,
            cb: (lonlat: number[], popup: mapboxgl.Popup) => {
              const title = 'title';
              popup.setHTML(`<div>
                <div>${title}</div>
                <div>
                  <p>经度：${lonlat[0]} 纬度：${lonlat[1]}</p>
                  <p>进离场高度：120m</p>
                </div>
              </div>`)
            }
          })
        } else {
          layer.removeAirport(ariportId)
        }
      })


      const arrawImgBitmap = await ymap.loadImageArr([
        'public/assets/icon/arraw.png'
      ])
      let airportLineId = ''
      airportLine.onChange(val => {
        if (val) {
          airportLineId = layer.addAirportLine(geojsonLine, {
            icon: arrawImgBitmap[0]
          })
        } else {
          layer.removeAirportLine(airportLineId)

        }
      })
      

    }
  });
}
