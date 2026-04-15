/*
 * @FilePath: DrawCircle.ts
 * @Author: wanglx
 * @Date: 2025-02-17 10:57:07
 * @LastEditors: wanglx
 * @LastEditTime: 2025-02-17 13:33:16
 * @Description:
 */
import * as turf from "@turf/turf";
const doubleClickZoom = {
  enable: (ctx: any) => {
    setTimeout(() => {
      // First check we've got a map and some context.
      if (
        !ctx.map ||
        !ctx.map.doubleClickZoom ||
        !ctx._ctx ||
        !ctx._ctx.store ||
        !ctx._ctx.store.getInitialConfigValue
      )
        return;
      // Now check initial state wasn't false (we leave it disabled if so)
      if (!ctx._ctx.store.getInitialConfigValue("doubleClickZoom")) return;
      ctx.map.doubleClickZoom.enable();
    }, 0);
  },
  disable(ctx: any) {
    setTimeout(() => {
      if (!ctx.map || !ctx.map.doubleClickZoom) return;
      // Always disable here, as it's necessary in some cases.
      ctx.map.doubleClickZoom.disable();
    }, 0);
  },
};

const DrawCircle: any = {
  //修改模式后的启动函数
  onSetup: function (opts: any) {
    const circle = this.newFeature({
      type: "Feature",
      properties: {},
      geometry: {
        type: "Polygon",
        coordinates: [[]],
      },
    });
    this.addFeature(circle);
    this.clearSelectedFeatures();
    doubleClickZoom.disable(this);
    this.updateUIClasses({ mouse: "add" });
    this.setActionableState({
      trash: true,
      combineFeatures: false,
      uncombineFeatures: false,
    });
    return {
      circle,
    };
  },
  // 当快速点击地图时触发
  onTap: function (state: any, e: TouchEvent) {
    // emulate 'move mouse' to update feature coords
    if (state.startPoint) this.onMouseMove(state, e);
    // emulate onClick
    this.onClick(state, e);
  },
  //点击事件
  onClick: function (state: any, e: any) {
    if (
      state.startPoint &&
      state.startPoint[0] !== e.lngLat.lng &&
      state.startPoint[1] !== e.lngLat.lat
    ) {
      this.updateUIClasses({ mouse: "pointer" });
      state.endPoint = [e.lngLat.lng, e.lngLat.lat];
      this.changeMode("simple_select", { featuresId: state.circle.id });
    }
    const startPoint = [e.lngLat.lng, e.lngLat.lat];
    state.startPoint = startPoint;
  },
  // 鼠标移动事件
  onMouseMove: function (state: any, e: any) {
    // 如果startPoint存在，更新一下feature的点位数据
    if (state.startPoint) {
      var line = turf.lineString([
        state.startPoint,
        [e.lngLat.lng, e.lngLat.lat],
      ]);
      var length = turf.length(line, { units: "kilometers" });
      let circle = turf.circle(state.startPoint, length, {
        steps: 50,
        units: "kilometers",
      });
      circle.geometry.coordinates[0].forEach((item, index) => {
        state.circle.updateCoordinate("0." + index, item[0], item[1]);
      });
      state.circle.properties = {
        center: state.startPoint,
        radiusInKm: length,
      };
    }
  },
  // Whenever a user clicks on a key while focused on the map, it will be sent here
  onKeyUp: function (state: any, e: any) {
    if (e.keyCode === 27) return this.changeMode("simple_select");
  },
  onStop: function (state: any) {
    doubleClickZoom.enable(this);
    this.updateUIClasses({ mouse: "none" });
    this.activateUIButton();

    // check to see if we've deleted this feature
    if (this.getFeature(state.circle.id) === undefined) return;

    //remove last added coordinate
    // state.circle.removeCoordinate("1");
    if (state.circle.isValid()) {
      this.map.fire("draw.create", {
        features: [state.circle.toGeoJSON()],
      });
    } else {
      this.deleteFeature([state.circle.id], { silent: true });
      this.changeMode("simple_select", {}, { silent: true });
    }
  },
  //渲染时按要素触发，以将原始要素转换为要素集以在地图上显示
  toDisplayFeatures: function (state: any, geojson: any, display: any) {
    const isActivePolygon = geojson.properties.id === state.circle.id;
    geojson.properties.active = isActivePolygon ? "true" : "false";
    if (!isActivePolygon) return display(geojson);

    // Only render the rectangular polygon if it has the starting point
    if (!state.startPoint) return;

    // wxm_new
    if (state.startPoint) {
      display(
        this.createVertex(
          state.circle.id,
          geojson.geometry.coordinates[0][0],
          `0.0`,
          false
        )
      );
    }
    // wxm_new

    return display(geojson);
  },
  onTrash: function (state: any) {
    this.deleteFeature([state.circle.id], { silent: true });
    this.changeMode("simple_select");
  },
  // wxm_new
  createVertex: function (
    parentId: any,
    coordinates: any,
    path: any,
    selected: any
  ) {
    return {
      type: "Feature",
      properties: {
        meta: "vertex",
        parent: parentId,
        coord_path: path,
        active: selected ? "true" : "false",
      },
      geometry: {
        type: "Point",
        coordinates,
      },
    };
  },
};

export default DrawCircle;
