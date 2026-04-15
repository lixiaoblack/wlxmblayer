//@ts-nocheck
/*
 * Copyright 2012 Yaqiang Wang,
 * yaqiang.wang@gmail.com
 */


export class PointD {

    public X: number;
    public Y:number;

    constructor(X?: number, Y?: number) {
        this.X = X || 0;
        this.Y = Y || 0;
    }

    public clone(): PointD {
        return new PointD(this.X, this.Y);
    }
}
