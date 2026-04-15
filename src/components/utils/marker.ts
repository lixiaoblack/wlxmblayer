export const formatMarker = (data: {
  startLat: number
  endLat: number
  startLon: number
  endLon: number
  latStep: number
  lonStep: number
  unit: string
  DS: string[][]
}) => {
  // 创建一个数组，数组需要含有name，经纬度
  const { DS, startLat, startLon, latStep, lonStep } = data
  const list: { [name: string]: any }[] = []
  // 数据文件从左下开始，一直向右上
  // let lat = startLat
  // let lon = startLon
  DS.forEach((latItem, latIndex) => {
    latItem.forEach((lonItem, lonIndex) => {
      // 数据结构渲染
      if (lonItem.indexOf('999.0') > -1) {
        lonItem = '-'
      }
      list.push({
        lat: startLat + latIndex * latStep,
        lon: startLon + lonIndex * lonStep,
        name: lonItem,
      })
    })
  })
  return list
}
