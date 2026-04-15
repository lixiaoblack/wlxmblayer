/*
 * @FilePath: custom.d.ts
 * @Author: wanglx
 * @Date: 2025-02-14 15:34:54
 * @LastEditors: wanglx
 * @LastEditTime: 2025-02-18 14:42:02
 * @Description:
 */

declare module "mapbox-gl-draw-circle" {
  import { MapLayerRegistry } from "mapbox-gl";

  const DrawCircle: any; // 如果你知道具体的类型，可以替换为更详细的类型声明

  export default DrawCircle;
}

declare module "threebox-plugin" {
  const Threebox: any;
  export { Threebox };
}

interface Window {
  tb: any;
}
