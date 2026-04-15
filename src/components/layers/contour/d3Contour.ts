// import * as d3 from 'd3'
// import BaseLayer from '../../baseLayer'
// import { ILegend } from '../../config'
// import { defaultOptions, IOptions, TData } from './config'
// import Point2Grid from './point2Grid'
// class ContourLayer extends BaseLayer {
//   // d3进行绘制等值线，需要进行参数设置
//   constructor(public data: TData, public initOptions: IOptions) {
//     super('contour')
//     // debugger
//     // this.bindMap(this.mapOptions.mapId)
//     this.initOptions = {
//       // labelMaxDistance: this.map.getContainer().clientWidth / 4,
//       ...defaultOptions,
//       ...this.initOptions,
//     }
//     this.initOptions.contourLabelOption = {
//       ...defaultOptions.contourLabelOption,
//       ...this.initOptions.contourLabelOption,
//     }
//     this.initOptions.contourLineOption = {
//       ...defaultOptions.contourLineOption,
//       ...this.initOptions.contourLineOption,
//     }
//     this.init()
//   }

//   init() {
//     // 这个里面进行数据的获取和渲染，需要将数据处理成一维数组的状态是使用d3.contour设置
//     // 一维数组的数据规格是从左上方开始渲染数据，一直到数据边界
//   }

//   addTo(mapId?: string) {
//     this.bindMap(mapId)
//     this.addLayer()
//     return this
//   }

//   /**
//    * 进行插值的计算，这里借用了之前的离散点计算公式，获取二维数组
//    */

//   addLayer() {
//     let { dataType, gridOptions, field, lonLatAlias, scale } = this.initOptions
//     let gridData: number[][] = []
//     if (dataType === 'point') {
//       const firstData = this.data[0] as { [name: string]: number | string }
//       if (!firstData[lonLatAlias![0]] || !firstData[lonLatAlias![1]])
//         this.consoleError(
//           '请检查下数据中表示经度/纬度的字段与lonLatAlias参数，是否一致！'
//         )
//       if (!field || !firstData[field])
//         this.consoleError(
//           '数据类型为离散点时，请传入正确的field参数，通过field参数确定取数据中的哪个字段进行绘制！'
//         )
//       const point2Grid = new Point2Grid(<[]>this.data, {
//         valueName: field || '',
//         gridOptions,
//         scale,
//         latAlias: lonLatAlias![1],
//         lonAlias: lonLatAlias![0],
//       })
//       gridData = point2Grid.getGridData()
//     } else {
//       const temData = this.data as (string | number)[][]
//       for (let i = 0; i < temData.length; i++) {
//         let temp = []
//         for (let j = 0; j < temData[i].length; j++) {
//           temp.push(Number(temData[i][j]) * scale!)
//         }
//         gridData.push(temp)
//       }
//     }
//     // 将获得的这个gridData进行处理数据，当前是从左下往右上的顺序，因此需要重新进行排序
//     let oneDimensionalGridData: number[] = []
//     gridData.forEach((item) => {
//       oneDimensionalGridData = [...item, ...oneDimensionalGridData]
//     })
//     const width = this.initOptions.gridOptions.xSize
//     const height = this.initOptions.gridOptions.ySize
//     this.drawContour(width, height, oneDimensionalGridData)
//   }

//   drawContour(width: number, height: number, oneDimensionalGridData: number[]) {
//     let that = this
//     const { legend } = this.initOptions
//     let canvas: HTMLCanvasElement | undefined = undefined
//     let context: any
//     if (!canvas) {
//       canvas = document.createElement('canvas')
//       canvas.setAttribute('id', 'canvas-layer')
//       this.map.getCanvasContainer().appendChild(canvas)
//       context = canvas.getContext('2d')!
//       //设置canvas透明度
//       canvas.width = width
//       canvas.height = height
//       context.clearRect(0, 0, width, height)
//     }
//     canvas.style.display = 'block'
//     var d3Path = d3.geoPath(null, context) //绘图笔
//     //绘图登高线图
//     var contours = d3
//       .contours()
//       .size([width, height])
//       .thresholds(this.initOptions.analysisValues)(oneDimensionalGridData)
//     contours.forEach(function (geometry) {
//       context.beginPath()
//       d3Path(geometry)
//       var v = geometry.value
//       // var acolor = 'red'
//       const colorObj = that.getRgba(
//         (that.calculateD3Legend(v, legend || [], 'all') as ILegend).color
//       )
//       context.fillStyle = colorObj
//       context.fill()
//       context.strokeStyle = colorObj
//       context.lineWidth = 1
//       context.stroke()
//     })
//     var source = this.map.getSource('canvas-source')
//     if (source) {
//       this.map.removeLayer('canvas-layer')
//       this.map.removeSource('canvas-source')
//     }
//     this.map.addSource('canvas-source', {
//       type: 'canvas',
//       canvas: 'canvas-layer',
//       coordinates: [
//         [
//           this.initOptions.gridOptions.xStart,
//           this.initOptions.gridOptions.yEnd,
//         ],
//         [this.initOptions.gridOptions.xEnd, this.initOptions.gridOptions.yEnd],
//         [
//           this.initOptions.gridOptions.xEnd,
//           this.initOptions.gridOptions.yStart,
//         ],
//         [
//           this.initOptions.gridOptions.xStart,
//           this.initOptions.gridOptions.yStart,
//         ],
//       ],
//       animate: true,
//     })
//     this.map.addLayer({
//       id: 'canvas-layer',
//       type: 'raster',
//       source: 'canvas-source',
//       paint: {
//         // 'raster-opacity': 0.65,
//         // 'raster-fade-duration': 0,
//       },
//     })
//     canvas.style.display = 'none'
//   }
// }

// export default ContourLayer
