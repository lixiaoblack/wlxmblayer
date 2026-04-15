/*
 * @FilePath: map-layer.ts
 * @Author: wanglx
 * @Date: 2024-07-22 18:10:27
 * @LastEditors: wanglx
 * @LastEditTime: 2024-07-22 18:10:30
 * @Description:
 */
import { Map } from "mapbox-gl";

export enum LayerGroups {
  TILE = "TILE",
  RASTER = "RASTER",
  FILL = "FILL",
  LINE = "LINE",
  SYMBOL = "SYMBOL",
}
export enum Layers {
  TILE_BASE_LAYER = "TILE_BASE_LAYER",
  TILE_LAST_LAYER = "TILE_LAST_LAYER",
  RASTER_BASE_LAYER = "RASTER_BASE_LAYER",
  RASTER_LAST_LAYER = "RASTER_LAST_LAYER",
  FILL_BASE_LAYER = "FILL_BASE_LAYER",
  FILL_LAST_LAYER = "FILL_LAST_LAYER",
  LINE_BASE_LAYER = "LINE_BASE_LAYER",
  LINE_LAST_LAYER = "LINE_LAST_LAYER",
  SYMBOL_BASE_LAYER = "SYMBOL_BASE_LAYER",
  SYMBOL_LAST_LAYER = "SYMBOL_LAST_LAYER",
}
export const LayerPriority: Record<
  LayerGroups,
  Record<string, number | undefined>
> = {
  SYMBOL: {
    "boats-border": 100,
    boats: 99,
    dynamo: 90,
    stations: 89,
    "point-list-item": 110,
    "light-point": 105,
    "nowcast-points": 110,
    "sea-points": 80,
    "typhoon-points-layer": 120,
    "other-device": 50,
    "dynamos-label": 200,
  },
  LINE: {
    "project-name": 100,
    project: 99,
    "sea-project": 99,
    "thunder-radius-circle": 50,
    "wind-radius-circle": 50,
    "sea-borders": -1,
    "warn-line-layer": -2,
    "typhoon-path-layer": 110,
    "submarine-cable": 105,
  },
  FILL: {
    "thunder-radius-circle-bg": 100,
    "wind-radius-circle-bg": 100,
    "typhoon-circle-layer": 110,
  },
  RASTER: {
    "radar-image": 100,
    "wind-red-image": 90,
    "wind-vis-image": 90,
  },
  TILE: {},
};
export interface LayerAddOptions {
  groupId?: LayerGroups;
  beforeId?: string;
  priority?: number;
}
export class MapLayer {
  static time: any;
  static INIT_SOURCE = "INIT_SOURCE";
  constructor(public map: Map) {}
  static addTiles(map: Map, opacity: number) {}
  static initLayer(map: Map, callback?: () => void) {
    const feature: GeoJSON.Feature = {
      type: "Feature",
      properties: {},
      geometry: {
        type: "Point",
        coordinates: [0, 0],
      },
    };
    const initSource: any = {
      type: "geojson",
      data: feature,
    };
    map.addSource(MapLayer.INIT_SOURCE, initSource);
    for (const i in LayerGroups) {
      map.addLayer(
        MapLayer.getLayer(i + "_BASE_LAYER", {
          groupId: i,
          priority: -Infinity,
        })
      );
      map.addLayer(
        MapLayer.getLayer(i + "_LAST_LAYER", {
          groupId: i,
          priority: Infinity,
        })
      );
    }
    callback?.();
  }
  static getLayer(id: string, metadata?: any) {
    const layer: mapboxgl.AnyLayer = {
      id,
      type: "fill",
      source: MapLayer.INIT_SOURCE,
      metadata: {
        layerId: id,
        ...metadata,
      },
    };
    return layer;
  }
  static addLayer(
    layer: mapboxgl.AnyLayer,
    map?: Map,
    options?: LayerAddOptions
  ) {
    if (!map) throw new Error("MapLayer.addLayer need map,  map is undeifined");
    const preLayers: string[] = [];
    const preGroups: string[] = [];
    for (const i in Layers) {
      preLayers.push(i);
    }
    for (const i in LayerGroups) {
      preGroups.push(i);
    }
    const layers = map.getStyle().layers ?? [];
    const { groupId, beforeId, priority: _priority } = options ?? {};
    if (beforeId) {
      const beforeLayer = layers.find((i) => i.id === beforeId);
      if (!beforeLayer) throw new Error(beforeId + " layer undefined");
      const beforeLayerGroup = (beforeLayer as any).metadata?.groupId;
      const beforeLayerPriority = (beforeLayer as any).metadata?.priority;
      //存在group
      if (preGroups.includes(beforeLayerGroup)) {
        const priorityExist =
          typeof beforeLayerPriority === "number" &&
          !isNaN(beforeLayerPriority);
        if (!priorityExist) throw new Error(beforeId + " priority undefined");
        map.addLayer(
          Object.assign(layer, {
            metadata: {
              ...(layer as any).metadata,
              groupId: beforeLayerGroup,
              priority: beforeLayerPriority,
            },
          }),
          beforeId
        );
      } else {
        map.addLayer(layer, beforeId);
      }
    } else {
      //存在groupID
      if (groupId) {
        const layersByGroup = layers.filter(
          (i: any) =>
            i.metadata?.groupId === groupId && preGroups.includes(groupId)
        );
        if (layersByGroup.length < 2) {
          throw new Error(groupId + " undefined");
        }
        const priority = _priority ?? 0;
        const compare = (anylayer: mapboxgl.AnyLayer, p: number) => {
          const anyLayerPriority = (anylayer as any).metadata?.priority;
          if (
            !(typeof anyLayerPriority === "number" && !isNaN(anyLayerPriority))
          ) {
            throw new Error(anylayer.id + " priority undefined");
          }
          return p >= anyLayerPriority;
        };
        let i = 0;
        while (
          compare(layersByGroup[i], priority) &&
          i < layersByGroup.length - 1
        ) {
          i++;
        }
        const beforeLayer = layersByGroup[i];
        map.addLayer(
          Object.assign(layer, {
            metadata: {
              ...(layer as any).metadata,
              groupId,
              priority,
            },
          }),
          beforeLayer.id
        );
      } else {
        //无groupid
        map.addLayer(layer);
      }
    }
  }
  static logLayers(map: Map) {
    console.log(map?.getStyle().layers);
  }
}
export const removeMapLayer = (
  ids: string[],
  sources: boolean | string[] = true,
  map?: Map
) => {
  try {
    ids.forEach((item) => {
      map?.getLayer(item) && map?.removeLayer(item);
    });
    if (typeof sources === "boolean" && sources) {
      ids.forEach((item) => {
        map?.getSource(item) && map?.removeSource(item);
      });
    } else if (sources instanceof Array) {
      sources.forEach((item) => {
        map?.getSource(item) && map?.removeSource(item);
      });
    }
  } catch (error) {
    console.log(error);
  }
};
