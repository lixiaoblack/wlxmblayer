//@ts-nocheck
/*
 * @Autor: lq
 * @Date: 2022-04-28 14:04:09
 * @LastEditTime: 2025-11-04 20:59:24
 * @Description: 漫游
 */
import BaseLayer from "../../baseLayer";
import { GeoJSONSource } from "mapbox-gl";
import * as turf from "@turf/turf";

export interface IRoam {
  iconUrl?: string;
  bgUrl?: string;
  routeBgColor?: string;
  routeColor?: string;
  routeWidth?: number;
  iconSize?: number;
  arrowSize?: number;
  speed?: number; // 添加速度参数
  frameInterval?: number;
}
class RoamLayer extends BaseLayer {
  constructor(
    public data: number[][],
    public options: IRoam = {},
    public cb?: () => void
  ) {
    super("roam");
    this.options = {
      iconUrl: "/icon/logo.png",
      routeWidth: 10,
      routeColor: "#FF9900",
      routeBgColor: "#009EFF",
      iconSize: 1,
      arrowSize: 0.5,
      speed: 1,
      frameInterval: 0, // 默认不延迟
      ...this.options,
    };
    this.init();
  }

  aLength = 0;
  newRouteGeoJson: any;
  isPlay = false;
  counter = 0;
  steps = 0;
  isFollow = false;

  routeGeoJson: any = {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {
          elevation: this.data.map((item) => {
            return item[2] || 0;
          }),
        },
        geometry: {
          type: "LineString",
          coordinates: this.data,
        },
      },
    ],
  };

  realRouteGeoJson: any = {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        geometry: {
          type: "LineString",
          coordinates: [],
        },
      },
    ],
  };

  animatePointGeoJson: any = {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {},
        geometry: {
          type: "Point",
          coordinates: [],
        },
      },
    ],
  };

  iconId = this.id + "_icon";
  arrowId = this.id + "_arrow";
  arrowlayerId = this.id + "_arrowlayer";
  animatePointId = this.id + "_animatePoint";
  routeId = this.id + "_route";
  realRouteId = this.id + "_realRoute";

  init() {
    this.isGo();
    this.loadModel();
    return this;
  }

  addTo(mapId?: string) {
    this.bindMap(mapId);
    return this;
  }

  loadModel() {
    const svgBase64 =
      "data:image/svg+xml;base64," +
      window.btoa(
        decodeURIComponent(
          encodeURIComponent(`<svg viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg"> 
      <path d="M529.6128 512L239.9232 222.4128 384.7168 77.5168 819.2 512 384.7168 946.4832 239.9232 801.5872z" p-id="9085" fill="#ffffff"></path> 
  </svg>`)
        )
      );
    const arrowIcon = new Image(20, 20);
    arrowIcon.src = svgBase64;
    arrowIcon.onload = () => {
      this.map.addImage(this.arrowId, arrowIcon);
      this.map.loadImage(this.options.iconUrl!, (_error, carIcon) => {
        if (carIcon) {
          this.map.addImage(this.iconId, carIcon);
          this.setRouteData();
        }
      });
    };
  }

  // 获取轨迹数据
  setRouteData() {
    this.animatePointGeoJson.features[0].geometry.coordinates =
      this.routeGeoJson.features[0].geometry.coordinates[0];
    this.animatePointGeoJson.features[0].properties.elevation =
      this.routeGeoJson.features[0].properties.elevation[0];
    this.aLength = this.routeGeoJson.features[0].geometry.coordinates.length;
    this.newRouteGeoJson = this.resetRoute(
      this.routeGeoJson.features[0],
      1000,
      "kilometers"
    );
    this.steps = this.newRouteGeoJson.geometry.coordinates.length;

    this.addRoutelayer(); // 添加轨迹线图层
    this.addRealRouteSource(); // 添加实时轨迹线图层
    this.addArrowlayer(); // 添加箭头图层
    this.addAnimatePointSource(); // 添加动态点图层
    this.animate();
  }

  // 添加箭头图层
  addArrowlayer() {
    this.map.addLayer({
      id: this.arrowlayerId,
      type: "symbol",
      source: {
        type: "geojson",
        data: this.routeGeoJson,
      },
      layout: {
        "symbol-placement": "line",
        "symbol-spacing": 50, // 图标间隔，默认为250
        "icon-image": this.arrowId,
        "icon-size": this.options.arrowSize,
        "symbol-elevation-reference": "sea",
      },
      paint: {
        "symbol-z-offset": 10000,
      },
    });
  }

  // 添加动态点图层
  addAnimatePointSource() {
    this.map.addLayer({
      id: this.animatePointId,
      type: "symbol",
      source: {
        type: "geojson",
        data: this.animatePointGeoJson,
      },
      layout: {
        "icon-image": this.iconId,
        "icon-size": this.options.iconSize,
        "icon-rotate": ["get", "bearing"],
        "icon-rotation-alignment": "map",
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
        "symbol-elevation-reference": "sea",
      },
      paint: {
        "symbol-z-offset": ["get", "elevation"],
      },
    });
  }

  // 添加轨迹线图层
  addRoutelayer() {
    this.map.addLayer({
      id: this.routeId,
      type: "line",
      source: {
        type: "geojson",
        lineMetrics: true,
        data: this.routeGeoJson,
      },
      layout: {
        "line-z-offset": [
          "at",
          ["*", ["line-progress"], ["-", ["length", ["get", "elevation"]], 1]],
          ["get", "elevation"],
        ],
        "line-elevation-reference": "sea",
      },
      paint: {
        "line-width": this.options.routeWidth,
        "line-opacity": 1,
        "line-color": this.options.routeBgColor,
      },
    });
  }

  // 添加实时轨迹线
  addRealRouteSource() {
    this.map.addLayer({
      id: this.realRouteId,
      type: "line",
      source: {
        type: "geojson",
        lineMetrics: true,
        data: this.realRouteGeoJson,
      },
      layout: {
        "line-z-offset": [
          "at",
          ["*", ["line-progress"], ["-", ["length", ["get", "elevation"]], 1]],
          ["get", "elevation"],
        ],
        "line-elevation-reference": "sea",
      },
      paint: {
        "line-width": this.options.routeWidth,
        "line-opacity": 1,
        "line-color": this.options.routeColor,
      },
    });
  }

  animate() {
    if (this.counter >= this.steps) {
      return;
    }
    var startPnt, endPnt;
    if (this.counter == 0) {
      this.realRouteGeoJson.features[0].geometry.coordinates = [];
      startPnt = this.newRouteGeoJson.geometry.coordinates[this.counter];
      endPnt = this.newRouteGeoJson.geometry.coordinates[this.counter + 1];
    } else if (this.counter !== 0) {
      startPnt =
        this.newRouteGeoJson.geometry.coordinates[Math.floor(this.counter) - 1];
      endPnt =
        this.newRouteGeoJson.geometry.coordinates[Math.floor(this.counter)];
    }

    this.animatePointGeoJson.features[0].properties.bearing =
      turf.bearing(turf.point(startPnt), turf.point(endPnt)) - 90;
    this.animatePointGeoJson.features[0].properties.elevation =
      this.newRouteGeoJson.properties.elevation[Math.floor(this.counter)];

    this.animatePointGeoJson.features[0].geometry.coordinates =
      this.newRouteGeoJson.geometry.coordinates[Math.floor(this.counter)];

    this.realRouteGeoJson.features[0].geometry.coordinates = [
      ...this.realRouteGeoJson.features[0].geometry.coordinates,
      this.animatePointGeoJson.features[0].geometry.coordinates,
    ];

    (this.map.getSource(this.animatePointId) as GeoJSONSource).setData(
      this.animatePointGeoJson
    );
    (this.map.getSource(this.realRouteId) as GeoJSONSource).setData(
      this.realRouteGeoJson
    );

    if (this.isFollow) {
      this.map.flyTo({
        center:
          this.newRouteGeoJson.geometry.coordinates[Math.floor(this.counter)],
        zoom: 12,
        pitch: 0,
        bearing: this.animatePointGeoJson.features[0].properties.bearing + 90,
        speed: 0.1,
        animate: false,
      });
    }

    if (this.isPlay) {
      // 使用setTimeout或requestAnimationFrame控制动画帧
      if (this.options.frameInterval && this.options.frameInterval > 0) {
        // 使用setTimeout添加延迟，实现更慢的动画
        setTimeout(() => {
          this.animate();
        }, this.options.frameInterval);
      } else {
        requestAnimationFrame(() => {
          this.animate();
        });
      }
    }
    // 确保使用Math.max避免速度为负
    this.counter = this.counter + Math.max(0.01, this.options.speed || 1);
  }

  resetRoute(route: any, nstep: number, units: "kilometers") {
    let newroute: any = {
      type: "Feature",
      properties: {
        elevation: [],
      },
      geometry: {
        type: "LineString",
        coordinates: [],
      },
    };
    // let lineDistance = turf.length(route);
    // let nDistance = lineDistance / nstep;
    for (let i = 0; i < this.aLength - 1; i++) {
      let from = turf.point(route.geometry.coordinates[i]);
      let to = turf.point(route.geometry.coordinates[i + 1]);
      let lDistance = turf.distance(from, to, {
        units: units,
      });

      if (i == 0) {
        newroute.geometry.coordinates.push(route.geometry.coordinates[0]);
        newroute.properties.elevation.push(route.geometry.coordinates[0][2]);
      }
      let { coords, elevations } = this.lineMore(from, to, units);
      newroute.geometry.coordinates =
        newroute.geometry.coordinates.concat(coords);
      newroute.properties.elevation.push(...elevations);
    }
    return newroute;
  }

  lineMore(from: any, to: any, units: "kilometers") {
    let distance = turf.distance(from, to, {
      units: units,
    });
    let splitLength = 0.1;
    let step = distance / splitLength;
    let leftLength = distance - step * splitLength;
    let coords = [];
    let elevations = [];
    let route = turf.lineString([
      from.geometry.coordinates,
      to.geometry.coordinates,
    ]);
    let height = to.geometry.coordinates[2] - from.geometry.coordinates[2];
    let hStep = height === 0 ? 0 : height / step;
    for (let i = 1; i <= step; i++) {
      let nlength = i * splitLength;
      let pnt = turf.along(route, nlength, {
        units: units,
      });
      coords.push(pnt.geometry.coordinates);
      elevations.push(
        hStep === 0
          ? from.geometry.coordinates[2]
          : from.geometry.coordinates[2] + hStep * i
      );
    }
    if (leftLength > 0) {
      coords.push(to.geometry.coordinates);
      elevations.push(to.geometry.coordinates[2]);
    }
    return { coords, elevations };
  }

  start(isFollow: boolean = false) {
    this.isPlay = true;
    this.animate();
    this.isFollow = isFollow;
  }

  pause() {
    this.isPlay = false;
    this.isFollow = false;
    this.animate();
  }

  stop() {
    this.isPlay = false;
    this.isFollow = false;
    this.counter = 0;
    this.animate();
  }

  removeLayer() {
    this.map.removeLayer(this.arrowlayerId);
    this.map.removeLayer(this.animatePointId);
    this.map.removeLayer(this.routeId);
    this.map.removeLayer(this.realRouteId);
    this.map.removeImage(this.iconId);
    this.map.removeImage(this.arrowId);
  }
}

export default RoamLayer;
