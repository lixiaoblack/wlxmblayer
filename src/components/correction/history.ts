/*
 * @Author: correction
 * @Date: 2026-01-05
 * @Description: 历史记录管理器
 */

import { IHistoryRecord } from "./config";

class HistoryManager {
  private history: IHistoryRecord[] = [];
  private currentIndex: number = -1;

  record(record: IHistoryRecord): void {
    if (this.currentIndex < this.history.length - 1) {
      this.history = this.history.slice(0, this.currentIndex + 1);
    }

    this.history.push(record);
    this.currentIndex = this.history.length - 1;
  }

  undo(): IHistoryRecord | null {
    if (!this.canUndo()) return null;
    this.currentIndex--;
    return this.history[this.currentIndex];
  }

  redo(): IHistoryRecord | null {
    if (!this.canRedo()) return null;
    this.currentIndex++;
    return this.history[this.currentIndex];
  }

  canUndo(): boolean {
    return this.currentIndex > 0;
  }

  canRedo(): boolean {
    return this.currentIndex < this.history.length - 1;
  }

  getCurrentRecord(): IHistoryRecord | null {
    if (this.currentIndex < 0) return null;
    return this.history[this.currentIndex];
  }

  getAllRecords(): IHistoryRecord[] {
    return this.history.slice(0, this.currentIndex + 1);
  }

  clear(): void {
    this.history = [];
    this.currentIndex = -1;
  }
}

export default HistoryManager;
