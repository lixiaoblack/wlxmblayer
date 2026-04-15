/*
 * @Autor: lq
 * @Date: 2023-08-16 13:26:19
 * @LastEditTime: 2025-02-14 18:54:51
 * @Description: 
 */
import { Marker, Popup } from 'mapbox-gl'
import BaseLayer from '../../baseLayer'
import { MarkerIOptions, windSpeedIconName } from './config'
import { Feature, Geometry, GeoJsonProperties } from 'geojson'

class MarkerLayer extends BaseLayer {
  constructor(
    public data: { [name: string]: any }[],
    public initOptions: MarkerIOptions[],
    public commonOptions?: Partial<MarkerIOptions>
  ) {
    super('marker')
    this.init()
  }

  newMarkerMap: number[] = []
  markers: any = new Object()
  markersOnScreenMap: any = new Object()
  mapPitch: string = '0'

  init() {}

  addTo(mapId?: string) {
    this.bindMap(mapId);
    this.render();
    return this;
  }
  
  render() {
   
    const sourceData = this.getGeojsonData(this.data)
    const isCluster = this.commonOptions?.isCluster
    this.map.addSource('marker-layer', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: sourceData,
      },
      cluster: isCluster,
      clusterRadius: 35,
      ...this.commonOptions?.clusterOptions,
    })
    this.map.addLayer({
      id: 'marker-layer',
      type: 'symbol',
      source: 'marker-layer',
    })
    this.map.on('data', (e: any) => {
      if (e.sourceId !== 'marker-layer' || !e.isSourceLoaded) return
      // this.map.on('zoomend', this.updateMarkers.bind(this))
      // this.map.on('pitch', this.updateMarkers.bind(this))
      this.updateMarkers()
    })
  }

  updateMarkers() {
    this.mapPitch = parseInt(this.map.getPitch() + '') + ''
    this.newMarkerMap = []
    const sourceObj = this.map.getSource('marker-layer')
    // 获取不到数据啊
    const features = this.map.querySourceFeatures('marker-layer')

    features.forEach((item: { properties: any; geometry: any }) => {
      let coordinates: any = []
      let props: { [name: string]: any } = {}
      let id: number = -100
      const { properties, geometry } = item
      if (properties) {
        if (properties.cluster) {
          // 当前是聚合的点，当前点需要使用id在全部数据里面进行获取
          id = properties.cluster_id
          if (id) {
            //@ts-ignore
            sourceObj.getClusterLeaves(id, 10, 0, async (e: any, f: any) => {
              // f就是聚合的数据,展示第一个数据作为参数
              coordinates = f[0].geometry.coordinates
              props = f[0].properties
              this.renderPoints(coordinates, props, id)
            })
          }
        } else {
          id = properties.id
          coordinates = (geometry as any).coordinates
          props = properties
          this.renderPoints(coordinates, props, id)
        }
      }
    })

    for (const key in this.markersOnScreenMap) {
      if (!this.newMarkerMap.includes(Number(key))) {
        this.markersOnScreenMap[key] && this.markersOnScreenMap[key].remove()
        delete this.markersOnScreenMap[key]
      }
    }
  }

  // 渲染打点的数据
  renderPoints(
    coordinates: any,
    props: { [name: string]: any },
    id: number | null
  ) {
    if (!id) return

    const el = document.createElement('div')
    el.className = 'marker'
    // el.style.width = '20px'
    // el.style.height = '20px'
    const html = this.renderHtml(el, props, coordinates)
    el.innerHTML = html
    const marker = new Marker(el).setLngLat(coordinates)
    // 绑定点击事件
    if (this.commonOptions && this.commonOptions?.clickCallback) {
      el.onclick = (e) => {
        e.stopPropagation()
        this.commonOptions!.clickCallback!({ e, marker, props })
      }
    }

    if (!this.markersOnScreenMap[id]) {
      marker.addTo(this.map)
      this.markersOnScreenMap[id] = marker
    }
    this.newMarkerMap.push(id)
  }

  // 渲染内部dom位置，进行渲染
  renderHtml(
    el: HTMLDivElement,
    props: { [name: string]: any },
    coordinates: any
  ) {
    let renderHtml = ''
    this.initOptions.forEach((item) => {
      if (item.type === 'text') {
        renderHtml += `
            <div 
              class="marker-${item.field}" 
              style="${
                item.iconAnchor
                  ? `position:absolute;top:${item.iconAnchor[0]}px;left:${item.iconAnchor[1]}px`
                  : `transform: translate3d(-50%, -50%, 0)`
              } ;
              width: max-content;
              font-size:${item.iconSize ? item.iconSize[0] + 'px' : '14px'};
              background-color:${item.background ? item.background : ''};
              color:${this.renderColor(item, props[item.field])};display: flex">
              ${
                item.suffix
                  ? `<span>${item.suffix ? item.suffix : ''}</span>`
                  : ''
              }
                <span>${props[item.field]}</span>
                ${
                  item.prefix
                    ? `<span>${item.prefix ? item.prefix : ''}</span>`
                    : ''
                }
              
            </div>
          `
      } else if (item.type === 'image') {
        renderHtml += `
            <div class="marker-${item.field}" 
              style="${
                item.iconAnchor
                  ? `position:absolute;top:${item.iconAnchor[0]}px;left:${item.iconAnchor[1]}px`
                  : ''
              } ;
              ${
                item.iconSize
                  ? `width:${item.iconSize[0]}px;height:${item.iconSize[1]}px`
                  : ''
              };
              background-color:${item.background ? item.background : ''};
              background-image:url(${item.url});
              background-repeat: no-repeat;background-size: contain;background-position: center center;">
            </div>
          `
      } else if (item.type === 'windPlume') {
        renderHtml += `
            <div class="marker-${item.field}" 
              style="${
                item.iconAnchor
                  ? `position:absolute;top:${item.iconAnchor[0]}px;left:${item.iconAnchor[1]}px`
                  : ''
              } ;
              ${
                item.iconSize
                  ? `width:${item.iconSize[0]}px;height:${item.iconSize[1]}px`
                  : ''
              };
              
              background-color:${item.background ? item.background : ''};
              background-image:url(${
                process.env.NODE_ENV === 'development' ? 'public' : ''
              }/images/windPlume/${this.windSpeed2IconName(
          props[item.field]
        )}.png);
              transform: rotate(${props['wd']}deg);
              background-repeat: no-repeat;background-size: contain;background-position: center center;">
            </div>
          `
      }

      if (item.showPoint) {
        renderHtml += `<div style='background-color: ${item.background}; margin-top: 4px;width: 8px; height: 8px; border-radius: 50%'></div>`
      }

      // $(el).on('click', `.marker-${item.field}`, (e) => {
      //   if (item.clickCallback) {
      //     item.clickCallback!({ e, props })
      //   }
      //   if (item.popUp && typeof item.popUp === 'string') {
      //     const popup = new Popup()
      //       .setLngLat(coordinates)
      //       .setHTML(item.popUp)
      //       .addTo(this.map)
      //   }
      // })
    })
    return `<div style="position:relative;cursor: pointer;transform:rotateX(${this.mapPitch}deg);">${renderHtml}</div>`
  }
  // 数据整理为geojson数据
  getGeojsonData(data: { [name: string]: any }[]) {
    const list: Feature<Geometry, GeoJsonProperties>[] = []
    let lon = 'lon'
    let lat = 'lat'
    if (this.commonOptions && this.commonOptions.lonLatAlias) {
      lon = this.commonOptions.lonLatAlias[0]
      lat = this.commonOptions.lonLatAlias[1]
    }
    this.data.forEach((item) => {
      list.push({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [Number(item[lon]), Number(item[lat])],
        },
        properties: {
          ...item,
        },
      })
    })
    return list
  }
  windSpeed2IconName(
    ws: number,
    preFix = 'wind',
    iconNameList: number[] = windSpeedIconName
  ) {
    let currentIconName = iconNameList[0]
    iconNameList.some((iconName) => {
      currentIconName = iconName
      if (iconName >= ws) return true
      return false
    })
    return preFix + currentIconName
  }

  renderColor(item: MarkerIOptions, value: number) {
    if (item.legend) {
      // 根据当前的legend的数据处理不同的颜色
      return this.calculateLegend(value, item.legend, 'rgba')
    } else {
      return item.color
    }
  }

  remove() {
    for (const key in this.markersOnScreenMap) {
      this.markersOnScreenMap[key] && this.markersOnScreenMap[key].remove()
      delete this.markersOnScreenMap[key]
    }
  }
}

export default MarkerLayer
