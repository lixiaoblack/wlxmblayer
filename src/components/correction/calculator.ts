/*
 * @Author: correction
 * @Date: 2026-01-05
 * @Description: 订正计算器
 */

import * as turf from "@turf/turf";
import { dataType } from "../interface";
import { IGridOptions } from "../config";
import {
  ICorrectionOperation,
  IExtractedData,
  ICorrectedData,
  IHistoryRecord,
} from "./config";

class CorrectionCalculator {
  static extract(
    geojson: GeoJSON.Feature,
    imageData: dataType[][],
    gridOptions: IGridOptions
  ): IExtractedData {
    const {
      startLon,
      startLat,
      lonStep,
      latStep,
      lonCount,
      latCount,
      endLon,
      endLat,
    } = gridOptions;

    console.log("🔍 开始提取数据:", {
      geojson类型: geojson.geometry.type,
      格点范围: { startLon, startLat, endLon, endLat },
      格点间隔: { lonStep, latStep },
      格点数量: { lonCount, latCount },
    });

    let polygon: any;

    if (geojson.geometry.type === "Polygon") {
      polygon = geojson;
    } else {
      polygon = turf.polygon([(geojson.geometry as any).coordinates[0]]);
    }

    const bbox = turf.bbox(polygon);
    const [minLon, minLat, maxLon, maxLat] = bbox;

    console.log("📍 GeoJSON边界:", { minLon, minLat, maxLon, maxLat });

    const indices: number[] = [];
    const values: number[] = [];
    const lonlats: [number, number][] = [];

    // 处理经纬度可能倒序的情况
    const actualStartLat = Math.min(startLat, endLat);
    const actualEndLat = Math.max(startLat, endLat);
    const actualStartLon = Math.min(startLon, endLon);
    const actualEndLon = Math.max(startLon, endLon);
    const actualLatStep = Math.abs(latStep);
    const actualLonStep = Math.abs(lonStep);

    // 判断纬度是否反向（从北到南）
    const isLatReversed = startLat > endLat;

    console.log("🔧 修正后的范围:", {
      actualStartLat,
      actualEndLat,
      actualStartLon,
      actualEndLon,
      actualLatStep,
      actualLonStep,
      isLatReversed,
    });

    // 计算理论上的格点边界
    const gridMaxLat = actualStartLat + (latCount - 1) * actualLatStep;
    const gridMaxLon = actualStartLon + (lonCount - 1) * actualLonStep;

    console.log("📐 格点实际覆盖范围:", {
      纬度: [actualStartLat, gridMaxLat],
      经度: [actualStartLon, gridMaxLon],
      格点数量: { latCount, lonCount },
    });

    // 检查 GeoJSON 是否在格点范围内
    if (
      minLat > gridMaxLat ||
      maxLat < actualStartLat ||
      minLon > gridMaxLon ||
      maxLon < actualStartLon
    ) {
      console.warn("⚠️ GeoJSON 区域完全在格点范围之外！");
      return { indices: [], values: [], lonlats: [] };
    }

    const startLatIndex = Math.max(
      0,
      Math.floor((minLat - actualStartLat) / actualLatStep)
    );
    const endLatIndex = Math.min(
      latCount - 1,
      Math.ceil((maxLat - actualStartLat) / actualLatStep)
    );
    const startLonIndex = Math.max(
      0,
      Math.floor((minLon - actualStartLon) / actualLonStep)
    );
    const endLonIndex = Math.min(
      lonCount - 1,
      Math.ceil((maxLon - actualStartLon) / actualLonStep)
    );

    console.log("🎯 索引范围:", {
      latIndex: [startLatIndex, endLatIndex],
      lonIndex: [startLonIndex, endLonIndex],
      总格点数:
        (endLatIndex - startLatIndex + 1) * (endLonIndex - startLonIndex + 1),
    });

    for (let latIndex = startLatIndex; latIndex <= endLatIndex; latIndex++) {
      for (let lonIndex = startLonIndex; lonIndex <= endLonIndex; lonIndex++) {
        const lon = actualStartLon + lonIndex * actualLonStep;
        const lat = actualStartLat + latIndex * actualLatStep;
        const point = turf.point([lon, lat]);

        if (turf.booleanPointInPolygon(point, polygon as any)) {
          // 计算在原始数组中的索引（考虑纬度反向）
          let actualLatIdx = latIndex;
          if (isLatReversed) {
            // 如果原始数据是从北到南，需要反转索引
            actualLatIdx = latCount - 1 - latIndex;
          }
          const index = actualLatIdx * lonCount + lonIndex;
          indices.push(index);
          values.push(imageData[0][index]);
          lonlats.push([lon, lat]);
        }
      }
    }

    console.log("✅ 提取完成:", {
      提取到的点数: indices.length,
      示例坐标: lonlats.slice(0, 3),
      示例索引: indices.slice(0, 3),
      示例值: values.slice(0, 3),
    });

    return { indices, values, lonlats };
  }

  static correct(
    extractedData: IExtractedData,
    operation: ICorrectionOperation,
    invalidVal?: number[]
  ): ICorrectedData {
    const { indices, values } = extractedData;
    const newValues: number[] = [];

    for (let i = 0; i < values.length; i++) {
      const value = values[i];
      let newValue = value;

      if (operation.type === "replace") {
        newValue = operation.value;
      } else {
        const isInvalid = invalidVal && invalidVal.includes(value);
        const shouldSkip = operation.skipInvalidValue !== false && isInvalid;

        if (!shouldSkip) {
          if (operation.type === "add") {
            newValue = value + operation.value;
          } else if (operation.type === "subtract") {
            newValue = value - operation.value;
          }
        }
      }

      newValues.push(newValue);
    }

    return { indices, newValues, operation };
  }

  static merge(
    correctedData: ICorrectedData,
    originalImageData: dataType[][]
  ): dataType[][] {
    const newData: dataType[][] = originalImageData.map((layer) => [...layer]);
    const { indices, newValues } = correctedData;

    for (let i = 0; i < indices.length; i++) {
      newData[0][indices[i]] = newValues[i];
    }

    return newData;
  }

  static applyChainedOperations(
    originalValue: number,
    operations: ICorrectionOperation[],
    invalidVal?: number[]
  ): number {
    let result = originalValue;

    for (const op of operations) {
      if (op.type === "replace") {
        result = op.value;
      } else {
        const isInvalid = invalidVal && invalidVal.includes(result);
        const shouldSkip = op.skipInvalidValue !== false && isInvalid;

        if (!shouldSkip) {
          if (op.type === "add") {
            result += op.value;
          } else if (op.type === "subtract") {
            result -= op.value;
          }
        }
      }
    }

    return result;
  }

  static handleOverlap(
    newIndices: number[],
    historyRecords: IHistoryRecord[]
  ): Map<number, ICorrectionOperation[]> {
    const operationMap = new Map<number, ICorrectionOperation[]>();

    for (const record of historyRecords) {
      for (const idx of record.affectedIndices) {
        if (newIndices.includes(idx)) {
          if (!operationMap.has(idx)) {
            operationMap.set(idx, []);
          }
          operationMap.get(idx)!.push(record.operation);
        }
      }
    }

    return operationMap;
  }
}

export default CorrectionCalculator;
