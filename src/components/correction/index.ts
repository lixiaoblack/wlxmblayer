/*
 * @Author: correction
 * @Date: 2026-01-05
 * @Description: 格点订正主类
 */

import { dataType } from "../interface";
import { IGridOptions } from "../config";
import DrawLayer from "../layers/draw";
import HistoryManager from "./history";
import CorrectionCalculator from "./calculator";
import {
  ICorrectionStartOptions,
  IHistoryRecord,
  ICorrectionOperation,
} from "./config";

class GridCorrection {
  private originalImageData: dataType[][];
  private currentImageData: dataType[][];
  private gridOptions: IGridOptions;
  private invalidVal?: number[];
  private drawLayer?: DrawLayer;
  private historyManager: HistoryManager;
  private options?: ICorrectionStartOptions;
  private mapId?: string;
  private currentGeojson?: GeoJSON.Feature; // 当前绘制的geojson

  constructor(
    imageData: dataType[][],
    gridOptions: IGridOptions,
    invalidVal?: number[],
    mapId?: string
  ) {
    this.originalImageData = this.deepClone(imageData);
    this.currentImageData = this.deepClone(imageData);
    this.gridOptions = gridOptions;
    this.invalidVal = invalidVal;
    this.mapId = mapId;
    this.historyManager = new HistoryManager();

    const initialRecord: IHistoryRecord = {
      imageData: this.deepClone(imageData),
      operation: { type: "replace", value: 0 },
      geojson: {} as any,
      affectedIndices: [],
      timestamp: Date.now(),
    };
    this.historyManager.record(initialRecord);
  }

  start(options: ICorrectionStartOptions): void {
    this.options = options;

    if (!this.drawLayer) {
      this.drawLayer = new DrawLayer(
        {
          drawOver: (feature: GeoJSON.Feature) => {
            this.onDrawComplete(feature);
          },
        },
        options.drawStyle
      ).addTo(this.mapId);
    }

    this.drawLayer.draw(options.drawMode, options.continuous || false);
  }

  private onDrawComplete(geojson: GeoJSON.Feature): void {
    this.currentGeojson = geojson;

    // 触发绘制完成回调
    if (this.options?.onDrawComplete) {
      this.options.onDrawComplete(geojson);
    }
  }

  // 新增：执行订正方法
  applyCorrection(operation: ICorrectionOperation): dataType[][] | null {
    if (!this.currentGeojson) {
      console.warn("没有绘制区域，无法执行订正");
      return null;
    }

    return this.applyCorrectionWithGeojson(this.currentGeojson, operation);
  }

  // 新增：支持外部传入 GeoJSON 进行订正
  applyCorrectionWithGeojson(
    geojson: GeoJSON.Feature,
    operation: ICorrectionOperation
  ): dataType[][] | null {
    console.log("订正开始 - operation:", operation);

    const extracted = CorrectionCalculator.extract(
      geojson,
      this.currentImageData,
      this.gridOptions
    );

    const corrected = CorrectionCalculator.correct(
      extracted,
      operation,
      this.invalidVal
    );

    this.currentImageData = CorrectionCalculator.merge(
      corrected,
      this.currentImageData
    );

    const record: IHistoryRecord = {
      imageData: this.deepClone(this.currentImageData),
      operation: operation,
      geojson: geojson,
      affectedIndices: corrected.indices,
      timestamp: Date.now(),
    };

    this.historyManager.record(record);
    this.notifyCorrectionComplete();
    this.notifyHistoryChange();

    return this.currentImageData;
  }

  // 新增：结束订正（清除绘制区域）
  endCorrection(): void {
    this.currentGeojson = undefined;

    // 清除绘制图层并恢复地图交互
    if (this.drawLayer) {
      this.drawLayer.clear();
      this.drawLayer.colseDraw("simple_select"); // 结束绘制，恢复地图拖拽
      this.drawLayer.removeLayer();
      this.drawLayer = undefined;
    }
  }

  undo(): dataType[][] | null {
    const record = this.historyManager.undo();
    if (!record) return null;

    this.currentImageData = this.deepClone(record.imageData);
    this.notifyCorrectionComplete();
    this.notifyHistoryChange();
    return this.currentImageData;
  }

  redo(): dataType[][] | null {
    const record = this.historyManager.redo();
    if (!record) return null;

    this.currentImageData = this.deepClone(record.imageData);
    this.notifyCorrectionComplete();
    this.notifyHistoryChange();
    return this.currentImageData;
  }

  getCurrentData(): dataType[][] {
    return this.deepClone(this.currentImageData);
  }

  clearHistory(): void {
    this.currentImageData = this.deepClone(this.originalImageData);
    this.historyManager.clear();

    const initialRecord: IHistoryRecord = {
      imageData: this.deepClone(this.originalImageData),
      operation: { type: "replace", value: 0 },
      geojson: {} as any,
      affectedIndices: [],
      timestamp: Date.now(),
    };
    this.historyManager.record(initialRecord);

    this.notifyCorrectionComplete();
    this.notifyHistoryChange();
  }

  destroy(): void {
    if (this.drawLayer) {
      this.drawLayer.removeLayer();
      this.drawLayer = undefined;
    }
    this.historyManager.clear();
  }

  // 新增：将订正后的数据转换为灰度图
  convertToGrayscaleImage(scale = 1): {
    imageData: ImageData;
    canvas: HTMLCanvasElement;
    dataURL: string;
  }[] {
    const { lonCount, latCount } = this.gridOptions;
    const results: {
      imageData: ImageData;
      canvas: HTMLCanvasElement;
      dataURL: string;
    }[] = [];

    for (let i = 0; i < this.currentImageData.length; i++) {
      const data = this.currentImageData[i];
      const imageBuffer = new Uint8ClampedArray(lonCount * latCount * 4);

      for (let j = 0; j < data.length; j++) {
        const val = data[j];
        const index = j * 4;

        // 反向编码：val = (R ? 1 : -1) * (G * 10 + B / 10) * scale
        // 解码时：R为0表示负数，R非0表示正数
        // 所以编码时：正数R用1（最小非0值），负数R用0
        const absVal = Math.abs(val / scale);
        const R = val >= 0 ? 1 : 0; // 正数=1（避免红色），负数=0
        const G = Math.floor(absVal / 10);
        const B = Math.round((absVal % 10) * 10);

        imageBuffer[index + 0] = R; // R通道：0或1
        imageBuffer[index + 1] = Math.min(255, G); // G通道
        imageBuffer[index + 2] = Math.min(255, B); // B通道
        imageBuffer[index + 3] = 255; // Alpha通道固定为255
      }

      const canvas = document.createElement("canvas");
      canvas.width = lonCount;
      canvas.height = latCount;
      const ctx = canvas.getContext("2d")!;
      const imgData = new ImageData(imageBuffer, lonCount, latCount);
      ctx.putImageData(imgData, 0, 0);
      const dataURL = canvas.toDataURL("image/png");

      results.push({
        imageData: imgData,
        canvas,
        dataURL,
      });
    }

    return results;
  }

  private notifyCorrectionComplete(): void {
    if (this.options?.onCorrectionComplete) {
      this.options.onCorrectionComplete(this.currentImageData);
    }
  }

  private notifyHistoryChange(): void {
    if (this.options?.onHistoryChange) {
      this.options.onHistoryChange(
        this.historyManager.canUndo(),
        this.historyManager.canRedo()
      );
    }
  }

  private deepClone(data: dataType[][]): dataType[][] {
    return data.map((layer) => [...layer]);
  }
}

export default GridCorrection;
