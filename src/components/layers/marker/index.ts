import { GeoJSONSource, Marker } from "mapbox-gl";
import BaseLayer from "../../baseLayer";
import { MarkerIOptions, windSpeedIconName } from "./config";
import { Feature, Geometry, GeoJsonProperties } from "geojson";
import { randomNum } from "../../utils";
import { v4 as uuid4 } from "uuid";

class MarkerLayer extends BaseLayer {
  constructor(
    public data: { [name: string]: any }[],
    public initOptions: MarkerIOptions[],
    public commonOptions?: Partial<MarkerIOptions>
  ) {
    super("marker");
    this.init();
  }

  newMarkerMap: Set<any> = new Set();
  markers: any = new Object();
  markersMap: any = new Object();
  mapPitch: string = "0";

  init() {
    // 数据分配id
    this.data.map((item) => (item.uuid = uuid4()));
    this.initOptions = this.initOptions.map((item) => {
      return {
        ...this.commonOptions,
        ...item,
      };
    });
  }

  addTo(mapId?: string) {
    this.bindMap(mapId);
    this.render();
    return this;
  }

  render() {
    const sourceData = this.getGeojsonData(this.data);
    const isCluster = this.commonOptions?.isCluster;
    this.map.addSource(this.id + "_source", {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: sourceData,
      },
      cluster: isCluster ? true : false,
      clusterRadius: 35,
      ...this.commonOptions?.clusterOptions,
    });
    this.map.addLayer({
      id: this.id + "_layer",
      type: "symbol",
      source: this.id + "_source",
    });
    this.map.on("data", (e: any) => {
      if (e.sourceId !== this.id + "_source" || !e.isSourceLoaded) return;
      this.map.on("moveend", this.updateMarkers.bind(this));
      // this.map.on('pitch', this.updateMarkers.bind(this))
      this.updateMarkers();
    });
  }

  updateMarkers() {
    this.mapPitch = parseInt(this.map.getPitch() + "") + "";
    // this.newMarkerMap.clear();
    const sourceObj: any = this.map.getSource(this.id + "_source");
    const allFeatures = this.map.querySourceFeatures(this.id + "_source");

    const allClusters = allFeatures.filter(
      (feature: any) =>
        feature.properties?.point_count
    );

    const allUnclusteredPoints = allFeatures.filter(
      (feature: any) =>
        !feature.properties?.point_count
    );

    for (const key in this.markersMap) {
      if (this.markersMap[key]) {
        this.markersMap[key].remove();
        delete this.markersMap[key];
      }
    }

   
    if (allClusters.length) {
      const firstClusterId: any = allClusters[0].id;
      sourceObj.getClusterLeaves(
        firstClusterId,
        10,
        0,
        (
          err: any,
          leaves: any[]
        ) => {
          if (err) return console.error(err);
          let coordinates = leaves[0].geometry.coordinates;
          let props = leaves[0].properties;
          this.renderPoints(coordinates, props, firstClusterId);
        }
      );
    }


    allUnclusteredPoints.forEach((item: { properties: any; geometry: any }) => {
      let coordinates: any = [];
      let props: { [name: string]: any } = {};
      const { properties, geometry } = item;
      coordinates = (geometry as any).coordinates;
      props = properties;
      this.renderPoints(coordinates, props, props.customMarkerId);
    });

    
  }

  /**
   * @Date: 2024-06-17 13:28:39
   * @Description: 更新markers的状态
   * @param {any} activeList 选中状态的marker
   * @param {any} unActiveList 清除选中状态的marker
   * @return {*}
   */
  updateMarkerActive(activeList: any[], unActiveList?: any[]) {
    activeList.forEach((markerItem) => {
      let marker: any = this.data.find(
        (item) => item.uuid === markerItem.props.uuid
      );
      marker.active = true;
    });
    unActiveList?.forEach((markerItem) => {
      let marker: any = this.data.find(
        (item) => item.uuid === markerItem.props.uuid
      );
      if (marker) {
        marker.active = false;
      }
    });
    this.refresh(this.data);
  }

  // 渲染打点的数据
  renderPoints(
    coordinates: any,
    props: { [name: string]: any },
    id: number | null
  ) {
    if (!id) return;
    const el = document.createElement("div");
    el.className = "marker";
   
    const html = this.renderHtml(props);
    el.innerHTML = html;
    
    const marker = new Marker(el).setLngLat(coordinates);
    
    if (!this.markersMap[id]) {
      marker.addTo(this.map);
      this.markersMap[id] = marker;
    }
   

    // 绑定点击事件
    if (this.commonOptions && this.commonOptions?.clickCallback) {
      el.onclick = (e) => {
        e.stopPropagation();
        this.commonOptions!.clickCallback!({ marker, props });
      };
    }
    if (this.commonOptions && this.commonOptions?.enterCallback) {
      el.onmouseenter = (e) => {
        e.stopPropagation();
        this.commonOptions!.enterCallback!({ marker, props });
      };
    }
    if (this.commonOptions && this.commonOptions?.leaveCallback) {
      el.onmouseleave = (e) => {
        e.stopPropagation();
        this.commonOptions!.leaveCallback!({ marker, props });
      };
    }
    if (this.commonOptions && this.commonOptions?.moveCallback) {
      el.onmousemove = (e) => {
        e.stopPropagation();
        this.commonOptions!.moveCallback!({ marker, props });
      };
    }
  }

  // 渲染内部dom位置，进行渲染
  renderHtml(props: { [name: string]: any }) {
    let renderHtml = "";
    this.initOptions.forEach((item) => {
      if (
        (!props[item.field] && props[item.field] !== 0) ||
        (item.value && item.value !== props[item.field])
      )
        return;
      if (item.type === "text") {
        renderHtml += `
            <div
              class="marker-${item.field} ${item.className}"
              style="${
                item.iconAnchor
                  ? `position:absolute;top:${item.iconAnchor[0]}px;left:${item.iconAnchor[1]}px`
                  : ``
              } ;
              justify-content: center;
              font-size:${item.iconSize ? item.iconSize[0] + "px" : "14px"};
              background-color:${item.background ? item.background : ""};
              color:${
                item.color || this.renderColor(item, props[item.field])
              };display: flex">
              ${
                item.suffix
                  ? `<span>${item.suffix ? item.suffix : ""}</span>`
                  : ""
              }
                <span>${
                  item.invalidVal &&
                  item.invalidVal.indexOf(props[item.field]) > -1
                    ? ""
                    : item.formatter ? item.formatter(props[item.field]) : props[item.field]
                }</span>
                ${
                  item.prefix
                    ? `<span>${item.prefix ? item.prefix : ""}</span>`
                    : ""
                }

            </div>
          `;
      } else if (item.type === "image") {
        renderHtml += `
            <div class="marker-${item.field} ${item.className}"
              style="${
                item.iconAnchor
                  ? `position:absolute;top:${item.iconAnchor[0]}px;left:${item.iconAnchor[1]}px`
                  : ""
              } ;
              ${
                item.iconSize
                  ? `width:${item.iconSize[0]}px;height:${item.iconSize[1]}px`
                  : "width: 24px;height: 24px;"
              };
              background-color:${item.background ? item.background : ""};
              background-image:url(${props?.active ? item.acUrl : item.url});
              background-repeat: no-repeat;background-size: contain;background-position: center center;">
            </div>
          `;
      } else if (item.type === "windPlume") {
        // <div class="marker-${item.field} ${item.className}"
        //       style="
        //       background-image:url(${
        //         process.env.NODE_ENV === "development" ? "public/assets/wind_plume/black/" : item.windPlumePath
        //       }/${this.windSpeed2IconName(props[item.ws || 'ws'])}.png);
        //       transform: rotate(${props[item.wd || "wd"]}deg);
        //       background-repeat: no-repeat;background-size: contain;background-position: center center;">
        //     </div>
        renderHtml += `
            <img class="marker-${item.field} ${item.className}" src='${
          process.env.NODE_ENV === "development"
            ? "/assets/wind_plume/black"
            : item.windPlumePath
        }/${this.windSpeed2IconName(props["ws"])}.png'
            style='position: absolute; transform-origin: center;transform: rotate(${
              props["wd"]
            }deg);'
            >
          `;
      } else if (item.type === "point") {
        let wh = item.pointSize
          ? `width:${item.pointSize}px;height:${item.pointSize}px;`
          : "width: 8px; height: 8px;";
        renderHtml += `<div class='${
          item.className
        }' style='background-color: ${
          item.legend
            ? this.renderColor(item, props[item.field])
            : item.pointColor || "#000"
        };${wh} border-radius: 50%'></div>`;
      }
    });
    return `<div style="position:relative;display: flex; flex-flow: column; align-items: center; cursor: pointer;transform:rotateX(${this.mapPitch}deg);">${renderHtml}</div>`;
  }
  // 数据整理为geojson数据
  getGeojsonData(data: { [name: string]: any }[]) {
    const list: Feature<Geometry, GeoJsonProperties>[] = [];
    let lon = "lon";
    let lat = "lat";
    if (this.commonOptions && this.commonOptions.lonLatAlias) {
      lon = this.commonOptions.lonLatAlias[0];
      lat = this.commonOptions.lonLatAlias[1];
    }
    const startId = randomNum(1000, 1000000000);
    data.forEach((item, index) => {
      list.push({
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [Number(item[lon]), Number(item[lat])],
        },
        properties: {
          ...item,
          customMarkerId: uuid4(),
        },
      });
    });
    return list;
  }
  windSpeed2IconName(
    ws: number,
    preFix = "",
    iconNameList: number[] = windSpeedIconName
  ) {
    let currentIconName = iconNameList[0];
    iconNameList.some((iconName) => {
      currentIconName = iconName;
      if (iconName >= ws) return true;
      return false;
    });
    return preFix + currentIconName;
  }

  renderColor(item: MarkerIOptions, value: any) {
    let legend = item.legend || this.commonOptions?.legend;
    if (!legend) return '#000';
    return this.calculateLegend(value, legend, "rgba");
  }

  refresh(data: any) {
    this.data = data;
    // uuid不存在，即新增
    data.map((item: any) => {
      if (!item.uuid) {
        item.uuid = uuid4();
      }
      return item;
    });
    const sourceData = this.getGeojsonData(data);
    let source = this.map.getSource(this.id + "_source") as GeoJSONSource;
    if (!source) return;
    source.setData({
      type: "FeatureCollection",
      features: sourceData,
    });
  }

  removeLayer(): void {
    this.remove();
    this.map.removeLayer(this.id + "_layer");
    this.map.removeSource(this.id + "_source");
  }

  remove() {
    for (const key in this.markersMap) {
      this.markersMap[key] && this.markersMap[key].remove();
      delete this.markersMap[key];
    }
  }
}

export default MarkerLayer;
