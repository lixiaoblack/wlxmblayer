/*
 * @Autor: lq
 * @Date: 2022-03-14 10:33:19
 * @LastEditTime: 2025-07-31 14:39:10
 * @Description:
 */
import BaseLayer from "../../baseLayer";
import { Threebox } from "threebox-plugin";
import * as THREE from "three";
// import { GeoJSONFeature } from "mapbox-gl";
import Dependent from "../../utils/dependent";
import * as turf from "@turf/turf";

import { findClosestPointIndex, getPositionAtTime } from "../../utils";
import { IGridOptions } from "../../config";

export interface IOptions {
  defaultLights?: boolean;
  enableSelectingObjects?: boolean;
  enableDraggingObjects?: boolean;
  enableRotatingObjects?: boolean;
  enableTooltips?: boolean;
}

export interface IModelOptions {
  obj: string;
  type: "gltf" | "fbx" | "mtl" | "dae";
  coords: number[];
  units?: "meters" | "scene";
  fixedZoom?: number;
  rotation?: { x: number; y: number; z: number } | number;
  scale?: { x: number; y: number; z: number } | number;
  bbox?: boolean;
  anchor?: "top" | "bottom" | "left" | "right" | "center" | "top-left" | "top-right" | "bottom-left" | "bottom-right";
  isPlay?: boolean;
  minZoom?: number;
  // 动画速度
  modelSpeed?: number;
}

class ThreeLayer extends BaseLayer {
  constructor(public options?: IOptions) {
    super("three");
    this.isGo();
    this.init();
  }

  keys: any = {
    a: false,
    s: false,
    d: false,
    w: false,
  };
  controlParams = {
    wsOffset: 0.0,
    adOffset: 0.0,
    ds: 0.01,
    wsSpeed: 0,
    adSpeed: 0,
    interval: 0,
  };
  lightFeatures: any[] = [];
  keydownEvent: any;
  keyupEvent: any;

  roamInterval = 0;
  roamOptions: { [name: string]: any } = [];

  callback: { [name: string]: any } = {};

  init() {
    this.options = {
      defaultLights: true,
      enableSelectingObjects: true,
      enableDraggingObjects: false,
      // enableRotatingObjects: true,
      // enableTooltips: true,
      ...this.options,
    };
  }

  handle() {
    // const zoom = this.map.getZoom();
    // console.log(zoom);
    // model.visible = zoom >= 6; // 小于 6 隐藏，否则显示
  }

  modelZoomHandlers = new WeakMap();

  addTo(mapId?: string) {
    this.bindMap(mapId);
    this.addLayer();

    // this.map.on("zoom", this.handle.bind(this));

    return this;
  }

  addLayer() {
    this.map.addLayer({
      id: this.id,
      type: "custom",
      renderingMode: "3d",
      onAdd: (_map: mapboxgl.Map, gl: WebGL2RenderingContext) => {
        const tb = new Threebox(this.map, gl, this.options);
        window.tb = tb;
        Dependent.set(this.mapId + "_tb", tb, true);
        Dependent.set(this.mapId + "_threeLayerId", this.id, true);
      },
      render: () => {
        this.tb.update();
        Object.values(this.callback).forEach((cb) => {
          cb();
        });
      },
    });
  }

  removeLayer(): void {
    // this.tb.dispose();
    this.map.removeLayer(this.id);
    // this.map.off("zoom", this.handle);
  }

  addEvent(id: string, cb: () => void) {
    this.callback[id] = cb;
  }

  removeEvent(id: string) {
    delete this.callback[id];
  }

  onObjectChanged(e: { detail: { object: any } }) {
    let model = e.detail.object;
    let c = model.coordinates;
    let point = this.map.project(c);
    let features = this.map.queryRenderedFeatures(point, {
      layers: [this.buildingId],
    });
    if (this.lightFeatures.length) {
      this.light(this.lightFeatures, false);
    }
    if (features.length > 0) {
      this.lightFeatures = features;
      this.light(features);
    } else {
      this.lightFeatures = [];
    }
  }

  light(features: any[], boolean = true) {
    features.forEach((feature) => {
      this.map.setFeatureState(
        {
          source: feature.source,
          sourceLayer: feature.sourceLayer,
          id: feature.id,
        },
        { select: boolean }
      );
    });
  }

  /**
   * 在场景中添加漫游模型
   * 此函数用于加载并设置漫游模型的初始参数，包括缩放、旋转、锚点等，并将模型添加到场景中
   * 用户可以通过回调函数在模型添加完成后执行自定义操作
   * @param options - 模型的配置选项，允许用户自定义模型的显示和行为
   * @param cb - 可选的回调函数，当模型加载并添加到场景后调用，接收加载的模型作为参数
   */
  addModel(options: IModelOptions, cb?: (model: any) => void) {
    options = {
      scale: 10,
      rotation: { x: 90, y: 0, z: 0 },
      anchor: "center",
      bbox: false,
      units: "meters",
      isPlay: true,
      modelSpeed: 1,
      minZoom: 6,
      ...options,
    };

    this.tb.loadObj(options, (model: any) => {
      model.setCoords(options.coords);
      this.tb.add(model);
      cb && cb(model);
      const handleZoomChange = () => {
        model.visible = this.map.getZoom() >= options.minZoom;
      };

      // 存储监听函数
      this.modelZoomHandlers.set(model, handleZoomChange);

      // 监听事件
      this.map.on("zoom", handleZoomChange);

      // 提供移除方法
      model.cleanup = () => {
        this.map.off("zoom", this.modelZoomHandlers.get(model));
        this.modelZoomHandlers.delete(model);
      };

      if (options.isPlay) {
        this.startModelAnimate(model, options.modelSpeed);
      }
    });
  }

  /**
   * @Date: 2025-03-28 18:00:16
   * @Description: 开启模型动画
   * @param {any} model
   * @return {*}
   */
  startModelAnimate(model: any, speed: number = 1) {
    const mixer = new THREE.AnimationMixer(model);
    const clip = model.animations[0];
    if (!clip) return;
    let action = mixer.clipAction(clip);
    action.timeScale = speed;
    model.action = action;
    // action.loop = THREE.LoopRepeat
    action.play(); // 开始播放
    // 在渲染循环中更新动画
    let previousTime = performance.now();
    let animateId;
    const animate = () => {
      animateId = requestAnimationFrame(animate);

      // 计算当前时间与上次渲染之间的时间差
      const currentTime = performance.now();
      const deltaTime = (currentTime - previousTime) / 1000;
      previousTime = currentTime;

      // 更新动画
      mixer.update(deltaTime); // deltaTime 是当前帧与前一帧之间的时间差

      model.animateId = animateId;
      this.map.triggerRepaint();
    };
    animate();
  }

  /**
   * @Date: 2025-03-28 18:01:20
   * @Description: 停止动画
   * @param {any} model
   * @return {*}
   */
  stopModelAnimate(model: any) {
    model.action.stop();
    cancelAnimationFrame(model.action.animateId);
    model.action.animateId = null;
  }

  /**
   * @Date: 2025-03-26 19:17:36
   * @Description: 设置材质
   * @param {any} model
   * @param {any} material
   * @return {*}
   */
  setMaterial(model: any, material: any) {
    let modelChilds = model.model.children;
    modelChilds.forEach((child: any) => {
      if (child.isMesh) {
        // 保存原始材质的贴图
        const originalMaps: any = {
          map: null,
          normalMap: null,
        };
        if (child.material.map) originalMaps.map = child.material.map;
        if (child.material.normalMap) originalMaps.normalMap = child.material.normalMap;

        // 替换材质
        child.material = material.clone();

        // 应用原始贴图到新材质
        for (const [key, value] of Object.entries(originalMaps)) {
          child.material[key] = value;
        }
      }
    });

    this.map.triggerRepaint();
  }

  removeMesh(mesh: any) {
    this.tb.remove(mesh);
    this.map.triggerRepaint();
  }

  removeModel(model: any) {
    this.tb.remove(model);
    this.map.triggerRepaint();
  }

  setRoamPath(id: string, path: number[][]) {
    this.roamOptions[id].path = path;
  }

  setFollow(id: string, flag: boolean) {
    this.roamOptions[id].isFollow = flag;
  }

  /**
   * path 路径
   * speed 速度系数, 0.001
   * smoothness 平滑系数, 0.1
   * isBearing 是否跟随角度, 默认false
   * isFollow 是否跟随无人机，默认false
   */
  addRoam(params: {
    model: any;
    path: number[][];
    speed?: number;
    smoothness?: number;
    isBearing?: boolean;
    isFollow?: boolean;
    startTime?: string;
    endTime?: string;
    cb?: (model: any, status?: string, time?: string) => void;
  }) {
    let options = {
      speed: 0.001,
      smoothness: 0.1,
      showLine: true,
      currentSegment: 0,
      progress: 0,
      isBearing: false,
      isFollow: true,
      isUserInteracting: false,
      ...params,
    };

    const id = this.createId("roam");
    this.roamOptions[id] = options;

    this.roamOptions[id].position = params.path[0];

    if (params.startTime && params.endTime) {
      this.roamOptions[id].totalTime = new Date(params.endTime).getTime() - new Date(params.startTime).getTime();
      this.roamOptions[id].totalDis = turf.length(turf.lineString(params.path));
    }
    // 走过的节点路线长度
    this.roamOptions[id].alreadyDis = 0;
    // 实时路线长度
    this.roamOptions[id].realDis = 0;

    this.map.on("mousedown", () => {
      this.roamOptions[id].isUserInteracting = true;
    });

    this.map.on("mouseup", () => {
      this.roamOptions[id].isUserInteracting = false;
    });

    return id;
  }

  calculateDirection = (start: number[], end: number[]) => {
    const dx = end[0] - start[0];
    const dy = end[1] - start[1];
    return Math.atan2(dx, dy) * (180 / Math.PI); // 转换为角度
  };

  /**
   * @Date: 2025-03-26 16:57:52
   * @Description: 计算三维距离
   * @param {any} point1
   * @param {any} point2
   * @return {*}
   */
  private distance3D(point1: any, point2: any) {
    const distance2D = turf.distance(point1, point2, { units: "kilometers" });
    const verticalDistance = Math.abs(point1.properties.height - point2.properties.height) / 1000;
    const distance3D = Math.sqrt(distance2D ** 2 + verticalDistance ** 2);
    return distance3D;
  }

  // 动画循环
  roamAnimate = (params: any) => {
    const { path, model, smoothness, speed } = params;
    if (params.currentSegment < path.length - 1) {
      const start = path[params.currentSegment];
      const end = path[params.currentSegment + 1];

      const distanceCovered = speed;
      const totalDistance = this.distance3D(
        turf.point(start, {
          height: start[2],
        }),
        turf.point(end, {
          height: end[2],
        })
      );
      const remainingDistance = (1 - params.progress) * totalDistance;
      // 更新实时位置
      params.realDis = params.alreadyDis + totalDistance - remainingDistance;

      if (distanceCovered < remainingDistance) {
        params.progress += distanceCovered / totalDistance;
      } else {
        params.progress = 1;
      }

      // 更新模型位置
      const lng = start[0] + (end[0] - start[0]) * params.progress;
      const lat = start[1] + (end[1] - start[1]) * params.progress;
      const alt = start[2] + (end[2] - start[2]) * params.progress;
      model.setCoords([lng, lat, alt]);
      params.position = [lng, lat, alt];

      // 计算方向并旋转模型
      const bearing = this.calculateDirection(start, end);
      model.setRotation({ z: -bearing });

      // 平滑跟随视角
      if (!params.isUserInteracting) {
        const currentCenter = this.map.getCenter();
        const targetCenter = [lng, lat];
        const smoothedCenter: any = [
          currentCenter.lng + (targetCenter[0] - currentCenter.lng) * smoothness,
          currentCenter.lat + (targetCenter[1] - currentCenter.lat) * smoothness,
        ];

        // 是否跟随无人机移动
        if (params.isFollow) {
          this.map.setCenter(smoothedCenter);
        }

        if (params.isBearing) {
          const currentBearing = this.map.getBearing();
          const smoothedBearing = currentBearing + (bearing - currentBearing) * smoothness;
          this.map.setBearing(smoothedBearing);
        }
      }

      let currentTime = new Date().getTime();
      if (params.startTime && params.endTime) {
        currentTime = (params.realDis / params.totalDis) * params.totalTime + new Date(params.startTime).getTime();
      }
      params.interval = requestAnimationFrame(() => this.roamAnimate(params));

      params.cb && params.cb(model, "flying", currentTime);
      if (params.progress >= 1) {
        params.alreadyDis += totalDistance;
        params.currentSegment++;
        params.progress = 0;
        params.cb && params.cb(model, "mid-over", currentTime);
      }
    } else {
      params.interval = requestAnimationFrame(() => this.roamAnimate(params));
      this.roamStop(params.id);
      params.cb && params.cb(model, "over", params.endTime);
    }

    // params.interval = requestAnimationFrame(() => this.roamAnimate(params));
  };

  evtolMouseDown: any;
  evtolMouseUp: any;

  /**
   * 启动漫游功能
   *
   * @param evtol - 漫游模型对象
   * @param path - 漫游路径，二维数组表示 [经度, 纬度, 高度]
   * @param params - 配置参数对象，包含以下属性：
   *   - isFollow: 是否跟随模型视角，默认为true
   *   - duration: 总漫游时长，默认为10秒
   */
  startRoam(
    evtol: any,
    path: number[][],
    params: {
      isFollow?: boolean;
      duration?: number;
      currentTime?: number;
      cb?: (status: string) => void;
    }
  ) {
    params = {
      isFollow: true,
      duration: 1000 * 2,
      currentTime: null,
      ...params,
    };
    if (path.length < 2) return;
    const { isFollow, duration, currentTime, cb } = params;
    if (currentTime && !evtol.initPosition) {
      let pos = getPositionAtTime(path, duration, currentTime);
      evtol.setCoords(pos);
      evtol.initPosition = pos;
      evtol.animatePauseCoord = pos;
    }

    if (!path || path.length < 2) return;

    evtol.isFollow = isFollow;
    evtol.isOver = false;

    let slicePath = [...path];
    let remainingDuration = duration; // 初始为总时长

    // 如果有暂停点，计算剩余路径和对应时长
    if (evtol.animatePauseCoord) {
      const pauseIndex = findClosestPointIndex(slicePath, evtol.animatePauseCoord);
      const remainingPath = slicePath.slice(pauseIndex + 1);

      // 按路径比例计算剩余时长
      const totalLength = this.calculatePathLength(path);
      const remainingLength = this.calculatePathLength(remainingPath);
      remainingDuration = (remainingLength / totalLength) * duration;

      slicePath = [evtol.animatePauseCoord, ...remainingPath];
    }

    evtol.followPath(
      {
        path: slicePath,
        duration: remainingDuration, // 使用调整后的时长
        trackHeading: false,
      },
      () => {
        this.stopRoam(evtol);
        evtol.animatePauseCoord = path[0];
        evtol.isOver = true;
        evtol.initPosition = null;
        cb && cb("over");
      }
    );

    if (evtol.isFollow) {
      this.animateRoam(evtol, cb);
    }

    this.evtolMouseDown = () => (evtol.isFollow = false);
    this.evtolMouseUp = () => (evtol.isFollow = true);

    // 交互事件处理保持不变
    this.map.on("mousedown", this.evtolMouseDown);
    this.map.on("mouseup", this.evtolMouseUp);
  }

  // 新增辅助函数：计算路径总长度
  calculatePathLength(path: number[][]): number {
    let length = 0;
    for (let i = 1; i < path.length; i++) {
      const [x1, y1] = path[i - 1];
      const [x2, y2] = path[i];
      length += Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
    }
    return length;
  }

  /**
   * 停止漫游功能
   *
   * @param evtol - 漫游模型对象
   * 功能说明：
   * 1. 如果漫游已经结束，直接返回
   * 2. 停止模型移动
   * 3. 移除鼠标事件监听器
   * 4. 记录当前暂停位置
   * 5. 取消动画帧请求
   */
  stopRoam(evtol: any) {
    if (evtol.isOver) return;
    evtol.stop();
    this.map.off("mousedown", this.evtolMouseDown);
    this.map.off("mouseup", this.evtolMouseUp);
    evtol.animatePauseCoord = evtol.coordinates;
    cancelAnimationFrame(evtol.animateId);
  }

  animateRoam(evtol: any, cb?: (status: string) => void) {
    if (evtol.isFollow) {
      this.map.setCenter(evtol.coordinates);
    }
    cb && cb("flying");
    evtol.animateId = requestAnimationFrame(() => this.animateRoam(evtol, cb));
  }

  /**
   * 启动漫游功能
   *
   * 此函数根据给定的id启动漫游动画如果漫游选项不存在，则函数什么也不做
   * 如果漫游应该从头开始，则将当前片段和进度重置
   *
   * @param id 漫游的标识符
   * @param isReadyStart 是否从头开始漫游，默认为 false
   */
  roamStart(id: string, isReadyStart = false) {
    if (!this.roamOptions[id]) return;
    this.roamOptions[id].interval = 0;
    this.roamOptions[id].id = id;
    if (isReadyStart) {
      this.roamOptions[id].currentSegment = 0;
      this.roamOptions[id].progress = 0;
      this.roamOptions[id].alreadyDis = 0;
      this.roamOptions[id].realDis = 0;
    }

    this.roamAnimate(this.roamOptions[id]);
  }
  roamStop(id: string) {
    if (!this.roamOptions[id]) return;
    cancelAnimationFrame(this.roamOptions[id].interval);
  }

  addRoamLine(id = "m-roam-line", geojson: GeoJSON.FeatureCollection) {
    if (this.map.getLayer(id)) return;
    // this.map.setTerrain({ 'source': 'mapbox-dem', 'exaggeration': 1.5 });
    this.map.addSource(id + "-source", {
      type: "geojson",
      lineMetrics: true,
      data: geojson,
    });
    this.map.addLayer({
      id: id,
      type: "line",
      source: id + "-source",
      layout: {
        "line-z-offset": [
          "at",
          ["floor", ["*", ["line-progress"], ["-", ["length", ["get", "elevation"]], 1]]],
          ["get", "elevation"],
        ],
        // 'line-z-offset': [
        //   'at',
        //   ['line-index'], // 获取当前线段索引
        //   ['to-number', ['get', 'elevation']]
        // ],
        "line-elevation-reference": "sea",
      },
      paint: {
        "line-width": 2,
        "line-opacity": 1,
        "line-color": ["coalesce", ["get", "color"], "#f00"],
      },
    });
  }

  initPoints(coordinates: number[][]) {
    const points = coordinates.map((coord) => {
      const pos = this.tb.projectToWorld(coord);
      return new THREE.Vector3(pos.x, pos.y, pos.z || 0);
    });
    return points;
  }

  //添加高空线
  addLine(
    path: number[][],
    options?: {
      color: string;
    }
  ) {
    options = {
      color: "#f00",
      ...options,
    };
    const points = this.initPoints(path);
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({ color: options.color });
    const line = new THREE.Line(geometry, material);
    // const desiredWidth = 0.1;
    // const path2 = new THREE.CatmullRomCurve3(points);
    // const geometry = new THREE.TubeGeometry(path2, 20, desiredWidth, 8, false);
    // const material = new THREE.MeshBasicMaterial({ color: options.color });
    // const line = new THREE.Mesh(geometry, material);
    this.tb.add(line);
    return line;
  }

  removeLine(line: THREE.Line) {
    this.tb.remove(line);
  }

  removeRoamLine(id = "m-roam-line") {
    if (this.map.getLayer(id)) {
      this.map.removeLayer(id);
      this.map.removeSource(id + "-source");
    }
  }

  /**
   * 为给定模型添加漫游控制功能
   * @param model 任意类型的模型对象，其具体类型和结构根据实际应用场景确定
   * @param acceleration 可选参数，默认值为20，表示模型移动的加速度
   * @param inertia 可选参数，默认值为0，表示模型移动时的惯性效果
   */
  addRoamControl(
    options: {
      model: any;
      acceleration?: number;
      inertia?: number;
    },
    cb?: (coord: number[]) => void
  ) {
    options = {
      acceleration: 20,
      inertia: 0,
      ...options,
    };

    this.keydownEvent = document.body.addEventListener("keydown", (e) => {
      const key = e.code.replace("Key", "").toLowerCase();
      if (this.keys[key] !== undefined) this.keys[key] = true;
    });

    this.keyupEvent = document.body.addEventListener("keyup", (e) => {
      const key = e.code.replace("Key", "").toLowerCase();
      if (this.keys[key] !== undefined) this.keys[key] = false;
    });
    this.animate(options, cb);
  }

  removeRoamControl() {
    cancelAnimationFrame(this.controlParams.interval);
    document.removeEventListener("keydown", this.keydownEvent);
    document.removeEventListener("keyup", this.keyupEvent);
  }

  easing(t: number) {
    return t * (2 - t);
  }
  toDeg(rad: number) {
    return (rad / Math.PI) * 180;
  }

  toRad(deg: number) {
    return (deg * Math.PI) / 180;
  }

  /**
   * 动画函数，用于更新模型的位置和旋转
   * @param model 要动画的模型
   * @param acceleration 加速度，默认为20
   * @param inertia 惯性，默认为0
   */
  animate(
    options: {
      model: any;
      acceleration?: number;
      inertia?: number;
    },
    cb?: (coord: number[]) => void
  ) {
    options = {
      acceleration: 20,
      inertia: 0,
      ...options,
    };
    const { model, acceleration, inertia } = options;
    this.controlParams.interval = requestAnimationFrame(() => this.animate(options, cb));
    this.controlParams.wsSpeed = 0.0;
    this.controlParams.adSpeed = 0.0;

    if (!(this.keys.w || this.keys.s || this.keys.a || this.keys.d)) {
      if (this.controlParams.adOffset > 0) {
        this.controlParams.adSpeed = -inertia * this.controlParams.ds;
      } else if (this.controlParams.adOffset < 0) {
        this.controlParams.adSpeed = inertia * this.controlParams.ds;
      }

      if (this.controlParams.wsOffset > 0) {
        this.controlParams.wsSpeed = -inertia * this.controlParams.ds;
      } else if (this.controlParams.wsOffset < 0) {
        this.controlParams.wsSpeed = inertia * this.controlParams.ds;
      }
      // if (this.controlParams.adOffset > -0.0008 && this.controlParams.adOffset < 0.0008) {
      //   this.controlParams.adSpeed = this.controlParams.adOffset = 0.0;
      //   return;
      // }
      return;
    }

    if (this.keys.w || this.keys.s) {
      if (this.keys.w) this.controlParams.wsSpeed = acceleration * this.controlParams.ds;
      else if (this.keys.s) this.controlParams.wsSpeed = -acceleration * this.controlParams.ds;

      this.controlParams.wsOffset += this.controlParams.wsSpeed - this.controlParams.wsOffset;
      if (this.controlParams.wsSpeed == 0.0) {
        this.controlParams.wsOffset = 0;
        return;
      }
      model.set({
        worldTranslate: new THREE.Vector3(0, -this.controlParams.wsOffset, 0),
      });
    } else if (this.keys.a || this.keys.d) {
      if (this.keys.a) this.controlParams.adSpeed = acceleration * this.controlParams.ds;
      else if (this.keys.d) this.controlParams.adSpeed = -acceleration * this.controlParams.ds;

      this.controlParams.adOffset += this.controlParams.adSpeed - this.controlParams.adOffset;
      if (this.controlParams.adSpeed == 0.0) {
        this.controlParams.adOffset = 0;
        return;
      }
      model.set({
        worldTranslate: new THREE.Vector3(this.controlParams.adOffset, 0, 0),
      });
    }

    let option = {
      center: model.coordinates,
      bearing: this.map.getBearing(),
      // easing: this.easing,
    };

    cb && cb(model.coordinates);

    let deg = 1;
    let rad = this.toRad(deg);
    let zAxis = new THREE.Vector3(0, 0, 1);

    if ((this.keys.w || this.keys.s) && (this.keys.a || this.keys.d)) {
      rad *= this.keys.d ? -1 : 1;
      model.set({ quaternion: [zAxis, model.rotation.z + rad] });
      option.bearing = -this.toDeg(model.rotation.z);
    }

    this.map.jumpTo(option);
  }

  selectedCube: any;
  originalCubeColor: any;
  originalCubeOpacity: any;

  handleCubeSelection(cube: THREE.Mesh<any, any, any>, color?: number[], cb?: (cube: THREE.Mesh) => void) {
    if (color) {
      // 清除之前选中的效果
      if (this.selectedCube) {
        // 恢复原始颜色或其他属性
        this.selectedCube.material.color.set(this.originalCubeColor);
        this.selectedCube.material.opacity = this.originalCubeOpacity;
      }

      // 保存当前选中的立方体和原始颜色
      this.selectedCube = cube;
      this.originalCubeColor = cube.material.color.clone();
      this.originalCubeOpacity = cube.material.opacity;
      // 高亮显示选中的立方体
      cube.material.color.set(this.cssColorToThreeColor(color));
      cube.material.opacity = color[3];
    }

    // 触发重新渲染
    this.map.triggerRepaint();
    cb && cb(cube);
  }

  onRayClick(event: { clientX: number; clientY: number }, color?: number[], cb?: (cube: any) => void) {
    const raycaster = new THREE.Raycaster();
    raycaster.params.Points.threshold = 0.1;
    const mouse = new THREE.Vector2();
    let renderer = this.map.getCanvasContainer();

    // 获取canvas相对于视口的位置
    const rect = renderer.getBoundingClientRect();

    // 计算鼠标在canvas中的相对位置
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    // 归一化设备坐标 (NDC)
    mouse.x = (x / rect.width) * 2 - 1;
    mouse.y = -(y / rect.height) * 2 + 1;

    // 更新射线
    raycaster.setFromCamera(mouse, this.tb.camera);

    // 计算与哪些对象相交
    const intersects = raycaster
      .intersectObjects(this.tb.scene.children, true)
      .filter((intersect) => intersect.object instanceof THREE.Mesh);

    if (intersects.length > 0) {
      // 找到第一个被点击的立方体
      const clickedObject = intersects[0].object;

      // 检查是否是立方体（你可以添加更具体的检查）
      if (clickedObject instanceof THREE.Mesh && clickedObject.geometry instanceof THREE.BoxGeometry) {
        this.handleCubeSelection(clickedObject, color, cb);
      }
    }
  }
  // 定义一个类属性来保存事件处理函数的引用
  private clickHandler: ((event: MouseEvent) => void) | null = null;

  addRay(color?: number[] | undefined, cb?: (cube: any) => void) {
    // 获取地图的画布容器
    let renderer = this.map.getCanvasContainer();

    // 定义点击事件处理函数，并将其保存到类属性中
    this.clickHandler = (event: MouseEvent) => this.onRayClick(event, color, cb);

    // 在画布容器上添加点击事件监听器
    renderer.addEventListener("click", this.clickHandler, false);
  }

  // 清除点击事件的方法
  removeRay() {
    // 获取地图的画布容器
    let renderer = this.map.getCanvasContainer();

    // 检查是否有保存的事件处理函数引用
    if (this.clickHandler) {
      // 移除事件监听器
      renderer.removeEventListener("click", this.clickHandler, false);
      // 清空保存的事件处理函数引用
      this.clickHandler = null;
    }
  }

  /**
   * 设置立方体的颜色和透明度
   *
   * 此函数旨在为给定的立方体对象设置其材质的颜色和透明度通过将CSS颜色转换为Three.js颜色格式，
   * 并设置立方体材质的颜色和透明度，以实现视觉上的变化
   *
   * @param cube 一个立方体对象，应具有材质属性，且材质具有颜色和透明度属性
   * @param color 一个CSS格式的颜色字符串，用于设置立方体的颜色
   */
  setCubeColor(cube: any, color: number[]) {
    // 设置立方体材质的颜色，转换CSS颜色到Three.js颜色
    cube.material.color.set(this.cssColorToThreeColor(color));
    // 设置立方体材质的透明度，以达到半透明效果
    cube.material.opacity = color[3];
    this.map.triggerRepaint();
  }

  /**
   * 在场景中添加一个立方体
   *
   * 该函数根据给定的位置和选项参数，计算并创建一个立方体模型，同时可能添加边框
   * 它主要用于场景构建和可视化
   *
   * @param pos 立方体的两个对角位置，用于确定立方体的大小和位置
   * @param options 可选的立方体显示选项，包括颜色、边框显示、边框颜色、边框宽度和不透明度
   * @returns 返回包含创建的立方体和可能的边框对象的数组
   */
  addCube(
    pos: number[][],
    options?: {
      color?: number[];
      showBorder?: boolean;
      borderColor?: number[];
      borderWidth?: number;
      mIndex?: number;
    }
  ) {
    // 将给定的位置从二维数组转换为世界坐标系中的点
    const point1 = this.tb.projectToWorld(pos[0]);
    const point2 = this.tb.projectToWorld(pos[1]);

    // 合并默认选项和用户提供的选项
    options = Object.assign(
      {
        color: [255, 255, 255, 1],
        borderColor: [0, 0, 0, 1],
        showBorder: true,
        borderWidth: 1,
        mIndex: null,
      },
      options
    );

    // 计算立方体的中心点
    const center = {
      x: (point1.x + point2.x) / 2,
      y: (point1.y + point2.y) / 2,
      z: (point1.z + point2.z) / 2,
    };

    // 计算立方体的大小
    const size = {
      x: Math.abs(point1.x - point2.x),
      y: Math.abs(point1.y - point2.y),
      z: Math.abs(point1.z - point2.z),
    };

    // 创建立方体的几何形状
    const geometry = new THREE.BoxGeometry(size.x, size.y, size.z);
    // 创建立方体的材质
    const material = new THREE.MeshBasicMaterial({
      color: this.cssColorToThreeColor(options.color),
      transparent: options.color[3] < 1,
      opacity: options.color[3],
    });

    let result = [];
    // 创建并保存立方体实例
    const cube = new THREE.Mesh(geometry, material);

    result.push(cube);

    // 设置立方体的位置
    cube.position.set(center.x, center.y, center.z);
    // 保存立方体的位置范围，以便后续使用
    //@ts-expect-error
    cube.mRange = pos;
    //@ts-expect-error
    cube.mIndex = options.mIndex;
    // 添加边框
    if (options.showBorder) {
      const border = this.addBorderToCube(cube, options.borderColor, options.borderWidth);
      result.push(border);
    }

    // 将立方体添加到场景中
    this.tb.add(cube);
    // 触发地图重新绘制，以显示更改
    this.map.triggerRepaint();
    // 返回创建的对象数组
    return result;
  }

  // 为立方体添加边框的辅助方法
  addBorderToCube(cube: THREE.Mesh, borderColor: number[], borderWidth: number = 1) {
    // 提取边缘几何体
    const edges = new THREE.EdgesGeometry(cube.geometry);

    // 创建边框材质
    const borderMaterial = new THREE.LineBasicMaterial({
      color: this.cssColorToThreeColor(borderColor),
      linewidth: borderWidth,
      transparent: borderColor[3] < 1 ? true : false,
      opacity: borderColor[3],
    });

    // 创建线框对象
    const border = new THREE.LineSegments(edges, borderMaterial);

    border.position.copy(cube.position);
    border.rotation.copy(cube.rotation);
    border.scale.copy(cube.scale);

    // border.scale.multiplyScalar(1.005);

    this.tb.add(border);

    return border;
  }

  addCubeBorder(
    pos: number[][],
    options?: {
      color?: number[];
      borderWidth?: number;
      mIndex?: number;
    }
  ) {
    // 将给定的位置从二维数组转换为世界坐标系中的点
    const point1 = this.tb.projectToWorld(pos[0]);
    const point2 = this.tb.projectToWorld(pos[1]);

    // 合并默认选项和用户提供的选项
    options = Object.assign(
      {
        color: [255, 255, 255, 1],
        borderWidth: 1,
        mIndex: null,
      },
      options
    );

    // 计算立方体的中心点
    const center = {
      x: (point1.x + point2.x) / 2,
      y: (point1.y + point2.y) / 2,
      z: (point1.z + point2.z) / 2,
    };

    // 计算立方体的大小
    const size = {
      x: Math.abs(point1.x - point2.x),
      y: Math.abs(point1.y - point2.y),
      z: Math.abs(point1.z - point2.z),
    };

    // 创建立方体的几何形状
    const geometry = new THREE.BoxGeometry(size.x, size.y, size.z);

    const edges = new THREE.EdgesGeometry(geometry);

    // 创建边框材质
    const borderMaterial = new THREE.LineBasicMaterial({
      color: this.cssColorToThreeColor(options.color),
      linewidth: options.borderWidth,
      transparent: options.color[3] < 1 ? true : false,
      opacity: options.color[3],
    });

    // 创建线框对象
    const border = new THREE.LineSegments(edges, borderMaterial);

    border.position.set(center.x, center.y, center.z);

    //@ts-expect-error
    border.mRange = pos;
    //@ts-expect-error
    border.mIndex = options.mIndex;

    this.tb.add(border);

    // 触发地图重新绘制，以显示更改
    this.map.triggerRepaint();
    // 返回创建的对象数组
    return border;
  }

  // CSS颜色转Three.js颜色的方法
  cssColorToThreeColor(cssColor: number[]): THREE.Color {
    return new THREE.Color().setRGB(cssColor[0] / 255, cssColor[1] / 255, cssColor[2] / 255);
  }

  removeCube(cube: any) {
    if (!cube) return;
    this.tb.remove(cube);
    this.map.triggerRepaint();
  }

  removeLabel(labels: any[]) {
    labels.forEach((label: any) => {
      this.tb.remove(label);
    });
  }

  addLabelByGridOptions(
    gridOptions: Omit<IGridOptions, "lonCount" | "latCount" | "lonStep" | "latStep" | "levelList">,
    labelInfo?: {
      value?: (string | number)[];
      color?: string;
      fontSize?: number;
    }
  ) {
    let { startLon, endLat, levels, altitude, altScale, startLat, endLon } = gridOptions;

    altitude = altitude || 0;
    altScale = altScale || 1;
    labelInfo = Object.assign(
      {
        value: levels,
        color: "#000",
        fontSize: 12,
      },
      labelInfo
    );

    const labels: any[] = [];
    for (let i = 0, len = levels.length; i < len; i++) {
      const height = altitude + levels[i] * altScale;
      const coords = [
        [startLon, startLat, height], // 左下
        [endLon, startLat, height], // 右下
        // [endLon, endLat, height], // 右上
        // [startLon, endLat, height], // 左上
      ];
      coords.forEach((item, index) => {
        const dom = document.createElement("div");
        dom.style.cssText = `transform: translate3d(${index % 2 === 0 ? "-50%" : "50%"}, 0px, 0px); color: ${
          labelInfo.color
        }; font-size: ${labelInfo.fontSize}px`;
        dom.innerHTML = `${labelInfo.value[i]}`;

        const label = this.tb
          .label({
            htmlElement: dom,
            alwaysVisible: true,
          })
          .setCoords(item);
        this.tb.add(label);
        labels.push(label);
      });
    }

    return labels;
  }
}

export default ThreeLayer;
