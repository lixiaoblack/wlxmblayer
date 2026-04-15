//@ts-nocheck
/*
 * Copyright 2012 Yaqiang Wang,
 * yaqiang.wang@gmail.com
 */

/**
 * Extent class
 * 
 * @author Yaqiang Wang
 */
export class Extent {

    /// <summary>
    /// Constructor
    /// </summary>
    /// <param name="minX">minimum x</param>
    /// <param name="maxX">maximum x</param>
    /// <param name="minY">minimum y</param>
    /// <param name="maxY">maximum y</param>
    constructor(public xMin?: number, public xMax?: number, public yMin?: number, public yMax?: number) {
    }

    /// <summary>
    /// Judge if this extent include another extent
    /// </summary>
    /// <param name="bExtent">extent</param>
    /// <returns>is included</returns>
    public Include(bExtent: Extent): boolean {
        if (this.xMin <= bExtent.xMin && this.xMax >= bExtent.xMax && this.yMin <= bExtent.yMin && this.yMax >= bExtent.yMax)
            return true;
        else
            return false;
    }
}
