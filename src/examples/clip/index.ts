/*
 * @FilePath: src/examples/clip/index.ts
 * @Description: 地图裁剪功能示例
 */

import sMapbox from "../../components/index";

// 示例1：初始化时传入裁剪区域和自定义遮罩样式
export function initWithClip() {
  const map = new sMapbox({
    container: "map",
    center: [106.278179, 38.46637],
    zoom: 6,
    mapType: ["TianDiTu.Normal.Map", "TianDiTu.Normal.Annotion"],
    clipGeoJSON: "/geojson/省.geojson", // 宁夏省的 GeoJSON
    clipMaskStyle: {
      fillColor: "#000000", // 黑色遮罩
      fillOpacity: 0.5, // 50% 透明度
    },
    load: (mapInstance) => {
      console.log("地图加载完成，裁剪已应用");
    },
  });

  return map;
}

// 示例2：动态启用/禁用裁剪
export function dynamicClip() {
  const map = new sMapbox({
    container: "map",
    center: [106.278179, 38.46637],
    zoom: 6,
    mapType: ["TianDiTu.Normal.Map", "TianDiTu.Normal.Annotion"],
    load: (mapInstance) => {
      console.log("地图加载完成");

      // 创建控制按钮
      const controls = document.createElement("div");
      controls.style.position = "absolute";
      controls.style.top = "10px";
      controls.style.right = "10px";
      controls.style.zIndex = "1000";
      controls.innerHTML = `
        <button id="enable-clip" style="margin: 5px; padding: 10px;">启用裁剪</button>
        <button id="disable-clip" style="margin: 5px; padding: 10px;">禁用裁剪</button>
        <button id="toggle-clip" style="margin: 5px; padding: 10px;">切换裁剪</button>
      `;
      document.body.appendChild(controls);

      let isClipEnabled = false;

      // 启用裁剪
      document.getElementById("enable-clip")?.addEventListener("click", () => {
        map
          .enableMapClip("/geojson/省.geojson", {
            fillColor: "#000000",
            fillOpacity: 0.5,
          })
          .then(() => {
            console.log("裁剪已启用");
            isClipEnabled = true;
          });
      });

      // 禁用裁剪
      document.getElementById("disable-clip")?.addEventListener("click", () => {
        map.disableMapClip();
        console.log("裁剪已禁用");
        isClipEnabled = false;
      });

      // 切换裁剪
      document.getElementById("toggle-clip")?.addEventListener("click", () => {
        isClipEnabled = !isClipEnabled;
        map.toggleMapClip(isClipEnabled, "/geojson/省.geojson", {
          fillColor: "#000000",
          fillOpacity: 0.5,
        });
        console.log(isClipEnabled ? "裁剪已启用" : "裁剪已禁用");
      });
    },
  });

  return map;
}

// 示例3：使用自定义 GeoJSON 对象
export function clipWithCustomGeoJSON() {
  // 自定义一个矩形区域（宁夏周边区域）
  const customGeoJSON: GeoJSON.Feature = {
    type: "Feature",
    properties: {},
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [104.0, 35.0],
          [109.0, 35.0],
          [109.0, 40.0],
          [104.0, 40.0],
          [104.0, 35.0],
        ],
      ],
    },
  };

  const map = new sMapbox({
    container: "map",
    center: [106.5, 37.5],
    zoom: 6,
    mapType: ["TianDiTu.Normal.Map", "TianDiTu.Normal.Annotion"],
    clipGeoJSON: customGeoJSON,
    clipMaskStyle: {
      fillColor: "#ff0000", // 红色遮罩
      fillOpacity: 0.3, // 30% 透明度
    },
    load: (mapInstance) => {
      console.log("地图加载完成，使用自定义矩形裁剪");
    },
  });

  return map;
}

// 示例4：自定义遮罩样式（动态修改）
export function clipWithCustomStyle() {
  const map = new sMapbox({
    container: "map",
    center: [106.278179, 38.46637],
    zoom: 6,
    mapType: ["TianDiTu.Normal.Map", "TianDiTu.Normal.Annotion"],
    load: (mapInstance) => {
      // 启用裁剪，使用蓝色半透明遮罩
      map
        .enableMapClip("/geojson/省.geojson", {
          fillColor: "#0000ff",
          fillOpacity: 0.4,
        })
        .then(() => {
          console.log("裁剪已启用，遮罩样式已自定义");
        });
    },
  });

  return map;
}

// 示例5：多个 GeoJSON 切换
export function switchBetweenGeoJSONs() {
  const map = new sMapbox({
    container: "map",
    center: [106.278179, 38.46637],
    zoom: 5,
    mapType: ["TianDiTu.Normal.Map", "TianDiTu.Normal.Annotion"],
    load: (mapInstance) => {
      // 创建切换按钮
      const controls = document.createElement("div");
      controls.style.position = "absolute";
      controls.style.top = "10px";
      controls.style.right = "10px";
      controls.style.zIndex = "1000";
      controls.innerHTML = `
        <button id="clip-ningxia" style="margin: 5px; padding: 10px;">宁夏省</button>
        <button id="clip-custom" style="margin: 5px; padding: 10px;">自定义区域</button>
        <button id="no-clip" style="margin: 5px; padding: 10px;">无裁剪</button>
      `;
      document.body.appendChild(controls);

      // 宁夏省
      document.getElementById("clip-ningxia")?.addEventListener("click", () => {
        map
          .enableMapClip("/geojson/省.geojson", {
            fillColor: "#000000",
            fillOpacity: 0.5,
          })
          .then(() => {
            console.log("已切换到宁夏省裁剪");
            mapInstance.flyTo({ center: [106.278179, 38.46637], zoom: 6 });
          });
      });

      // 自定义区域
      document.getElementById("clip-custom")?.addEventListener("click", () => {
        const customGeoJSON: GeoJSON.Feature = {
          type: "Feature",
          properties: {},
          geometry: {
            type: "Polygon",
            coordinates: [
              [
                [104.0, 35.0],
                [109.0, 35.0],
                [109.0, 40.0],
                [104.0, 40.0],
                [104.0, 35.0],
              ],
            ],
          },
        };
        map
          .enableMapClip(customGeoJSON, {
            fillColor: "#ff0000",
            fillOpacity: 0.3,
          })
          .then(() => {
            console.log("已切换到自定义区域裁剪");
          });
      });

      // 无裁剪
      document.getElementById("no-clip")?.addEventListener("click", () => {
        map.disableMapClip();
        console.log("已移除裁剪");
      });
    },
  });

  return map;
}

// 默认导出：运行示例2（动态裁剪）
// 取消下面的注释来运行示例
// dynamicClip();
