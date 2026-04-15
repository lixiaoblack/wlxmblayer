//@ts-nocheck
/*
 * Copyright 2012 Yaqiang Wang,
 * yaqiang.wang@gmail.com
 */
import {PointD} from './PointD'

/**
 * PolyLine class
 * 
 * @author Yaqiang Wang
 */
export class PolyLine {
    /// <summary>
    /// Value
    /// </summary>
    public Value: number;
    /// <summary>
    /// Type
    /// </summary>
    public Type: string;
    /// <summary>
    /// Border index
    /// </summary>
    public BorderIdx: number;
    /// <summary>
    /// Point list
    /// </summary>
    public PointList: PointD[] = [];

}
