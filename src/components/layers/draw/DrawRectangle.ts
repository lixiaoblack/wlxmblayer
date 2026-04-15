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
        return
      // Now check initial state wasn't false (we leave it disabled if so)
      if (!ctx._ctx.store.getInitialConfigValue('doubleClickZoom')) return
      ctx.map.doubleClickZoom.enable()
    }, 0)
  },
  disable(ctx: any) {
    setTimeout(() => {
      if (!ctx.map || !ctx.map.doubleClickZoom) return
      // Always disable here, as it's necessary in some cases.
      ctx.map.doubleClickZoom.disable()
    }, 0)
  },
}

const DrawRectangle: any = {
  //修改模式后的启动函数
  onSetup: function (opts: any) {
    const rectangle = this.newFeature({
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'Polygon',
        coordinates: [[]],
      },
    })
    this.addFeature(rectangle)
    this.clearSelectedFeatures()
    doubleClickZoom.disable(this)
    this.updateUIClasses({ mouse: 'add' })
    this.setActionableState({
      trash: true,
      combineFeatures: false,
      uncombineFeatures: false,
    })
    return {
      rectangle,
    }
  },
  // 当快速点击地图时触发
  onTap: function (state: any, e: TouchEvent) {
    // emulate 'move mouse' to update feature coords
    if (state.startPoint) this.onMouseMove(state, e)
    // emulate onClick
    this.onClick(state, e)
  },
  //点击事件
  onClick: function (state: any, e: any) {
    if (
      state.startPoint &&
      state.startPoint[0] !== e.lngLat.lng &&
      state.startPoint[1] !== e.lngLat.lat
    ) {
      this.updateUIClasses({ mouse: 'pointer' })
      state.endPoint = [e.lngLat.lng, e.lngLat.lat]
      this.changeMode('simple_select', { featuresId: state.rectangle.id })
    }
    const startPoint = [e.lngLat.lng, e.lngLat.lat]
    state.startPoint = startPoint
  },
  // 鼠标移动事件
  onMouseMove: function (state: any, e: any) {
    // 如果startPoint存在，更新一下feature的点位数据
    if (state.startPoint) {
      state.rectangle.updateCoordinate(
        '0.0',
        state.startPoint[0],
        state.startPoint[1]
      ) //minX, minY - the starting point
      state.rectangle.updateCoordinate('0.1', e.lngLat.lng, state.startPoint[1]) // maxX, minY
      state.rectangle.updateCoordinate('0.2', e.lngLat.lng, e.lngLat.lat) // maxX, maxY
      state.rectangle.updateCoordinate('0.3', state.startPoint[0], e.lngLat.lat) // minX,maxY
      state.rectangle.updateCoordinate(
        '0.4',
        state.startPoint[0],
        state.startPoint[1]
      ) //minX,minY - ending point (equals to starting point)
    }
  },
  // Whenever a user clicks on a key while focused on the map, it will be sent here
  onKeyUp: function (state: any, e: any) {
    if (e.keyCode === 27) return this.changeMode('simple_select')
  },
  onStop: function (state: any) {
    doubleClickZoom.enable(this)
    this.updateUIClasses({ mouse: 'none' })
    this.activateUIButton()

    // check to see if we've deleted this feature
    if (this.getFeature(state.rectangle.id) === undefined) return

    //remove last added coordinate
    state.rectangle.removeCoordinate('0.4')
    if (state.rectangle.isValid()) {
      this.map.fire('draw.create', {
        features: [state.rectangle.toGeoJSON()],
      })
    } else {
      this.deleteFeature([state.rectangle.id], { silent: true })
      this.changeMode('simple_select', {}, { silent: true })
    }
  },
  //渲染时按要素触发，以将原始要素转换为要素集以在地图上显示
  toDisplayFeatures: function (state: any, geojson: any, display: any) {
    const isActivePolygon = geojson.properties.id === state.rectangle.id
    geojson.properties.active = isActivePolygon ? 'true' : 'false'
    if (!isActivePolygon) return display(geojson)

    // Only render the rectangular polygon if it has the starting point
    if (!state.startPoint) return

    // wxm_new
    if (state.startPoint) {
      display(
        this.createVertex(
          state.rectangle.id,
          geojson.geometry.coordinates[0][0],
          `0.0`,
          false
        )
      )
    }
    // wxm_new

    return display(geojson)
  },
  onTrash: function (state: any) {
    this.deleteFeature([state.rectangle.id], { silent: true })
    this.changeMode('simple_select')
  },
  // wxm_new
  createVertex: function (
    parentId: any,
    coordinates: any,
    path: any,
    selected: any
  ) {
    return {
      type: 'Feature',
      properties: {
        meta: 'vertex',
        parent: parentId,
        coord_path: path,
        active: selected ? 'true' : 'false',
      },
      geometry: {
        type: 'Point',
        coordinates,
      },
    }
  },
}

export default DrawRectangle
