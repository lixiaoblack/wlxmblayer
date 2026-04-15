import { ECOption } from "@naivemap/mapbox-gl-echarts-layer";
// import { BaseLayer } from "../../main";
import EchartsLayer from "../../components/layers/echarts";
import mapboxgl from "mapbox-gl";
import BaseLayer from "../../components/baseLayer";
/*
 * @FilePath: draw.ts
 * @Author: wanglx
 * @Date: 2025-01-13 14:37:12
 * @LastEditors: wanglx
 * @LastEditTime: 2025-02-19 14:06:07
 * @Description:
 */
export class Draw extends BaseLayer {
  constructor() {
    super("draw");
    this.init();
  }

  airportPopup: mapboxgl.Popup | null = null;

  init() {}

  addFence(
    geojson: GeoJSON.FeatureCollection,
    options = {
      color: [255, 0, 0, 0.5],
    }
  ) {
    const id = this.createId("draw");
    const { color } = options;
    this.map.addSource(id, {
      type: "geojson",
      data: geojson,
    });

    this.map.addLayer({
      id: id + "_line",
      type: "line",
      source: id,
      layout: {
        "line-cap": "round",
        "line-join": "round",
      },
      paint: {
        "line-color": `rgba(${color.slice(0, 3).join(",")}, 1)`,
        "line-width": 2,
        "line-dasharray": [2, 2],
      },
    });

    this.map.addLayer({
      id: id,
      type: "fill",
      source: id,
      layout: {},
      paint: {
        "fill-color": `rgba(${color.join(",")})`,
      },
    });

    return id;
  }

  //添加禁飞区
  removeFence(id: string) {
    this.map.removeLayer(id);
    this.map.removeLayer(id + "_line");
    this.map.removeSource(id);
  }

  //添加机场
  addAirport(
    geojson: GeoJSON.FeatureCollection,
    options: {
      icon: ImageBitmap;
      color?: number[];
      showBuffer?: boolean;
      cb?: (lonlat: number[], popup: mapboxgl.Popup) => void;
    }
  ) {
    const {
      icon,
      color = [13, 102, 237, 0.35],
      cb,
      showBuffer = true,
    } = options;
    const id = this.createId("airport");

    const id_img = id + "_img";

    this.map.addImage(id_img, icon);

    this.map.addSource(id, {
      type: "geojson",
      data: geojson,
    });

    if (showBuffer) {
      this.map.addLayer({
        id: id + "_circle",
        type: "circle",
        source: id,
        paint: {
          "circle-color": `rgba(${color.join(",")})`,
          "circle-radius": ["get", "radius"],
        },
      });
    }

    this.map.addLayer({
      id: id + "_text",
      type: "symbol",
      source: id,
      layout: {
        "text-field": ["get", "name"],
        "text-size": 12,
        "text-offset": [0, -2.2],
        "text-allow-overlap": true,
      },
      paint: {
        "text-color": "#fff",
      },
    });

    this.map.addLayer({
      id: id,
      type: "symbol",
      source: id,
      layout: {
        "icon-image": id_img,
        "icon-size": 1,
      },
    });

    this.airportPopup = new mapboxgl.Popup({
      closeOnClick: true,
      className: "custom-popup-dark",
    });

    this.map.on("click", id, (e: any) => {
      var coordinates = e.features![0].geometry.coordinates.slice();

      while (Math.abs(e.lngLat.lng - coordinates[0]) > 180) {
        coordinates[0] += e.lngLat.lng > coordinates[0] ? 360 : -360;
      }

      cb && cb(coordinates, this.airportPopup!);

      this.airportPopup?.setLngLat(coordinates).addTo(this.map);
    });

    return id;
  }

  removeAirport(id: string) {
    this.map.removeLayer(id);
    this.map.getLayer(id + "_circle") && this.map.removeLayer(id + "_circle");
    this.map.getLayer(id + "_text") && this.map.removeLayer(id + "_text");
    this.map.removeSource(id);
    this.airportPopup?.remove();
  }

  calculateBearing(coordinates: string | any[]) {
    let start = coordinates[coordinates.length - 2];
    let end = coordinates[coordinates.length - 1];
    let lon1 = (start[0] * Math.PI) / 180;
    let lat1 = (start[1] * Math.PI) / 180;
    let lon2 = (end[0] * Math.PI) / 180;
    let lat2 = (end[1] * Math.PI) / 180;

    let y = Math.sin(lon2 - lon1) * Math.cos(lat2);
    let x =
      Math.cos(lat1) * Math.sin(lat2) -
      Math.sin(lat1) * Math.cos(lat2) * Math.cos(lon2 - lon1);
    let bearing = (Math.atan2(y, x) * 180) / Math.PI;

    return bearing;
  }

  //添加飞行线路
  addAirportLine(
    geojson: GeoJSON.FeatureCollection,
    options: {
      icon: ImageBitmap;
      color?: number[];
      cb?: (lonlat: number[], popup: mapboxgl.Popup) => void;
    }
  ) {
    const { icon, color } = options;
    const id = this.createId("airportLine");

    this.map.addSource(id, {
      type: "geojson",
      data: geojson,
    });

    this.map.addLayer({
      id,
      type: "line",
      source: id,
      layout: {
        "line-cap": "round",
        "line-join": "round",
      },
      paint: {
        "line-color": color ? `rgba(${color.join(",")})` : ["get", "color"],
        "line-width": 3,
      },
    });

    if (!icon) return id;

    const id_img = id + "_img";

    this.map.addImage(id_img, icon);

    let arrowSource: any = {
      type: "FeatureCollection",
      features: [],
    };
    geojson.features.forEach((item, index) => {
      const coords = (item.geometry as any).coordinates;
      let lastCoord = coords[coords.length - 1];

      let feature = {
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: lastCoord,
        },
        properties: {
          coordinates: this.calculateBearing([
            coords[coords.length - 2],
            lastCoord,
          ]),
        },
      };
      arrowSource.features.push(feature);
    });
    this.map.addSource(id + "_arrow", {
      type: "geojson",
      data: arrowSource,
    });

    this.map.addLayer({
      id: id + "_arrow",
      type: "symbol",
      source: id + "_arrow",
      layout: {
        "icon-image": id_img,
        "icon-size": 1,
        "symbol-placement": "point",
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
        "icon-rotate": ["get", "coordinates"],
      },
    });

    return id;
  }

  removeAirportLine(id: string) {
    this.map.removeLayer(id);
    this.map.removeSource(id);
    this.map.getLayer(id + "_arrow") && this.map.removeLayer(id + "_arrow");
    this.map.getLayer(id + "_arrow") && this.map.removeSource(id + "_arrow");
  }

  addAirportEffect(
    lonlats: {
      value: number[];
      name: string;
    }[],
    options = {
      color: [26, 137, 255, 0.35],
      icon: "image://data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACIAAAAlCAYAAAAnQjt6AAAG+UlEQVRYR6VYe4xcVR3+vnNnprO782J3Z1bXLt0dWIptUatFmyKNhDZiLdHUVtsYEx/RSNCqFKEaAyUETUiMCUZjKW1K0foIbUWkQngaoK1dEaWg1pbZrqWvmW13dneY3dmde37m3Jk7zuzOa8P5597c83t85/c+l5jDSnV2Bv0MfhzkDQJ8gJA4wLAAisCoFhki+JpQXuDE1J9C42cuNiuezRCORudfSXjvBLEJQAuEusgnVfgJigKYp2B/Hvb9l6WGXm2kpy6Q05jfEo557wX4zSKhDUAEIIFqIEr6ijSWiFgA9+ip/JbI6H9HagGqCWQ0Gu8nsY/AQgEmDYAyIYavujVmfze08wQ4DxsbwhcTA9XAVAWS7owvUwoHHTcUQNRc0qMsntbGUvWXwAdCKdEbAqlTT84kngVkrKP3aljqRcD4uT4IENB7Q1HunBznM1N1ARcU0wdIS154U3sq8VI5mAogyWg04EdgAGQHgLcLhMYDLlmld2TdvIB8v7WTZ/Q014+exbQTPmU85byuLPhNiFnaXto2PHTOBVMBZCwW/4UINtL40zlASWbhzZVrngEqORDuk3Z6HNKfZ1Pclbs0A3utWOqAYCCUSqyZBWQkumCpResIgBMAGvpcvtPSJZ/3d5XM+7bYat3ocVyUfKNwKR6xH1o+GxoefNw9s8M3Fos/SuBaEVxoJIg9ymf/LnQNfDRxVFr8Yy7Ju7NDjfiL+xEA6VAq8eESkFRnT/c85U0AeAWAKVZuMPw/ODxQvNpq0Ys8AfmkrwuLPeFZCm0RPjI5xDfsDI7lMxiW6SqgytwlyyzNlW3Dib86ikajfd8g8T0B/6mKIHSP1YKbvFH0e4ISVwHOt9rEA6vJ0xZCLC2TOGVn5GQ+g2P2qPXEVLKcXyBXQGNfaHjwDgfIeCy+XwsWEHKmFKFtytIPBT+CqyyTQe9sadH8YfYVHsgVksDNQqIdAn8olVjmABmLxU9CcByQYsq6XlQevTO4Er3vAIwW4U8m/sK9k6dnnYa0APnEk8nBIAWwxqPxSaH8plr/kA7lk12hVXiPmrtlBMLtE4f40ISJv6pLgHX2NBdxJNIb8fjUeYE8XNP+3cqvd4TWoku1z8FHwocnX+JPs/9qwPMZNc0bKJHeSManzkHkQcAYqAbyXtWmd4c+hyCDzYDh47nDalv2KCDFzDOyzbv7LEgRcpMNWV2IkWg8TWC3sH5v0QfDX0JMxZoBoh7I7seenCmO9ZYZJzbbuXy3C+SgM2ER/zYVyhQSt1KVv9uHLtsKn+kVTazHck/x3uzhanLcqYqQboDXhZKJJS6QL4P4NqB/WT2iFKVHtcjvw3c3AaGQoAPTL/OWsT9AFEEtFU+HQAvBtRp8LpxMbHOASHd363jePyhOnEhqpjIFir3WdznuCdw+Y0943j6pI+rd9DNQsTdkv8516R3uNyNDl+LFVBLVCmCrR08tbr341plS901H43cS2EAl26udWm9u+SC+0PL1QoTBZsI+ij2TT/Ng7i2G6c3f1rpCrfSukoByGqGM6LPW6pF7wOoJIIINAE+Ek4lbHQO5SgfR6++IqWPQckAUXpsBhvLj4Bpc5/0U3ph+gTsmnsKRvJnQy9s84TUObvuQ3Ohdgwh7uHzkq0U5FYMJBT0gv8Vsdkkwc97xQMU8Mt7Z+zFR6rdKeIdAV1RZ2eSP4+jUBb5Z+b1WzOivtL4X+yZOqnRF46MW8VDxPgHuCicHSzE5e1SM9d0vwPXUvK/ZwJwTHeVrAmTDqcGN5XyzgAjgHY/GnwGQ0MSvmlFiRrR605C7rzRWg3LztD26vOPSpbG6QMxmJtbXpYEjBHeL4NlmwDSiEchSkj+AlpWh4cHjM+lr3mvG2y9fJB7P8xp6G7QaoIDCyruM+eZkCCG19p096H4q9QC1Xh8cPvXnaqDr3vTGovGPgtivIFsA/KNWKtazhs7rOC213QZujSQT+2rR1gVimNId8VXKwl5qvVmg/lYpyG1i1cUL7StIa5dAvlueIXO2iMuQ6YrfqAW/Fsht2sKLJUFiqvSMglX8pvJcrIidWuP28HCiYdA3tIirdCzadz1Icxe+S2n7sXrusAXLYVnbCdwSrOOOhllTS0km1vd+LXwCwM/gyz1YlW7K92mQPyK5MXjhzecaZZO737RFXIaRSN8Cy2fAyMs6Z2+1LV/pMubz6C0a+KIFuTmQHJzZJupiahrIeOBdUbS2rteQFRAsIfE+CG3A/P8wzYKmpnkJvC6QvxM8jGz2UbeXNLJM00DGYvH/ALgSghOEvCrCIRDXgrgGgpwA52h+WQl6BFwKot9cX0PJxMJGIJxzNENkaFyLCLBCBAsV0K0pEYrzD8VUrQklTGvgLInjBA7NxSL/A5Ho1gdjAPRHAAAAAElFTkSuQmCC",
    }
  ) {
    const { icon } = options;
    const chartOption: ECOption = {
      series: [
        {
          type: "effectScatter",
          data: lonlats,
          symbol: icon,
          symbolSize: [34, 38],
          showEffectOn: "render",
          rippleEffect: {
            brushType: "stroke",
          },
          label: {
            formatter: "{b}",
            position: "bottom",
            show: true,
            fontWeight: 900,
            fontSize: 14,
            padding: [10, 0],
          },
        },
      ],
    };
    const layer = new EchartsLayer(chartOption);
    return layer;
  }

  removeById(id: string): void {
    this.map.removeLayer(id);
    this.map.removeSource(id);
  }
}
