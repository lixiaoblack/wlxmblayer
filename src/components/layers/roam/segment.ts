import * as turf from "@turf/turf";
import mapboxgl from "mapbox-gl";

export default class SegmentedRoam {
  routeLine: any;
  totalDistanceKm: number;
  segmentLengthsKm: number[] = [];
  segmentTimesSec: number[] = []; // per-segment play time
  totalTimeSec = 0;

  rafId: number | null = null;
  stopped = false;
  autoFollow = true;

  // 新增：记录路径点显示状态
  pointsVisible = false;

  // 新增：选择与弹窗管理（改为记录索引）
  selectedPoints: number[] = [];                // 存放顶点索引（性能更好）
  popups = new Map<string, mapboxgl.Popup>();   // key = index.toString()
  // 保存 popup 中的 DOM 元素，便于移除事件监听
  private popupElements = new Map<string, HTMLElement>();
  private popupClickHandlers = new Map<string, (evt: MouseEvent) => void>();
  private _pointHandlersAdded = false;
  
  constructor(public map: mapboxgl.Map, public route: number[][], defaultTotalSec = 20) {
    this.routeLine = turf.lineString(this.route);
    this.totalDistanceKm = turf.length(this.routeLine, { units: "kilometers" });

    this.computeSegmentLengths();
    
    this.distributeTimesProportional(defaultTotalSec);

    this.renderRoute();
  }

  //计算各段长度（公里）
  private computeSegmentLengths() {
    this.segmentLengthsKm = [];
    for (let i = 0; i < this.route.length - 1; i++) {
      const a = turf.point(this.route[i]);
      const b = turf.point(this.route[i + 1]);
      this.segmentLengthsKm.push(turf.distance(a, b, { units: "kilometers" }));
    }
  }

  //计算每段时间和总时间（按比例分配）
  private distributeTimesProportional(totalSec: number) {
    
    this.segmentTimesSec = [];
    if (this.totalDistanceKm <= 0) {
      this.segmentTimesSec = new Array(Math.max(0, this.route.length - 1)).fill(totalSec / Math.max(1, this.route.length - 1));
    } else {
      for (let i = 0; i < this.segmentLengthsKm.length; i++) {
        this.segmentTimesSec.push((this.segmentLengthsKm[i] / this.totalDistanceKm) * totalSec);
      }
    }
    this.totalTimeSec = this.segmentTimesSec.reduce((s, v) => s + v, 0);
  }

  // 确保 route / route-dot 源与图层存在（已扩展：包含 route-points 图层，初始隐藏）
  renderRoute() {
    if (!this.map.getSource("route")) {
      this.map.addSource("route", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates: this.route },
        },
      });
      this.map.addLayer({
        id: "line",
        type: "line",
        source: "route",
        paint: { "line-color": "purple", "line-width": 4 },
        layout: { "line-cap": "round", "line-join": "round" },
      });
    } else {
      (this.map.getSource("route") as mapboxgl.GeoJSONSource).setData({
        type: "Feature",
        properties: {},
        geometry: { type: "LineString", coordinates: this.route },
      });
    }

    if (!this.map.getSource("route-dot")) {
      this.map.addSource("route-dot", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              properties: {},
              geometry: { type: "Point", coordinates: this.route[0] },
            },
          ],
        },
      });
      this.map.addLayer({
        id: "route-dot-layer",
        type: "circle",
        source: "route-dot",
        paint: {
          "circle-radius": 10,
          "circle-color": "#FF0000",
          "circle-stroke-width": 2,
          "circle-stroke-color": "#FFFFFF",
        },
      });
    } else {
      (this.map.getSource("route-dot") as mapboxgl.GeoJSONSource).setData({
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            properties: {},
            geometry: { type: "Point", coordinates: this.route[0] },
          },
        ],
      });
    }

    // 新增：路径顶点点位（route-points），初始隐藏；为每个 feature 写入索引属性 idx
    const pointsSourceExists = !!this.map.getSource("route-points");
    if (!pointsSourceExists) {
      const features: any = this.route.map((coord, i) => ({
        type: "Feature",
        properties: { idx: i },
        geometry: { type: "Point", coordinates: coord },
      }));
      this.map.addSource("route-points", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features,
        },
      });
      this.map.addLayer({
        id: "route-points-layer",
        type: "circle",
        source: "route-points",
        layout: { visibility: this.pointsVisible ? "visible" : "none" },
        paint: {
          "circle-radius": 5,
          "circle-color": "#3399FF",
          "circle-stroke-width": 1,
          "circle-stroke-color": "#ffffff",
        },
      });
    } else {
      const features: any = this.route.map((coord, i) => ({
        type: "Feature",
        properties: { idx: i },
        geometry: { type: "Point", coordinates: coord },
      }));
      (this.map.getSource("route-points") as mapboxgl.GeoJSONSource).setData({
        type: "FeatureCollection",
        features,
      });
      try {
        this.map.setLayoutProperty("route-points-layer", "visibility", this.pointsVisible ? "visible" : "none");
      } catch (e) {
        // ignore if layer missing
      }
    }

    // 确保连接线图层存在（用于连接最多两个选中点），初始隐藏
    if (!this.map.getSource("route-connection")) {
      this.map.addSource("route-connection", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: [],
        },
      });
      this.map.addLayer({
        id: "route-connection-layer",
        type: "line",
        source: "route-connection",
        layout: { visibility: "none", "line-join": "round", "line-cap": "round" },
        paint: {
          "line-color": "#ff8800",
          "line-width": 2,
          "line-dasharray": [2, 4],
        },
      });
    }

    // 添加点点击交互（只添加一次）
    this.addPointClickHandlers();
  }

  configure(options?: { autoFollow?: boolean }) {
    if (options?.autoFollow !== undefined) this.autoFollow = !!options.autoFollow;
  }

  // 生成坐标键（保留但较少使用）
  private coordKey(coord: number[]) {
    return coord[0].toFixed(6) + "," + coord[1].toFixed(6);
  }

  // 添加单击点交互：弹出、选中、连线（改为使用 feature.properties.idx）
  private addPointClickHandlers() {
    if (this._pointHandlersAdded) return;
    this._pointHandlersAdded = true;

    // 鼠标样式
    this.map.on("mouseenter", "route-points-layer", () => {
      (this.map.getCanvas() as HTMLCanvasElement).style.cursor = "pointer";
    });
    this.map.on("mouseleave", "route-points-layer", () => {
      (this.map.getCanvas() as HTMLCanvasElement).style.cursor = "";
    });

    // 点击点：从 feature.properties.idx 读取索引
    this.map.on("click", "route-points-layer", (e: mapboxgl.MapMouseEvent) => {
      if (!e.features || !e.features.length) return;
      const feat = e.features[0] as any;
      const coords = (feat.geometry as any).coordinates as number[];
      const idx = typeof feat.properties?.idx === "number" ? feat.properties.idx : this.route.findIndex(r => r[0] === coords[0] && r[1] === coords[1]);
      if (idx < 0) return;

      const key = idx.toString();

      // 如果已经选择了该点，则取消选择并关闭对应 popup
      if (this.selectedPoints.includes(idx)) {
        this._deselectPointByIndex(idx);
        this.updateConnectionLine();
        return;
      }

      // 新选择：最多允许两个；若已满，移除最早选择的一个（FIFO），然后添加新点
      if (this.selectedPoints.length >= 2) {
        const oldest = this.selectedPoints.shift();
        if (oldest !== undefined) {
          this._deselectPointByIndex(oldest);
        }
      }

      this._selectPoint(coords, idx);
      this.updateConnectionLine();
    });
  }

  // 选择点（接收索引）
  private _selectPoint(coords: number[], idx: number) {
    const key = idx.toString();

    // 创建自定义 popup 内容：显示经纬度（可通过点击 popup 关闭选中）
    const el = document.createElement("div");
    // el.style.padding = "6px 8px";
    // el.style.background = "white";
    // el.style.borderRadius = "4px";
    el.style.fontSize = "12px";
    // el.style.cursor = "pointer";
    el.innerText = `1`;

    const popup = new mapboxgl.Popup({ offset: 10, closeButton: false, closeOnClick: false })
      .setLngLat(coords as [number, number])
      .addClassName('roam-popup')
      .setDOMContent(el)
      .addTo(this.map);

    // 点击 popup 本体关闭并取消选择
    const onPopupClick = (evt: MouseEvent) => {
      evt.stopPropagation();
      this._deselectPointByIndex(idx);
      this.updateConnectionLine();
    };
    el.addEventListener("click", onPopupClick);

    // 保存 popup、元素与处理函数，便于后续移除
    this.popups.set(key, popup);
    this.popupElements.set(key, el);
    this.popupClickHandlers.set(key, onPopupClick);
    this.selectedPoints.push(idx);
  }

  // 取消选择（按索引）
  private _deselectPointByIndex(idx: number) {
    const key = idx.toString();
    const idxPos = this.selectedPoints.indexOf(idx);
    if (idxPos >= 0) this.selectedPoints.splice(idxPos, 1);

    const pop = this.popups.get(key);
    if (pop) {
      try { pop.remove(); } catch (e) {}
      this.popups.delete(key);
    }

    const el = this.popupElements.get(key);
    if (el) {
      const handler = this.popupClickHandlers.get(key);
      if (handler) {
        try { el.removeEventListener("click", handler); } catch (e) {}
        this.popupClickHandlers.delete(key);
      }
      this.popupElements.delete(key);
    }
  }

  // 更新连接线（当 selectedPoints 长度为2 显示沿轨迹的虚线，使用索引定位）
  private updateConnectionLine() {
    try {
      const src = this.map.getSource("route-connection") as mapboxgl.GeoJSONSource;
      if (!src) return;

      if (this.selectedPoints.length === 2) {
        // 获取索引对应坐标并按轨迹方向排序（小索引先）
        const idxs = this.selectedPoints.slice().sort((a, b) => a - b);
        const coordA = this.route[idxs[0]];
        const coordB = this.route[idxs[1]];

        // 使用 turf.lineSlice 从轨迹上切出两点间的线段
        const aPt = turf.point(coordA);
        const bPt = turf.point(coordB);
        let slice = turf.lineSlice(aPt, bPt, this.routeLine);

        let coords: number[][];
        if (slice && slice.geometry && Array.isArray(slice.geometry.coordinates) && slice.geometry.coordinates.length > 1) {
          coords = slice.geometry.coordinates as number[][];
        } else {
          coords = [coordA, coordB];
        }

        const line: any = {
          type: "Feature",
          geometry: { type: "LineString", coordinates: coords },
          properties: {},
        };
        src.setData({ type: "FeatureCollection", features: [line] });
        this.map.setLayoutProperty("route-connection-layer", "visibility", "visible");
      } else {
        src.setData({ type: "FeatureCollection", features: [] });
        this.map.setLayoutProperty("route-connection-layer", "visibility", "none");
      }
    } catch (e) {
      // ignore
    }
  }

  /**
   * 外部接口：按坐标对设置两点间播放时间（秒）
   * 会更新对应段的时长，并更新 totalTimeSec
   * @param from [lon, lat]
   * @param to [lon, lat]
   * @param seconds > 0
   * @returns new totalTimeSec 或 null（未找到段）
   */
  setSegmentTimeByCoords(from: [number, number], to: [number, number], seconds: number): number | null {
    if (!from || !to || from.length !== 2 || to.length !== 2) return null;
    const tol = 1e-6;
    const eq = (a: [number, number], b: [number, number]) => Math.abs(a[0] - b[0]) < tol && Math.abs(a[1] - b[1]) < tol;

    for (let i = 0; i < this.route.length - 1; i++) {
      const a = this.route[i] as [number, number];
      const b = this.route[i + 1] as [number, number];
      if ((eq(a, from) && eq(b, to)) || (eq(a, to) && eq(b, from))) {
        this.segmentTimesSec[i] = Math.max(0.001, seconds);
        this.totalTimeSec = this.segmentTimesSec.reduce((s, v) => s + v, 0);
        return this.totalTimeSec;
      }
    }

    // 尝试更宽松匹配：查找与 from 最近的顶点索引，然后检查下一个顶点
    const distToPoint = (p: [number, number], q: [number, number]) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    let bestIdx = -1;
    let bestScore = Infinity;
    for (let i = 0; i < this.route.length - 1; i++) {
      const score = distToPoint(this.route[i] as [number, number], from) + distToPoint(this.route[i + 1] as [number, number], to);
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    if (bestIdx >= 0 && bestScore < 0.01) {
      this.segmentTimesSec[bestIdx] = Math.max(0.001, seconds);
      this.totalTimeSec = this.segmentTimesSec.reduce((s, v) => s + v, 0);
      return this.totalTimeSec;
    }

    return null;
  }

  /**
   * 按索引设置段时长（更直接）
   */
  setSegmentTimeByIndex(index: number, seconds: number): number | null {
    if (index < 0 || index >= this.segmentLengthsKm.length) return null;
    this.segmentTimesSec[index] = Math.max(0.001, seconds);
    this.totalTimeSec = this.segmentTimesSec.reduce((s, v) => s + v, 0);
    return this.totalTimeSec;
  }

  /**
   * 启动播放。
   * 如果传入 newTotalSec，则会按当前 segmentTimes 的比例整体缩放到 newTotalSec（保持已设段的相对权重）。
   * 如果不传，则使用当前 totalTimeSec。
   */
  start(newTotalSec?: number) {
    if (!Array.isArray(this.route) || this.route.length < 2) return;

    if (typeof newTotalSec === "number" && isFinite(newTotalSec) && newTotalSec > 0) {
      const curTotal = this.segmentTimesSec.reduce((s, v) => s + v, 0);
      if (curTotal > 0) {
        const factor = newTotalSec / curTotal;
        this.segmentTimesSec = this.segmentTimesSec.map((t) => Math.max(0.001, t * factor));
        this.totalTimeSec = newTotalSec;
      } else {
        this.distributeTimesProportional(newTotalSec);
      }
    } else {
      this.totalTimeSec = this.segmentTimesSec.reduce((s, v) => s + v, 0);
      if (this.totalTimeSec <= 0) this.distributeTimesProportional(20);
    }

    // prepare cumulative arrays
    const cumTimes: number[] = [0];
    for (let t of this.segmentTimesSec) cumTimes.push(cumTimes[cumTimes.length - 1] + t);
    const cumLengthsKm: number[] = [0];
    for (let L of this.segmentLengthsKm) cumLengthsKm.push(cumLengthsKm[cumLengthsKm.length - 1] + L);

    // cancel previous
    this.stop();
    this.stopped = false;

    const durationMs = this.totalTimeSec * 1000;
    let startTime: number | null = null;

    // camera easing + throttling params
    const centerUpdateInterval = 120; // ms
    const centerMoveThreshold = 0.00006;
    const easeDuration = 250; // ms
    let lastCenterUpdate = 0;
    let lastCenter: [number, number] = this.route[0] as [number, number];

    // ensure dot at start
    try {
      (this.map.getSource("route-dot") as mapboxgl.GeoJSONSource).setData({
        type: "FeatureCollection",
        features: [{ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: lastCenter } }],
      });
    } catch (e) {}

    const frame = (now: number) => {
      if (this.stopped) return;
      if (!startTime) startTime = now;
      const elapsedMs = now - startTime;
      const elapsedSec = Math.min(elapsedMs / 1000, this.totalTimeSec);

      // find current segment index by cumTimes
      let segIndex = 0;
      while (segIndex < cumTimes.length - 1 && elapsedSec >= cumTimes[segIndex + 1]) segIndex++;
      if (segIndex >= this.segmentLengthsKm.length) segIndex = this.segmentLengthsKm.length - 1;

      const segStartTime = cumTimes[segIndex];
      const segDuration = this.segmentTimesSec[segIndex];
      const segProgress = segDuration > 0 ? Math.min((elapsedSec - segStartTime) / segDuration, 1) : 1;

      // compute distance along route in km: completed segments + current partial
      const distanceKm = (cumLengthsKm[segIndex] || 0) + (this.segmentLengthsKm[segIndex] || 0) * segProgress;

      const pt: any = turf.along(this.routeLine, distanceKm, { units: "kilometers" }).geometry.coordinates as number[];

      // update dot pos
      try {
        (this.map.getSource("route-dot") as mapboxgl.GeoJSONSource).setData({
          type: "FeatureCollection",
          features: [{ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: pt } }],
        });
      } catch (e) {}

      // camera follow (throttled & eased)
      if (this.autoFollow) {
        try {
          const nowMs = performance.now();
          const dx = pt[0] - lastCenter[0];
          const dy = pt[1] - lastCenter[1];
          const degDist = Math.hypot(dx, dy);
          if (nowMs - lastCenterUpdate > centerUpdateInterval && degDist > centerMoveThreshold) {
            this.map.easeTo({ center: pt, duration: easeDuration, easing: (t) => t });
            lastCenter = [pt[0], pt[1]];
            lastCenterUpdate = nowMs;
          }
        } catch (e) {}
      }

      if (elapsedSec < this.totalTimeSec) {
        this.rafId = window.requestAnimationFrame(frame);
      } else {
        this.stop();
        console.log("播放完成");
      }
    };

    this.rafId = window.requestAnimationFrame(frame);
  }

  stop() {
    this.stopped = true;
    if (this.rafId != null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /**
   * 显示或隐藏路径顶点
   * @param show true 显示，false 隐藏
   */
  showRoutePoints(show: boolean) {
    this.pointsVisible = !!show;

    // 若要隐藏：同时清理选中点、弹窗和连接线
    if (!this.pointsVisible) {
      // 关闭并清理所有 popup
      try {
        for (const [key, pop] of this.popups) {
          try { pop.remove(); } catch (e) { /* ignore */ }
        }
      } catch (e) { /* ignore */ }
      this.popups.clear();
      this.popupElements.clear();
      this.selectedPoints = [];

      // 隐藏并清空连接线源
      try {
        if (this.map.getSource("route-connection")) {
          const src = this.map.getSource("route-connection") as mapboxgl.GeoJSONSource;
          src.setData({ type: "FeatureCollection", features: [] });
        }
        if (this.map.getLayer("route-connection-layer")) {
          this.map.setLayoutProperty("route-connection-layer", "visibility", "none");
        }
      } catch (e) { /* ignore */ }
    }

    // 如果源/图层已创建，直接设置可见性；否则 renderRoute 会创建并根据 pointsVisible 初始化
    if (this.map.getLayer && this.map.getLayer("route-points-layer")) {
      try {
        this.map.setLayoutProperty("route-points-layer", "visibility", this.pointsVisible ? "visible" : "none");
      } catch (e) {
        // ignore
      }
      return;
    }

    // 若尚未创建源/图层，调用 renderRoute 创建（会根据 pointsVisible 初始化可见性）
    this.renderRoute();
  }

  /**
   * 返回当前已选的轨迹点（最多两个）
   * 返回数组副本，避免外部直接修改内部状态
   */
  public getSelectedPoints(): [number, number][] {
    const idxs = this.selectedPoints.slice().sort((a, b) => a - b);
    return idxs.map(i => ([this.route[i][0], this.route[i][1]] as [number, number]));
  }

  /**
   * 如果恰好选中了两个点，返回 { a, b }（按轨迹方向，离起点近的为 a），否则返回 null
   */
  public getSelectedPair(): { a: [number, number]; b: [number, number] } | null {
    const pts = this.getSelectedPoints();
    if (pts.length === 2) return { a: pts[0], b: pts[1] };
    return null;
  }
}
