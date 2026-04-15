//@ts-nocheck
/*
 * Copyright 2012 Yaqiang Wang,
 * yaqiang.wang@gmail.com
 */
import {PointD} from './PointD'

/**
 * EndPoint class
 * 
 * @author Yaqiang Wang
 */
export class EndPoint {
        /// <summary>
        /// Start point
        /// </summary>
        public sPoint:PointD = new PointD();
        /// <summary>
        /// Point
        /// </summary>
        public Point:PointD = new PointD();
        /// <summary>
        /// Index
        /// </summary>
        public Index:number;
        /// <summary>
        /// Border Index
        /// </summary>
        public BorderIdx:number;
}
