import BaseLayer from '../../baseLayer'
import { ILegend } from '../../config'
import { Contour } from '../../lib/wContour/Contour'
import { Polygon } from '../../lib/wContour/Global/Polygon'
import { PolyLine } from '../../lib/wContour/Global/PolyLine'
import { Interpolate } from '../../lib/wContour/Interpolate'
import { defaultOptions, IOptions, TData } from './config'
import Point2Grid from './point2Grid'
class ContourLayer extends BaseLayer {
  /**
   *
   * 绘制等值线/等值面的图层
   * 栅格数据类型为二维数组，从左下角开始,eg: [[18,20,17],[24,22,24]]；
   * 离散点数据类型为json数组，eg: [{lon:0,lat:0,tem:20}, {lon:1,lat:1,tem:21}]
   * @param {((number | string)[][] | { [name: string]: number | string }[])} data
   * @param {IOptions} options
   * @memberof ContourLayer
   */

  constructor(public data: TData, public initOptions: IOptions) {
    super('contour')
    // debugger
    // this.bindMap(this.mapOptions.mapId)
    this.initOptions = {
      // labelMaxDistance: this.map.getContainer().clientWidth / 4,
      ...defaultOptions,
      ...this.initOptions,
    }
    this.initOptions.contourLabelOption = {
      ...defaultOptions.contourLabelOption,
      ...this.initOptions.contourLabelOption,
    }
    this.initOptions.contourLineOption = {
      ...defaultOptions.contourLineOption,
      ...this.initOptions.contourLineOption,
    }
    this.init()
  }

  private contourGeoJSON = {} as GeoJSON.FeatureCollection

  init() {
    return this
  }

  addLayer() {
    this.contourGeoJSON = this.calculateGeojson()
    this.map.addSource('contour-layer', {
      type: 'geojson',
      data: this.contourGeoJSON,
    })

    const paintColor = this.getPaintColor()
    this.map.addLayer({
      id: 'contour-layer',
      type: 'line',
      paint: {
        'line-color': ['case', ...paintColor],
      },
      source: 'contour-layer',
    })
  }

  addTo(mapId?: string) {
    this.bindMap(mapId)
    this.addLayer()
    return this
  }

  // 处理legend的数据，转换成相应的paint限制参数
  getPaintColor() {
    const list = []
    const { legend } = this.initOptions
    legend?.forEach((item) => {
      list.push(['<=', ['get', 'value'], item.value])
      list.push(this.getRgba(item.color))
    })
    list.push(
      legend ? this.getRgba(legend[legend.length - 2].color) : '#ee34e6'
    )
    return list
  }

  /**
   *
   * 离散点数据先进行插值操作
   * 生成等值线的featureCollection
   * @returns
   * @memberof ContourLayer
   */
  private calculateGeojson() {
    let {
      dataType,
      gridOptions,
      field,
      analysisValues,
      undef,
      renderType,
      scale,
      lonLatAlias,
    } = this.initOptions
    let {
      xStart,
      xEnd,
      xDelta,
      yStart,
      yEnd,
      yDelta,
    } = this.initOptions.gridOptions
    let gridData: number[][] = []
    let flag: number[][] = []
    console.log(`this.data`, this.data)
    if (dataType === 'point') {
      const firstData = this.data[0] as { [name: string]: number | string }
      if (!firstData[lonLatAlias![0]] || !firstData[lonLatAlias![1]])
        this.consoleError(
          '请检查下数据中表示经度/纬度的字段与lonLatAlias参数，是否一致！'
        )
      if (!field || !firstData[field])
        this.consoleError(
          '数据类型为离散点时，请传入正确的field参数，通过field参数确定取数据中的哪个字段进行绘制！'
        )
      const point2Grid = new Point2Grid(<[]>this.data, {
        valueName: field || '',
        gridOptions,
        scale,
        latAlias: lonLatAlias![1],
        lonAlias: lonLatAlias![0],
      })
      gridData = point2Grid.getGridData()
    } else {
      const temData = this.data as (string | number)[][]
      for (let i = 0; i < temData.length; i++) {
        let temp = []
        for (let j = 0; j < temData[i].length; j++) {
          temp.push(Number(temData[i][j]) * scale!)
        }
        gridData.push(temp)
      }
    }
    // console.log(`gridData`, gridData)
    console.log(`object`, {
      xStart,
      yStart,
      xEnd,
      yEnd,
      xDelta,
      yDelta,
    })
    const xy = Interpolate.createGridXY_Delt(
      xStart,
      yStart,
      xEnd,
      yEnd,
      xDelta,
      yDelta
    )
    console.log(`xy`, xy)
    const borders = Contour.tracingBorders(gridData, xy[0], xy[1], flag, undef!)
    const contours = Contour.tracingContourLines(
      gridData,
      xy[0],
      xy[1],
      analysisValues.length,
      analysisValues,
      undef!,
      borders,
      flag
    )
    console.log(`gridData`, gridData)
    Contour.smoothLines(contours)
    let polygons: Polygon[] = []
    if (renderType.indexOf('surface') > -1) {
      polygons = Contour.tracingPolygons(
        gridData,
        contours,
        borders,
        analysisValues
      )
    }
    console.log(`polygons`, contours, polygons)
    return this.calculateFeatureCollection(contours, polygons)
  }

  /**
   *
   * 组装成等值线的FeatureCollection
   * @private
   * @param {PolyLine[]} contours
   * @returns {GeoJSON.FeatureCollection}
   * @memberof ContourLayer
   */
  private calculateFeatureCollection(
    polylines: PolyLine[],
    polygons: Polygon[]
  ): GeoJSON.FeatureCollection {
    let features = []
    const { renderType } = this.initOptions
    if (renderType.indexOf('surface') > -1) {
      for (let polygon of polygons) {
        let polyline = polygon.OutLine
        let feature = this.calculateFeature('Polygon', polyline, polygon)
        if (polygon.HasHoles()) {
          for (let i = 0; i < polygon.HoleLines.length; i++) {
            let hole = polygon.HoleLines[i]
            let holeFeature = this.calculateFeature('Polygon', hole)
            holeFeature.properties['isHole'] = true
            features.push(holeFeature)
          }
        }
        features.push(feature)
      }
    }
    if (renderType.indexOf('line') > -1) {
      for (let polyline of polylines) {
        let feature = this.calculateFeature('LineString', polyline)
        features.push(feature)
      }
    }
    let geojson = {
      type: 'FeatureCollection',
      features: features,
    } as GeoJSON.FeatureCollection
    console.log(`geojson`, geojson)
    return geojson
  }

  /**
   *
   * 组装成单条等值线的geojson
   * @private
   * @param {("LineString" | "Polygon")} typeStr
   * @param {PolyLine} currentLine
   * @returns
   * @memberof ContourLayer
   */
  private calculateFeature(
    type: 'LineString' | 'Polygon',
    polyline: PolyLine,
    polygon?: Polygon
  ) {
    let coors: number[][] = []
    for (let pt of polyline.PointList) {
      coors.push([pt.X, pt.Y])
    }
    let geometry
    let val = polyline.Value

    if (type === 'LineString') {
      geometry = { type: 'LineString', coordinates: coors } as any
    } else if (type === 'Polygon') {
      const { analysisValues } = this.initOptions
      geometry = { type: 'Polygon', coordinates: [coors] } as any
      if (polygon && analysisValues) {
        if (polygon.IsHighCenter || polygon.IsBorder) {
          let idx = analysisValues.indexOf(polygon.LowValue)
          if (idx >= 0 && idx < analysisValues.length - 1) {
            val = analysisValues[idx + 1]
          } else {
            val = polygon.HighValue
          }
        } else {
          val = polygon.LowValue
        }
        if (polygon.HasHoles()) {
          for (let i = 0; i < polygon.HoleLines.length; i++) {
            let hole = polygon.HoleLines[i]
            let holeCoors: number[][] = []
            for (let pt of hole.PointList) {
              holeCoors.push([pt.X, pt.Y])
            }
            geometry['coordinates'].push(holeCoors)
          }
        }
      }
    }
    let properties: { id: number; value: number; isHole?: boolean } = {
      id: polyline.BorderIdx,
      value: val,
    }
    let feature = {
      type: 'Feature',
      geometry: geometry,
      properties: properties,
    }
    return feature
  }
}

export default ContourLayer
