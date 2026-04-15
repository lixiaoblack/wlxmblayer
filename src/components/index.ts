import mapboxgl from "mapbox-gl";
// import "mapbox-gl/dist/mapbox-gl.css";
import {
  defaultFog,
  defaultOptions,
  IFog,
  IOptions,
  ITextPos,
  mapSource,
  mapType,
  maxzoomList,
} from "./config";
import BaseLayer from "./baseLayer";
import Dependent from "./utils/dependent";
import { arraysEqual } from "./utils";
// import * as THREE from 'three'
import * as turf from "@turf/turf";

// import { MapboxOverlay } from "@deck.gl/mapbox";
// import { Tile3DLayer } from "deck.gl";
// import { Tiles3DLoader } from "@loaders.gl/3d-tiles";
// import { Matrix4 } from "@math.gl/core";

export interface IWebglInfo {
  fluctuationLayer: { [name: string]: any }[];
  grid1Layer: { [name: string]: any };
  textLayer: { [name: string]: any }[];
  layerIndex: { [name: string]: any }[];
  gridLayer: { [name: string]: any }[];
  gl: WebGL2RenderingContext | undefined;
  textContext?: CanvasRenderingContext2D;
  textureIndex: number;
}

//内网部署时，修改mapbox-gl.js文件“this._requestManager._customAccessToken,(e=>{if(e&&(false))”。
class YMapbox extends BaseLayer {
  mapSource: {
    [name: string]: string;
    GeovisImage: string;
    GeovisImageNote: string;
    GeovisMap: string;
    GeovisTerrainShading: string;
    GeovisVectorTiles: string;
    GeovisVectorTilesGreen: string;
    GeovisVectorTilesBlue: string;
    GeovisVectorTilesNote: string;
    GeovisTerrain: string;
    GeovisTerrainNote: string;
    GeovisWhiteModel: string;
    windy: string;
    "TianDiTu.Normal.Map": string;
    "TianDiTu.Normal.Annotion": string;
    "TianDiTu.Satellite.Map": string;
    "TianDiTu.Satellite.Annotion": string;
    "TianDiTu.Terrain.Map": string;
    "TianDiTu.Terrain.Annotion": string;
    "TianDiTu.Normal_Lonlat.Map": string;
    "TianDiTu.Normal_Lonlat.Annotion": string;
    "Geoq.Normal.PurplishBlue": string;
    "Geovis.Satellite.Map": string;
    "Geovis.Normal.Map": string;
    "Geovis.Building.Map": string;
    SeaMap: string;
  };
  constructor(public intiOptions?: Partial<IOptions>) {
    super(intiOptions?.container || defaultOptions.container);
    this.options = { ...defaultOptions, ...intiOptions };
    this.mapSource = { ...mapSource, ...this.options.mapSource };
    this.init();
  }

  private yMap: mapboxgl.Map | undefined;
  private options: IOptions;
  private clipSourceId = "map-clip-source";
  private clipLayerId = "map-clip-layer";

  private yWebglInfo: IWebglInfo = {
    fluctuationLayer: [],
    grid1Layer: {},
    gridLayer: [],
    layerIndex: [],
    textLayer: [],
    gl: undefined,
    textureIndex: 6,
  };

  private isWindyMapZoom = false;
  private isChangeMapByZoom = true;
  private cacheMapType: (mapType | string)[] = [];

  buildingSphere: any;

  init() {
    mapboxgl.accessToken =
      this.options.accessToken ??
      "pk.eyJ1IjoibDA0MDYwMyIsImEiOiJja3pkeHFuZGcwYnVhMnFucjBieDU0d282In0.pxXFUyyALaSiPNzm3QjEgw";

    if (this.options.isVectorMap) {
      this.initVectorMap();
    } else {
      this.initMap();
    }
  }

  initMap() {
    let {
      container,
      mapType,
      isDem,
      tdtTk,
      load,
      singleStyle,
      mapLoad,
      geovisTokenInfo,
      clipGeoJSON,
    } = this.options;

    if (singleStyle) {
      this.options.style = singleStyle;
    } else {
      if (mapType) {
        let style: any = {
          version: 8,
          sources: {},
          layers: [],
          // glyphs: "mapbox://fonts/mapbox/{fontstack}/{range}.pbf",
          sprite:
            "https://tiles.geovisearth.com/ext/v1/vec_style/geovissprite/geovissprite",
          glyphs:
            "https://tiles.geovisearth.com/ext/v1/vec_style/glyphs/{fontstack}/{range}.pbf",
        };

        for (let type of mapType) {
          let tile = [this.mapSource[type]];

          if (type.indexOf("TianDiTu") > -1) {
            tile = [this.mapSource[type] + tdtTk];
          }
          if (type.indexOf("Geovis.") > -1) {
            tile = [
              this.mapSource[type] +
                `&secretId=${geovisTokenInfo.secretId}&clientId=${geovisTokenInfo.clientId}&expireTime=${geovisTokenInfo.expireTime}&sign=${geovisTokenInfo.sign}`,
            ];
          }
          style.sources[type] = {
            type: "raster",
            tileSize: 256,
            tiles: tile,
            maxzoom: maxzoomList[type] || 18,
            crossOrigin: "anonymous",
          };
          style.layers?.push({
            id: type,
            type: "raster",
            source: type,
          });
        }

        if (this.options.customStyle) {
          this.options.style = { ...style, ...this.options.customStyle };
        } else {
          this.options.style = style;
        }
      }
    }
    this.yMap = new mapboxgl.Map(this.options);
    this.yMap.on("style.load", (e) => {
      this.yMap.doubleClickZoom.disable();
      Dependent.set(container, this.yMap, true);
      Dependent.set("mapId", container);
      Dependent.set(`${container}Options`, this.options);
      this.bindMap(container);
      this.yMap?.addSource("mapbox-dem", {
        type: "raster-dem",
        url: "mapbox://mapbox.mapbox-terrain-dem-v1",
      });
      if (isDem) this.loadDem();
      this.initEvent();

      // 如果有裁剪 GeoJSON，先添加裁剪图层
      if (clipGeoJSON) {
        this.addClipLayer(clipGeoJSON).then(() => {
          this.addCustomLayer();
          load && load(e.target);
          this.cacheMapType = [...this.options.mapType!];
        });
      } else {
        this.addCustomLayer();
        load && load(e.target);
        this.cacheMapType = [...this.options.mapType!];
      }
    });
    this.yMap.on("load", (e) => {
      mapLoad && mapLoad(e.target);
    });
  }

  buildingZoomHandle: any;

  /**
   * 添加裁剪图层（限制底图只显示在 GeoJSON 范围内）
   * 使用遮罩图层的方式，性能最优
   */
  async addClipLayer(
    clipGeoJSON: string | GeoJSON.FeatureCollection | GeoJSON.Feature
  ): Promise<void> {
    if (!this.yMap) return;

    let geoJSONData: GeoJSON.FeatureCollection | GeoJSON.Feature;

    // 如果是字符串 URL，则加载 GeoJSON 文件
    if (typeof clipGeoJSON === "string") {
      try {
        const response = await fetch(clipGeoJSON);
        geoJSONData = await response.json();
      } catch (error) {
        console.error("加载 GeoJSON 文件失败:", error);
        return;
      }
    } else {
      geoJSONData = clipGeoJSON;
    }

    // 添加裁剪数据源
    if (!this.yMap.getSource(this.clipSourceId)) {
      this.yMap.addSource(this.clipSourceId, {
        type: "geojson",
        data: geoJSONData,
      });
    }

    // 添加半透明的遮罩图层，遮盖 GeoJSON 范围外的区域
    if (!this.yMap.getLayer(this.clipLayerId)) {
      // 获取 GeoJSON 的坐标
      const coords = this.getGeoJSONCoordinates(geoJSONData);

      if (coords && coords.length > 0) {
        // 创建带洞的多边形：外部是全球范围，内部洞是 GeoJSON 区域
        // 注意：洞的坐标顺序需要与外部盶形相反
        const maskGeometry: GeoJSON.Feature = {
          type: "Feature",
          properties: {},
          geometry: {
            type: "Polygon",
            coordinates: [
              // 外部矩形（顺时针）
              [
                [-180, -90],
                [180, -90],
                [180, 90],
                [-180, 90],
                [-180, -90],
              ],
              // 内部洞（逆时针，如果原始是顺时针则需要反转）
              ...coords.map((ring: any[]) => {
                // 检查是否需要反转
                const area = this.calculatePolygonArea(ring);
                return area > 0 ? [...ring].reverse() : ring;
              }),
            ],
          },
        };

        const maskSourceId = this.clipSourceId + "-mask";
        if (!this.yMap.getSource(maskSourceId)) {
          this.yMap.addSource(maskSourceId, {
            type: "geojson",
            data: maskGeometry,
          });
        }

        // 获取遮罩样式配置，使用默认值
        const maskStyle = this.options.clipMaskStyle || {};
        const fillColor = maskStyle.fillColor || "#ffffff";
        const fillOpacity =
          maskStyle.fillOpacity !== undefined ? maskStyle.fillOpacity : 1;

        this.yMap.addLayer({
          id: this.clipLayerId,
          type: "fill",
          source: maskSourceId,
          paint: {
            "fill-color": fillColor,
            "fill-opacity": fillOpacity,
          },
        });
      }
    }
  }

  /**
   * 获取 GeoJSON 的坐标
   */
  private getGeoJSONCoordinates(
    geoJSON: GeoJSON.FeatureCollection | GeoJSON.Feature
  ): any {
    if (geoJSON.type === "FeatureCollection") {
      const feature = geoJSON.features[0];
      return feature?.geometry?.type === "Polygon"
        ? (feature.geometry as GeoJSON.Polygon).coordinates
        : feature?.geometry?.type === "MultiPolygon"
        ? (feature.geometry as GeoJSON.MultiPolygon).coordinates[0]
        : null;
    } else {
      return geoJSON.geometry?.type === "Polygon"
        ? (geoJSON.geometry as GeoJSON.Polygon).coordinates
        : geoJSON.geometry?.type === "MultiPolygon"
        ? (geoJSON.geometry as GeoJSON.MultiPolygon).coordinates[0]
        : null;
    }
  }

  /**
   * 计算多边形面积（使用 Shoelace 公式）
   * 正值表示顺时针，负值表示逆时针
   */
  private calculatePolygonArea(ring: number[][]): number {
    let area = 0;
    for (let i = 0; i < ring.length - 1; i++) {
      area += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
    }
    return area / 2;
  }

  /**
   * 将裁剪应用到所有底图图层
   */
  private applyClipToMapLayers(): void {
    // 这个方法现在不需要了，因为我们使用遮罩图层
  }

  /**
   * 启用地图裁剪（只显示 GeoJSON 范围内的底图）
   */
  enableMapClip(
    clipGeoJSON?: string | GeoJSON.FeatureCollection | GeoJSON.Feature,
    maskStyle?: { fillColor?: string; fillOpacity?: number }
  ): Promise<void> {
    if (clipGeoJSON) {
      this.options.clipGeoJSON = clipGeoJSON;
    }

    if (maskStyle) {
      this.options.clipMaskStyle = maskStyle;
    }

    if (!this.options.clipGeoJSON) {
      console.warn("未提供裁剪 GeoJSON");
      return Promise.resolve();
    }

    // 如果已经存在裁剪图层，先移除
    if (this.yMap && this.yMap.getLayer(this.clipLayerId)) {
      this.disableMapClip();
    }

    return this.addClipLayer(this.options.clipGeoJSON);
  }

  /**
   * 禁用地图裁剪（恢复显示所有底图）
   */
  disableMapClip(): void {
    if (!this.yMap) return;

    // 移除遮罩图层
    if (this.yMap.getLayer(this.clipLayerId)) {
      this.yMap.removeLayer(this.clipLayerId);
    }

    // 移除遮罩数据源
    const maskSourceId = this.clipSourceId + "-mask";
    if (this.yMap.getSource(maskSourceId)) {
      this.yMap.removeSource(maskSourceId);
    }
  }

  /**
   * 切换地图裁剪状态
   */
  toggleMapClip(
    enable: boolean,
    clipGeoJSON?: string | GeoJSON.FeatureCollection | GeoJSON.Feature,
    maskStyle?: { fillColor?: string; fillOpacity?: number }
  ): Promise<void> | void {
    if (enable) {
      return this.enableMapClip(clipGeoJSON, maskStyle);
    } else {
      this.disableMapClip();
    }
  }

  addBuildingByGeojson(
    id?: string,
    options?: {
      url?: string;
      rangeColor?: string;
      selectColor?: string;
      buildColor?: string;
      minzoom?: number;
      heightScale?: number;
    }
  ) {
    let layerId = id || "m-building";
    let initOptions = {
      rangeColor: "#f00",
      selectColor: "#ADD8E6",
      hoverColor: "#ADD8E6",
      buildColor: "#aaa",
      minzoom: 14,
      heightScale: 1,
      ...options,
    };

    if (!this.map.getLayer(layerId)) {
      const {
        rangeColor,
        selectColor,
        hoverColor,
        buildColor,
        heightScale,
        minzoom,
        url,
      } = initOptions;

      const config = {
        minzoom: minzoom,
        paint: {
          "fill-extrusion-color": [
            "case",
            ["==", ["feature-state", "select"], true],
            selectColor,
            ["==", ["feature-state", "range"], true],
            rangeColor,
            ["==", ["feature-state", "hover"], true],
            hoverColor,
            buildColor,
          ],
          "fill-extrusion-height": [
            "interpolate",
            ["linear"],
            ["zoom"],
            minzoom,
            0,
            minzoom + 1,
            ["*", ["to-number", ["get", "h"]], heightScale],
          ],
          "fill-extrusion-base": [
            "interpolate",
            ["linear"],
            ["zoom"],
            minzoom,
            0,
            minzoom + 1,
            0,
          ],
          "fill-extrusion-opacity": 0.8,
        },
      };
      if (url) {
        this.map.addSource(layerId, {
          type: "geojson",
          data: url,
        });
        this.map.addLayer({
          id: layerId,
          source: layerId,
          type: "fill-extrusion",
          ...config,
        } as any);
      } else {
        this.map.addLayer({
          id: layerId,
          type: "fill-extrusion",
          source: "composite",
          "source-layer": "building",
          ...config,
        } as any);
      }

      let hoverFeatures: any[] = [];

      this.buildingZoomHandle = () => {
        const currentZoom = this.map.getZoom();
        if (currentZoom > minzoom) {
          this.map.setLayoutProperty(layerId, "visibility", "visible");
        } else {
          this.map.setLayoutProperty(layerId, "visibility", "none");
        }
      };

      this.map.on("zoomend", this.buildingZoomHandle);

      // this.map.on("mousemove", layerId, (e) => {
      //   let features = this.map.queryRenderedFeatures(e.point, { layers: [layerId] });
      //   this.map.getCanvas().style.cursor = features.length ? "pointer" : "";

      //   hoverFeatures.forEach((feature) => {
      //     this.map.setFeatureState(feature, { hover: false });
      //   });

      //   if (features.length) {
      //     features.forEach((feature) => {
      //       this.map.setFeatureState(feature, { hover: true });
      //     });
      //     hoverFeatures = features;
      //   }
      // });

      // this.map.on("mouseleave", layerId, () => {
      //   this.map.getCanvas().style.cursor = "";
      //   hoverFeatures.forEach((feature) => {
      //     this.map.setFeatureState(
      //       {
      //         source: feature.source,
      //         sourceLayer: feature.sourceLayer,
      //         id: feature.id,
      //       },
      //       { hover: false }
      //     );
      //   });
      //   hoverFeatures = [];
      // });

      // this.map.on("click", (e) => {
      //   let features = this.map.queryRenderedFeatures(e.point, { layers: [layerId] });
      //   if (features.length) {
      //     let feature = features[0];
      //     let currentState = this.map.getFeatureState(feature);
      //     if (currentState.select) {
      //       this.map.setFeatureState(feature, { select: false });
      //     } else {
      //       this.map.setFeatureState(feature, { select: true });
      //     }
      //   }
      // });

      // Dependent.set("building-id", layerId);
    }
  }

  addBuilding(
    id?: string,
    options?: {
      url: string;
      sourceLayer: string;
      rangeColor?: string;
      selectColor?: string;
      buildColor?: any[];
      minzoom?: number;
      heightScale?: number;
      opacity?: number;
    }
  ) {
    let layerId = id || "m-building";
    let initOptions = {
      rangeColor: "#f00",
      selectColor: "#ADD8E6",
      hoverColor: "#ADD8E6",
      buildColor: [0, "#fff", 50, "#ff0", 100, "#f00"],
      minzoom: 14,
      heightScale: 1,
      opacity: 1,
      ...options,
    };

    if (!this.map.getLayer(layerId)) {
      const {
        rangeColor,
        selectColor,
        hoverColor,
        buildColor,
        heightScale,
        minzoom,
        url,
        sourceLayer,
        opacity,
      } = initOptions;

      const config = {
        minzoom: minzoom,
        paint: {
          "fill-extrusion-color": [
            "case",
            ["==", ["feature-state", "select"], true],
            selectColor,
            ["==", ["feature-state", "range"], true],
            rangeColor,
            ["==", ["feature-state", "hover"], true],
            hoverColor,
            [
              "interpolate",
              ["linear"],
              ["to-number", ["get", "Height"]], // 获取建筑高度数值
              ...buildColor, // 插值颜色
            ],
          ],
          "fill-extrusion-height": [
            "interpolate",
            ["linear"],
            ["zoom"],
            minzoom,
            0,
            minzoom + 1,
            ["*", ["to-number", ["get", "Height"]], heightScale],
          ],
          "fill-extrusion-base": [
            "interpolate",
            ["linear"],
            ["zoom"],
            minzoom,
            0,
            minzoom + 1,
            0,
          ],
          "fill-extrusion-opacity": opacity,
        },
      };
      this.map.addSource(layerId, {
        type: "vector",
        scheme: "tms",
        tiles: [url],
      });

      this.map.addLayer({
        id: layerId,
        source: layerId,
        "source-layer": sourceLayer,
        type: "fill-extrusion",
        ...config,
      } as any);
    }
  }

  showBuilding(id = "m-building") {
    if (this.map.getLayer(id)) {
      this.map.setLayoutProperty(id, "visibility", "visible");
    }
  }

  hiddenBuilding(id = "m-building") {
    if (this.map.getLayer(id)) {
      this.map.setLayoutProperty(id, "visibility", "none");
    }
  }

  removeBuilding(id = "m-building") {
    if (this.map.getLayer(id)) {
      this.map.removeLayer(id);
      this.map.removeSource(id);
      this.map.off("zoomend", this.buildingZoomHandle);
    }
  }

  addTerrain(url: string) {
    this.map.addSource("terrain", {
      type: "raster-dem",
      tiles: [url],
      tileSize: 256,
      maxzoom: 13,
    });
    this.map.setTerrain({
      source: "terrain",
      exaggeration: 1,
    });
  }

  removeTerrain() {
    this.map.setTerrain(null);
  }

  load3DTiles(
    id: string,
    url: string = this.mapSource.GeovisWhiteModel,
    cb?: (tileset: any) => void
  ) {
    // if (!this.deckOverlayer) {
    //   let deckOverlay: any = new MapboxOverlay({
    //     interleaved: true,
    //     layers: [],
    //   });
    //   this.map.addControl(deckOverlay);
    //   Dependent.set(this.mapId + "_deckOverlayer", deckOverlay, true);
    // }
    // const layers = this.deckOverlayer._props.layers;
    // this.deckOverlayer.setProps({
    //   layers: [
    //     ...layers,
    //     new Tile3DLayer({
    //       id: id,
    //       name: "buildname",
    //       data: url,
    //       loader: Tiles3DLoader,
    //       // parameters: {
    //       //   depthWriteEnabled: true,
    //       //   depthTest: true,
    //       // },
    //       opacity: 1,
    //       loadOptions: {
    //         opacity: 1.0,
    //       },
    //       onTileError: (err: any) => {
    //         console.log(err);
    //       },
    //       onTilesetLoad: (tileset: any) => {
    //         cb && cb(tileset)
    //         tileset.setProps({ maximumScreenSpaceError: 100 })
    //         // tileset.maximumScreenSpaceError = 100;
    //       },
    //     }),
    //   ],
    // });
    // return this.deckOverlayer;
  }

  remove3DTiles(id: string) {
    const decklayers = this.deckOverlayer._props.layers;
    for (let i = 0; i < decklayers.length; i++) {
      if (decklayers[i].id.indexOf(id) !== -1) {
        decklayers.splice(i, 1);
        i--;
      }
    }
    this.deckOverlayer.setProps({ decklayers });
    this.map.triggerRepaint();
  }

  addBuild3dTiles(
    id = "m-building",
    url: string = this.mapSource.GeovisWhiteModel
  ) {
    this.load3DTiles(id, url);
  }

  removeBuild3dTiles(id = "m-build") {
    this.remove3DTiles(id);
  }

  setBuildingStyleByRange(
    options: {
      point: number[];
      layerId?: string[];
      radius?: number;
      showBbox?: boolean;
    },
    cb?: (features?: any[]) => void
  ) {
    options = {
      layerId: [this.buildingId],
      radius: 20,
      showBbox: true,
      ...options,
    };

    const { point, layerId, radius, showBbox } = options;

    this.resetBuildingStyle();

    const bufferedCircle = turf.buffer(turf.point(point), radius, {
      units: "meters",
    });

    const bbox = turf.bbox(bufferedCircle);
    // if (showBbox && this.threebox) {
    //   if (!this.buildingSphere) {
    //     this.buildingSphere = this.threebox
    //       .sphere({
    //         radius,
    //         adjustment: { x: 0, y: 0, z: 0 },
    //         units: "meters",
    //         anchor: "center",
    //         color: "#00f",
    //         bbox: true,
    //         transparent: true,
    //         opacity: 0.2,
    //         material: "MeshBasicMaterial",
    //       })
    //       .setCoords(point);
    //     this.threebox.add(this.buildingSphere);
    //   } else {
    //     this.buildingSphere.setCoords(point);
    //   }
    // }

    let min = this.map.project([bbox[0], bbox[3]]);
    let max = this.map.project([bbox[2], bbox[1]]);
    let features = this.map.queryRenderedFeatures([min, max], {
      layers: layerId,
    });

    features.forEach((feature) => {
      this.map.setFeatureState(
        {
          source: feature.source,
          sourceLayer: feature.sourceLayer,
          id: feature.id,
        },
        { range: true }
      );
    });

    cb && cb(features);
  }

  resetBuildingStyle(features?: any[]) {
    if (!features) {
      // features = this.map.queryRenderedFeatures({ layers: [this.buildingId] });
    }
    features.forEach((feature) => {
      this.map.setFeatureState(
        {
          source: feature.source,
          sourceLayer: feature.sourceLayer,
          id: feature.id,
        },
        { range: false }
      );
    });
  }

  addLonLabel() {
    let mapZoom = this.map.getZoom();
    let interval =
      mapZoom > 7
        ? 1
        : mapZoom > 6
        ? 2
        : mapZoom > 5
        ? 5
        : mapZoom > 4
        ? 10
        : mapZoom > 3
        ? 15
        : 30;
    let lableFeatureList = [];
    let lineFeatureList = [];
    for (let i = -180; i < 180; i += interval) {
      let lableName =
        i.toString() + "°" + (i < 0 && i > -180 ? "W" : i > 0 ? "E" : "");
      let lableFeature = {
        type: "Feature",
        properties: {
          Name: lableName,
        },
        geometry: {
          type: "Point",
          coordinates: [i, this.map.getBounds().getNorthEast().lat],
        },
      };
      lableFeatureList.push(lableFeature);

      let lineFeature = {
        type: "Feature",
        properties: {
          Name: "",
        },
        geometry: {
          type: "LineString",
          coordinates: [
            [i, this.map.getBounds().getNorthEast().lat],
            [i, this.map.getBounds().getSouthWest().lat],
          ],
        },
      };
      lineFeatureList.push(lineFeature);
    }

    let lineSource = {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        name: "lonLine",
        features: lineFeatureList,
      },
    };
    this.map.addSource("sourceNetLonLine", lineSource as any);
    this.map.addLayer({
      id: "layerNetLonLine",
      type: "line",
      source: "sourceNetLonLine",
      layout: {
        "line-cap": "round",
      },
      paint: {
        "line-color": "blue",
        "line-width": 1,
      },
    });

    let lableSource = {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        name: "lngLable",
        features: lableFeatureList,
      },
    };
    this.map.addSource("sourceNetLonLabel", lableSource as any);
    this.map.addLayer({
      id: "layerNetLonLabel",
      type: "symbol",
      source: "sourceNetLonLabel",
      layout: {
        visibility: "visible",
        "text-field": ["get", "Name"],
        "text-variable-anchor": ["top"],
        "text-radial-offset": 0.5,
        "text-justify": "auto",
        "text-size": 16,
      },
      paint: {
        "text-color": "black",
        "text-halo-width": 2,
        "text-halo-color": "white",
      },
    });
  }

  addLatLabel(interval: number) {
    let lableFeatureList = [];
    let lineFeatureList = [];

    for (let i = -90; i < 90; i += interval) {
      if (i < -85 || i > 85) continue;
      let lableName = i.toString() + "°" + (i < 0 ? "S" : i > 0 ? "N" : "");

      let lableFeature = {
        type: "Feature",
        properties: {
          Name: lableName,
        },
        geometry: {
          type: "Point",
          coordinates: [this.map.getBounds().getSouthWest().lng, i],
        },
      };

      let lineFeature = {
        type: "Feature",
        properties: {
          Name: "",
        },
        geometry: {
          type: "LineString",
          coordinates: [
            [this.map.getBounds().getSouthWest().lng, i],
            [this.map.getBounds().getNorthEast().lng, i],
          ],
        },
      };
      lableFeatureList.push(lableFeature);
      lineFeatureList.push(lineFeature);
    }

    let lineSource = {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        name: "latLine",
        features: lineFeatureList,
      },
    };
    this.map.addSource("sourceNetLatLine", lineSource as any);
    this.map.addLayer({
      id: "LayerNetLatLine",
      type: "line",
      source: "sourceNetLatLine",
      layout: {
        "line-cap": "round",
      },
      paint: {
        "line-color": "blue",
        "line-width": 1,
      },
    });

    let lableSource = {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        name: "latLable",
        features: lableFeatureList,
      },
    };
    this.map.addSource("sourceNetLatLabel", lableSource as any);
    this.map.addLayer({
      id: "layerNetLatLabel",
      type: "symbol",
      source: "sourceNetLatLabel",
      layout: {
        visibility: "visible",
        "text-field": ["get", "Name"],
        "text-variable-anchor": ["left"],
        "text-radial-offset": 0.5,
        "text-justify": "auto",
        "text-size": 16,
      },
      paint: {
        "text-color": "black",
        "text-halo-width": 2,
        "text-halo-color": "white",
      },
    });
  }

  addNet(step: number) {
    let mapZoom = this.map.getZoom();
    let interval =
      mapZoom > 7
        ? 1
        : mapZoom > 6
        ? 2
        : mapZoom > 5
        ? 5
        : mapZoom > 4
        ? 10
        : mapZoom > 3
        ? 15
        : 30;

    this.addLonLabel();
    this.addLatLabel(5);

    const zoomHandle = () => {
      if (this.map.getLayer("layerNetLonLabel")) {
        this.map.removeLayer("layerNetLonLabel");
        this.map.removeSource("sourceNetLonLabel");

        this.map.removeLayer("layerNetLonLine");
        this.map.removeSource("sourceNetLonLine");
      }

      if (this.map.getLayer("layerNetLatLabel")) {
        this.map.removeLayer("layerNetLatLabel");
        this.map.removeSource("sourceNetLatLabel");

        this.map.removeLayer("LayerNetLatLine");
        this.map.removeSource("sourceNetLatLine");
      }

      this.addLonLabel();
      this.addLatLabel(5);
    };
    this.map.on("zoomend", zoomHandle);
  }

  getCenter() {
    const center = this.map.getCenter();
    const zoom = this.map.getZoom();
    const bearing = this.map.getBearing();
    const pitch = this.map.getPitch();
    return {
      center,
      zoom,
      bearing,
      pitch,
    };
  }

  addTextCanvas(gl: WebGL2RenderingContext) {
    let mapCanvas = this.map.getCanvasContainer();
    let canvas = document.createElement("canvas");
    canvas.id = "m-label-canvas";
    canvas.className = "m-label-canvas";
    canvas.style.fontFamily = "WindArrow";
    mapCanvas.appendChild(canvas);

    this.initWindArrowBug(canvas);

    this.resizeLabelCanvas(canvas, gl.canvas);
    const ctx = canvas.getContext("2d")!;
    this.map.on("resize", () => {
      this.resizeLabelCanvas(canvas, gl.canvas);
    });
    return ctx;
  }

  initWindArrowBug(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#f00";
    ctx.font = `bold 30px WindArrow`;
    ctx.fillText("", 100, 100);
  }

  resizeLabelCanvas(canvas: any, glCanvas: any) {
    canvas.width = glCanvas.width;
    canvas.height = glCanvas.height;
    canvas.style.width = glCanvas.style.width;
    canvas.style.height = glCanvas.style.height;
  }

  renderFluctuation(
    shaderInfo: any,
    gl: WebGL2RenderingContext,
    matrix: number[]
  ) {
    const {
      program,
      vao,
      u_matrix,
      textureIndex,
      indexData,
      texture,
      legendTexture,
      cb,
    } = shaderInfo;
    gl.useProgram(program);
    gl.uniformMatrix4fv(u_matrix, false, matrix);

    gl.activeTexture(gl.TEXTURE0 + textureIndex);
    gl.bindTexture(gl.TEXTURE_3D, texture);

    gl.activeTexture(gl.TEXTURE0 + textureIndex + 1);
    gl.bindTexture(gl.TEXTURE_2D, legendTexture);

    // gl.enable(gl.BLEND);
    // gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    // gl.clear(gl.STENCIL_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST);

    gl.bindVertexArray(vao);
    gl.drawElements(gl.TRIANGLES, indexData.length, gl.UNSIGNED_INT, 0);

    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(null);

    cb && cb("renderOver");
  }

  getLabelPosition(pos: number[], matrix: number[]) {
    const xyz = mapboxgl.MercatorCoordinate.fromLngLat(
      [pos[0], pos[1]],
      pos[2] || 0
    );
    let result = [];
    const x = xyz.x,
      y = xyz.y,
      z = xyz.z || 0,
      s = pos[3] || 1;
    result[0] = matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12] * s;
    result[1] = matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13] * s;
    result[2] = matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14] * s;
    result[3] = matrix[3] * x + matrix[7] * y + matrix[11] * z + matrix[15] * s;
    return result;
  }

  /**
   *
   * 绘制文字
   * @param {{x: number, y: number, z: number}[]} data
   * @param {*} matrix
   * @memberof YMapbox
   */
  renderText(data: ITextPos[], style: any, matrix: any, info: any) {
    if (!data || !data.length) return;
    let ctx = this.webglInfo.textContext!;

    const halfIconWidth = data[0].icon ? data[0].icon.width / 2 : 0;
    const halfIconHeight = data[0].icon ? data[0].icon.height / 2 : 0;

    for (let i = 0, len = data.length; i < len; i++) {
      if (data[i].icon) {
        let pos = this.getLabelPosition(
          [data[i].pos[0], data[i].pos[1], data[i].pos[2]],
          matrix
        );
        (pos[0] /= pos[3]), (pos[1] /= pos[3]);

        let rotate = 0;
        if (
          info.data2 &&
          info.data2[i] &&
          info.data[i] &&
          info.data2[i].wd !== info.data[i].wd
        ) {
          rotate =
            ((info.mixStep * (info.data2[i].wd - info.data[i].wd) +
              info.data[i]!.wd) *
              Math.PI) /
            180;
        } else {
          rotate = (data[i].wd! * Math.PI) / 180;
        }

        let x = (0.5 * pos[0] + 0.5) * ctx.canvas.width;
        let y = (-0.5 * pos[1] + 0.5) * ctx.canvas.height;
        ctx.shadowBlur = style.shadowBlur;
        ctx.shadowColor = style.shadowColor;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotate);
        ctx.translate(-x, -y);
        ctx.drawImage(data[i].icon!, x - halfIconWidth, y - halfIconHeight);

        ctx.restore();
      }
      if (data[i].ttf) {
        let pos = this.getLabelPosition(
          [data[i].pos[0], data[i].pos[1], data[i].pos[2]],
          matrix
        );
        (pos[0] /= pos[3]), (pos[1] /= pos[3]);

        let rotate = 0;
        if (
          info.data2 &&
          info.data2[i] &&
          info.data[i] &&
          info.data2[i].wd !== info.data[i].wd
        ) {
          const tem = info.data2[i].wd - info.data[i].wd;
          let degree = 0;
          if (tem > 180) {
            degree = -(360 - info.data2[i].wd + info.data[i].wd);
          } else if (tem < -180) {
            degree = 360 + info.data2[i].wd - info.data[i].wd;
          } else {
            degree = tem;
          }

          rotate = ((info.mixStep * degree + info.data[i]!.wd) * Math.PI) / 180;
        } else {
          rotate = (data[i].wd! * Math.PI) / 180;
        }

        const size = style.fontSize || "30px";

        ctx.save();
        let x = (0.5 * pos[0] + 0.5) * ctx.canvas.width;
        let y = (-0.5 * pos[1] + 0.5) * ctx.canvas.height;
        if (data[i].text) {
          x = x - 12;
        }
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowBlur = style.shadowBlur;
        ctx.shadowColor = style.shadowColor;
        ctx.fillStyle = data[i].color || style.fontColor;
        ctx.font = `bold ${size} WindArrow`;
        ctx.translate(x, y);
        ctx.rotate(rotate);
        ctx.translate(-x, -y);
        ctx.fillText(data[i].ttf!, x, y);
        ctx.restore();
      }
      if (data[i].text) {
        let pos = this.getLabelPosition(
          [data[i].pos[0], data[i].pos[1], data[i].pos[2]],
          matrix
        );
        (pos[0] /= pos[3]), (pos[1] /= pos[3]);
        let x = (0.5 * pos[0] + 0.5) * ctx.canvas.width;
        let y = (-0.5 * pos[1] + 0.5) * ctx.canvas.height;

        if (data[i].text) {
          x = x + 12;
        }
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.shadowBlur = style.shadowBlur;
        ctx.shadowColor = style.shadowColor;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
        ctx.fillStyle = data[i].color || style.fontColor;
        ctx.font = `400 ${style.fontSize || "14px"} 微软雅黑`;
        ctx.fillText(data[i].text, x, y);
      }
    }
  }

  distance(e: { x: number; y: number; z: number }, t: any) {
    return Math.sqrt(
      (e.x - t.x) * (e.x - t.x) +
        (e.y - t.y) * (e.y - t.y) +
        (e.z - t.z) * (e.z - t.z)
    );
  }

  renderGridLayer(drawInfo: any, gl: WebGL2RenderingContext, matrix: number[]) {
    const {
      program,
      lineProgram,
      shaderInfo,
      lineShaderInfo,
      texture,
      legendTexture,
      clipTexture,
      vao,
      textureIndex,
      levels,
      sectionInfo,
      isMultipleHeight,
      isShowHeightBorder,
      isAreaMultipleHeight,
      clipVao,
      clipNumber,
      type,
    } = drawInfo;
    gl.useProgram(program);
    gl.uniformMatrix4fv(shaderInfo.u_matrix, false, matrix);

    gl.activeTexture(gl.TEXTURE0 + textureIndex);
    gl.bindTexture(gl.TEXTURE_3D, texture);

    gl.activeTexture(gl.TEXTURE0 + textureIndex + 1);
    gl.bindTexture(gl.TEXTURE_2D, legendTexture);

    if (clipTexture) {
      gl.activeTexture(gl.TEXTURE0 + textureIndex + 2);
      gl.bindTexture(gl.TEXTURE_2D, clipTexture);
    }

    gl.clear(gl.STENCIL_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST);

    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(10000.0, 1.0);

    if (clipNumber.length) {
      gl.enable(gl.STENCIL_TEST);
      gl.clear(gl.STENCIL_BUFFER_BIT);
      gl.colorMask(false, false, false, false);
      gl.stencilMask(0xff);
      gl.stencilFunc(gl.ALWAYS, 1, 0xff);
      gl.stencilOp(gl.REPLACE, gl.REPLACE, gl.REPLACE);

      gl.useProgram(lineProgram);
      gl.uniformMatrix4fv(lineShaderInfo.u_matrix, false, matrix);

      for (let i = 0; i < clipNumber.length; i++) {
        gl.bindVertexArray(clipVao[i]);
        gl.drawElements(gl.TRIANGLES, clipNumber[i], gl.UNSIGNED_SHORT, 0);
      }

      gl.colorMask(true, true, true, true);
      gl.stencilFunc(gl.EQUAL, 1, 0xff);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
    }

    if ((isMultipleHeight || isAreaMultipleHeight) && levels.length) {
      gl.useProgram(lineProgram);
      gl.uniformMatrix4fv(lineShaderInfo.u_matrix, false, matrix);
      if (isShowHeightBorder) {
        gl.useProgram(lineProgram);
        gl.bindVertexArray(sectionInfo.lineVao);
        gl.drawArrays(gl.LINES, 0, sectionInfo.lineCount);
      }
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      for (let i = 0, len = levels.length; i < len; i++) {
        gl.drawArrays(gl.TRIANGLE_STRIP, i * 4, 4);
      }
    } else {
      gl.useProgram(program);
      gl.bindVertexArray(vao);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    if (
      ["morePoint", "cross"].indexOf(sectionInfo.type) > -1 &&
      sectionInfo.center.length
    ) {
      let camera = this.map.getFreeCameraOptions().position;

      let sortSection = sectionInfo.center.sort(
        (
          a: { x: number; y: number; z: number },
          b: { x: number; y: number; z: number }
        ) => {
          const tem = this.distance(a, camera);
          return this.distance(b, camera) - tem;
        }
      );

      gl.useProgram(lineProgram);
      gl.uniformMatrix4fv(lineShaderInfo.u_matrix, false, matrix);

      sortSection.forEach((item: { index: any }) => {
        gl.useProgram(program);
        gl.bindVertexArray(sectionInfo.vao);
        gl.drawArrays(gl.TRIANGLE_STRIP, item.index * 4, 4);

        if (isShowHeightBorder) {
          gl.useProgram(lineProgram);
          gl.bindVertexArray(sectionInfo.lineVao);
          gl.drawArrays(gl.LINES, 0, sectionInfo.lineCount);
        }
      });
    }

    if (["rotate"].indexOf(sectionInfo.type) > -1) {
      gl.useProgram(program);
      gl.bindVertexArray(sectionInfo.vao);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.useProgram(lineProgram);
      gl.uniformMatrix4fv(lineShaderInfo.u_matrix, false, matrix);

      if (isShowHeightBorder) {
        gl.useProgram(lineProgram);
        gl.bindVertexArray(sectionInfo.lineVao);
        gl.drawArrays(gl.LINES, 0, sectionInfo.lineCount);
      }
    }
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    // gl.disable(gl.STENCIL_TEST)
    gl.bindVertexArray(null);
  }

  /**
   *
   * z值大的后渲染
   * @memberof YMapbox
   */
  addCustomLayer() {
    this.map.addLayer({
      id: "customWebglLayer",
      type: "custom",
      renderingMode: "3d",
      onAdd: (_map: mapboxgl.Map, gl: WebGL2RenderingContext) => {
        const textContext = this.addTextCanvas(gl);
        Dependent.set(
          this.mapId + "_webglInfo",
          { ...this.yWebglInfo, gl, textContext },
          true
        );
      },
      render: (gl: WebGL2RenderingContext, matrix: number[]) => {
        const { layerIndex, gridLayer, grid1Layer, fluctuationLayer } =
          this.webglInfo;
        if (gridLayer.length) {
          // const cameraPosition = this.map.getFreeCameraOptions().position!;
          gridLayer.sort((a, b) => (a.pane > b.pane ? 1 : -1));
          for (let i = 0, len = gridLayer.length; i < len; i++) {
            if (gridLayer[i].visibility && !gridLayer[i].isError) {
              this.renderGridLayer(gridLayer[i], gl, matrix);
            }
          }
        }

        if (fluctuationLayer.length) {
          fluctuationLayer.sort((a, b) => (a.pane > b.pane ? 1 : -1));
          for (let i = 0, len = fluctuationLayer.length; i < len; i++) {
            if (
              fluctuationLayer[i].visibility &&
              !fluctuationLayer[i].isError
            ) {
              this.renderFluctuation(fluctuationLayer[i], gl, matrix);
            }
          }
        }

        const textLayer = this.webglInfo.textLayer;
        let ctx = this.webglInfo.textContext!;
        if (textLayer.length) {
          this.webglInfo.textContext!.clearRect(
            0,
            0,
            ctx.canvas.width,
            ctx.canvas.height
          );
          for (let i = 0, len = textLayer.length; i < len; i++) {
            this.renderText(
              textLayer[i].data,
              textLayer[i].style,
              matrix,
              textLayer[i]
            );
          }
        } else {
          this.webglInfo.textContext!.clearRect(
            0,
            0,
            ctx.canvas.width,
            ctx.canvas.height
          );
        }
      },
      onRemove: (_map: mapboxgl.Map, gl: WebGL2RenderingContext) => {},
    });
    if (!this.options.singleStyle && this.options.mapType?.includes("windy")) {
      this.map.moveLayer("customWebglLayer", "windy");
    }
    Dependent.set("customLayerId", "customWebglLayer");
  }

  initVectorMap() {
    const { isDem, load } = this.options;
    this.yMap = new mapboxgl.Map({ ...this.options });
    this.yMap.on("load", (e: mapboxgl.MapboxEvent) => {
      this.yMap?.addSource("mapbox-dem", {
        type: "raster-dem",
        url: "mapbox://mapbox.mapbox-terrain-dem-v1",
      });
      if (isDem) this.loadDem();
      this.initEvent();
      load && load(e.target);
    });
  }

  /**
   * 设置大气效果
   *
   * @returns
   * @memberof YMapbox
   */
  setFog(
    option: any = {
      color: "#8ecae6",
      highColor: "#219ebc",
      spaceColor: "#ffffff",
      starIntensity: 0,
      range: [4, 7],
      horizonBlend: 0.1,
    }
  ) {
    let hour = new Date().getHours();
    if (hour >= 20 || hour <= 6) {
      option = {
        range: [4, 7],
        color: "rgba(0, 0, 0, 1)",
        highColor: "rgba(36, 92, 223, 1)",
        horizonBlend: 0.1,
        spaceColor: "#023047",
        starIntensity: 0.8,
      };
    }

    this.yMap?.setFog(option as any);
  }

  /**
   *
   * 加载高程数据
   * @returns
   * @memberof YMapbox
   */
  loadDem(exaggeration: number = 1) {
    this.yMap?.setTerrain({ source: "mapbox-dem", exaggeration });
  }

  /**
   *
   * 删除高程数据
   * @returns
   * @memberof YMapbox
   */
  delDem() {
    this.yMap?.setTerrain(null);
    // this.yMap?.getSource('mapbox-dem') && this.yMap?.removeSource('mapbox-dem')
  }

  /**
   *
   * 绑定事件
   * @memberof YMapbox
   */
  private initEvent() {
    if (!this.yMap) return;

    let marker: mapboxgl.Marker;
    if (this.intiOptions!.showMarker) {
      marker = new mapboxgl.Marker({
        scale: 0.4,
      })
        .setLngLat([0, 0])
        .addTo(this.yMap!);
    }
    this.yMap.on("click", (e) => {
      if (this.intiOptions!.isShowClickResult) {
        console.log(
          `鼠标经纬度：${e.lngLat.lng}, ${
            e.lngLat.lat
          }, zoom: ${this.yMap?.getZoom()}, pitch: ${this.yMap?.getPitch()}, bearing: ${this.yMap?.getBearing()},`
        );
        // console.log(this.mercatorCoordinateFromLngLat([e.lngLat]));

        let center = this.getCenter();
        console.log(
          "中心点经纬度：" + center.center.lng + "," + center.center.lat
        );
      }
      if (this.intiOptions!.showMarker) {
        marker.setLngLat(e.lngLat);
      }
    });
  }

  addMouseMoveShowLonlat(divId: string) {
    const div = document.getElementById(divId);
    if (!div) return;
    this.yMap?.on("mousemove", (e) => {
      const unitLon = e.lngLat.lng - 180 < 0 ? "E" : "W";
      const unitLat = e.lngLat.lat > 0 ? "N" : "S";
      div.innerHTML = `
        <span>经度：${e.lngLat.lng.toFixed(
          2
        )}${unitLon}</span> <span>纬度：${e.lngLat.lat.toFixed(
        2
      )}${unitLat}</span>`;
    });
  }

  /**
   *
   * 切换底图
   * @param {mapType[]} mapType
   * @memberof YMapbox
   */
  changeMap(mapType: mapType[], isCacheMapType = true) {
    mapType = mapType.reverse();
    this.options.mapType?.map((type) => {
      this.yMap?.getLayer(type) && this.yMap?.removeLayer(type);
      this.yMap?.getSource(type) && this.yMap?.removeSource(type);
      this.options.mapType = [];
    });
    let isWindy = false;
    const flag = arraysEqual(this.cacheMapType, mapType);
    if (flag) {
      this.isChangeMapByZoom = true;
    } else {
      if (!isCacheMapType) {
        this.isChangeMapByZoom = true;
      } else {
        this.isChangeMapByZoom = false;
      }
    }

    for (let type of mapType) {
      if (!type) continue;
      let tiles = [this.mapSource[type]];
      if (type.indexOf("TianDiTu") > -1) {
        tiles = [this.mapSource[type] + this.options.tdtTk];
      }
      if (type.indexOf("Geovis.") > -1) {
        tiles = [
          this.mapSource[type] +
            `&secretId=${this.options.geovisTokenInfo.secretId}&clientId=${this.options.geovisTokenInfo.clientId}&expireTime=${this.options.geovisTokenInfo.expireTime}&sign=${this.options.geovisTokenInfo.sign}`,
        ];
      }
      this.yMap?.addSource(type, {
        type: "raster",
        tileSize: 256,
        tiles,
        maxzoom: maxzoomList[type] || 18,
        // crossOrigin: "anonymous",
      });
      this.yMap?.addLayer({
        id: type,
        type: "raster",
        source: type,
      });
      if (type === "windy") isWindy = true;
      this.options.mapType?.push(type);
      this.yMap?.moveLayer(type, this.map.getStyle().layers[0].id);
    }

    if (mapType.length > 1) {
      if (isWindy) {
        this.yMap?.moveLayer(this.customLayerId, "windy");
      } else {
        this.yMap?.moveLayer(
          this.customLayerId,
          this.map.getStyle().layers[1].id
        );
      }
    } else {
      if (isWindy) {
        this.yMap?.moveLayer(this.customLayerId, "windy");
      } else {
        this.yMap?.moveLayer(
          this.map.getStyle().layers[0].id,
          this.customLayerId
        );
      }
    }
  }
}

export default YMapbox;
