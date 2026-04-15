import { randomNum } from "../../components/utils";


/*
 * @Autor: lq
 * @Date: 2022-03-09 09:42:47
 * @LastEditTime: 2023-06-25 19:05:42
 * @Description: 
 */
export const colorList: {[name: string]: string} = {
  无预警: "#11b68e",
  蓝色: "#4985ff",
  黄色: "#ffd855",
  橙色: "#fdad2b",
  红色: "#fc5d5e"
};
export const data = [
  { name: '西安', value: 161 },
  { name: '金坛', value: 62 },
  { name: '东营', value: 62 },
  { name: '牡丹江', value: 63 },
  { name: '遵义', value: 63 },
  { name: '绍兴', value: 63 },
  { name: '扬州', value: 64 },
  { name: '常州', value: 64 },
  { name: '潍坊', value: 65 },
  { name: '重庆', value: 66 },
  { name: '台州', value: 67 },
  { name: '南京', value: 67 },
  { name: '滨州', value: 70 },
  { name: '贵阳', value: 71 },
  { name: '无锡', value: 71 },
  { name: '本溪', value: 71 },
]
export const geoCoordMap:any = {
  西安: [108.95, 34.27],
  金坛: [119.56, 31.74],
  东营: [118.49, 37.46],
  牡丹江: [129.58, 44.6],
  遵义: [106.9, 27.7],
  绍兴: [120.58, 30.01],
  扬州: [119.42, 32.39],
  常州: [119.95, 31.79],
  潍坊: [119.1, 36.62],
  重庆: [106.54, 29.59],
  台州: [121.420757, 28.656386],
  南京: [118.78, 32.04],
  滨州: [118.03, 37.36],
  贵阳: [106.71, 26.57],
  无锡: [120.29, 31.59],
  本溪: [123.73, 41.3],
}

export const cityInfo = {
  西安市: {
    latlon: [34.27, 109.26],
    spell: "xian"
  },
  宝鸡市: {
    latlon: [34.37, 107.23],
    spell: "baoji",
  },
  咸阳市: {
    latlon: [34.85, 108.7],
    spell: "xianyang",
  },
  杨凌区: {
    latlon: [34.28, 108.02],
    spell: "yangling",
  },
  铜川市: {
    latlon: [35.45, 109.31],
    spell: "tongchuan",
  },
  渭南市: {
    latlon: [34.9469, 109.8476],
    spell: "weinan",
  },
  延安市: {
    latlon: [36.6, 109.47],
    spell: "yanan",
  },
  榆林市: {
    latlon: [38.3, 109.77],
    spell: "yulin",
  },
  汉中市: {
    latlon: [33.07, 107.04],
    spell: "hanzhong",
  },
  安康市: {
    latlon: [32.7, 109.02],
    spell: "ankang",
  },
  商洛市: {
    latlon: [33.87, 109.93],
    spell: "shangluo",
  }
};

const chartColor = [
  "#4cd137",
  "#f0932b",
  "#c7ecee",
  "#EA2027",
  "#8F33CC",
  "#f368e0",
  "#0652DD",
  "#ffdd59",
  "#00FFFF",
  "#9f2d52",
  "#474787",
];

export const warningLetter2Category: {[name: string]: string}  = {
  "蓝色": "b",
  "黄色": "y",
  "橙色": "o",
  "红色": "r",
  "无预警": "n"
}

export const gotoMock = [
  {
    target: {
      position: {
        x: 0.96191481675595,
        y: 34.2274888049586,
        z: 25512547.999999996
      }
    }
  },
  {
    target: {
      position: {
        x: 100.96191481675595,
        y: 34.2274888049586,
        z: 25512547.999999996
      }
    }
  }
]

export const addWarningInfoMock = Object.entries(cityInfo).map((item, index) => {
  return {
    cityName: item[0],
    value: [item[1]['latlon'][1], item[1]['latlon'][0]],
    bgUrl: "public/images/info-bg.png",
    info: [randomNum(1,10),randomNum(1,10),randomNum(1,10),randomNum(1,10),randomNum(1,10)]
  }
})

export const addWarningFlagMock = Object.entries(cityInfo).map((item, index) => {
  return {
    cityName: item[0],
    value: [item[1]['latlon'][1], item[1]['latlon'][0]],
    type: "大风",
    level: Object.keys(colorList)[randomNum(1,4)],
    info: "sss"
  }
})

export const airLineMock = (() => {
  let data = Object.entries(cityInfo).map((item) => {
    let level = Object.keys(colorList)[randomNum(1,4)]
    return {
      name: item[0],
      level,
      value: [item[1].latlon[1], item[1].latlon[0]],
      coords: [[108.78, 34.09], [item[1].latlon[1], item[1].latlon[0]]]
    }
  })
  return {
    citys: data,
    moveLines: data
  }
})()

export const warningData = (() => {
  return Object.entries(cityInfo).map(item => {
    return {
      x: item[1].latlon[1],
      y: item[1].latlon[0],
      url: "public/images/warning-byor/道路结冰_o.png"
    }
  })
})()

export const gotoArr = (() => {
  return Object.entries(cityInfo).map(item => {
    return [item[1].latlon[1], item[1].latlon[0]]
  })
})()