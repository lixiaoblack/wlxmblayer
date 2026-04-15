/** createTime: 2021年3月19日
 * endTime: 2020年3月19日
 * author: lq
 */

import { IBtnData, ICallBack } from '../interface'
import BaseUI from '../baseUI'

class yRadio extends BaseUI {
  constructor(
    public data: IBtnData[],
    public options: {
      wrapDiv: HTMLElement
      className?: string
      callBack?: ICallBack
    }
  ) {
    super('radio')
    this.init()
  }

  private activeBtn: HTMLElement | undefined

  init() {
    this.renderDom()
    this.addEvent()
  }

  renderDom() {
    const { wrapDiv, className } = this.options
    this.wrap = this.createElement('div', className || `.y-radio`)
    for (let item of this.data) {
      let dom = this.createElement('div')
      dom.setAttribute('data-name', item.value)
      dom.innerHTML = `${
        item.aliIconUrl
          ? `<span class="iconfont ${item.aliIconUrl}"></span>`
          : ''
      } ${
        item.iconUrl
          ? `<img src="${item.iconUrl}" data-value=${item.value} />`
          : ''
      }<span data-value=${item.value}>${item.label}</span>`
      this.wrap.append(dom)
    }
    wrapDiv.append(this.wrap)
  }

  addEvent() {
    if (!this.wrap) return
    const btns = this.wrap.querySelectorAll<HTMLElement>(
      `${this.options.className}>div`
    )
    for (let btn of Array.from(btns)) {
      btn.addEventListener('click', (event: MouseEvent) => {
        if (this.activeBtn) this.activeBtn.className = ''
        if (this.activeBtn === btn) {
          this.options.callBack?.click?.(event, false)
          return (this.activeBtn = undefined)
        }
        if (btn.className === 'active') {
          btn.className = ''
        } else {
          btn.className = 'active'
        }
        this.activeBtn = btn
        this.options.callBack?.click?.(
          event,
          btn.className === '' ? false : true,
          btn.getAttribute('data-name')
        )
      })
    }
  }
}

export default yRadio
