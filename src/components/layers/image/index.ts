/*
 * @Autor: lq
 * @Date: 2022-04-28 14:04:09
 * @LastEditTime: 2025-03-18 00:51:44
 * @Description:
 */
import BaseLayer from "../../baseLayer";
import { IBbox } from "./config";
import { initStats } from "../../utils/render";
import { plus } from "../../utils/math";
import mapboxgl from "mapbox-gl";
// import { arrayBufferToImageBitmap, makeXMLHttpRequest } from "../../utils";
/*
 * @Autor: lq
 * @Date: 2022-02-16 13:59:37
 * @LastEditTime: 2022-04-27 18:36:28
 * @Description: 格点色斑图
 *
 */
class ImageLayer extends BaseLayer {
  constructor(public urlArr: string[], public bbox: IBbox, public cb?: () => void) {
    super("image");
    this.init();
  }

  protected stats: any;
  private verticesTexCoords = this.calVerticesTexCoords();
  private textureDataArr: ImageBitmap[] | undefined;
  private interval: any;
  private mixStep = 0.0;
  private textureDataIndex = 0;

  init() {
    this.stats = initStats();
    return this;
  }

  async addTo(mapId?: string) {
    this.bindMap(mapId);
    this.timingBegin('生成图片数据')
    this.textureDataArr = await this.loadImageArr(this.urlArr);
    console.log(this.textureDataArr);
    
    this.timingStop()
    this.addLayer();
    return this;
  }

  // loadImage(url: string) {
  //   return new Promise((resolve: (img: ImageBitmap) => void) => {
  //     fetch(url).then((res) => {
  //       res.blob().then((blob) => {
  //         createImageBitmap(blob).then((imgBitmap) => {
  //           resolve(imgBitmap);
  //         });
  //       });
  //     });
  //   });
  // }

  // async loadImageArr(urlArr = this.urlArr) {
  //   let imageArr: ImageData[] = [];
  //   let canvas = document.createElement("canvas");
  //   let ctx = canvas.getContext("2d");

  //   for (let i = 0, len = urlArr.length; i < len; i++) {
  //     await this.loadImage(urlArr[i])
  //       .then((imgBitmap) => {
  //         const { width, height } = imgBitmap;
  //         canvas.width = width;
  //         canvas.height = height;
  //         ctx?.clearRect(0, 0, width, height);
  //         ctx?.drawImage(imgBitmap, 0, 0);
  //         let imageData = ctx?.getImageData(0, 0, width, height)!;
  //         for (let i = 0, len = imageData.data.length; i < len; i++) {
  //           imageData.data[i] *= 0.8
  //         }
  //         imageArr.push(imageData!);
  //       })
  //       .catch((url) => {
  //         console.warn(url + " 图片加载失败!");
  //       });
  //   }
  //   return imageArr;
  // }
  //通过索引值切换色斑图
  set imageIndex(index: number) {
    if (!this.textureDataArr) return;
    if (index > this.textureDataArr.length - 1) {
      console.error("指定的索引超出了现有的数据数量");
      return;
    }
    this.textureDataIndex = index;
    this.map.triggerRepaint();
  }

  //获取当前的纹理数据索引
  get imageIndex() {
    return this.textureDataIndex;
  }

  //更新图层
  async refreshLayer(url: string[]) {
    if (!this.textureDataArr) return;
    this.mixStep = 0;
    const imageArr = await this.loadImageArr(url);
    
    if (!imageArr.length) return;
    const length = this.textureDataArr.length - 1;
    this.textureDataArr.push(...imageArr);
    this.imageIndex = length;
  }

  /**
   *
   * 计算纹理坐标，左上，左下，右上，右下
   * @returns
   * @memberof ImageLayer
   */
  calVerticesTexCoords(options = this.bbox) {
    let { startLon, startLat, endLon, endLat, altitude = 0, altScale = 1 } = options;
    const startVertex = mapboxgl.MercatorCoordinate.fromLngLat([startLon, startLat], altitude * altScale);
    const endVertex = mapboxgl.MercatorCoordinate.fromLngLat([endLon, endLat], altitude * altScale);
    return new Float32Array([
      startVertex.x,
      endVertex.y,
      startVertex.z!,
      0.0,
      1.0,
      startVertex.x,
      startVertex.y,
      startVertex.z!,
      0.0,
      0.0,
      endVertex.x,
      endVertex.y,
      startVertex.z!,
      1.0,
      1.0,
      endVertex.x,
      startVertex.y,
      startVertex.z!,
      1.0,
      0.0,
    ]);
  }

  /**
   *
   * @param {number} [interval=200] 多长时间切换一帧
   * @param {number} [step=0.1] 插值的步长
   * @memberof ImageLayer
   */
  animation(interval: number = 50, step: number = 0.1) {
    this.interval = setInterval(() => {
      if (this.mixStep >= 1.0) {
        this.textureDataIndex++;
        this.mixStep = 0.0;
        if (this.textureDataIndex >= this.textureDataArr!.length - 1) this.textureDataIndex = 0;
      }
      this.mixStep = plus(this.mixStep, step);
      this.map.triggerRepaint();
    }, interval);
  }

  endAnimation(type: "pause" | "quit" = "pause") {
    clearInterval(this.interval);
    if (type === "quit") {
      this.textureDataIndex = 0;
      this.mixStep = 0.0;
      this.map.triggerRepaint();
    }
  }

  addLayer() {
    let WebGLProgram: WebGLProgram | null;
    let vertexTexCoordBuffer: WebGLBuffer | null;
    let texture: WebGLBuffer | null;
    let a_Position: number;
    let a_TexCoord: number;
    let u_Sampler: WebGLUniformLocation | null;
    let u_Sampler2: WebGLUniformLocation | null;
    let u_Step: WebGLUniformLocation | null = 0.0;
    let FSIZE: number;
    this.map.addLayer({
      id: this.id,
      type: "custom",
      renderingMode: "3d",
      onAdd: (_map: mapboxgl.Map, gl: WebGL2RenderingContext) => {
        const vertexSource = `#version 300 es
          uniform mat4 u_matrix;
          in vec4 a_Position;
          in vec2 a_TexCoord;
          out vec2 v_TexCoord;
          void main() {
            gl_Position = u_matrix * a_Position;
            v_TexCoord = a_TexCoord;
          }`;
        const fragmentSource = `#version 300 es
          precision mediump float;
          uniform sampler2D u_Sampler;
          uniform sampler2D u_Sampler2;
          uniform float u_Step;
          in vec2 v_TexCoord;
          vec4 outColor1;
          vec4 outColor2;
          out vec4 outColor;
          void main() {
            outColor1 = texture(u_Sampler, v_TexCoord);
            outColor2 = texture(u_Sampler2, v_TexCoord);
            outColor = mix(outColor1, outColor2, u_Step);
          }`;
        WebGLProgram = this.initShaders(gl, vertexSource, fragmentSource);
        if (!WebGLProgram) return;

        a_Position = gl.getAttribLocation(WebGLProgram, "a_Position");
        a_TexCoord = gl.getAttribLocation(WebGLProgram, "a_TexCoord");
        u_Sampler = gl.getUniformLocation(WebGLProgram, "u_Sampler");
        u_Sampler2 = gl.getUniformLocation(WebGLProgram, "u_Sampler2");
        u_Step = gl.getUniformLocation(WebGLProgram, "u_Step");
        FSIZE = this.verticesTexCoords.BYTES_PER_ELEMENT;
      },
      render: (gl: WebGL2RenderingContext, matrix: any) => {
        this.stats.update();
        if (!WebGLProgram) return;
        gl.useProgram(WebGLProgram);

        gl.uniformMatrix4fv(gl.getUniformLocation(WebGLProgram, "u_matrix"), false, matrix);
        gl.uniform1f(u_Step, this.mixStep);

        vertexTexCoordBuffer = gl.createBuffer();
        const vertexArray = gl.createVertexArray();
        gl.bindVertexArray(vertexArray);
        gl.bindBuffer(gl.ARRAY_BUFFER, vertexTexCoordBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, this.verticesTexCoords, gl.STATIC_DRAW);
        gl.vertexAttribPointer(a_Position, 3, gl.FLOAT, false, FSIZE * 5, 0);
        gl.enableVertexAttribArray(a_Position);
        gl.vertexAttribPointer(a_TexCoord, 2, gl.FLOAT, false, FSIZE * 5, FSIZE * 3);
        gl.enableVertexAttribArray(a_TexCoord);

        if (!this.textureDataArr || !this.textureDataArr.length) return;
        texture = gl.createTexture();
        gl.activeTexture(gl.TEXTURE1);
        // gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          this.textureDataArr[this.textureDataIndex].width,
          this.textureDataArr[this.textureDataIndex].height,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          this.textureDataArr[this.textureDataIndex]
        );
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.uniform1i(u_Sampler, 1);

        if (this.textureDataArr.length > 1 && this.textureDataIndex < this.textureDataArr.length - 1) {
          texture = gl.createTexture();
          gl.activeTexture(gl.TEXTURE5);
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            this.textureDataArr[this.textureDataIndex + 1]
          );
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.uniform1i(u_Sampler2, 5);
        }

        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

        gl.bindVertexArray(vertexArray);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        gl.disable(gl.BLEND),
        gl.disable(gl.DEPTH_TEST),
        gl.bindVertexArray(null);

        this.cb && this.cb();
      },
      onRemove: (_map: mapboxgl.Map, gl: WebGL2RenderingContext) => {
        gl.deleteProgram(WebGLProgram);
        // gl.deleteBuffer(texture);
        // gl.deleteBuffer(vertexTexCoordBuffer);
      },
    });

    // makeXMLHttpRequest<ArrayBuffer>({
    //   url: "public/images/radar/1.png",
    //   type: "arrayBuffer"
    // }, (data) => {
    //   console.log(data);
    //   arrayBufferToImageBitmap(data, (imgBitmap: any) => {
    //     console.log(imgBitmap, 'imgBitmap');

    //   })
    // })
  }
}

export default ImageLayer;
