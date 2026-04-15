/*
 * @FilePath: Plot.ts
 * @Author: wanglx
 * @Date: 2025-02-14 17:22:29
 * @LastEditors: wanglx
 * @LastEditTime: 2025-02-14 17:22:31
 * @Description:
 */
import { LngLat, MapMouseEvent, GeoJSONSource } from "mapbox-gl";
import * as turf from "@turf/turf";
import { ClosedCurve } from "./Plot/CloseCurve";
import { FineArrow } from "./Plot/FineArrow";
import {
  PlotTypes,
  MouseEventType,
  PlotResult,
  PlotPoint,
  PlotEventType,
} from "./Plot/Plot.Types";
import { v4 as uuid } from "uuid";
import { FeatureCollection, GeoJsonProperties, Geometry } from "geojson";
import { GatheringPlace } from "./Plot/GatheringPlace";
import { DoubleArrow } from "./Plot/DoubleArrow";
import { StraightArrow } from "./Plot/StraightArrow";
import { AttackArrow } from "./Plot/AttackArrow";
import { FineArrowYW } from "./Plot/FineArrowYW";
import { AttackArrowYW } from "./Plot/AttackArrowYW";
import { LineArrow } from "./Plot/LineArrow";
import BaseLayer from "../../baseLayer";
import { drawDefaultoption } from "./config";

/**
 *
 */
export default class Plot extends BaseLayer {
  /**  */
  // private map: Map;
  //
  private dbClickTime: number = 0;
  //
  private clickTolerance: number = 300;
  /**  */
  private type: string | undefined;
  /**  */
  private isDrawMoved: boolean = false;

  /**  */
  vertexes: PlotPoint[] = [];
  /**  */
  private selectedVertexId: string = "";
  /**  */
  centroidPoint!: PlotPoint;
  /**  */
  shape!: any;

  //#region
  /**  */
  private tempCentroidLayerID = `plot_centroid_layer_`;
  /**  */
  private tempCentroidSourceID = "plot_centroid_source_";
  /**  */
  private tempCentroidLayerSource: GeoJSONSource = {
    type: "geojson",
    data: {
      type: "FeatureCollection",
      features: [],
    },
  } as unknown as GeoJSONSource;

  /**  */
  private tempVertexLayerID = "plot_vertex_layer_";
  /**  */
  private tempVertexSourceID = "plot_vertex_source_";
  /**  */
  private tempVertexLayerSource: GeoJSONSource = {
    type: "geojson",
    data: {
      type: "FeatureCollection",
      features: [],
    },
  } as unknown as GeoJSONSource;

  /**  */
  fillColor: string = drawDefaultoption.fillColor;
  /**  */
  lineColor: string = drawDefaultoption.lineColor;
  /**  */
  private tempShapeLineLayerID = "plot_shape_layer_";
  private tempShapeFillLayerID = "plot_shape_fill_layer_";
  /**  */
  private tempShapeSourceID = "plot_shape_source_";
  //
  private tempShapeLayerSource: GeoJSONSource = {
    type: "geojson",
    data: {
      type: "FeatureCollection",
      features: [],
    },
  } as unknown as GeoJSONSource;
  //#endregion

  /**  */
  private onSuccess: ((arg: any) => void) | undefined;

  constructor(layerIdSuffix?: string) {
    super("draw_j");
    layerIdSuffix = layerIdSuffix ? layerIdSuffix : uuid();
    this.tempCentroidLayerID += layerIdSuffix;
    this.tempCentroidSourceID += layerIdSuffix;
    this.tempVertexLayerID += layerIdSuffix;
    this.tempVertexSourceID += layerIdSuffix;
    this.tempShapeLineLayerID += layerIdSuffix;
    this.tempShapeFillLayerID += layerIdSuffix;
    this.tempShapeSourceID += layerIdSuffix;

    this.addVertexLayer();
    this.addCentroidLayer();
    this.map.addSource(this.tempShapeSourceID, this.tempShapeLayerSource);
    this.map.addLayer({
      id: this.tempShapeLineLayerID,
      source: this.tempShapeSourceID,
      type: "line",
      paint: {
        "line-color": this.lineColor,
        "line-width": drawDefaultoption.lineWidth,
      },
    });
    this.map.addLayer({
      id: this.tempShapeFillLayerID,
      source: this.tempShapeSourceID,
      type: "fill",
      paint: {
        "fill-color": this.fillColor,
        "fill-opacity": drawDefaultoption.fillOpacity,
      },
    });

    this.map.doubleClickZoom.disable();
  }

  /**
   *
   * @param type
   */
  draw = (type: string, points?: PlotPoint[]) => {
    this.type = type;
    if (points) {
      this.vertexes = points;
      this.updateShapes();
      this.updateCentroid();
    } else {
      this.vertexes = [];
      this.map.on("click", this.drawVertex);
      this.map.on("mousemove", this.movingDraw);
      this.map.once("dblclick", (e: MapMouseEvent) => {
        e.originalEvent.stopPropagation();
        e.originalEvent.preventDefault();
        this.stopDraw();
      });
    }
  };

  /**  */
  private movingDraw = (e: MapMouseEvent & any) => {
    this.drawVertex(e, "mousemove");
  };

  /**
   *
   * @param e
   * @param tag
   */
  private drawVertex = (
    e: MapMouseEvent & any,
    tag: MouseEventType = "click"
  ) => {
    if (tag == "click") {
      //
      if (performance.now() - this.dbClickTime < this.clickTolerance) {
        return;
      }
      this.dbClickTime = performance.now();
    }
    let point = { id: uuid(), lngLat: e.lngLat };
    if (tag == "mousemove") {
      this.vertexes.length > 0 &&
        !this.isDrawMoved &&
        this.vertexes.push(point);
      //
      this.vertexes.length > 1 &&
        (this.vertexes[this.vertexes.length - 1] = point);
      //
      this.vertexes.length == 1 && this.vertexes.push(point);
      this.isDrawMoved = true;
    } else {
      //
      this.vertexes.length > 1 && this.vertexes.pop();
      //
      this.vertexes.push(point);
      this.isDrawMoved = false;
    }
    if (this.vertexes.length == 0) {
      return;
    }
    this.drawShape(tag);
  };

  /**  */
  private drawShape = (tag: MouseEventType) => {
    //
    switch (this.type) {
      case "closed_curve":
        this.drawMultiPointShape(tag, ClosedCurve);
        break;
      case "gathering_place":
        this.drawTwoPointShape(tag, FineArrow);
        break;
      case "double_arrow":
        this.drawTwoPointShape(tag, FineArrowYW);
        break;
      case "fine_arrow":
        this.drawTwoPointShape(tag, StraightArrow);
        break;
      case "straight_arrow":
        this.drawMultiPointShape(tag, GatheringPlace);
        break;
      case "tailed_fine_arrow":
        this.drawMultiPointShape(tag, DoubleArrow);
        break;
      case "attack_arrow":
        this.drawMultiPointShape(tag, AttackArrow);
        break;
      case "tailed_attack_arrow":
        this.drawMultiPointShape(tag, AttackArrowYW);
        break;
      case "line_arrow":
        this.drawMultiPointShape(tag, LineArrow);
        //
        this.tempShapeFillLayerID &&
          this.map.removeLayer(this.tempShapeFillLayerID);
        this.tempShapeFillLayerID = "";
        break;
      default:
        this.stopDraw();
        break;
    }
  };

  /**  */
  private drawTwoPointShape = (tag: MouseEventType, ShapeFactory: any) => {
    let pointSource = this.map.getSource(
      this.tempVertexSourceID
    ) as GeoJSONSource;
    pointSource.setData(this.plotPointToGeojson(this.vertexes));
    ShapeFactory.setPoints(this.plotPointToArray(this.vertexes));
    if (this.vertexes.length >= ShapeFactory.MinPointCount) {
      let shp = ShapeFactory.getShape();
      shp.push(shp[0]); //
      this.shape = turf.polygon([shp], { name: "FINE_ARROW" });
      let polygonSource = this.map.getSource(
        this.tempShapeSourceID
      ) as GeoJSONSource;
      polygonSource.setData(this.shape);
      tag === "click" && this.stopDraw();
    }
  };

  /**
   *
   */
  private drawMultiPointShape = (tag: MouseEventType, ShapeFactory: any) => {
    //
    let pointSource = this.map.getSource(
      this.tempVertexSourceID
    ) as GeoJSONSource;
    pointSource.setData(this.plotPointToGeojson(this.vertexes));
    ShapeFactory.setPoints(this.plotPointToArray(this.vertexes));
    if (this.vertexes.length >= ShapeFactory.MinPointCount) {
      let shp = ShapeFactory.getShape();
      if (shp.length <= 3) {
        shp.push([shp[0][0] + 0.000001, shp[0][1] + 0.000001]); //
        this.type != "LINE_ARROW" && shp.push(shp[0]); //
      } else {
        this.type != "LINE_ARROW" && shp.push(shp[0]); //
      }
      if (this.type == "LINE_ARROW") {
        //
        this.shape = turf.lineString(shp);
      } else {
        this.shape = turf.polygon([shp]);
      }
      let geojsonSource = this.map.getSource(
        this.tempShapeSourceID
      ) as GeoJSONSource;
      geojsonSource.setData(this.shape);
      if (
        this.vertexes.length >= ShapeFactory.MaxPointCount &&
        tag === "click"
      ) {
        this.stopDraw();
      }
    }
  };

  /**  */
  private updateShapes = () => {
    this.drawShape("mousemove");
  };

  /**  */
  private updateCentroid = () => {
    let p = turf.center(turf.points(this.plotPointToArray(this.vertexes)))
      .geometry.coordinates;
    this.centroidPoint = {
      id: uuid(),
      lngLat: new LngLat(p[0], p[1]),
    };
    let centerPointSource = this.map.getSource(
      this.tempCentroidSourceID
    ) as GeoJSONSource;
    centerPointSource.setData(this.plotPointToGeojson([this.centroidPoint]));
  };

  /**  */
  private addCentroidLayer = (): void => {
    this.map.addSource(this.tempCentroidSourceID, this.tempCentroidLayerSource);
    this.map.addLayer({
      id: this.tempCentroidLayerID,
      source: this.tempCentroidSourceID,
      type: "circle",
      paint: {
        "circle-radius": 5,
        "circle-color": "#e44f26",
        "circle-stroke-color": "#00a0fb",
        "circle-stroke-width": 2,
      },
    });
    //#region
    //
    this.map.on("mouseenter", this.tempCentroidLayerID, () => {
      this.map.setPaintProperty(
        this.tempCentroidLayerID,
        "circle-color",
        "#3fae7c"
      );
      this.map.getCanvas().style.cursor = "move";
    });
    //
    this.map.on("mouseleave", this.tempCentroidLayerID, () => {
      this.map.setPaintProperty(
        this.tempCentroidLayerID,
        "circle-color",
        "#e44f26"
      );
      this.map.getCanvas().style.cursor = "";
    });
    //
    this.map.on("mousedown", this.tempCentroidLayerID, (e) => {
      e.preventDefault();
      this.map.getCanvas().style.cursor = "grab";
      this.map.on("mousemove", this.centroidLayerOnMove);
      this.map.once("mouseup", this.vertexAndCentroidLayerOnUp);
    });
    //#endregion
  };

  /**  */
  private addVertexLayer = (): void => {
    this.map.addSource(this.tempVertexSourceID, this.tempVertexLayerSource);
    this.map.addLayer({
      id: this.tempVertexLayerID,
      source: this.tempVertexSourceID,
      type: "circle",
      paint: {
        "circle-color": "#3887be",
        "circle-stroke-color": "#00a0fb",
        "circle-stroke-width": 2,
      },
    });

    //#region
    //
    this.map.on("mouseenter", this.tempVertexLayerID, () => {
      this.map.setPaintProperty(
        this.tempVertexLayerID,
        "circle-color",
        "#3bb2d0"
      );
      this.map.getCanvas().style.cursor = "move";
    });
    //
    this.map.on("mouseleave", this.tempVertexLayerID, () => {
      this.map.setPaintProperty(
        this.tempVertexLayerID,
        "circle-color",
        "#3887be"
      );
      this.map.getCanvas().style.cursor = "";
    });
    //
    this.map.on("mousedown", this.tempVertexLayerID, (e) => {
      e.preventDefault();
      this.map.getCanvas().style.cursor = "grab";
      this.map.on("mousemove", this.vertexLayerOnMove);
      this.map.once("mouseup", this.vertexAndCentroidLayerOnUp);
      //
      this.selectedVertexId = this.map.queryRenderedFeatures(e.point, {
        layers: [this.tempVertexLayerID],
      })[0].properties?.id;
      console.log(this.selectedVertexId);
    });
    //#endregion
  };

  /**  */
  private vertexLayerOnMove = (e: MapMouseEvent & any) => {
    const coords = e.lngLat;
    this.map.getCanvas().style.cursor = "grabbing";
    let index = this.vertexes.findIndex((p) => {
      return p.id == this.selectedVertexId;
    });
    this.vertexes[index].lngLat = e.lngLat;
    this.updateShapes();
    this.updateCentroid();
    this.onSuccess ? this.onSuccess(this) : "";
  };

  /**  */
  private centroidLayerOnMove = (e: MapMouseEvent & any) => {
    this.map.getCanvas().style.cursor = "grabbing";
    let dX = e.lngLat.lng - this.centroidPoint!.lngLat.lng;
    let dY = e.lngLat.lat - this.centroidPoint!.lngLat.lat;
    //
    this.vertexes.forEach((p) => {
      let x = (p.lngLat.lng += dX);
      let y = (p.lngLat.lat += dY);
      return {
        id: p.id,
        lngLat: new LngLat(x, y),
      };
    });
    this.updateShapes();
    this.updateCentroid();
    this.onSuccess ? this.onSuccess(this) : "";
  };

  /**  */
  private vertexAndCentroidLayerOnUp = (e: MapMouseEvent & any) => {
    this.map.getCanvas().style.cursor = "";
    this.map.off("mousemove", this.vertexLayerOnMove);
    this.map.off("mousemove", this.centroidLayerOnMove);
    this.map.off("touchmove", this.vertexAndCentroidLayerOnUp);
  };

  /**  */
  private plotPointToGeojson = (
    points: PlotPoint[]
  ): FeatureCollection<Geometry, GeoJsonProperties> => {
    let geojson: FeatureCollection<Geometry, GeoJsonProperties> = {
      type: "FeatureCollection",
      features: [],
    };
    points.forEach((point) => {
      geojson.features.push({
        id: point.id,
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [point.lngLat.lng, point.lngLat.lat],
        },
        properties: { id: point.id, lngLat: point.lngLat },
      });
    });
    return geojson;
  };

  /**  */
  private plotPointToArray = (points: PlotPoint[]): number[][] => {
    let ps: number[][] = [];
    points.forEach((p) => {
      ps.push([p.lngLat.lng, p.lngLat.lat]);
    });
    return ps;
  };

  /**  */
  stopDraw(): void {
    //
    this.map.off("click", this.drawVertex);
    this.map.off("mousemove", this.movingDraw);
    //
    this.updateCentroid();
    this.onSuccess ? this.onSuccess(this.shape) : "";
  }

  /**  */
  destroy = () => {
    /**  */
    this.type = undefined;
    this.vertexes = [];
    this.selectedVertexId = "";
    this.centroidPoint = null as unknown as PlotPoint;
    this.shape = null as unknown as any;
    //
    this.map.removeSource(this.tempVertexSourceID);
    this.map.removeSource(this.tempCentroidSourceID);
    this.map.removeSource(this.tempShapeSourceID);
    this.map.removeLayer(this.tempVertexLayerID);
    this.map.removeLayer(this.tempCentroidLayerID);
    this.map.removeLayer(this.tempShapeLineLayerID);
    //
    this.map.off("click", this.drawVertex);
    this.map.off("mousemove", this.movingDraw);
    this.off("start");
    this.off("end");
    this.off("update");
  };

  /**  */
  on = (type: PlotEventType, cb: (arg: any) => void) => {
    type == "end" && (this.onSuccess = cb);
    type == "update" && (this.onSuccess = cb);
  };

  /**  */
  off = (type: PlotEventType) => {
    type == "end" && (this.onSuccess = undefined);
    type == "update" && (this.onSuccess = undefined);
  };

  /**  */
  setStyle(fillColor: string, lineColor?: string) {
    this.fillColor = fillColor;
    lineColor && (this.lineColor = lineColor);
    this.map.setPaintProperty(
      this.tempShapeFillLayerID,
      "fill-color",
      fillColor
    );
    this.map.setPaintProperty(
      this.tempShapeLineLayerID,
      "line-color",
      lineColor
    );
  }
}
