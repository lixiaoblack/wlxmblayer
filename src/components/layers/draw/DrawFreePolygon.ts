import MapboxDraw from "@mapbox/mapbox-gl-draw";

const DrawFreePolygon: any = {};

DrawFreePolygon.onSetup = function () {
  const polygon = this.newFeature({
    type: "Feature",
    properties: {},
    geometry: {
      type: "Polygon",
      coordinates: [[]],
    },
  });
  this.addFeature(polygon);

  this.clearSelectedFeatures();
  this.setActionableState({
    trash: true,
  });

  return {
    polygon,
    currentVertexPosition: 0,
    isDrawing: false,
    isFinished: false,
    lastClickTime: 0,
    lastFinishTime: 0,
  };
};

DrawFreePolygon.onTap = DrawFreePolygon.onClick = function (
  state: any,
  e: any
) {
  const now = Date.now();
  const timeSinceLastClick = now - state.lastClickTime;
  const timeSinceLastFinish =
    state.lastFinishTime > 0 ? now - state.lastFinishTime : Infinity;

  // 如果刚完成绘制，忽略500ms内的点击
  if (timeSinceLastFinish < 500) {
    console.log("忽略完成后的点击");
    return;
  }

  // 双击检测：两次点击间隔小于300ms
  if (timeSinceLastClick < 300 && timeSinceLastClick > 0) {
    if (state.currentVertexPosition >= 3) {
      this.onDblClick(state, e);
    }
    return;
  }

  state.lastClickTime = now;

  if (state.isFinished) {
    return;
  }

  if (!state.isDrawing) {
    state.isDrawing = true;
    const coords = [e.lngLat.lng, e.lngLat.lat];
    state.polygon.updateCoordinate(
      `0.${state.currentVertexPosition}`,
      coords[0],
      coords[1]
    );
    state.currentVertexPosition++;
  }
};

DrawFreePolygon.onMouseMove = function (state: any, e: any) {
  if (!state.isDrawing || state.isFinished) return;
  const coords = [e.lngLat.lng, e.lngLat.lat];
  state.polygon.updateCoordinate(
    `0.${state.currentVertexPosition}`,
    coords[0],
    coords[1]
  );
  state.currentVertexPosition++;
};

DrawFreePolygon.onDblClick = function (state: any, e: any) {
  if (state.currentVertexPosition < 3 || state.isFinished) {
    return;
  }

  state.isDrawing = false;
  state.isFinished = true;
  state.lastFinishTime = Date.now();

  const geojson = state.polygon.toGeoJSON();
  if (
    geojson &&
    geojson.geometry &&
    geojson.geometry.coordinates[0] &&
    geojson.geometry.coordinates[0].length > 2
  ) {
    const firstPoint = geojson.geometry.coordinates[0][0];
    state.polygon.updateCoordinate(
      `0.${state.currentVertexPosition}`,
      firstPoint[0],
      firstPoint[1]
    );
  }

  this.map.fire("draw.create", { features: [state.polygon.toGeoJSON()] });

  this.changeMode("simple_select");
};

DrawFreePolygon.onStop = function (state: any) {
  this.map.dragPan.enable();
  this.map.doubleClickZoom.enable();
};

DrawFreePolygon.toDisplayFeatures = function (
  state: any,
  geojson: any,
  display: any
) {
  display(geojson);
};

DrawFreePolygon.onTrash = function (state: any) {
  this.deleteFeature([state.polygon.id], { silent: true });
  this.changeMode("simple_select");
};

DrawFreePolygon.onKeyUp = function (state: any, e: any) {
  if (e.keyCode === 27) {
    if (state.currentVertexPosition > 2 && !state.isFinished) {
      state.isFinished = true;
      const geojson = state.polygon.toGeoJSON();
      if (
        geojson &&
        geojson.geometry &&
        geojson.geometry.coordinates[0] &&
        geojson.geometry.coordinates[0].length > 2
      ) {
        const firstPoint = geojson.geometry.coordinates[0][0];
        state.polygon.updateCoordinate(
          `0.${state.currentVertexPosition}`,
          firstPoint[0],
          firstPoint[1]
        );
        this.map.fire("draw.create", { features: [state.polygon.toGeoJSON()] });
      }
    } else {
      this.deleteFeature([state.polygon.id], { silent: true });
    }
    this.changeMode("simple_select");
  }
};

export default DrawFreePolygon;
