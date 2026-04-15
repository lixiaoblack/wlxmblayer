//@ts-nocheck
/*
 * Copyright 2012 Yaqiang Wang,
 * yaqiang.wang@gmail.com
 */

import {Extent} from './Extent'
import {PointD} from './PointD'
import {IJPoint} from './IJPoint'

/**
 * BorderLine class
 * 
 * @author Yaqiang Wang
 */
export  class BorderLine {
    /// <summary>
        /// Area
        /// </summary>
        public area:number;
        /// <summary>
        /// Extent
        /// </summary>
        public extent = new Extent();
        /// <summary>
        /// Is outline
        /// </summary>
        public isOutLine:boolean;
        /// <summary>
        /// Is clockwise
        /// </summary>
        public isClockwise:boolean;
        /// <summary>
        /// Point list
        /// </summary>
        public pointList:PointD[] = [];
        /// <summary>
        /// IJPoint list
        /// </summary>
        public ijPointList:IJPoint[] =[];
}
