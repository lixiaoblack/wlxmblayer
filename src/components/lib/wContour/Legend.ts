/*
 * Copyright 2012 Yaqiang Wang,
 * yaqiang.wang@gmail.com
 */
import {LPolygon} from './Global/LPolygon'
import {LegendPara} from './Global/LegendPara'
import {PointD} from './Global/PointD'
/**
 * Legend class - including the functions of legend
 *
 * @author Yaqiang Wang
 * @version $Revision: 1.6 $
 */
export class Legend {
    
    /**
     * Create legend polygons
     * 
     * @param aLegendPara legend parameters
     * @return legend polygons
     */
    public static createLegend(aLegendPara: LegendPara):LPolygon[] {
        let polygonList: LPolygon[] = [];
        let pList:PointD[];
        let aLPolygon:LPolygon;
        let aPoint:PointD;
        let i:number, pNum:number;
        let aLength:number;
        let ifRectangle:boolean;

        pNum = aLegendPara.contourValues.length + 1;
        aLength = aLegendPara.length / pNum;
        if (aLegendPara.isVertical) {
            for (i = 0; i < pNum; i++) {
                pList = [];
                ifRectangle = true;
                aLPolygon = new LPolygon();
                if (i === 0) {
                    aLPolygon.value = aLegendPara.contourValues[0];
                    aLPolygon.isFirst = true;
                    if (aLegendPara.isTriangle) {
                        aPoint = new PointD();
                        aPoint.X = aLegendPara.startPoint.X + aLegendPara.width / 2;
                        aPoint.Y = aLegendPara.startPoint.Y;
                        pList.push(aPoint);
                        aPoint = new PointD();
                        aPoint.X = aLegendPara.startPoint.X + aLegendPara.width;
                        aPoint.Y = aLegendPara.startPoint.Y + aLength;
                        pList.push(aPoint);
                        aPoint = new PointD();
                        aPoint.X = aLegendPara.startPoint.X;
                        aPoint.Y = aLegendPara.startPoint.Y + aLength;
                        pList.push(aPoint);
                        ifRectangle = false;
                    }
                } else {
                    aLPolygon.value = aLegendPara.contourValues[i - 1];
                    aLPolygon.isFirst = false;
                    if (i === pNum - 1) {
                        if (aLegendPara.isTriangle) {
                            aPoint = new PointD();
                            aPoint.X = aLegendPara.startPoint.X;
                            aPoint.Y = aLegendPara.startPoint.Y + i * aLength;
                            pList.push(aPoint);
                            aPoint = new PointD();
                            aPoint.X = aLegendPara.startPoint.X + aLegendPara.width;
                            aPoint.Y = aLegendPara.startPoint.Y + i * aLength;
                            pList.push(aPoint);
                            aPoint = new PointD();
                            aPoint.X = aLegendPara.startPoint.X + aLegendPara.width / 2;
                            aPoint.Y = aLegendPara.startPoint.Y + (i + 1) * aLength;
                            pList.push(aPoint);
                            ifRectangle = false;
                        }
                    }
                }

                if (ifRectangle) {
                    aPoint = new PointD();
                    aPoint.X = aLegendPara.startPoint.X;
                    aPoint.Y = aLegendPara.startPoint.Y + i * aLength;
                    pList.push(aPoint);
                    aPoint = new PointD();
                    aPoint.X = aLegendPara.startPoint.X + aLegendPara.width;
                    aPoint.Y = aLegendPara.startPoint.Y + i * aLength;
                    pList.push(aPoint);
                    aPoint = new PointD();
                    aPoint.X = aLegendPara.startPoint.X + aLegendPara.width;
                    aPoint.Y = aLegendPara.startPoint.Y + (i + 1) * aLength;
                    pList.push(aPoint);
                    aPoint = new PointD();
                    aPoint.X = aLegendPara.startPoint.X;
                    aPoint.Y = aLegendPara.startPoint.Y + (i + 1) * aLength;
                    pList.push(aPoint);
                }

                pList.push(pList[0]);
                aLPolygon.pointList = pList;

                polygonList.push(aLPolygon);
            }
        } else {
            for (i = 0; i < pNum; i++) {
                pList = [];
                ifRectangle = true;
                aLPolygon = new LPolygon();
                if (i === 0) {
                    aLPolygon.value = aLegendPara.contourValues[0];
                    aLPolygon.isFirst = true;
                    if (aLegendPara.isTriangle) {
                        aPoint = new PointD();
                        aPoint.X = aLegendPara.startPoint.X;
                        aPoint.Y = aLegendPara.startPoint.Y + aLegendPara.width / 2;
                        pList.push(aPoint);
                        aPoint = new PointD();
                        aPoint.X = aLegendPara.startPoint.X + aLength;
                        aPoint.Y = aLegendPara.startPoint.Y;
                        pList.push(aPoint);
                        aPoint = new PointD();
                        aPoint.X = aLegendPara.startPoint.X + aLength;
                        aPoint.Y = aLegendPara.startPoint.Y + aLegendPara.width;
                        pList.push(aPoint);
                        ifRectangle = false;
                    }
                } else {
                    aLPolygon.value = aLegendPara.contourValues[i - 1];
                    aLPolygon.isFirst = false;
                    if (i === pNum - 1) {
                        if (aLegendPara.isTriangle) {
                            aPoint = new PointD();
                            aPoint.X = aLegendPara.startPoint.X + i * aLength;
                            aPoint.Y = aLegendPara.startPoint.Y;
                            pList.push(aPoint);
                            aPoint = new PointD();
                            aPoint.X = aLegendPara.startPoint.X + (i + 1) * aLength;
                            aPoint.Y = aLegendPara.startPoint.Y + aLegendPara.width / 2;
                            pList.push(aPoint);
                            aPoint = new PointD();
                            aPoint.X = aLegendPara.startPoint.X + i * aLength;
                            aPoint.Y = aLegendPara.startPoint.Y + aLegendPara.width;
                            pList.push(aPoint);
                            ifRectangle = false;
                        }
                    }
                }

                if (ifRectangle) {
                    aPoint = new PointD();
                    aPoint.X = aLegendPara.startPoint.X + i * aLength;
                    aPoint.Y = aLegendPara.startPoint.Y;
                    pList.push(aPoint);
                    aPoint = new PointD();
                    aPoint.X = aLegendPara.startPoint.X + (i + 1) * aLength;
                    aPoint.Y = aLegendPara.startPoint.Y;
                    pList.push(aPoint);
                    aPoint = new PointD();
                    aPoint.X = aLegendPara.startPoint.X + (i + 1) * aLength;
                    aPoint.Y = aLegendPara.startPoint.Y + aLegendPara.width;
                    pList.push(aPoint);
                    aPoint = new PointD();
                    aPoint.X = aLegendPara.startPoint.X + i * aLength;
                    aPoint.Y = aLegendPara.startPoint.Y + aLegendPara.width;
                    pList.push(aPoint);
                }

                pList.push(pList[0]);
                aLPolygon.pointList = pList;

                polygonList.push(aLPolygon);
            }
        }

        return polygonList;
    }
}
