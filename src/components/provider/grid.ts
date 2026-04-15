/*
 * @Autor: lq
 * @Date: 2022-03-10 11:32:30
 * @LastEditTime: 2023-07-24 00:26:25
 * @Description:
 */
export function formatData(data: string, unit = '') {
  let arr = data.split('b')
  let meta = arr[0].split(';')
  let content = arr.slice(1)
  let metaObj = {
    startLat: +meta[0],
    endLat: +meta[1],
    startLon: +meta[2],
    endLon: +meta[3],
    latStep: +meta[6],
    lonStep: +meta[7],
    unit: unit,
  }
  let DS = content.map((item: string) => {
    let tem = item.split(';').slice(0, -1)
    return tem
  })
  
  return {
    DS,
    ...metaObj,
  }
}
