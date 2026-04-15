//@ts-nocheck
/*
 * Copyright 2012 Yaqiang Wang,
 * yaqiang.wang@gmail.com
 */

import {Extent} from './Extent'
import {PolyLine} from './PolyLine'
import {PointD} from './PointD'
import {Contour} from '../Contour'

/**
 * Polygon class
 * 
 * @author Yaqiang Wang
 */
export class Polygon {
    // <editor-fold desc="Variables">
     /**
     * If is border contour polygon
     */
    public IsBorder:boolean;
    /**
     *  If there is only inner border
     */
    public IsInnerBorder = false;
    /**
     * Start value
     */
    public LowValue:number;
    /**
     * End value
     */
    public HighValue:number;
    /**
     * If clockwise
     */
    public IsClockWise:boolean;
    /// <summary>
    /// Start point index
    /// </summary>
    public StartPointIdx:number;
    /// <summary>
    /// If high center
    /// </summary>
    public IsHighCenter:boolean;
    /// <summary>
    /// Extent - bordering rectangle
    /// </summary>
    public Extent:Extent = new Extent();
    /// <summary>
    /// Area
    /// </summary>
    public Area:number;
    /// <summary>
    /// Outline
    /// </summary>
    public OutLine:PolyLine = new PolyLine();
    /// <summary>
    /// Hole lines
    /// </summary>
    public HoleLines:PolyLine[] = [];
    /// <summary>
    /// Hole index
    /// </summary>
    public HoleIndex:number;

    // </editor-fold>
    // <editor-fold desc="Methods">

    /**
     *  Clone the object
     * 
     * @return cloned Polygon object
     */
    public Clone():Polygon {
        let aPolygon = new Polygon();
        aPolygon.IsBorder = this.IsBorder;
        aPolygon.LowValue = this.LowValue;
        aPolygon.HighValue = this.HighValue;
        aPolygon.IsClockWise = this.IsClockWise;
        aPolygon.StartPointIdx = this.StartPointIdx;
        aPolygon.IsHighCenter = this.IsHighCenter;
        aPolygon.Extent = this.Extent;
        aPolygon.Area = this.Area;
        aPolygon.OutLine = this.OutLine;
        for (let hl of this.HoleLines) {
            aPolygon.HoleLines.push(hl);
        }
        aPolygon.HoleIndex = this.HoleIndex;
        return aPolygon;
    }

    /// <summary>
    /// Get if has holes
    /// </summary>
    public HasHoles(): boolean {
        return this.HoleLines.length > 0;
    }

    /// <summary>
    /// Add a hole by a polygon
    /// </summary>
    /// <param name="aPolygon">polygon</param>
    public AddHole(aPolygon: Polygon |PointD[]) {
        if (aPolygon instanceof Polygon) {
            this.HoleLines.push(aPolygon.OutLine);
        } else {
            let pList = aPolygon;
            if (Contour.isClockwise(pList)) {
                pList = pList.reverse();
            }
            let aLine = new PolyLine();
            aLine.PointList = pList;
            this.HoleLines.push(aLine);
        }
    }
}
