//@ts-nocheck
/*
 * Copyright 2012 Yaqiang Wang,
 * yaqiang.wang@gmail.com
 */
import {PointD} from './PointD'
/**
 *
 * @author Yaqiang Wang
 */
export class LegendPara {
    /// <summary>
        /// If is vertical
        /// </summary>

        public isVertical:boolean;
        /// <summary>
        /// Start point
        /// </summary>
        public startPoint:PointD;
        /// <summary>
        /// Length
        /// </summary>
        public length:number;
        /// <summary>
        /// Width
        /// </summary>
        public width:number;
        /// <summary>
        /// Contour values
        /// </summary>
        public contourValues:number[];
        /// <summary>
        /// If is triangle
        /// </summary>
        public isTriangle:boolean;
}
