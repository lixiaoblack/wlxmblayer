import baseUI from "../baseUI";
import { IPopupPlacement } from "../interface";

class YPopup extends baseUI {
  constructor(
    public content: string,
    public options?: {
      className?: string;
      position?: { x: number; y: number };
      placement?: IPopupPlacement;
    }
  ) {
    super("popup");
    this.init();
  }

  init() {
    this.renderDom();
  }

  renderDom() {
    this.wrap = this.createElement("div", this.options?.className || ".y-popup");
    this.wrap.innerHTML = this.content;
    document.body.append(this.wrap);
    this.wrap.style.position = "fixed";
    this.wrap.style.zIndex = "99999";
    this.wrap.style.display = "none";
    if (!this.options || !this.options.position) return;
    const { x, y } = this.options.position;
    this.wrap.style.top = y + "px";
    this.wrap.style.left = x + "px";
    this.setPostion(x, y);
  }

  setPostion(x: number, y: number) {
    if (!this.wrap) return;
    this.wrap.style.left = x + "px";
    this.wrap.style.top = y + "px";
    this.showDom();
  }
}

export default YPopup;
