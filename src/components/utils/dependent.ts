/*
 * @Autor: lq
 * @Date: 2020-07-14 18:34:42
 * @LastEditTime: 2021-04-13 16:37:31
 * @Description: 
 */
class Dependent {
  private list: { [name: string]: any } = {};

  set(name: string, dep: any, isReSet: boolean = false) {
    if (!isReSet && this.list[name]) return;
    this.list[name] = dep;
  }

  update(name: string, dep: any) {
    this.list[name] = dep;
  }

  get(name: string) {
    if (this.list[name]) return this.list[name];
  }

  del(name: string) {
    if (this.list[name]) delete this.list[name]
  }
}
export default new Dependent();
