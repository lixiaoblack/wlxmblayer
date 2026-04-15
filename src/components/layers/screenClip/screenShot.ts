/*
 * @FilePath: screenShot.ts
 * @Author: wanglx
 * @Date: 2023-12-05 18:26:45
 * @LastEditors: liuq
 * @LastEditTime: 2025-11-26 20:36:16
 * @Description:
 */
//@ts-nocheck
import domtoimage from "dom-to-image";
import { IDomToImageOptions } from "./config";

function imageToCanvas(image: ImageData): HTMLCanvasElement {
  var canvas: HTMLCanvasElement = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  var ctx = canvas.getContext("2d");
  if (!ctx) {
    return canvas;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}
function canvasToDataURL(
  canvas: HTMLCanvasElement,
  format: string = "image/jpeg",
  quality: number = 1.0
): string {
  return canvas.toDataURL(format, quality);
}

function DomToImage(
  node: Element,
  options: IDomToImageOptions
): Promise<string> {
  const {
    startX,
    startY,
    endX,
    endY,
    imageFormat = "image/png",
  } = { ...options };
  const width = endX - startX;
  const height = endY - startY;
  return domtoimage
    .toPixelData(node)
    .then((pixels: Uint8ClampedArray | string) => {
      console.log(pixels);

      if (typeof pixels === "string") {
        return Promise.reject("获取像素失败");
      }
      let pixelAtXYOffset: number = 0;
      let pixelArray: number[] = [];
      for (var y = startY; y < endY; ++y) {
        for (var x = startX; x < endX; ++x) {
          pixelAtXYOffset = 4 * y * node.scrollWidth + 4 * x;
          pixelArray.push(pixels[pixelAtXYOffset]);
          pixelArray.push(pixels[pixelAtXYOffset + 1]);
          pixelArray.push(pixels[pixelAtXYOffset + 2]);
          pixelArray.push(pixels[pixelAtXYOffset + 3]);
        }
      }
      let imageData = new ImageData(
        new Uint8ClampedArray(pixelArray),
        width,
        height
      );
      let canvasData = imageToCanvas(imageData);
      return Promise.resolve(canvasToDataURL(canvasData, imageFormat));
    })
    .catch((e) => {
      return Promise.reject(e);
    });
}

export default DomToImage;
