/*
 * @FilePath: index.ts
 * @Author: wanglx
 * @Date: 2023-12-31 17:23:10
 * @LastEditors: wanglx
 * @LastEditTime: 2025-02-17 10:59:26
 * @Description:
 */
import BaseLayer from "../../baseLayer";
import MapboxDraw, { DrawCreateEvent } from "@mapbox/mapbox-gl-draw";
import * as turf from "@turf/turf";
import { IDrawOptions, drawDefaultoption } from "./config";
import DrawRectangle from "./DrawRectangle";
import DrawCircle from "./DrawCircle";
import DrawFreePolygon from "./DrawFreePolygon";
// import { CircleMode, DragCircleMode, DirectMode, SimpleSelectMode } from "../../lib/mapbox-gl-draw-circle";
// import DrawArrow from "./DrawArrow";
import { DrawStyleOptionsType } from "./interface";
// import SimpleSelectWithoutMiddleVertexMode from "./simpleSelect";

import { point, distance, midpoint, bearing } from "@turf/turf";

interface ICallback {
  drawOver?: (feature: GeoJSON.Feature) => void;
  analysisOver?: (feature: GeoJSON.Feature | null) => void;
  actionable?: (e: any) => void;
}

type TAnalysis = "draw_union" | "draw_diff" | "draw_intersect";

class DrawLayer extends BaseLayer {
  constructor(
    public cb?: ICallback,
    public drawStyleOptions?: Partial<DrawStyleOptionsType>
  ) {
    super("draw");
    this.isGo();
    this.drawStyleOption = { ...drawDefaultoption, ...drawStyleOptions };
  }

  addTo(mapId?: string) {
    this.bindMap(mapId);
    this.render();
    return this;
  }

  drawControl: MapboxDraw | undefined;
  private mode: string = "simple_select";
  private featureList: any[] = [];
  private drawStyleOption: DrawStyleOptionsType;
  analysisResult: any = null;
  analysisType = ["draw_union", "draw_diff", "draw_intersect"];
  defaultDrawOptions: IDrawOptions = {
    analysisDrawMethod: "draw_rectangle",
  };

  listener: any;
  isMore = false;

  clickHandle: any;
  dbclickHandle: any;

  lonlatArr: [number, number][] = [];

  setDrawStyle(info: Partial<DrawStyleOptionsType>) {
    this.drawStyleOption = { ...this.drawStyleOption, ...info };
  }

  set drawOptions(info: Partial<IDrawOptions>) {
    this.defaultDrawOptions = { ...this.defaultDrawOptions, ...info };
  }

  render() {
    this.drawControl = new MapboxDraw({
      displayControlsDefault: false,
      keybindings: false,
      boxSelect: false,
      touchEnabled: false,
      clickBuffer: 0,
      userProperties: true,
      controls: {
        point: true,
        line_string: true,
        polygon: true,
        trash: true,
      },
      styles: [
        // 设置点的样式
        {
          id: "points-are-blue",
          type: "circle",
          filter: [
            "all",
            ["==", "$type", "Point"],
            ["==", "meta", "feature"],
            ["==", "active", "false"],
          ],

          paint: {
            "circle-radius": this.drawStyleOption.iconSize,
            "circle-color": this.drawStyleOption.textColor,
          },
        },
        // 设置选中的点的样式
        {
          id: "highlight-active-points",
          type: "circle",
          filter: [
            "all",
            ["==", "$type", "Point"],
            ["==", "meta", "feature"],
            ["==", "active", "true"],
          ],
          paint: {
            "circle-radius": this.drawStyleOption.iconSize! + 3,
            "circle-color": this.drawStyleOption.textColor,
          },
        },
        // 设置面样式
        {
          id: "gl-draw-polygon-fill",
          type: "fill",
          filter: ["all", ["==", "$type", "Polygon"], ["!=", "mode", "static"]],
          paint: {
            //设置绘制面时显示的填充颜色及透明度
            "fill-color": this.drawStyleOption.fillColor,
            "fill-outline-color": this.drawStyleOption.fillColor,
            "fill-opacity": this.drawStyleOption.fillOpacity,
          },
        },
        {
          id: "gl-draw-polygon-stroke-active",
          type: "line",
          // filter: ['all', ['==', '$type', 'Polygon'], ['!=', 'mode', 'static']],
          layout: {
            "line-cap": "round",
            "line-join": "round",
          },
          paint: {
            //设置绘制面时显示的描边颜色、线条类型、宽度
            "line-color": this.drawStyleOption.lineColor,
            "line-dasharray": [0.2, 2],
            "line-width": this.drawStyleOption.lineWidth,
          },
        },
        {
          id: "gl-draw-polygon-and-line-vertex-halo-active",
          type: "circle",
          filter: [
            "all",
            ["==", "meta", "vertex"],
            ["==", "$type", "Point"],
            ["!=", "mode", "static"],
          ],
          paint: {
            //设置绘制面时显示的转折点的大小，边框颜色
            "circle-radius": 5,
            "circle-color": "#fff",
          },
        },
        {
          id: "gl-draw-polygon-and-line-vertex-active",
          type: "circle",
          filter: [
            "all",
            ["==", "meta", "vertex"],
            ["==", "$type", "Point"],
            ["!=", "mode", "static"],
          ],
          paint: {
            //设置绘制面时显示的转折点的大小，填充颜色
            "circle-radius": 3,
            "circle-color": "#705080",
          },
        },
      ],
      modes: {
        ...MapboxDraw.modes,
        draw_rectangle: DrawRectangle,
        drag_circle: DrawCircle,
        draw_free_polygon: DrawFreePolygon,
        // draw_circle: DrawCircle,
        // draw_arrow: DrawArrow,
        // draw_circle: CircleMode,
        // drag_circle: DragCircleMode,
        // direct_select: DirectMode,
        // simple_select: SimpleSelectMode,
        // simple_select: SimpleSelectWithoutMiddleVertexMode,
      },
    });

    this.map.addControl(this.drawControl);

    const tem = (e: DrawCreateEvent) => {
      this.lonlatArr = [];
      let mode = this.mode;
      this.cb && this.cb.drawOver && this.cb.drawOver(e.features[0]);
      if (this.analysisType.indexOf(mode) > -1) {
        this.analysis(e.features[0], this.mode as TAnalysis);
        mode = this.defaultDrawOptions.analysisDrawMethod;
      } else {
        this.featureList.push(e.features[0]);
      }

      if (this.isMore) {
        setTimeout(() => {
          this.drawControl && this.drawControl.changeMode(mode);
        }, 50);
      }
    };

    this.listener = tem;

    this.map.on("draw.create", tem.bind(this));

    this.cb &&
      this.cb.actionable &&
      this.map.on("draw.actionable", this.cb.actionable);

    MapboxDraw.modes.simple_select.onClick = (_state: any, e: any) => {
      if (e.featureTarget) {
        return (e.featureTarget as any).geometry;
      }
    };

    if (this.drawStyleOption.isMeasure) {
      this.map.addSource("f-measure", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: [],
        },
      });
      this.map.addLayer({
        id: "f-measure",
        type: "symbol",
        source: "f-measure",
        layout: {
          "text-field": "{value}",
          "text-rotate": ["get", "rotate"],
          "text-offset": [0, -0.75],
          "icon-allow-overlap": true, // 允许图标重叠
          "text-allow-overlap": true, // 允许文本重叠
        },
        paint: {
          "text-color": this.drawStyleOption.lineColor,
          "text-halo-color": "#000",
          "text-halo-width": 1,
          "text-halo-blur": 1,
        },
      });

      this.clickHandle = (e: any) => {
        if (this.mode === "draw_line_string") {
          this.lonlatArr.push([e.lngLat.lng, e.lngLat.lat]);
          let len = this.lonlatArr.length;
          if (len > 1) {
            const point1 = point(this.lonlatArr[len - 1]);
            const point2 = point(this.lonlatArr[len - 2]);
            const dist = distance(point1, point2, { units: "kilometers" });

            const mid = midpoint(point1, point2);
            let azimuth = bearing(point1, point2);

            if (azimuth < 0) {
              azimuth = azimuth + 90;
            } else {
              azimuth = azimuth - 90;
            }
            mid.properties!.value = dist.toFixed(2) + "km";
            mid.properties!.rotate = azimuth;

            const source: any = this.map.getSource("f-measure");
            const features = source._data.features;

            features.push(mid);

            source.setData({
              type: "FeatureCollection",
              features,
            });
          }
        }
      };

      this.map.on("click", this.clickHandle.bind(this));

      this.dbclickHandle = () => {
        this.lonlatArr = [];
      };
      this.map.on("dblclick", this.dbclickHandle.bind(this));
    }
  }

  removeLayer() {
    this.lonlatArr = [];
    this.map.removeControl(this.drawControl!);
    this.map.off("click", this.clickHandle);
    this.map.off("dblclick", this.dbclickHandle);
    this.drawControl = undefined;
    this.clearMeasure(true);
  }

  clickHandleFun(e: any) {}

  clearMeasure(isOver = false) {
    if (!isOver) {
      const source: any = this.map.getSource("f-measure");
      if (!source) return;
      source.setData({
        type: "FeatureCollection",
        features: [],
      });
    } else {
      if (this.map.getLayer("f-measure")) {
        this.map.removeLayer("f-measure");
        this.map.removeSource("f-measure");
      }
    }
  }

  // 选择绘制方式
  draw(mode: string, isMore = true) {
    if (!this.drawControl || !mode) return;
    this.isMore = isMore;
    if (this.analysisType.indexOf(mode) > -1) {
      this.mode = mode;
      this.drawControl.changeMode(
        this.defaultDrawOptions.analysisDrawMethod as string
      );
    } else {
      this.drawControl.changeMode(mode as any);
      this.mode = mode;
    }

    // 切换模式时恢复地图拖拽和双击缩放
    if (mode === "simple_select") {
      this.map.dragPan.enable();
      this.map.doubleClickZoom.enable();
    }
  }

  /**
   * @Date: 2023-09-06 18:11:27
   * @Description: 进行集合分析、相交分析
   * @param {any} feature
   * @param {*} type
   * @return {*}
   */
  analysis(feature: any, type: TAnalysis) {
    let analysisResult = null;
    if (!this.analysisResult) {
      analysisResult = feature;
      this.analysisResult = analysisResult;
      this.analysisResult.properties.drawId = analysisResult.id;
    } else {
      if (type === "draw_union") {
        analysisResult = turf.union(this.analysisResult, feature);
      } else if (type === "draw_diff") {
        // analysisResult = turf.difference(this.analysisResult, feature);
      } else if (type === "draw_intersect") {
        analysisResult = turf.intersect(this.analysisResult, feature);
      }
    }

    this.clear(this.analysisResult.properties.drawId);

    if (analysisResult) {
      const drawId = this.add(analysisResult!);
      analysisResult!.properties!.drawId = drawId![0];
      this.analysisResult = analysisResult;
    } else {
      this.analysisResult = null;
    }

    if (this.cb && this.cb.analysisOver) {
      this.cb && this.cb.analysisOver && this.cb.analysisOver(analysisResult);
    }

    return analysisResult;
  }

  isIntersect(feature1: any, feature2: any) {
    let is = turf.booleanDisjoint(feature1, feature2);
    if (!is) {
      return feature2;
    } else {
      return false;
    }
  }

  // 结束绘画
  colseDraw(type: "simple_select" | "over" = "over") {
    this.lonlatArr = [];

    if (!this.drawControl) return;
    this.mode = type;
    if (type === "over") {
      this.drawControl.trash();
    } else {
      this.drawControl.changeMode(type);
    }

    // 结束绘制时恢复地图拖拽和双击缩放
    this.map.dragPan.enable();
    this.map.doubleClickZoom.enable();
  }

  /**
   * @Date: 2023-09-06 15:22:45
   * @Description: 添加图形
   * @param {GeoJSON} geojson
   * @return {*}
   */
  add(geojson: GeoJSON.Feature | GeoJSON.FeatureCollection | GeoJSON.Geometry) {
    return this.drawControl?.add(geojson);
  }

  /**
   * 根据id清除绘制，不传参时清空所有
   * @param id?:string|string[] 获取到的feature的id或者id数组
   */
  clear(ids?: string | string[]) {
    this.lonlatArr = [];
    debugger;
    this.clearMeasure();
    if (!this.drawControl) return;
    if (ids) {
      this.drawControl?.delete(ids);
    } else {
      this.drawControl?.deleteAll();
      this.featureList = [];
      this.analysisResult = null;
    }

    // 清空时恢复地图拖拽和双击缩放
    this.map.dragPan.enable();
    this.map.doubleClickZoom.enable();
    // this.drawControl.trash();
  }

  /**
   * 获取当前绘图实例
   */
  getDrawControl() {
    return this.drawControl;
  }

  /**
   * 获取当前整体合成的geojson
   */

  getAll() {
    return this.drawControl?.getAll();
  }
}
export default DrawLayer;
