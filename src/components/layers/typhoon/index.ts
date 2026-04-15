import mapboxgl, { Marker, MercatorCoordinate } from "mapbox-gl";
import BaseLayer from "../../baseLayer";
import {
  ClickFnc,
  forecasLineLegend,
  MapEvent,
  pointLegend,
  TyphoonDetailInfo,
} from "./config";
import { FeatureCollection } from "geojson";
import {
  LayerGroups,
  LayerPriority,
  MapLayer,
  removeMapLayer,
} from "./map-layer";
import * as turf from "@turf/turf";
/*
 * @FilePath: index.ts
 * @Author: wanglx
 * @Date: 2024-07-22 17:53:02
 * @LastEditors: wanglx
 * @LastEditTime: 2025-06-18 19:48:47
 * @Description:
 */

export default class TyphoonLayer extends BaseLayer {
  isPlay: boolean = false;
  constructor(
    public data: any,
    public options?: {
      cb: () => void;
      speed: number;
    }
  ) {
    super("draw_typhoon");
    this.options = Object.assign(
      {
        speed: 100,
      },
      options
    );
  }

  labelMarker: Marker | undefined;
  currentMarker: Marker | undefined;
  markers: Marker[] = [];
  curIndex: number = 0;
  clickIndex: number | undefined;
  time: any;

  // dataList: TyphoonDetailInfo[] = []
  // currentData: TyphoonDetailInfo | undefined

  infoMarker: Marker | undefined = undefined;

  addTo(mapId?: string) {
    this.bindMap(mapId);
    this.data.tfid = this.data.tfid || this.data.tcIdx;
    this.draw();
    return this;
  }

  static addWarningLine(map: mapboxgl.Map) {
    const el = document.createElement("span");
    el.innerHTML = "<span>24</span>小时警戒线";
    el.classList.add("typhoon-warn24");
    const marker24 = new Marker({
      element: el,
      anchor: "left",
      offset: [10, 0],
    })
      .setLngLat([127, 30])
      .addTo(map);

    const el48 = document.createElement("span");
    el48.innerHTML = "<span>48</span>小时警戒线";
    el48.classList.add("typhoon-warn48");
    const marker48 = new Marker({
      element: el48,
      anchor: "left",
      offset: [10, 0],
    })
      .setLngLat([132, 30])
      .addTo(map);

    const line: FeatureCollection = {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: {
            type: "24",
          },
          geometry: {
            type: "LineString",
            coordinates: [
              [127, 34],
              [127, 22],
              [119, 18],
              [119, 11],
              [113, 4.5],
              [105, 0],
            ],
          },
        },
        {
          type: "Feature",
          properties: {
            type: "48",
          },
          geometry: {
            type: "LineString",
            coordinates: [
              [132, 34],
              [132, 15],
              [120, 0],
              [105, 0],
            ],
          },
        },
      ],
    };
    map.addSource("warn-line-source", {
      type: "geojson",
      data: line,
    });
    map.addLayer({
      id: "warn-line-layer",
      type: "line",
      source: "warn-line-source",
      paint: {
        "line-color": [
          "case",
          ["==", ["get", "type"], "24"],
          "#FF5B38",
          ["==", ["get", "type"], "48"],
          "#ffd800",
          "#ffd800",
        ],
        "line-dasharray": [3, 3],
        "line-width": 3,
      },
    });

    return [marker24, marker48];
  }

  static removeWarningLine(map: mapboxgl.Map, markers: Marker[]) {
    if (!map.getLayer("warn-line-layer")) return;
    map.removeLayer("warn-line-layer");
    map.removeSource("warn-line-source");
    markers.forEach((i) => i.remove());
  }

  draw() {
    this.addLabel();
    this.addTyphoonCircle();

    this.addForecastLine();
    this.addTyphoonPath();
    this.addForecastPoint();
    this.addTyphoonPoints();
    this.play();
  }
  getColor(strong: string) {
    switch (strong) {
      case "热带低压":
      default:
        return "rgba(0, 251, 73, 1)";
      case "热带风暴":
        return "rgba(19, 114, 249, 1)";
      case "强热带风暴":
        return "rgba(242, 245, 27, 1)";
      case "台风":
        return "rgba(239, 178, 65, 1)";
      case "强台风":
        return "rgba(244, 137, 240, 1)";
      case "超强台风":
        return "rgba(241, 42, 54, 1)";
    }
  }
  addCurrentTyphoonIcon(index: number) {
    const r = this.data.points[index];
    if (this.currentMarker) {
      this.currentMarker.setLngLat([r.lng || r.lon, r.lat]);
      this.currentMarker.getElement().style.fill = this.getColor(
        r.strong || r.gradeName
      );
    } else {
      const ele = document.createElement(`div`);
      ele.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24"  xmlns="http://www.w3.org/2000/svg">
      <circle cx="12.0002" cy="12.0002" r="5.20182" fill="rgba(0,0,0,0.4)"/>
      <path d="M12.1414 15.9442C13.0003 15.9894 13.854 15.7851 14.5995 15.3561C15.3449 14.9271 15.9504 14.2916 16.3429 13.5262C16.6985 12.7771 16.8022 11.933 16.6383 11.12C16.4745 10.3071 16.052 9.56902 15.434 9.01609C14.8103 8.42938 14.0351 8.02859 13.1957 7.85891C12.3564 7.68923 11.4864 7.7574 10.6837 8.05575C9.88794 8.32635 9.19457 8.8351 8.69762 9.51303C8.20068 10.191 7.92419 11.0053 7.90563 11.8456C7.89952 12.3797 8.00288 12.9093 8.20934 13.4019C8.4158 13.8944 8.72098 14.3394 9.10605 14.7095C9.92725 15.4871 11.0106 15.9278 12.1414 15.9442V15.9442ZM7.6484 20.2657C6.75166 19.7994 5.91639 19.2233 5.16181 18.5509C3.58813 17.3707 2.45349 15.6989 1.93782 13.8006C1.69176 12.9363 1.57049 12.0412 1.5777 11.1425C1.5777 5.43197 6.89385 0.853222 13.4447 0.853222C15.543 0.800328 17.6192 1.2923 19.4706 2.28114C21.322 3.26997 22.8855 4.72189 24.0084 6.4952C21.959 4.68966 19.3141 3.70621 16.583 3.73423H16.36C17.2582 4.17261 18.0991 4.71976 18.8638 5.36338C20.4533 6.56545 21.5895 8.26979 22.0877 10.1994C22.328 11.0645 22.4435 11.9596 22.4307 12.8574C22.4307 18.568 17.1146 23.1468 10.5637 23.1468C8.46542 23.1997 6.38926 22.7077 4.53782 21.7188C2.68639 20.73 1.12293 19.2781 0 17.5048C2.04938 19.3103 4.69432 20.2938 7.42546 20.2657H7.6484Z" />
      </svg>`;
      ele.classList.add("typhoon-css");

      ele.style.fill = this.getColor(r.strong || r.gradeName);
      this.currentMarker = new mapboxgl.Marker({
        element: ele,
        anchor: "center",
        offset: [0, 0],
      })
        .setLngLat([r.lng || r.lon, r.lat])
        .addTo(this.map);
    }
  }
  addLabel() {
    const ele = document.createElement("div");
    ele.setAttribute("class", "typhoon-label-css");
    ele.innerHTML = this.data.name || this.data.cnName;
    let r = this.data.points[0];
    this.labelMarker = new mapboxgl.Marker({
      element: ele,
      anchor: "left",
      offset: [10, 0],
    })
      .setLngLat([r.lng || r.lon || r.lon, r.lat])
      .addTo(this.map);
  }

  drawWarningLine() {
    const el = document.createElement("span");
    el.innerHTML = "<span>24</span>小时警戒线";
    el.classList.add("typhoon-warn24");
    const marker24 = new Marker({
      element: el,
      anchor: "left",
      offset: [10, 0],
    })
      .setLngLat([127, 30])
      .addTo(this.map);

    const el48 = document.createElement("span");
    el48.innerHTML = "<span>48</span>小时警戒线";
    el48.classList.add("typhoon-warn48");
    const marker48 = new Marker({
      element: el48,
      anchor: "left",
      offset: [10, 0],
    })
      .setLngLat([132, 30])
      .addTo(this.map);
    this.markers.push(marker24, marker48);

    const line: FeatureCollection = {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: {
            type: "24",
          },
          geometry: {
            type: "LineString",
            coordinates: [
              [127, 34],
              [127, 22],
              [119, 18],
              [119, 11],
              [113, 4.5],
              [105, 0],
            ],
          },
        },
        {
          type: "Feature",
          properties: {
            type: "48",
          },
          geometry: {
            type: "LineString",
            coordinates: [
              [132, 34],
              [132, 15],
              [120, 0],
              [105, 0],
            ],
          },
        },
      ],
    };
    this.map.addSource("warn-line-source", {
      type: "geojson",
      data: line,
    });
    this.map.addLayer({
      id: "warn-line-layer",
      type: "line",
      source: "warn-line-source",
      paint: {
        "line-color": [
          "case",
          ["==", ["get", "type"], "24"],
          "#FF5B38",
          ["==", ["get", "type"], "48"],
          "#ffd800",
          "#ffd800",
        ],
        "line-dasharray": [3, 3],
        "line-width": 3,
      },
    });
  }

  addTyphoonCircle() {
    let points = this.data.points;
    let geojson: FeatureCollection = {
      type: "FeatureCollection",
      features: [],
    };
    for (let i = 0; i < points.length; i++) {
      let p = points[i];
      p.strong = p.strong || p.gradeName;
      let center: [number, number] = [p.lng || p.lon, p.lat];
      let color = pointLegend.find((i) => i.value === p.strong)?.color ?? [
        0, 0, 0, 1,
      ];
      // 7级风圈
      if (p.radius7 || p.radius7Quad) {
        let coords = this.getCircleCoords(
          center,
          p.radius7 || JSON.parse(p.radius7Quad)
        );
        geojson.features.push({
          type: "Feature",
          geometry: {
            type: "Polygon",
            coordinates: coords,
          },
          properties: {
            index: i,
            radius: "7",
            color: `rgba(${color.join(",")})`,
          },
        });
      }
      // 10级风圈
      if (p.radius10 || p.radius10Quad) {
        let coords = this.getCircleCoords(
          center,
          p.radius10 || JSON.parse(p.radius10Quad)
        );
        geojson.features.push({
          type: "Feature",
          geometry: {
            type: "Polygon",
            coordinates: coords,
          },
          properties: {
            index: i,
            radius: "10",
            color: `rgba(${color.join(",")})`,
          },
        });
      }
      // 12级风圈
      if (p.radius12 || p.radius12Quad) {
        let coords = this.getCircleCoords(
          center,
          p.radius12 || JSON.parse(p.radius12Quad)
        );
        geojson.features.push({
          type: "Feature",
          geometry: {
            type: "Polygon",
            coordinates: coords,
          },
          properties: {
            index: i,
            radius: "12",
            color: `rgba(${color[0]},${color[1]},${color[2]},${color[3]})`,
          },
        });
      }
    }
    this.map.addSource("circle-source-" + this.data.tfid, {
      type: "geojson",
      data: geojson,
    });
    this.map.addLayer({
      id: "circle-layer-" + this.data.tfid,
      type: "fill",
      source: "circle-source-" + this.data.tfid,
      paint: {
        "fill-color": ["get", "color"],
        "fill-opacity": 0,
        "fill-outline-color": ["get", "color"],
      },
    });
  }

  WGS84ToMercator(lonlat: [number, number]) {
    const earthRad = 6378137.0; //地球半径
    let lng = ((lonlat[0] * Math.PI) / 180) * earthRad;
    const param = (lonlat[1] * Math.PI) / 180;
    let lat =
      (earthRad / 2) *
      Math.log((1.0 + Math.sin(param)) / (1.0 - Math.sin(param)));
    return {
      x: lng,
      y: lat,
    };
  }

  mercatorToWGS84(lonlat: [number, number]) {
    const coord = [];
    const lng = (lonlat[0] / 20037508.34) * 180;
    let lat = (lonlat[1] / 20037508.34) * 180;
    lat =
      (180 / Math.PI) *
      (2 * Math.atan(Math.exp((lat * Math.PI) / 180)) - Math.PI / 2);
    coord.push(lng);
    coord.push(lat);
    return coord;
  }

  getCircleCoords(center: [number, number], radiusData: any) {
    let icenter = turf.toMercator(turf.point(center)).geometry.coordinates;
    let radiusArr =
      typeof radiusData === "string"
        ? radiusData.split("|")
        : [radiusData.se, radiusData.sw, radiusData.ne, radiusData.nw];
    let _coords = [];
    let _angInterval = 6;
    let _pointNums = 360 / (_angInterval * 4);
    let quadrant: any = {
      0: 0,
      1: 3,
      2: 2,
      3: 1,
    };
    for (let i = 0; i < 4; i++) {
      let _r = parseFloat(radiusArr[quadrant[i]]) * 1000; // 单位是km
      if (!_r) _r = 0;
      for (let j = i * _pointNums; j <= (i + 1) * _pointNums; j++) {
        let _ang = _angInterval * j;
        let x = icenter[0] + _r * Math.cos((_ang * Math.PI) / 180);
        let y = icenter[1] + _r * Math.sin((_ang * Math.PI) / 180);
        let coord = turf.toWgs84(turf.point([x, y])).geometry.coordinates;
        _coords.push(coord);
      }
    }
    return [_coords];
  }
  addTyphoonPath() {
    let points = this.data.points;
    let geojsonLive: FeatureCollection = {
      type: "FeatureCollection",
      features: [],
    };
    let pts = [[points[0].lng || points[0].lon, points[0].lat]];
    for (let i = 1; i < points.length; i++) {
      let p = points[i];
      pts.push([p.lng || p.lon, p.lat]);
      geojsonLive.features.push({
        type: "Feature",
        geometry: {
          type: "LineString",
          coordinates: pts.concat([]),
        },
        properties: {
          index: i,
          type: "live",
        },
      });
    }
    // 实况线
    this.map.addSource("path-source-live-" + this.data.tfid, {
      type: "geojson",
      data: geojsonLive,
    });
    this.map.addLayer({
      id: "path-layer-live-" + this.data.tfid,
      type: "line",
      source: "path-source-live-" + this.data.tfid,
      paint: {
        "line-color": "#858585",
        "line-width": 1,
        "line-opacity": 0,
      },
    });
  }
  addTyphoonPoints() {
    let points = this.data.points;
    let geojsonLive: FeatureCollection = {
      type: "FeatureCollection",
      features: [],
    };
    for (let i = 0; i < points.length; i++) {
      let p = points[i];
      geojsonLive.features.push({
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [p.lng || p.lon, p.lat],
        },
        properties: {
          speed: p.speed,
          strong: p.strong || p.gradeName,
          index: i,
          live: true,
        },
      });
    }

    // 实况点
    this.map.addSource("points-source-live-" + this.data.tfid, {
      type: "geojson",
      data: geojsonLive,
    });

    this.map.addLayer({
      id: "points-layer-live-" + this.data.tfid,
      type: "circle",
      source: "points-source-live-" + this.data.tfid,
      paint: {
        "circle-color": [
          "match",
          ["get", "strong"],
          "热带低压",
          "rgba(0, 251, 73, 1)",
          "热带风暴",
          "rgba(19, 114, 249, 1)",
          "强热带风暴",
          "rgba(242, 245, 27, 1)",
          "台风",
          "rgba(239, 178, 65, 1)",
          "强台风",
          "rgba(244, 137, 240, 1)",
          "超强台风",
          "rgba(241, 42, 54, 1)",
          "rgba(0, 251, 73, 1)",
        ],
        "circle-radius": 6,
        "circle-stroke-width": 0,
        "circle-opacity": 0,
      },
    });
  }
  playTyphoon() {
    // 台风风圈
    this.map.setPaintProperty(
      "circle-layer-" + this.data.tfid,
      "fill-opacity",
      ["match", ["get", "index"], this.curIndex, 0.2, 0]
    );
    // 实况线
    this.map.setPaintProperty(
      "path-layer-live-" + this.data.tfid,
      "line-opacity",
      ["match", ["get", "index"], this.curIndex, 0.65, 0]
    );
    // 预报线
    this.map.setPaintProperty(
      "path-layer-forc-" + this.data.tfid,
      "line-opacity",
      ["match", ["get", "index"], this.curIndex, 0.65, 0]
    );
    // 实况点
    this.map.setPaintProperty(
      "points-layer-live-" + this.data.tfid,
      "circle-opacity",
      ["step", ["get", "index"], 1, this.curIndex + 0.1, 0]
    );
    // 预报点
    this.map.setPaintProperty(
      "points-layer-forc-" + this.data.tfid,
      "circle-opacity",
      ["match", ["get", "index"], this.curIndex, 1, 0]
    );
    // 预报点
    this.map.setPaintProperty(
      "points-layer-forc-" + this.data.tfid,
      "circle-radius",
      ["match", ["get", "index"], this.curIndex, 6, 0]
    );
    this.addCurrentTyphoonIcon(this.curIndex);
  }
  play() {
    debugger;
    let len = this.data.points.length;
    this.time = setInterval(() => {
      this.playTyphoon();
      if (len - 1 === this.curIndex) {
        clearInterval(this.time);
        this.curIndex = 0;
        this.afterPlay();
      } else {
        this.curIndex++;
      }
    }, this.options.speed || 100);
  }

  pause() {
    clearInterval(this.time);
  }
  afterPlay() {
    this.options.cb && this.options.cb();
    this.addEvent();
  }
  addForecastLine() {
    let geojson: FeatureCollection = {
      type: "FeatureCollection",
      features: [],
    };
    this.data.points.forEach(
      (point: { forecast: any; lat: any; lng: any; lon: any }, index: any) => {
        let forecastList = point.forecast;
        const lat = point.lat;
        const lng = point.lng || point.lon;
        forecastList?.forEach((item: { setName: string; points: any[] }) => {
          let colorList = forecasLineLegend.find(
            (i) => i.value === item.setName
          )?.color ?? [0, 0, 0, 1];
          let lineColor = `rgba(${colorList.join(",")})`;
          let points: [number, number][] = [];
          const startIndex = item.points?.findIndex(
            (i) => i.lat === lat && (i.lng || i.lon) === lng
          );
          if (startIndex < 0) {
            points.push([lng, lat]);
          }
          item.points?.forEach((i) => {
            points.push([i.lng || i.lon, i.lat]);
          });

          geojson.features.push({
            type: "Feature",
            properties: {
              color: lineColor,
              tm: item.setName,
              index,
            },
            geometry: {
              type: "LineString",
              coordinates: points,
            },
          });
        });
      }
    );
    this.map.addSource(`path-source-forc-${this.data.tfid}`, {
      type: "geojson",
      data: geojson,
    });
    this.map.addLayer({
      id: `path-layer-forc-${this.data.tfid}`,
      source: `path-source-forc-${this.data.tfid}`,
      type: "line",
      paint: {
        "line-dasharray": [5, 3],
        "line-color": ["get", "color"],
        "line-width": 1,
        "line-opacity": 0,
      },
    });
  }
  addForecastPoint() {
    let geojson: FeatureCollection = {
      type: "FeatureCollection",
      features: [],
    };
    this.data.points.forEach(
      (point: { forecast: any; lat: any; lng: any; lon: any }, index: any) => {
        let forecastList = point.forecast;
        const lat = point.lat;
        const lng = point.lng || point.lon;
        forecastList?.forEach(
          (item: { points: any[]; setName: any }, idx: any) => {
            item.points.forEach((i, fi: number) => {
              geojson.features.push({
                type: "Feature",
                properties: {
                  speed: i.speed,
                  strong: i.strong || i.gradeName,
                  tm: item.setName,
                  index,
                  forecastIndex: idx,
                  forecastPointIndex: fi + 1,
                  live: false,
                },
                geometry: {
                  type: "Point",
                  coordinates: [i.lng || i.lon, i.lat],
                },
              });
            });
            // if (typeof startIndex === "number" && startIndex > -1) {
            // }
          }
        );
      }
    );

    this.map.addSource(`points-source-forc-${this.data.tfid}`, {
      type: "geojson",
      data: geojson,
    });
    this.map.addLayer({
      id: `points-layer-forc-${this.data.tfid}`,
      source: `points-source-forc-${this.data.tfid}`,
      type: "circle",
      paint: {
        "circle-color": [
          "match",
          ["get", "strong"],
          "热带低压",
          "rgba(0, 251, 73, 1)",
          "热带风暴",
          "rgba(19, 114, 249, 1)",
          "强热带风暴",
          "rgba(242, 245, 27, 1)",
          "台风",
          "rgba(239, 178, 65, 1)",
          "强台风",
          "rgba(244, 137, 240, 1)",
          "超强台风",
          "rgba(241, 42, 54, 1)",
          "rgba(0, 251, 73, 1)",
        ],
        "circle-radius": 0,
        "circle-stroke-width": 0,
        "circle-opacity": 0,
      },
    });
  }
  showPoint(index?: number) {
    // 台风风圈
    this.map.setPaintProperty(
      "circle-layer-" + this.data.tfid,
      "fill-opacity",
      [
        "case",
        [
          "any",
          ["==", ["get", "index"], index],
          ["==", ["get", "index"], this.curIndex],
        ],
        0.2,
        0,
      ]
    );
    // 预报线
    this.map.setPaintProperty(
      "path-layer-forc-" + this.data.tfid,
      "line-opacity",
      [
        "case",
        [
          "any",
          ["==", ["get", "index"], index],
          ["==", ["get", "index"], this.curIndex],
        ],
        0.65,
        0,
      ]
    );
    // 预报点
    this.map.setPaintProperty(
      "points-layer-forc-" + this.data.tfid,
      "circle-opacity",
      [
        "case",
        [
          "any",
          ["==", ["get", "index"], index],
          ["==", ["get", "index"], this.curIndex],
        ],
        1,
        0,
      ]
    );
    // 预报点
    this.map.setPaintProperty(
      "points-layer-forc-" + this.data.tfid,
      "circle-radius",
      [
        "case",
        [
          "any",
          ["==", ["get", "index"], index],
          ["==", ["get", "index"], this.curIndex],
        ],
        6,
        0,
      ]
    );
  }
  addEvent() {
    this.map.on("click", "points-layer-live-" + this.data.tfid, this.onClick);
    this.map.on("click", "points-layer-forc-" + this.data.tfid, this.onClick);
  }
  removeEvent() {
    this.map.off("click", "points-layer-live-" + this.data.tfid, this.onClick);
    this.map.off("click", "points-layer-forc-" + this.data.tfid, this.onClick);
  }
  onAllClick = (e: MapEvent) => {
    let feature = this.map.queryRenderedFeatures(e.point, {
      layers: [
        "points-layer-forc-" + this.data.tfid,
        "points-layer-live-" + this.data.tfid,
      ],
    });
    if (!feature?.length) {
      // usePointModal.getState().reset();
    }
  };
  onClick: ClickFnc = (e) => {
    if (e.defaultPrevented) return false;
    e.preventDefault();
    let feature = e.features?.[0];
    if (feature) {
      try {
        // 当历史台风 时；如果切换年份不清除 台风；会导致信息弹框显示bug（可能与index有关）;
        this.infoMarker && this.infoMarker.remove();
        let properties = feature.properties;
        if (properties?.live && properties?.index !== undefined) {
          let index = properties.index;
          if (index === this.clickIndex) {
            index = this.curIndex;
            this.showPoint(index);
            this.clickIndex = undefined;
          } else {
            this.clickIndex = index;
            this.showPoint(index);
            let point = this.data.points[properties.index];
            const {
              tfid,
              tcIdx,
              time,
              dataTime,
              lng,
              lon,
              lat,
              movedirection,
              movespeed,
              moveSpeed,
              pressure,
              speed,
              strong,
              moveDir,
              radius7,
              radius10,
              radius12,
              radius7Quad,
              radius10Quad,
              radius12Quad,
            } = point;

            let tradius7 = radius7 || JSON.parse(radius7Quad);
            let tradius10 = radius10 || JSON.parse(radius10Quad);
            let tradius12 = radius12 || JSON.parse(radius12Quad);

            const radius7num =
              typeof tradius7 === "string"
                ? tradius7.split("|")
                : [tradius7.se, tradius7.sw, tradius7.ne, tradius7.nw];
            const radius10num =
              typeof tradius10 === "string"
                ? tradius10.split("|")
                : [tradius10.se, tradius10.sw, tradius10.ne, tradius10.nw];
            const radius12num =
              typeof tradius12 === "string"
                ? tradius12.split("|")
                : [tradius12.se, tradius12.sw, tradius12.ne, tradius12.nw];
            const str = `
              <div class='f-typhoon-info'>
                <div class='title'>${tfid || tcIdx} ${
              this.data.name || this.data.cnName
            } ${this.data.enname || this.data.enName}</div>
                <div class='close'></div>
                <ul class='value'>
                  <li><span>时间：</span><span>${time || dataTime}</span></li>
                  <li><span>中心位置：</span><span>${
                    lng || lon
                  }˚ ${lat}˚</span></li>
                  <li><span>最大风速：</span><span>${speed}米/秒</span></li>
                  <li><span>中心气压：</span><span>${pressure}百帕</span></li>
                  <li><span>移动方向：</span><span>${
                    movedirection || moveDir
                  }</span></li>
                  <li><span>移动速度：</span><span>${
                    movespeed || moveSpeed
                  }米/秒</span></li>
                </ul>
                <div class='split-line'></div>
                <ul class='circle'>
                  <li><span>风圈半径</span><span>东北</span><span>东南</span><span>西南</span><span>西北</span></li>
                  <li><span>七级 (km)</span><span>${
                    radius7num[0] || "-"
                  }</span><span>${radius7num[1] || "-"}</span><span>${
              radius7num[2] || "-"
            }</span><span>${radius7num[3] || "-"}</span></li>
                  <li><span>十级 (km)</span><span>${
                    radius10num[0] || "-"
                  }</span><span>${radius10num[1] || "-"}</span><span>${
              radius10num[2] || "-"
            }</span><span>${radius10num[3] || "-"}</span></li>
                  <li><span>十二级 (km)</span><span>${
                    radius12num[0] || "-"
                  }</span><span>${radius12num[1] || "-"}</span><span>${
              radius12num[2] || "-"
            }</span><span>${radius12num[3] || "-"}</span></li>
                </ul>
              </div>
            `;
            const element = document.createElement("div");
            element.innerHTML = str;

            this.infoMarker = new Marker({
              element,
            })
              .setLngLat(point)
              .addTo(this.map);
          }
        } else if (
          properties?.live === false &&
          properties?.index !== undefined &&
          properties?.forecastIndex !== undefined &&
          properties?.forecastPointIndex !== undefined
        ) {
          let point = this.data.points[properties.index];
          let forecast = point.forecast?.[properties.forecastIndex];
          let forecastPoint =
            forecast?.forecastpoints?.[properties.forecastPointIndex];
          if (forecastPoint && forecast) {
          }
        }
      } catch (error) {
        console.error(error);
      }
      return false;
    }
  };

  removeLayer() {
    clearInterval(this.time);
    this.removeEvent();
    this.labelMarker?.remove();

    this.curIndex = 0;

    this.markers = [];
    let sourceList = [
      "circle-source-" + this.data.tfid,
      "path-source-live-" + this.data.tfid,
      "path-source-forc-" + this.data.tfid,
      "points-source-live-" + this.data.tfid,
      "points-source-forc-" + this.data.tfid,
    ];
    let layerList = [
      "circle-layer-" + this.data.tfid,
      "path-layer-live-" + this.data.tfid,
      "path-layer-forc-" + this.data.tfid,
      "points-layer-live-" + this.data.tfid,
      "points-layer-forc-" + this.data.tfid,
    ];

    layerList.forEach((item) => {
      this.map.removeLayer(item);
    });

    sourceList.forEach((item) => {
      this.map.removeSource(item);
    });

    this.currentMarker?.remove();
    this.currentMarker = undefined;
    this.infoMarker?.remove();
    this.infoMarker = undefined;
  }
}
