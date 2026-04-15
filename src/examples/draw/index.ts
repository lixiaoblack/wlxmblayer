/*
 * @Autor: lq
 * @Date: 2022-04-02 16:58:13
 * @LastEditTime: 2025-11-26 16:27:17
 * @Description:
 */
import fly from "flyio";
import YMapbox from "../../components";
import DrawLayer from "../../components/layers/draw";
import { yRadio } from "../../ui";
import baseUI from "../../ui";
import { Geometry, Feature, GeoJsonProperties } from "geojson";
import PlotLayer from "../../components/layers/draw/Plot";

let demo = 1;

if (demo === 1) {
  const domWrap = baseUI.createElement("div", "#y-draw", document.getElementById("g-map"));
  const plotWrap = baseUI.createElement("div", "#y-plot", document.getElementById("g-map"));
  let ymap = new YMapbox({
    mapType: ["windy", "TianDiTu.Normal.Annotion"],
    center: [115.93197951728632, 27.614970671580636],
    zoom: 5.8,
    accessToken: undefined,
    load: (map) => {
      fly.get("/data/area/jx_xz.geojson").then((res) => {
        const areaData = res.data;

        // ymap.loadDem()

        let isClick = false;
        let selectArea: any = {};

        let result = undefined;
        const draw = new DrawLayer({
          drawOver: (feature) => {
            console.log(feature);
            
          },
          analysisOver: (feature) => {
            if (isClick) return;
            // if (!feature) {
            //   Object.entries(selectArea).forEach((item: any) => {
            //     if (item[1].properties.drawType === "draw_polygon") {
            //       delete item[0];
            //       draw.clear(item[1].properties.drawId)
            //     }
            //   })
            //   return;
            // }
            // areaData.features.forEach((item: Feature<Geometry, GeoJsonProperties>) => {
            //   const code = item.properties!.code;
            //   let geojson = selectArea[code];

            //   if (geojson && selectArea[code].properties.drawType === "draw_point") {
            //     return;
            //   }
            //   result = draw.isIntersect(feature, item);
            //   if (geojson && geojson.properties.drawType === "draw_polygon") {
            //     delete selectArea[code];
            //     draw.clear(geojson.properties.drawId);
            //   }
            //   if (result) {
            //     let drawId = draw.add(item)!;
            //     selectArea[code] = item;
            //     selectArea[code].properties.drawId = drawId[0];
            //     selectArea[code].properties.drawType = "draw_polygon";
            //   }
            // });
            // console.log(selectArea);
          },
        }, {
          fillColor: '#f00',
          fillOpacity: 1,
          lineColor: '#f00',
          lineWidth: 0
          // isMeasure: true
        }).addTo();

        // setTimeout(() => {
        //   draw.removeLayer()
        // }, 1000 * 20)

        let plot = new PlotLayer();

        plot.on('end', (e: any) => {
          console.log('图形绘制完成：', e);
        });

        // plot.setStyle("rgba(255,0,0,0.4)", "rgba(255,255,0,0.4)")
        

        // draw.drawOptions = {
        //   analysisDrawMethod: 'draw_polygon'
        // }

        

        // ymap.addGeojson(
        //   areaData,
        //   {
        //     type: 'fill',
        //     paint: {
        //       'fill-color': 'rgba(255,0,0,0.1)'
        //     }
            
        //   },
        //   (features) => {
        //     if (!isClick || !features) return;
        //     const code = features[0].properties!.code;
        //     let geojson = selectArea[code];
            
        //     if (geojson && geojson.properties.drawType === "draw_polygon") {
        //       return;
        //     }
        //     if (geojson && geojson.properties.drawType === "draw_point") {
        //       delete selectArea[code];
        //       draw.clear(geojson.properties.drawId);
        //       return
        //     } else {
        //       let feature = features[0];
        //       let drawId = draw.add(feature)!;

        //       selectArea[code] = features[0];
        //       selectArea[code].properties.drawId = drawId[0];
        //       selectArea[code].properties.drawType = "draw_point";
        //     }

        //     console.log(selectArea);

        //     draw.analysis(features![0], 'draw_union')
        //   }
        // );

        // ymap.addGeojson(
        //   areaData,
        //   {
        //     type: 'line',
        //     paint: {
        //       'line-color': '#ff0'
        //     }
            
        //   }
        // );
        // draw.draw('draw_polygon');
        new yRadio(
          [
            {
              label: "点",
              value: "draw_point",
              aliIconUrl: "icon-a-yuanStroke",
            },
            {
              label: "线",
              value: "draw_line_string",
              aliIconUrl: "icon-zhixian",
            },
            {
              label: "多边形",
              value: "draw_polygon",
              aliIconUrl: "icon-duobianxing",
            },
            {
              label: "矩形",
              value: "draw_rectangle",
              aliIconUrl: "icon-Union",
            },
            { label: "集合", value: "draw_union", aliIconUrl: "icon-Union" },
            { label: "相差", value: "draw_diff", aliIconUrl: "icon-Union" },
            {
              label: "相交",
              value: "draw_intersect",
              aliIconUrl: "icon-Union",
            },
            { label: "第三方JSON", value: "other", aliIconUrl: "icon-Union" },
            {
              label: "圆形",
              value: "drag_circle",
              aliIconUrl: "icon-a-yuanStroke",
            },
            {
              label: "箭头",
              value: "draw_arrow",
              aliIconUrl: "icon-a-jiantou1Stroke",
            },
            {
              label: "清除",
              value: "clear",
              aliIconUrl: "icon-a-jiantou1Stroke",
            },
            {
              label: "结束绘制",
              value: "over",
              aliIconUrl: "icon-a-jiantou1Stroke",
            },
          ],
          {
            className: ".y-draw-radio",
            wrapDiv: domWrap,
            callBack: {
              click: (event: any, isActive: boolean, value: any) => {
                if (value === "draw_point") {
                  isClick = true;
                  draw.colseDraw("simple_select");
                } else if (value === "clear") {
                  draw.clear();
                } else if (value === "over") {
                  draw.colseDraw();
                } else if (value === "other") {
                } else {
                  isClick = false;
                  draw.draw(value, false);
                }
              },
            },
          }
        );
        new yRadio(
          [
            {
              label: "闭合曲面",
              value: "closed_curve",
              aliIconUrl: "icon-a-jiantou1Stroke",
            },
            {
              label: "指挥所",
              value: "gathering_place",
              aliIconUrl: "icon-a-jiantou1Stroke",
            },
            {
              label: "钳击箭头",
              value: "double_arrow",
              aliIconUrl: "icon-a-jiantou1Stroke",
            },
            {
              label: "平尾胖箭头",
              value: "fine_arrow",
              aliIconUrl: "icon-a-jiantou1Stroke",
            },
            // {
            //   label: "平尾直箭头",
            //   value: "straight_arrow",
            //   aliIconUrl: "icon-a-jiantou1Stroke",
            // },
            {
              label: "燕尾胖箭头",
              value: "tailed_fine_arrow",
              aliIconUrl: "icon-a-jiantou1Stroke",
            },
            {
              label: "多点平尾箭头",
              value: "attack_arrow",
              aliIconUrl: "icon-a-jiantou1Stroke",
            },
            {
              label: "多点燕尾箭头",
              value: "tailed_attack_arrow",
              aliIconUrl: "icon-a-jiantou1Stroke",
            },
            // {
            //   label: "线箭头",
            //   value: "line_arrow",
            //   aliIconUrl: "icon-a-jiantou1Stroke",
            // },
            {
              label: "清除",
              value: "clear",
              aliIconUrl: "icon-a-jiantou1Stroke",
            },
            {
              label: "结束绘制",
              value: "over",
              aliIconUrl: "icon-a-jiantou1Stroke",
            },
          ],
          {
            className: ".y-draw-radio",
            wrapDiv: plotWrap,
            callBack: {
              click: (event: any, isActive: boolean, value: any) => {
                // if (value === "draw_point") {
                //   isClick = true;
                //   draw.colseDraw("simple_select");
                // } else if (value === "clear") {
                //   draw.clear();
                // } else if (value === "over") {
                //   draw.colseDraw();
                // } else if (value === "other") {
                // } else {
                //   isClick = false;
                // }
                // let plot = new PlotLayer();
                if (value === 'over') {
                  plot.stopDraw()
                } else if (value === 'clear') {
                  plot.destroy()
                } else {
                  plot.draw(value);
                }
              },
            },
          }
        );
      });
    },
  });
} else if (demo == 2) {
  let ymap = new YMapbox({
    mapType: ["Geoq.Normal.PurplishBlue"],
    center: [115.93197951728632, 27.614970671580636],
    zoom: 5.8,
    accessToken: undefined,
    load: (map) => {
      let yancao = fly.get("public/json/youcai.geojson")
      let gz = fly.get("public/data/area/gz_s.geojson")
      fly.all([yancao, gz]).then(([yancao, gz]) => {
        console.log(yancao.data, gz.data);
        ymap.addGeojson(yancao.data, {
          type: 'fill'
        })
        ymap.addGeojson(gz.data, {
          type: 'line'
        })
      })
      // fly.get("public/data/area/gz_s.geojson").then((res) => {
      // fly.get("public/json/yancao.geojson").then((res) => {
      //   const areaData = res.data;
      //   console.log(areaData);
        
      //   ymap.addGeojson(areaData, {
      //     type: 'fill'
      //   })
      // })
    }
  })
}
