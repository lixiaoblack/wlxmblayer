/*
 * @FilePath: gridPie.ts
 * @Author: wanglx
 * @Date: 2025-01-06 13:13:21
 * @LastEditors: wanglx
 * @LastEditTime: 2025-02-14 16:22:37
 * @Description:
 */

import BaseLayer from "../../baseLayer";
import mapboxgl, { GeoJSONSource } from "mapbox-gl";
import {
  Feature,
  FeatureCollection,
  GeoJsonProperties,
  Geometry,
} from "geojson";

interface IData {
  lon: number;
  lat: number;
  data: any;
}

class GridValueLayer extends BaseLayer {
  constructor(public data: IData[]) {
    super("grid_pie");
    this.init();
  }

  cacheData: any = {};

  init() {}

  static calculateLongitudeCount(
    map: mapboxgl.Map,
    startLngLat: any,
    pixelWidth: number = 150
  ) {
    let startPoint = map.project(startLngLat);

    let newX = startPoint.x + pixelWidth;
    let newPoint: any = { x: newX, y: startPoint.y };

    let newLngLat = map.unproject(newPoint);

    let lngDelta = newLngLat.lng - startLngLat.lng;

    return Math.ceil(lngDelta);
  }

  calculatePixelWidth(
    lngLat1: mapboxgl.LngLatLike,
    lngLat2: mapboxgl.LngLatLike
  ) {
    const point1 = this.map.project(lngLat1);
    const point2 = this.map.project(lngLat2);
    const pixelWidth = Math.abs(point2.x - point1.x);
    return pixelWidth;
  }

  /**
   *
   * 计算要展示的数据
   * @param {number} [offset=50]
   * @memberof GridValueLayer
   */
  getRenderData(data: IData[]): FeatureCollection {
    const list: Feature<Geometry, GeoJsonProperties>[] = [];

    // const canvasWidth = this.calculatePixelWidth([data[0].lon, data[0].lat], [data[1].lon, data[1].lat])

    data.forEach((item) => {
      list.push({
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [Number(item.lon), Number(item.lat)],
        },
        properties: {
          ...item,
          id: this.createId("pie_marker"),
          data: [
            { value: Number(item.data.zero2three), color: "#0bad62" },
            { value: Number(item.data.three2five), color: "#fdb753" },
            { value: Number(item.data.five2eight), color: "#ff6f29" },
            { value: Number(item.data.eight2ten), color: "#ff253c" },
          ],
          total: item.data.average,
          // canvasWidth
        },
      });
    });
    return {
      type: "FeatureCollection",
      features: list,
    };
  }

  /**
   *
   * 添加到指定的地图
   * @para {} [mapId,
   * @returns
   * @memberof GridValueLayer
   */
  addTo(mapId?: string) {
    this.bindMap(mapId);
    this.addLayer();
    return this;
  }

  updateData(data: IData[]) {
    if (!this.data.length) return;
    const sourceData = this.getRenderData(data);
    let source = this.map.getSource(this.id) as GeoJSONSource;
    if (!source) return;
    this.clearMarkers();
    source.setData(sourceData);
  }

  /**
   *
   * 添加图层
   * @memberof GridValueLayer
   */
  addLayer() {
    if (!this.data.length) return;
    const data = this.getRenderData(this.data);
    this.map.addSource(this.id, {
      type: "geojson",
      data,
    });

    this.map.addLayer({
      id: this.id,
      type: "symbol",
      source: this.id,
    });

    const self = this;
    this.map.on("data", (e: any) => {
      if (e.sourceId !== self.id || !e.isSourceLoaded) return;
      const features = self.map.querySourceFeatures(self.id);

      features.forEach((item: { properties: any; geometry: any }) => {
        const { properties, geometry } = item;
        if (this.cacheData[properties.id]) return;
        this.renderPoints(geometry, properties);
      });
    });
  }

  renderPoints(geometry: any, properties: any) {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
    canvas.width = 150;
    canvas.height = 150;

    let lastEnd = 0;
    let data = JSON.parse(properties.data);
    let total = data.reduce((sum: any, value: { value: any }) => {
      return sum + value.value;
    }, 0);

    let centerX = canvas.width / 2;
    let centerY = canvas.height / 2;
    let radius = 150 / 2;

    data.forEach((item: { color: any; value: number }) => {
      let color = item.color;
      let startAngle = lastEnd;
      let endAngle = lastEnd + Math.PI * 2 * (item.value / total);

      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.lineTo(centerX, centerY);
      ctx.closePath();

      ctx.fillStyle = color;
      ctx.fill();

      lastEnd = endAngle;
    });

    data.forEach((item: { color: any; value: number }, index: number) => {
      let startAngle = lastEnd;
      let endAngle = lastEnd + Math.PI * 2 * (item.value / total);
      let middleAngle = (startAngle + endAngle) / 2;

      let textX =
        centerX +
        (radius / 2) * Math.cos(middleAngle) -
        ctx.measureText(item.value + "").width / 2;
      let textY = centerY + (radius / 2) * Math.sin(middleAngle);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 14px Arial";
      ctx.fillText(item.value + "", textX + index * 3, textY + index * 3);

      lastEnd = endAngle;
    });

    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    let text = properties.total;
    ctx.font = "bold 14px Arial";
    let textWidth = ctx.measureText(text).width;
    let textHeight = 16;

    let padding = 4;

    let rectX = centerX - textWidth / 2 - padding;
    let rectY = centerY - textHeight / 2 - padding;
    let rectWidth = textWidth + padding * 2;
    let rectHeight = textHeight + padding * 2;

    ctx.fillRect(rectX, rectY, rectWidth, rectHeight);

    ctx.fillStyle = "#fff";
    ctx.fillText(text, centerX, centerY);

    const marker = new mapboxgl.Marker(canvas).setLngLat(geometry.coordinates);
    marker.addTo(this.map);
    this.cacheData[properties.id] = marker;
  }

  clearMarkers() {
    Object.values(this.cacheData).map((marker: any) => {
      marker.remove();
    });
  }

  removeLayer(): void {
    this.map.removeLayer(this.id);
    this.map.removeSource(this.id);
    this.clearMarkers();
  }
}

export default GridValueLayer;
