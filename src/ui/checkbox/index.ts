import { IBtnData } from "../interface";
import BaseUI from "../baseUI";

class yCheckbox extends BaseUI {
  constructor(public data: IBtnData[], public wrapDiv: HTMLElement) {
    super("checkbox");
    this.init();
  }

  private activeBtn: Element | undefined;

  init() {
    const wrapDom = this.renderDom();
    this.addEvent(wrapDom);
    return wrapDom;
  }

  renderDom() {
    let wrap = this.createElement("div", "#y-checkbox");
    for (let item of this.data) {
      let dom = this.createElement("div");
      dom.innerText = item.label;
      dom.dataset.value = item.value;
      wrap.append(dom);
    }
    this.wrapDiv.append(wrap);
    return wrap;
  }

  addEvent(wrapDom: HTMLElement) {
    const btns = wrapDom.querySelectorAll("#y-checkbox>div");
    for (let btn of Array.from(btns)) {
      btn.addEventListener("click", () => {
        if (btn.className === "active") {
          btn.className = "";
        } else {
          btn.className = "active";
        }
        this.activeBtn = btn;
      });
    }
  }
}

export default yCheckbox;
