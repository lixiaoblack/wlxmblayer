class BaseUI {
  constructor(public type: string) {
    this.type = type;
    this.id = this.RandomNum(100000, 999999);
    this.addBaseEvent()
  }

  protected id: number | undefined;
  pixelPosition: {x: number; y: number} | undefined
  wrap: HTMLElement | undefined;

  get documentFragment() {
    return document.createDocumentFragment();
  }

  /**
   *
   * 添加基础事件
   * @returns
   * @memberof BaseUI
   */
  addBaseEvent() {
    if (!document) return;
    document.onclick = (event: MouseEvent) => {
      this.pixelPosition = {
        x: event.clientX,
        y: event.clientY
      }
    }
  }

  hideDom() {
    if (!this.wrap) return;
    this.wrap.style.display = "none"
  }

  showDom() {
    if (!this.wrap) return;
    this.wrap.style.display = "block"
  }

  /**
   *
   * 生成随机数
   * @param {number} Min
   * @param {number} Max
   * @returns
   * @memberof BaseUI
   */
  RandomNum(Min: number, Max: number) {
    var Range = Max - Min;
    var Rand = Math.random();
    var num = Min + Math.round(Rand * Range);
    return num;
  }

  /**
   *
   * 创建元素
   * @param {string} tagName 标签名
   * @param {string} [classOrIdName] 类名或者ID名
   * @param {(HTMLElement | null)} [wrapDiv] 创建的标签会插入到该元素下
   * @returns
   * @memberof BaseUI
   */
  createElement(tagName: string, classOrIdName?: string, wrapDiv?: HTMLElement | null) {
    let dom = document.createElement(tagName);
    if (classOrIdName) {
      const classOrId = classOrIdName.substr(0, 1);
      if (classOrId === "#") {
        dom.id = classOrIdName.substr(1);
      } else if (classOrId === ".") {
        dom.className = classOrIdName.substr(1);
      }
    }
    if (wrapDiv) {
      wrapDiv.append(dom);
    }
    return dom;
  }
}

export default BaseUI;
