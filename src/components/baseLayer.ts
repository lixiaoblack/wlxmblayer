import Dependent from "./utils/dependent";
import {
  defaultOptions,
  IGridOptions,
  IOptions,
  ILegend,
  IGeoJSON,
} from "./config";
import UtilsClass from "./utils/UtilsClass";
// import Stats from "three/examples/jsm/libs/stats.module";
import mapboxgl, {
  FillExtrusionPaint,
  LngLatLike,
  FillPaint,
  LinePaint,
  AnyPaint,
  SkyPaint,
} from "mapbox-gl";
import { div, minus } from "./utils/math";
// import { Color } from "three";
import { dataType, IDataType, ISourceData } from "./interface";
import { calArrMaxMin, randomNum } from "./utils";
import * as turf from "@turf/turf";
import { IWebglInfo } from ".";

/*
 * @Autor: lq
 * @Date: 2022-02-15 16:20:51
 * @LastEditTime: 2025-04-16 09:27:30
 * @Description:
 */
class BaseLayer extends UtilsClass {
  constructor(type: string) {
    super();
    this.isGo();
    this.id = this.createId(type);
    this.bindMap();
  }

  id: string;
  protected mapId: string = "";

  defaultOptions(options: any) {
    let temGrid = {
      altitude: 0,
      altScale: 1,
      levels: [0],
      ...options.gridOptions,
    };
    let tem = {
      opacity: 1,
      ...options,
      gridOptions: temGrid,
    };

    return tem;
  }

  /**
   *
   * 计算指定经纬度在网格中的索引
   * @param {number} current 当前位置
   * @param {number} start 起始位置
   * @param {number} step 步长
   * @param {number} length 网格长度
   * @returns
   */
  calIndexByLonlat(
    current: number,
    start: number,
    step: number,
    length: number
  ) {
    const index = Math.floor((current - start) / step);
    if (index < 0) {
      return 0;
    } else if (index > length) {
      return length;
    } else {
      return index;
    }
  }

  mercatorCoordinateFromLngLat(lngLatLike: LngLatLike[], altitude: number = 1) {
    let result = [];
    for (let item of lngLatLike) {
      let tem = mapboxgl.MercatorCoordinate.fromLngLat(item, altitude);
      result.push(tem.x, tem.y, tem.z);
    }
    return result;
  }

  //生成图例
  calColorRamp(legend: ILegend[], step: number[], isLinear = true) {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    canvas.width = 256;
    canvas.height = 1;
    if (isLinear) {
      const gradient = ctx.createLinearGradient(0, 0, 256, 0);
      for (const index in legend) {
        const colorArr = legend[index].color;
        gradient.addColorStop(step[index], `rgba(${colorArr.join(",")})`);
      }
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 256, 1);
    } else {
      for (const index in legend) {
        const colorArr = legend[index].color;
        // ctx.globalAlpha = colorArr[3] ?? 1 ;
        ctx.fillStyle = `rgba(${colorArr.join(",")})`;
        if (index === "0") {
          ctx.fillRect(step[0] * 255, 0, step[0] * 255, 1);
        } else {
          ctx.fillRect(
            step[Number(index) - 1] * 255,
            0,
            step[Number(index)] * 255,
            1
          );
        }
      }
    }

    const dataURL = canvas.toDataURL();
    console.log(dataURL);
    return {
      width: 256,
      height: 1,
      imageBuffer: new Uint8Array(ctx.getImageData(0, 0, 256, 1).data),
    };
  }

  addGeojson(
    geojson: GeoJSON.Feature | GeoJSON.FeatureCollection,
    options: IGeoJSON,
    cb?: (layer: mapboxgl.MapboxGeoJSONFeature[] | undefined) => void
  ) {
    let { type, paint } = options;
    const id = this.createId("geojson");
    this.map.addSource(id, {
      type: "geojson",
      data: geojson,
    });

    if (!paint) {
      if (type === "fill") {
        paint = {
          "fill-color": "#2197F7",
          "fill-opacity": 0.5,
          "fill-outline-color": "#fff",
        };
      } else if (type === "line") {
        paint = {
          "line-color": "#f00",
          "line-width": 1,
          "line-opacity": 1,
        };
      } else if (type === "fill-extrusion") {
        paint = {
          "fill-extrusion-color": "#2197F7",
          "fill-extrusion-height": 50000,
          "fill-extrusion-base": 0,
          "fill-extrusion-opacity": 0.5,
        };
      }
    }

    this.map.addLayer({
      id,
      type,
      source: id,
      layout: {},
      //@ts-ignore
      paint,
    });

    this.map.moveLayer(id);
    cb &&
      this.map.on("click", id, (e) => {
        cb(e.features);
      });

    return id;
  }

  removeGeojson(id: string) {
    this.map.removeLayer(id);
  }

  // 归一化图例
  normalizeLegend01(legend: ILegend[]) {
    let colorList: number[] = [];
    let valueList: number[] = [];
    let stepList: number[] = [];
    let values: number[] = [];
    legend.forEach((item) => {
      values.push(Number(item.value));
    });

    const maxMin = calArrMaxMin(values);
    const differ = maxMin[0] - maxMin[1];

    legend.forEach((item) => {
      stepList.push((item.value - maxMin[1]) / differ);
      valueList.push(item.value);
      colorList.push(
        item.color[0] / 255,
        item.color[1] / 255,
        item.color[2] / 255,
        item.color[3] ?? 1
      );
    });
    return {
      colorList,
      valueList,
      stepList,
    };
  }

  //归一化图例
  normalizeLegend(legend: ILegend[]) {
    let temLeg: number[] = [];
    let temStep: number[] = [];
    let values: number[] = [];
    legend.forEach((item) => {
      values.push(Number(item.value));
    });

    const maxMin = calArrMaxMin(values);
    const differ = maxMin[0] - maxMin[1];

    legend.forEach((item) => {
      temStep.push((item.value - maxMin[1]) / differ);
      temLeg.push(
        item.color[0] / 255,
        item.color[1] / 255,
        item.color[2] / 255,
        item.color[3] ?? 1
      );
    });
    return {
      color: temLeg,
      step: temStep,
    };
  }

  setLayerPane(pane: number | undefined, webglParam: any) {
    if (pane || pane === 0) {
      if (this.webglInfo.layerIndex[pane]) {
        this.webglInfo.layerIndex.splice(pane, 0, webglParam);
      } else {
        this.webglInfo.layerIndex[pane] = webglParam;
      }
    } else {
      this.webglInfo.layerIndex.push(webglParam);
    }
    this.map.triggerRepaint();
  }

  getProgramLocation(program: WebGLProgram, gl: WebGL2RenderingContext) {
    const shaderInfo: { [name: string]: any } = {};
    let attrsNum = gl.getProgramParameter(program, gl.ACTIVE_ATTRIBUTES);
    for (let i = 0; i < attrsNum; i++) {
      const active = gl.getActiveAttrib(program, i)!;
      shaderInfo[active.name] = gl.getAttribLocation(program, active.name);
    }
    const unifromsNum = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < unifromsNum; i++) {
      const active = gl.getActiveUniform(program, i)!;
      shaderInfo[active.name] = gl.getUniformLocation(program, active.name);
    }
    return shaderInfo;
  }

  //创建vao
  createVao(
    gl: WebGL2RenderingContext,
    a_Position: number,
    size = 3,
    pos: Float32Array,
    index?: Uint32Array | Uint16Array
  ) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    let verticesBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, verticesBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
    gl.vertexAttribPointer(
      a_Position,
      size,
      gl.FLOAT,
      false,
      pos.BYTES_PER_ELEMENT * size,
      0
    );
    gl.enableVertexAttribArray(a_Position);

    if (index) {
      let indexBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    }

    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    if (index) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
    }
    return vao;
  }

  /**
   *
   * 当纬度的步长为负数时，对数据反转
   * @param {number[][]} data
   * @param {number} lonCount
   * @param {number} latCount
   * @returns
   * @memberof BaseLayer
   */
  reverseLat(data: number[][], lonCount: number, latCount: number) {
    let resArr = [];
    for (let i = 0, len = data.length; i < len; i++) {
      let temArr = [];
      for (let j = 0; j < latCount - 1; j++) {
        let tem = data[i].slice(lonCount * j, lonCount * (j + 1));
        temArr.unshift(...tem);
      }
      resArr.push(temArr);
    }
    return resArr;
  }

  /**
   * @Date: 2023-08-02 19:47:21
   * @Description: 加载图片
   * @param {string} url
   * @return {*}
   */
  loadImage(url: string, type: "image" | "svg" = "image") {
    return new Promise(
      (resolve: (img: ImageBitmap | HTMLElement | null) => void) => {
        fetch(url).then((res) => {
          res.blob().then((blob) => {
            createImageBitmap(blob).then((imgBitmap) => {
              resolve(imgBitmap);
            });
          });
        });
      }
    );
  }

  /**
   * @Date: 2023-08-02 19:46:36
   * @Description: 加载图片，得到 imageData
   * @param {string} urlArr
   * @return {*}
   */
  async loadImageArr(urlArr: string[], type: "image" | "svg" = "image") {
    let imageArr: ImageBitmap[] = [];

    for (let i = 0, len = urlArr.length; i < len; i++) {
      await this.loadImage(urlArr[i], type)
        .then((imgBitmap) => {
          imageArr.push(imgBitmap as ImageBitmap);
        })
        .catch((url) => {
          console.warn(url + " 图片加载失败!");
        });
    }
    return imageArr;
  }

  async getImagaDataByUrl(urlArr: string[]) {
    for (let i = 0, len = urlArr.length; i < len; i++) {
      let image = new Image();
      image.onload = (res) => {
        console.log(image);
      };
      image.src = urlArr[i];
    }
  }

  /**
   * @Date: 2023-08-04 18:20:46
   * @Description: 用灰度图的三通道
   * @param {string} urlArr 灰度图的url地址
   * @param {number[]} 替换无效值
   * @return {*}
   */
  async grayImage2DataRgb(
    urlArr: string[],
    replace?: Map<number, number>,
    xOffset = 1,
    yOffset = 1,
    scale = 1
  ) {
    let canvas = document.createElement("canvas");
    let ctx = canvas.getContext("2d");
    let imageBufferArr: any = [];
    const kernel = [
      0.045, 0.122, 0.045, 0.122, 0.332, 0.122, 0.045, 0.122, 0.045,
    ];
    const isKernel = false;
    for (let i = 0, len = urlArr.length; i < len; i++) {
      let tem: any = [];
      await this.loadImage(urlArr[i])
        .then((imgBitmap) => {
          const { width, height } = imgBitmap as ImageBitmap;
          canvas.width = width;
          canvas.height = height;
          ctx?.clearRect(0, 0, width, height);
          ctx?.drawImage(imgBitmap as ImageBitmap, 0, 0);
          let imageData = ctx?.getImageData(0, 0, width, height)!;

          for (let y = 0; y < height; y += yOffset) {
            for (let x = 0; x < width; x += xOffset) {
              if (isKernel) {
              } else {
                const index = (y * width + x) * 4;
                let val =
                  (imageData.data[index] ? 1 : -1) *
                  (imageData.data[index + 1] * 10 +
                    imageData.data[index + 2] / 10) *
                  scale;
                if (replace && replace.has(val)) {
                  val = replace.get(val)!;
                }
                tem.push(val);
              }
            }
          }
          imageBufferArr.push(tem);
        })
        .catch((url) => {
          console.warn(url + " 图片加载失败!");
        });
    }
    return imageBufferArr;
  }

  /**
   * @Date: 2023-08-04 18:20:46
   * @Description: 从灰度图获取原始数据，并抽稀
   * @param {string} urlArr 灰度图的url地址
   * @param {number[]} replace 替换无效值
   * @param {number[]} xOffset 经度方向数据抽稀间隔
   * @param {number[]} yOffset 纬度方向数据抽稀间隔
   * @param {number[]} isReverse 是否上下反转
   * @return {*} 返回抽稀后的数据及经纬度方向的栅格数
   */
  async getDataByImages(
    urlArr: string[],
    replace?: Map<number, number>,
    xOffset = 1,
    yOffset = 1,
    scale = 1,
    isReverse = false
  ) {
    let data: any = [];
    let lonCount = 0;
    let latCount = 0;
    for (let i = 0, len = urlArr.length; i < len; i++) {
      let tem: any = [];
      await this.loadImage(urlArr[i])
        .then((imgBitmap) => {
          let canvas = document.createElement("canvas");
          let ctx = canvas.getContext("2d");
          const { width, height } = imgBitmap as ImageBitmap;
          canvas.width = width;
          canvas.height = height;
          ctx?.clearRect(0, 0, width, height);
          ctx?.drawImage(imgBitmap as ImageBitmap, 0, 0);
          let imageData = ctx?.getImageData(0, 0, width, height)!;

          for (let y = 0; y < height; y += yOffset) {
            let subTem: number[] = [];
            if (i === 0) {
              latCount++;
            }
            for (let x = 0; x < width; x += xOffset) {
              if (y === 0 && i === 0) {
                lonCount++;
              }
              const index = (y * width + x) * 4;
              let val =
                (imageData.data[index] ? 1 : -1) *
                (imageData.data[index + 1] * 10 +
                  imageData.data[index + 2] / 10) *
                scale;
              if (replace && replace.has(val)) {
                val = replace.get(val)!;
              }
              subTem.push(val);
            }
            if (isReverse) {
              tem.unshift(...subTem);
            } else {
              tem.push(...subTem);
            }
          }
          data.push(tem);
        })
        .catch((url) => {
          console.warn(url + " 图片加载失败!");
        });
    }
    return {
      data,
      lonCount,
      latCount,
    };
  }

  /**
   * 处理二维栅格数据逻辑
   * @param grid2D 原始二维数组 [y][x]
   * @param replace 替换无效值映射
   * @param xOffset 经度(横向)抽稀间隔
   * @param yOffset 纬度(纵向)抽稀间隔
   * @param isReverse 是否上下反转
   */
  async processGrid2DData(
    grid2D: number[][],
    replace?: Map<number, number>,
    xOffset: number = 1,
    yOffset: number = 1,
    isReverse: boolean = false
  ) {
    let tem: number[] = [];
    let lonCount = 0;
    let latCount = 0;

    const height = grid2D.length;
    const width = height > 0 ? grid2D[0].length : 0;

    for (let y = 0; y < height; y += yOffset) {
      let subTem: number[] = [];
      latCount++; // 统计纵向栅格数

      for (let x = 0; x < width; x += xOffset) {
        if (y === 0) {
          lonCount++; // 仅在第一行统计横向栅格数
        }

        let val = grid2D[y][x];

        // 替换无效值逻辑
        if (replace && replace.has(val)) {
          val = replace.get(val)!;
        }

        subTem.push(val);
      }

      // 核心组装逻辑
      if (isReverse) {
        // 如果反转，将新行插入到数组头部，实现 Bottom-to-Top
        tem.unshift(...subTem);
      } else {
        // 默认顺序，按解析顺序加入尾部，实现 Top-to-Bottom
        tem.push(...subTem);
      }
    }

    return {
      data: tem,
      lonCount,
      latCount,
    };
  }

  /**
   *
   * 计算纹理数据
   * @param {IDataType} data
   * @param {IGridOptions} options
   * @param {ILegend[]} legend
   * @returns
   * @memberof BaseLayer
   */
  calImageBuffer(data: ISourceData, options: IGridOptions, legend: ILegend[]) {
    if (!data.length) console.error("你没传格点数据？");
    const { lonCount: width, latCount: height } = options;
    const len = width * height * 4;
    let imageBufferArr = [];
    for (let item of data) {
      let imageBuffer = new Uint8ClampedArray(len);
      for (let i = 0; i < len; i += 4) {
        const rgba = this.calculateLegend(
          Number(item[i / 4]),
          legend
        ) as number[];
        imageBuffer[i + 0] = rgba[0];
        imageBuffer[i + 1] = rgba[1];
        imageBuffer[i + 2] = rgba[2];
        imageBuffer[i + 3] = rgba[3] * 255;
      }
      imageBufferArr.push(imageBuffer);
    }
    return {
      width,
      height,
      imageBufferArr,
    };
  }

  /**
   *
   * 计算顶点索引
   * @memberof BaseLayer
   */
  calculatIndex(lonCount: number, latCount: number) {
    let result = new Uint32Array(lonCount * latCount * 6);
    for (let y = 0; y < latCount; y++) {
      for (let x = 0; x < lonCount; x++) {
        result[6 * x + 0 + y * lonCount * 6] = x + y * lonCount + y;
        result[6 * x + 1 + y * lonCount * 6] = x + (y + 1) * lonCount + 1 + y;
        result[6 * x + 2 + y * lonCount * 6] = x + (y + 1) * lonCount + 2 + y;
        result[6 * x + 3 + y * lonCount * 6] = x + y * lonCount + y;
        result[6 * x + 4 + y * lonCount * 6] = x + (y + 1) * lonCount + 2 + y;
        result[6 * x + 5 + y * lonCount * 6] = x + y * lonCount + y + 1;
      }
    }
    return result;
  }

  /**
   *
   * 根据初始经纬度计算顶点数据，并转成世界坐标
   * @param {IGridOptions} options
   * @returns
   * @memberof BaseLayer
   */
  calculatVertex(
    options: IGridOptions,
    data: ISourceData,
    invalidVal?: number[]
  ) {
    const {
      startLon,
      startLat,
      lonStep,
      latStep,
      lonCount,
      latCount,
      altitude,
      updownScale,
    } = options;
    let realLonCount = lonCount + 1;
    let realLatCount = latCount + 1;
    let realStartLon = minus(startLon, div(lonStep, 2));
    let realStartLat = minus(startLat, div(latStep, 2));
    let result: Float32Array[] = [];
    let lastRealAltitude = 0;
    let realAltitude = 0;
    for (let i = 0, iLen = data.length; i < iLen; i++) {
      let temResult = new Float32Array(realLonCount * realLatCount * 3);
      const maxMin = calArrMaxMin(data[i], invalidVal);
      for (let y = 0, yLen = realLatCount; y < yLen; y++) {
        for (let x = 0, xLen = realLonCount; x < xLen; x++) {
          let tem: mapboxgl.MercatorCoordinate;
          let xx = x;
          let yy = y;
          if (x >= lonCount) {
            xx--;
          }
          if (y >= latCount - 1) {
            yy--;
          }
          if (x >= lonCount || y >= latCount) {
            tem = mapboxgl.MercatorCoordinate.fromLngLat(
              [realStartLon + x * lonStep, realStartLat + y * latStep],
              lastRealAltitude
            );
          } else {
            let val = data[i][yy * lonCount + xx];
            let ratio = div(val, maxMin[0]);
            realAltitude = (altitude ?? 0) + ratio * (updownScale ?? 1);
            tem = mapboxgl.MercatorCoordinate.fromLngLat(
              [realStartLon + x * lonStep, realStartLat + y * latStep],
              realAltitude
            );
            lastRealAltitude = realAltitude;
          }
          temResult[3 * x + y * realLonCount * 3] = tem.x;
          temResult[3 * x + 1 + y * realLonCount * 3] = tem.y;
          temResult[3 * x + 2 + y * realLonCount * 3] = tem.z || 0;
        }
      }
      result.push(temResult);
    }
    return result;
  }

  initShaders(
    gl: WebGLRenderingContext,
    VSHADER_SOURCE: string,
    FSHADER_SOURCE: string
  ) {
    //创建着色器对象 可通过 gl.deleteShader(shader) 删除着色器
    const vertexShader = gl.createShader(gl.VERTEX_SHADER);
    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);

    //指定着色器对象的代码
    if (!vertexShader || !fragmentShader) return null;
    gl.shaderSource(vertexShader, VSHADER_SOURCE);
    gl.shaderSource(fragmentShader, FSHADER_SOURCE);
    //编译着色器 可通过 gl.getShaderParameter(shader, gl.COMPILE_STATUS) 检查着色器的编译状态
    //通过 gl.getShaderInfoLog(shader) 获取错误信息日志
    gl.compileShader(vertexShader);
    gl.compileShader(fragmentShader);

    //创建程序对象 可通过 gl.deleteProgram(program) 删除程序对象
    const program = gl.createProgram();

    if (!program) return null;
    //为程序对象分配着色器对象 可通过gl.detachShader(program, shader) 解除分配
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);

    // 着色器连接操作
    gl.linkProgram(program);
    return program;
  }

  checkGLError(gl: WebGLRenderingContext) {
    let error = gl.getError();
    if (error != gl.NO_ERROR) {
      console.error(`WebGL error: ${error}`);
      return true;
    }
    return false;
  }

  bindFramebuffer(
    gl: WebGL2RenderingContext,
    framebuffer: WebGLFramebuffer | null,
    texture?: WebGLTexture | null
  ) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    if (texture) {
      gl.framebufferTextureLayer(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        texture,
        0,
        0
      );
    }
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      console.error("Framebuffer is not complete");
    }
  }

  readFromFramebuffer(
    gl: WebGL2RenderingContext,
    frameBuffer: WebGLFramebuffer,
    width: number,
    height: number
  ) {
    const pixels: Float32Array | null = new Float32Array(width * height * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frameBuffer);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.FLOAT, pixels);
    console.log(pixels);
    return pixels;
  }

  readFromFramebufferByte(
    gl: WebGL2RenderingContext,
    frameBuffer: WebGLFramebuffer,
    width: number,
    height: number
  ) {
    const pixels = new Uint8Array(gl.canvas.width * gl.canvas.height * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frameBuffer);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    console.log(pixels);
    return pixels;
  }

  drawArray(
    gl: WebGL2RenderingContext,
    program: WebGLProgram,
    matrix: number[],
    drawType: number,
    vertices: Float32Array,
    color01Data: Float32Array,
    indexData: Uint32Array
  ): (WebGLBuffer | null)[] {
    //使用指定的着色器对象
    gl.useProgram(program);
    //将地图的相机矩阵传递给着色器
    gl.uniformMatrix4fv(
      gl.getUniformLocation(program, "u_matrix"),
      false,
      matrix
    );

    //创建缓冲区对象 gl.deleteBuffer(verticesBuffer)
    let a_Position = gl.getAttribLocation(program, "a_Position");
    let verticesBuffer = gl.createBuffer();
    //将缓冲区对象绑定到目标
    gl.bindBuffer(gl.ARRAY_BUFFER, verticesBuffer);
    //向缓冲区对象写入数据
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    //将缓冲区对象分配给a_Position变量
    gl.vertexAttribPointer(a_Position, 3, gl.FLOAT, false, 0, 0);

    //连接a_Position变量与分配给它的缓冲区对象
    gl.enableVertexAttribArray(a_Position);

    let colorBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, color01Data, gl.STATIC_DRAW);
    let a_Color = gl.getAttribLocation(program, "a_Color");
    gl.vertexAttribPointer(a_Color, 4, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(a_Color);

    let indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indexData, gl.STATIC_DRAW);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawElements(drawType, indexData.length, gl.UNSIGNED_INT, 0);

    return [verticesBuffer, colorBuffer, indexBuffer];
  }

  lineShaderSource() {
    return {
      vertexSource: `#version 300 es
        uniform mat4 u_matrix;
        in vec3 a_Position;
        void main() {
          gl_PointSize = 10.0;
          gl_Position = u_matrix * vec4(a_Position, 1.0);
        }`,
      fragmentSource: `#version 300 es
        precision highp float;
        uniform vec4 u_color;
        out vec4 outColor;
        void main() {
          outColor = u_color;
        }`,
    };
  }

  planeShaderSource() {
    return {
      vertexSource: `#version 300 es
        uniform mat4 u_matrix;
        in vec3 a_Position;
        void main() {
          gl_PointSize = 10.0;
          gl_Position = u_matrix * vec4(a_Position, 1.0);
        }`,
      fragmentSource: `#version 300 es
        precision highp float;
        uniform vec4 u_color;
        out vec4 outColor;
        void main() {
          outColor = vec4(1.0, 1.0, 0.0, 1.0);
        }`,
    };
  }

  createVao1(
    gl: WebGL2RenderingContext,
    pos: Float32Array,
    a_Position: number,
    numComponents = 3,
    index?: Uint16Array
  ) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    let verticesBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, verticesBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
    gl.vertexAttribPointer(
      a_Position,
      numComponents,
      gl.FLOAT,
      false,
      pos.BYTES_PER_ELEMENT * numComponents,
      0
    );
    gl.enableVertexAttribArray(a_Position);

    if (index) {
      let indexBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    }

    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);

    return vao;
  }

  /**
   * 创建并初始化WebGL程序
   *
   * 此函数负责编译顶点着色器和片段着色器，将它们附加到一个WebGL程序对象上，
   * 链接程序，并获取程序中的活动属性和统一变量的位置信息
   *
   * @param gl WebGL2RenderingContext对象，提供了与GPU进行交互的API
   * @param vertexSource 顶点着色器的源代码字符串
   * @param fragmentSource 片段着色器的源代码字符串
   * @returns 返回一个包含WebGL程序及其属性和统一变量位置的对象
   */
  createProgram(
    gl: WebGL2RenderingContext,
    vertexSource: string,
    fragmentSource: string
  ) {
    let program = gl.createProgram()!;

    let vertexShader = this.createShader(gl, gl.VERTEX_SHADER, vertexSource);
    let fragmentShader = this.createShader(
      gl,
      gl.FRAGMENT_SHADER,
      fragmentSource
    );

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);

    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program)!);
    }
    let programOptions: { [key: string]: any } = {
      program,
    };

    let attributes = gl.getProgramParameter(program, gl.ACTIVE_ATTRIBUTES);
    for (let i = 0; i < attributes; i++) {
      let attribute = gl.getActiveAttrib(program, i)!;
      programOptions[attribute.name] = gl.getAttribLocation(
        program,
        attribute.name
      );
    }
    let uniforms = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < uniforms; i++) {
      let uniform = gl.getActiveUniform(program, i)!;
      programOptions[uniform.name] = gl.getUniformLocation(
        program,
        uniform.name
      );
    }

    return programOptions;
  }

  /**
   * 创建并编译着色器
   *
   * @param gl WebGL2渲染上下文，用于创建和操作着色器
   * @param type 着色器类型，可以是gl.VERTEX_SHADER或gl.FRAGMENT_SHADER
   * @param source 着色器的源代码字符串
   * @returns 返回编译成功的着色器对象
   *
   * 此函数首先根据给定的类型创建一个着色器对象，然后将源代码附加到着色器上，
   * 最后尝试编译着色器如果编译失败，会抛出错误信息，包含编译失败的原因
   */
  createShader(gl: WebGL2RenderingContext, type: number, source: string) {
    let shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);

    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader)!);
    }

    return shader;
  }

  getLayer() {
    return this.map.getLayer(this.id);
  }

  createId(type: string) {
    return (
      type +
      "_" +
      this.RandomNum(10000000, 99999999) +
      "_" +
      this.RandomNum(10000000, 99999999)
    );
  }

  removeLayer(id = this.id) {
    this.getLayer() && this.map.removeLayer(id);
  }

  bindMap(mapId?: string) {
    this.mapId = mapId || Dependent.get("mapId");
    return this.map;
  }

  get map(): mapboxgl.Map {
    return Dependent.get(this.mapId);
  }

  get customLayerId(): string {
    return Dependent.get("customLayerId");
  }

  get buildingId(): string {
    return Dependent.get("building-id");
  }
  // get threebox(): any {
  //   return Dependent.get("threebox");
  // }
  get tb(): any {
    return Dependent.get(this.mapId + "_tb");
  }

  get threeLayerId() {
    return Dependent.get(this.mapId + "_threeLayerId");
  }

  get webglInfo(): IWebglInfo {
    return Dependent.get(this.mapId + "_webglInfo");
  }

  get mapOptions() {
    return Dependent.get(this.mapId + "Options");
  }

  get deckOverlayer() {
    return Dependent.get(this.mapId + "_deckOverlayer");
  }
}

export default BaseLayer;
