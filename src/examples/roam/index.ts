/*
 * @Autor: lq
 * @Date: 2022-12-05 10:27:38
 * @LastEditTime: 2025-12-08 20:08:37
 * @Description:
 */
import fly from "flyio";
import YMapbox from "../../components/index";
// import GridLayer from "../../components/layers/grid/gray";
import dat from "dat.gui";
import { calCRData, splitArr } from "../../components/utils/index";
import RoamLayer from "../../components/layers/roam";
import { routeList } from "./config";
import * as turf from "@turf/turf";
import mapboxgl from "mapbox-gl";
import Segment from "../../components/layers/roam/segment";

let demo = 4;

if (demo === 1) {
  let gui = new dat.GUI();
  let radarFolder = gui.addFolder("轨迹");
  // let weatherFeature = gui.addFolder("气象要素");
  radarFolder.open();
  // 雷达
  let guiControls = {
    播放: false,
    跟随: false,
    回到原点: false,
    删除图层: false,
    显示轨迹点: false,
    两个点: false,
    设置时间和层级: false,
  };
  let play = radarFolder.add(guiControls, "播放", false);
  let follow = radarFolder.add(guiControls, "跟随", true);
  let stop = radarFolder.add(guiControls, "回到原点", false);
  let remove = radarFolder.add(guiControls, "删除图层", false);
  let showPoint = radarFolder.add(guiControls, "显示轨迹点");
  let getTwoPoint = radarFolder.add(guiControls, "两个点");
  let setTime = radarFolder.add(guiControls, "设置时间和层级");
  new YMapbox({
    mapType: ["GeovisMap"],
    center: [116.38929096603243, 39.9221078421032],
    zoom: 13,

    load: async (map) => {
      const res: any = await fly.get("/geojson/roam.json");

      const targetRoute = routeList;

      map.addSource("trace", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: {
            type: "LineString",
            coordinates: targetRoute,
          },
        },
      });
      map.addLayer({
        type: "line",
        source: "trace",
        id: "line",
        paint: {
          "line-color": "black",
          "line-width": 5,
        },
        layout: {
          "line-cap": "round",
          "line-join": "round",
        },
      });

      // 添加轨迹点圆点源
      map.addSource("trace-dot", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              properties: {},
              geometry: {
                type: "Point",
                coordinates: targetRoute[0], // 初始位置
              },
            },
          ],
        },
      });

      // 添加轨迹点圆点图层
      map.addLayer({
        id: "trace-dot-layer",
        type: "circle",
        source: "trace-dot",
        paint: {
          "circle-radius": 8,
          "circle-color": "#FF0000", // 红色圆点
          "circle-stroke-width": 2,
          "circle-stroke-color": "#FFFFFF", // 白色边框
        },
      });

      const animationDuration = 10 * 1000;

      const routeDistance = turf.length(turf.lineString(targetRoute));

      let start: number;

      function frame(time: number) {
        if (!start) start = time;

        const phase = (time - start) / animationDuration;

        if (phase > 1) {
          setTimeout(() => {
            // start = 0.0;
            return;
          }, 1500);
        } else {
          const alongRoute = turf.along(
            turf.lineString(targetRoute),
            routeDistance * phase
          ).geometry.coordinates;

          // 更新轨迹点圆点位置
          (map.getSource("trace-dot") as mapboxgl.GeoJSONSource).setData({
            type: "FeatureCollection",
            features: [
              {
                type: "Feature",
                properties: {},
                geometry: {
                  type: "Point",
                  coordinates: alongRoute,
                },
              },
            ],
          });

          map.setCenter([alongRoute[0], alongRoute[1]]);

          map.setPitch(0); // 设置倾角为0

          window.requestAnimationFrame(frame);
        }
      }

      window.requestAnimationFrame(frame);
    },
  });
}
// Demo2: 匀速轨迹播放
if (demo === 2) {
  let gui = new dat.GUI();
  let radarFolder = gui.addFolder("轨迹");
  // let weatherFeature = gui.addFolder("气象要素");
  radarFolder.open();
  // 雷达
  let guiControls = {
    播放: false,
    跟随: false,
    回到原点: false,
    删除图层: false,
    显示轨迹点: false,
    两个点: false,
    设置时间和层级: false,
  };
  let play = radarFolder.add(guiControls, "播放", false);
  let follow = radarFolder.add(guiControls, "跟随", true);
  let stop = radarFolder.add(guiControls, "回到原点", false);
  let remove = radarFolder.add(guiControls, "删除图层", false);
  let showPoint = radarFolder.add(guiControls, "显示轨迹点");
  let getTwoPoint = radarFolder.add(guiControls, "两个点");
  let setTime = radarFolder.add(guiControls, "设置时间和层级");
  new YMapbox({
    mapType: ["GeovisMap"],
    center: [116.38929096603243, 39.9221078421032],
    zoom: 13,

    load: async (map) => {
      const targetRoute = routeList;

      // 添加轨迹线图层
      map.addSource("trace", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: {
            type: "LineString",
            coordinates: targetRoute,
          },
        },
      });
      map.addLayer({
        type: "line",
        source: "trace",
        id: "line",
        paint: {
          "line-color": "blue",
          "line-width": 5,
        },
        layout: {
          "line-cap": "round",
          "line-join": "round",
        },
      });

      // 添加轨迹点圆点源
      map.addSource("trace-dot", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              properties: {},
              geometry: {
                type: "Point",
                coordinates: targetRoute[0], // 初始位置
              },
            },
          ],
        },
      });

      // 添加轨迹点圆点图层
      map.addLayer({
        id: "trace-dot-layer",
        type: "circle",
        source: "trace-dot",
        paint: {
          "circle-radius": 10,
          "circle-color": "#FF0000", // 红色圆点
          "circle-stroke-width": 2,
          "circle-stroke-color": "#FFFFFF", // 白色边框
        },
      });

      // 计算轨迹总长度（公里）
      const routeDistance = turf.length(turf.lineString(targetRoute), {
        units: "kilometers",
      });

      // 设置匀速（公里/小时）
      const speedKmh = 1000; // 50公里/小时

      // 根据速度和距离计算动画总时长（毫秒）
      const animationDuration = (routeDistance / speedKmh) * 3600 * 1000;

      console.log(`轨迹总长度: ${routeDistance.toFixed(2)} 公里`);
      console.log(`动画时长: ${animationDuration / 1000} 秒`);

      let startTime: number | null = null;
      let animationId: number | null = null;
      function frame(currentTime: number) {
        if (!startTime) startTime = currentTime;

        // 计算经过的时间（毫秒）
        const elapsed = currentTime - startTime;

        // 计算进度百分比
        const progress = Math.min(elapsed / animationDuration, 1);

        // 根据进度计算当前位置
        const alongRoute = turf.along(
          turf.lineString(targetRoute),
          routeDistance * progress,
          { units: "kilometers" }
        ).geometry.coordinates;

        // 更新轨迹点圆点位置
        (map.getSource("trace-dot") as mapboxgl.GeoJSONSource).setData({
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              properties: {},
              geometry: {
                type: "Point",
                coordinates: alongRoute,
              },
            },
          ],
        });

        // 将轨迹点设置为地图中心
        map.setCenter([alongRoute[0], alongRoute[1]]);
        map.setZoom(14);
        map.setPitch(0);

        // 如果动画未完成，继续下一帧
        if (progress < 1) {
          animationId = window.requestAnimationFrame(frame);
        } else {
          // 取消后续动画帧请求
          window.cancelAnimationFrame(animationId);
          console.log("轨迹播放完成");
        }
      }

      // 开始动画
      animationId = window.requestAnimationFrame(frame);
    },
  });
}

//demo3: 设定固定的播放时间
if (demo === 3) {
  let gui = new dat.GUI();
  let radarFolder = gui.addFolder("轨迹");
  // let weatherFeature = gui.addFolder("气象要素");
  radarFolder.open();
  // 雷达
  let guiControls = {
    播放: false,
    跟随: false,
    回到原点: false,
    删除图层: false,
    显示轨迹点: false,
    两个点: false,
    设置时间和层级: false,
  };
  let play = radarFolder.add(guiControls, "播放", false);
  let follow = radarFolder.add(guiControls, "跟随", true);
  let stop = radarFolder.add(guiControls, "回到原点", false);
  let remove = radarFolder.add(guiControls, "删除图层", false);
  let showPoint = radarFolder.add(guiControls, "显示轨迹点");
  let getTwoPoint = radarFolder.add(guiControls, "两个点");
  let setTime = radarFolder.add(guiControls, "设置时间和层级");
  new YMapbox({
    mapType: ["GeovisMap"],
    center: [116.38929096603243, 39.9221078421032],
    zoom: 13,

    load: async (map) => {
      const targetRoute = routeList;

      // 添加轨迹线图层（同前面 demo）
      map.addSource("trace", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: {
            type: "LineString",
            coordinates: targetRoute,
          },
        },
      });
      map.addLayer({
        type: "line",
        source: "trace",
        id: "line",
        paint: {
          "line-color": "green",
          "line-width": 4,
        },
        layout: {
          "line-cap": "round",
          "line-join": "round",
        },
      });

      // 添加轨迹点圆点源与图层
      map.addSource("trace-dot", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              properties: {},
              geometry: {
                type: "Point",
                coordinates: targetRoute[0],
              },
            },
          ],
        },
      });
      map.addLayer({
        id: "trace-dot-layer",
        type: "circle",
        source: "trace-dot",
        paint: {
          "circle-radius": 10,
          "circle-color": "#FF0000",
          "circle-stroke-width": 2,
          "circle-stroke-color": "#FFFFFF",
        },
      });

      // 固定播放总时长（秒） — 修改为你需要的值
      const totalTimeSec = 20;
      const animationDuration = totalTimeSec * 1000;

      // 预计算路线总长度（公里）
      const routeLine = turf.lineString(targetRoute);
      const routeDistanceKm = turf.length(routeLine, { units: "kilometers" });

      console.log(
        `固定时长播放：路线长度 ${routeDistanceKm.toFixed(
          3
        )} km， 总时长 ${totalTimeSec}s`
      );

      let startTime: number | null = null;
      let animationId: number | null = null;

      // 统一取消当前动画的 helper
      const cancelCurrent = () => {
        if (animationId != null) {
          window.cancelAnimationFrame(animationId);
          animationId = null;
        }
        startTime = null;
      };

      function frame(now: number) {
        if (!startTime) startTime = now;
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / animationDuration, 1);

        // 根据 progress 在路线上的距离（公里）
        const distKm = routeDistanceKm * progress;

        const along = turf.along(routeLine, distKm, { units: "kilometers" })
          .geometry.coordinates;

        // 更新点数据
        (map.getSource("trace-dot") as mapboxgl.GeoJSONSource).setData({
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              properties: {},
              geometry: {
                type: "Point",
                coordinates: along,
              },
            },
          ],
        });

        // 根据 guiControls.跟随 决定是否跟随
        try {
          if ((guiControls as any).跟随) {
            map.setCenter([along[0], along[1]]);
            map.setZoom(14);
          }
          map.setPitch(0);
        } catch (e) {
          // 忽略在某些环境下 map 操作的异常
        }

        if (progress < 1) {
          animationId = window.requestAnimationFrame(frame);
        } else {
          // 播放完成
          cancelCurrent();
          console.log("固定时长轨迹播放完成");
        }
      }

      // 绑定 GUI 播放 控制（切换开始/停止）
      play.onChange((v: boolean) => {
        if (v) {
          // 启动：重置并开始
          cancelCurrent();
          animationId = window.requestAnimationFrame(frame);
        } else {
          // 停止（暂停）
          cancelCurrent();
        }
      });

      // 如果 GUI 初始值为 true，开始播放
      if ((guiControls as any).播放) {
        animationId = window.requestAnimationFrame(frame);
      }
    },
  });
}

//demo4: 可以分段设置播放时间
if (demo === 4) {
  let gui = new dat.GUI();
  let radarFolder = gui.addFolder("轨迹");
  // let weatherFeature = gui.addFolder("气象要素");
  radarFolder.open();
  // 雷达
  let guiControls = {
    播放: false,
    跟随: false,
    回到原点: false,
    删除图层: false,
    显示轨迹点: false,
    获取两个点: false,
    设置时间和层级: false,
  };
  let play = radarFolder.add(guiControls, "播放", false);

  let remove = radarFolder.add(guiControls, "删除图层", false);
  let showPoint = radarFolder.add(guiControls, "显示轨迹点");
  let getTwoPoint = radarFolder.add(guiControls, "获取两个点");
  let setTime = radarFolder.add(guiControls, "设置时间和层级");
  new YMapbox({
    mapType: ["GeovisMap"],
    center: [116.38929096603243, 39.9221078421032],
    zoom: 13,

    load: async (map) => {
      const targetRoute = routeList;

      let roam = new Segment(map, targetRoute);

      play.onChange((v: boolean) => {
        if (v) {
          roam.start();
        } else {
          roam.stop();
        }
      });

      showPoint.onChange((v: boolean) => {
        roam.showRoutePoints(v);
      });

      getTwoPoint.onChange((v: boolean) => {
        const pts = roam.getSelectedPoints();
        console.log(pts);
      });

      setTime.onChange((v: boolean) => {
        let pos = roam.getSelectedPoints();
        roam.setSegmentTimeByCoords(pos[0], pos[1], 2);
      });
    },
  });
}
