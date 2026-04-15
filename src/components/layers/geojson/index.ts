
/*
 * @Autor: lq
 * @Date: 2022-03-30 10:28:43
 * @LastEditTime: 2022-03-30 18:27:29
 * @Description:
 */

import BaseLayer from "../../baseLayer";

type renderType = "line" | "fill" | "all";

class AddGeoJSON extends BaseLayer {
  constructor(
    public type: renderType,
    public data: any,
    public color: string = "#22a1d6",
    public fillColor = "#f00",
    public pane?: string
  ) {
    super("addGeoJSON");
    this.init();
  }

  init() {
    this.addLayer();
  }

  addLayer() {
    this.map.addSource(this.id, {
      type: "geojson",
      data: this.data,
    });
    if (this.type === "fill" || this.type === "all") {
      this.map.addLayer(
        {
          id: this.id + "fill",
          type: "fill",
          source: this.id,
          paint: {
            "fill-color": this.fillColor,
          },
        },
        this.pane
      );
    }
    if (this.type === "line" || this.type === "all") {
      this.map.addLayer(
        {
          id: this.id + "line",
          type: "line",
          source: this.id,
          paint: {
            "line-color": this.color,
          },
        },
        this.pane
      );
    }
  }

  remoeLayer() {
    this.map.getLayer(this.id + "line") && this.map.removeLayer(this.id + "line");
    this.map.getLayer(this.id + "fill") && this.map.removeLayer(this.id + "fill");
  }
}

export default AddGeoJSON;
