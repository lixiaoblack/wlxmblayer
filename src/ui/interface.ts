export interface IBtnData {
  label: string
  value: string
  iconUrl?: string
  aliIconUrl?: string
}

export interface ICallBack {
  click?: (event: MouseEvent, isActive: boolean, value?: string | null) => void
}

export type IPopupPlacement = 'left' | 'right' | 'top' | 'bottom'
