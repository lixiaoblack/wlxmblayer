//@ts-nocheck
/*
 * Copyright 2012 Yaqiang Wang,
 * yaqiang.wang@gmail.com
 */

import {PointD} from './PointD'

/**
 * BorderPoint class
 * 
 * @author Yaqiang Wang
 */
export class BorderPoint {
        /// <summary>
        /// Identifer
        /// </summary>
        public Id:number;
        /// <summary>
        /// Border index
        /// </summary>
        public BorderIdx:number;
        /// <summary>
        /// Border inner index
        /// </summary>
        public BInnerIdx:number;
        /// <summary>
        /// Point
        /// </summary>
        public Point:PointD = new PointD();
        /// <summary>
        /// Value
        /// </summary>
        public Value:number;                
        
        /// <summary>
        /// Clone
        /// </summary>
        /// <returns>cloned borderpoint</returns>

        public clone():BorderPoint
        {
            let aBP = new BorderPoint();
            aBP.Id = this.Id;
            aBP.BorderIdx = this.BorderIdx;
            aBP.BInnerIdx = this.BInnerIdx;
            aBP.Point = this.Point;
            aBP.Value = this.Value;
            return aBP;
        }
}
