//@ts-nocheck
/*
 * Copyright 2012 Yaqiang Wang,
 * yaqiang.wang@gmail.com
 */


/**
 * Interpolate class - including the functions of interpolation
 *
 * @author Yaqiang Wang
 * @version $Revision: 1.6 $
 */
export class Interpolate {

    // <editor-fold desc="IDW">
    /**
     * Create grid x/y coordinate arrays with x/y delt
     *创建带有x/y delta的网格x/y坐标数组
     * @param Xlb x of left-bottom
     * @param Ylb y of left-bottom
     * @param Xrt x of right-top
     * @param Yrt y of right-top
     * @param XDelt x delt
     * @param YDelt y delt
     * @return X/Y coordinate arrays
     */
    public static createGridXY_Delt(Xlb: number, Ylb: number, Xrt: number, Yrt: number, XDelt: number, YDelt: number): number[][] {
        let i: number, Xnum: number, Ynum: number;
        Xnum = (Xrt - Xlb) / XDelt + 1;
        Ynum = (Yrt - Ylb) / YDelt + 1;
        let X: number[] = [];
        let Y: number[] = [];
        for (i = 0; i < Xnum; i++) {
            X[i] = Xlb + i * XDelt;
        }
        for (i = 0; i < Ynum; i++) {
            Y[i] = Ylb + i * YDelt;
        }

        let values: number[][] = [];
        values.push(X);
        values.push(Y);
        return values;
    }

    /**
     * Create grid X/Y coordinate
     *创建网格X/Y坐标
     * @param Xlb X left bottom
     * @param Ylb Y left bottom
     * @param Xrt X right top
     * @param Yrt Y right top
     * @param X X coordinate
     * @param Y Y coordinate
     */
    public static createGridXY_Num(Xlb: number, Ylb: number, Xrt: number, Yrt: number,
        X: number[], Y: number[]) {
        let i: number;
        let XDelt: number, YDelt: number;
        let Xnum = X.length;
        let Ynum = Y.length;
        XDelt = (Xrt - Xlb) / Xnum;
        YDelt = (Yrt - Ylb) / Ynum;
        for (i = 0; i < Xnum; i++) {
            X[i] = Xlb + i * XDelt;
        }
        for (i = 0; i < Ynum; i++) {
            Y[i] = Ylb + i * YDelt;
        }
    }

    /**
     * Interpolation with IDW neighbor method
     * 用IDW邻居法插值
     * @param SCoords discrete data array
     * @param X grid X array
     * @param Y grid Y array
     * @param NumberOfNearestNeighbors number of nearest neighbors
     * @return grid data
     */
    public static interpolation_IDW_Neighbor(SCoords: number[][], X: number[], Y: number[],
        NumberOfNearestNeighbors: number): number[][] {
        let rowNum: number, colNum: number, pNum: number;
        colNum = X.length;
        rowNum = Y.length;
        pNum = SCoords.length;
        let GCoords: number[][] = [];
        let i: number, j: number, p: number, l: number, aP: number;
        let w: number, SV: number, SW: number, aMin: number;
        let points: number;
        points = NumberOfNearestNeighbors;
        let NW: any[][] = [];
        NW[0] = [];
        NW[1] = [];

        //---- Do interpolation
        for (i = 0; i < rowNum; i++) {
            GCoords[i] = [];
            for (j = 0; j < colNum; j++) {
                GCoords[i][j] = -999.0;
                SV = 0;
                SW = 0;
                for (p = 0; p < points; p++) {
                    if (X[j] == SCoords[p][0] && Y[i] == SCoords[p][1]) {
                        GCoords[i][j] = SCoords[p][2];
                        break;
                    } else {
                        w = 1 / (Math.pow(X[j] - SCoords[p][0], 2) + Math.pow(Y[i] - SCoords[p][1], 2));
                        NW[0][p] = w;
                        NW[1][p] = p;
                    }
                }
                if (GCoords[i][j] == -999.0) {
                    for (p = points; p < pNum; p++) {
                        if (Math.pow(X[j] - SCoords[p][0], 2) + Math.pow(Y[i] - SCoords[p][1], 2) == 0) {
                            GCoords[i][j] = SCoords[p][2];
                            break;
                        } else {
                            w = 1 / (Math.pow(X[j] - SCoords[p][0], 2) + Math.pow(Y[i] - SCoords[p][1], 2));
                            aMin = parseFloat(NW[0][0]);
                            aP = 0;
                            for (l = 1; l < points; l++) {
                                if (parseFloat(NW[0][l]) < aMin) {
                                    aMin = parseFloat(NW[0][l]);
                                    aP = l;
                                }
                            }
                            if (w > aMin) {
                                NW[0][aP] = w;
                                NW[1][aP] = p;
                            }
                        }
                    }
                    if (GCoords[i][j] == -999.0) {
                        for (p = 0; p < points; p++) {
                            SV += parseFloat(NW[0][p]) * SCoords[parseInt(NW[1][p])][2];
                            SW += parseFloat(NW[0][p]);
                        }
                        GCoords[i][j] = SV / SW;
                    }
                }
            }
        }

        //---- Smooth with 5 points
        let s = 0.5;
        for (i = 1; i < rowNum - 1; i++) {
            for (j = 1; j < colNum - 1; j++) {
                GCoords[i][j] = GCoords[i][j] + s / 4 * (GCoords[i + 1][j] + GCoords[i - 1][j]
                        + GCoords[i][j + 1] + GCoords[i][j - 1] - 4 * GCoords[i][j]);
            }
        }

        return GCoords;
    }

    /**
     * Interpolation with IDW neighbor method
     *用IDW邻居法插值
     * @param SCoords discrete data array
     * @param X grid X array
     * @param Y grid Y array
     * @param NumberOfNearestNeighbors number of nearest neighbors
     * @param unDefData undefine data
     * @return interpolated grid data
     */
    public static interpolation_IDW_Neighbor_Undef(SCoords: number[][], X: number[], Y: number[],
        NumberOfNearestNeighbors: number, unDefData: number): number[][] {
        let rowNum: number, colNum: number, pNum: number;
        colNum = X.length;
        rowNum = Y.length;
        pNum = SCoords.length;
        let GCoords: number[][] = [];
        let i: number, j: number, p: number, l: number, aP: number;
        let w: number, SV: number, SW: number, aMin: number;
        let points: number;
        points = NumberOfNearestNeighbors;
        let AllWeights: number[] = [];
        let NW: number[][] = [];
        NW[0] = [];
        NW[1] = [];
        let NWIdx: number;

        //---- Do interpolation with IDW method 
        for (i = 0; i < rowNum; i++) {
            GCoords[i] = [];
            for (j = 0; j < colNum; j++) {
                GCoords[i][j] = unDefData;
                SV = 0;
                SW = 0;
                NWIdx = 0;
                for (p = 0; p < pNum; p++) {
                    if (SCoords[p][2] == unDefData) {
                        AllWeights[p] = -1;
                        continue;
                    }
                    if (X[j] == SCoords[p][0] && Y[i] == SCoords[p][1]) {
                        GCoords[i][j] = SCoords[p][2];
                        break;
                    } else {
                        w = 1 / (Math.pow(X[j] - SCoords[p][0], 2) + Math.pow(Y[i] - SCoords[p][1], 2));
                        AllWeights[p] = w;
                        if (NWIdx < points) {
                            NW[0][NWIdx] = w;
                            NW[1][NWIdx] = p;
                        }
                        NWIdx += 1;
                    }
                }

                if (GCoords[i][j] == unDefData) {
                    for (p = 0; p < pNum; p++) {
                        w = AllWeights[p];
                        if (w == -1) {
                            continue;
                        }

                        aMin = NW[0][0];
                        aP = 0;
                        for (l = 1; l < points; l++) {
                            if (NW[0][l] < aMin) {
                                aMin = NW[0][l];
                                aP = l;
                            }
                        }
                        if (w > aMin) {
                            NW[0][aP] = w;
                            NW[1][aP] = p;
                        }
                    }
                    for (p = 0; p < points; p++) {
                        SV += NW[0][p] * SCoords[NW[1][p]][2];
                        SW += NW[0][p];
                    }
                    GCoords[i][j] = SV / SW;
                }
            }
        }

        //---- Smooth with 5 points
        let s = 0.5;
        for (i = 1; i < rowNum - 1; i++) {
            for (j = 1; j < colNum - 1; j++) {
                GCoords[i][j] = GCoords[i][j] + s / 4 * (GCoords[i + 1][j] + GCoords[i - 1][j] + GCoords[i][j + 1]
                        + GCoords[i][j - 1] - 4 * GCoords[i][j]);
            }

        }

        return GCoords;
    }

    /**
     * Interpolation with IDW neighbor method
     *用IDW邻居法插值
     * @param SCoords discrete data array
     * @param X grid X array
     * @param Y grid Y array
     * @param NeededPointNum needed at least point number
     * @param radius search radius
     * @param unDefData undefine data
     * @return interpolated grid data
     */
    public static interpolation_IDW_Radius(SCoords: number[][], X: number[], Y: number[],
        NeededPointNum: number, radius: number, unDefData: number): number[][] {
        let rowNum: number, colNum: number, pNum: number;
        colNum = X.length;
        rowNum = Y.length;
        pNum = SCoords.length;
        let GCoords: number[][] = [];
        let i: number, j: number, p: number, vNum: number;
        let w: number, SV: number, SW: number;
        let ifPointGrid: boolean;

        //---- Do interpolation
        for (i = 0; i < rowNum; i++) {
            GCoords[i] = [];
            for (j = 0; j < colNum; j++) {
                GCoords[i][j] = unDefData;
                ifPointGrid = false;
                SV = 0;
                SW = 0;
                vNum = 0;
                for (p = 0; p < pNum; p++) {
                    if (SCoords[p][2] == unDefData) {
                        continue;
                    }

                    if (SCoords[p][0] < X[j] - radius || SCoords[p][0] > X[j] + radius || SCoords[p][1] < Y[i] - radius
                            || SCoords[p][1] > Y[i] + radius) {
                        continue;
                    }

                    if (X[j] == SCoords[p][0] && Y[i] == SCoords[p][1]) {
                        GCoords[i][j] = SCoords[p][2];
                        ifPointGrid = true;
                        break;
                    } else if (Math.sqrt(Math.pow(X[j] - SCoords[p][0], 2)
                            + Math.pow(Y[i] - SCoords[p][1], 2)) <= radius) {
                        w = 1 / (Math.pow(X[j] - SCoords[p][0], 2) + Math.pow(Y[i] - SCoords[p][1], 2));
                        SW = SW + w;
                        SV = SV + SCoords[p][2] * w;
                        vNum += 1;
                    }
                }

                if (!ifPointGrid) {
                    if (vNum >= NeededPointNum) {
                        GCoords[i][j] = SV / SW;
                    }
                }
            }
        }

        //---- Smooth with 5 points
        let s = 0.5;
        for (i = 1; i < rowNum - 1; i++) {
            for (j = 1; j < colNum - 2; j++) {
                if (GCoords[i][j] == unDefData || GCoords[i + 1][j] == unDefData || GCoords[i - 1][j]
                        == unDefData || GCoords[i][j + 1] == unDefData || GCoords[i][j - 1] == unDefData) {
                    continue;
                }
                GCoords[i][j] = GCoords[i][j] + s / 4 * (GCoords[i + 1][j] + GCoords[i - 1][j] + GCoords[i][j + 1]
                        + GCoords[i][j - 1] - 4 * GCoords[i][j]);
            }
        }

        return GCoords;
    }

    /**
     * Interpolate from grid data
     *插值网格数据
     * @param GridData input grid data
     * @param X input x coordinates
     * @param Y input y coordinates
     * @param unDefData undefine data
     * @param nX output x coordinate
     * @param nY output y coordinate
     * @return output grid data
     */
    public static interpolation_Grid(GridData: number[][], X: number[], Y: number[], unDefData: number,
        nX: number[], nY: number[]): number[][] {
        let nxNum = X.length * 2 - 1;
        let nyNum = Y.length * 2 - 1;
        nX = [];
        nY = [];
        let nGridData: number[][] = [];
        let i: number, j: number;
        let a: number, b: number, c: number, d: number;
        let dList: number[];
        for (i = 0; i < nxNum; i++) {
            if (i % 2 == 0) {
                nX[i] = X[i / 2];
            } else {
                nX[i] = (X[(i - 1) / 2] + X[(i - 1) / 2 + 1]) / 2;
            }
        }
        for (i = 0; i < nyNum; i++) {
            if (i % 2 == 0) {
                nY[i] = Y[i / 2];
            } else {
                nY[i] = (Y[(i - 1) / 2] + Y[(i - 1) / 2 + 1]) / 2;
            }
            for (j = 0; j < nxNum; j++) {
                nGridData[j] = [];
                if (i % 2 == 0 && j % 2 == 0) {
                    nGridData[i][j] = GridData[i / 2][j / 2];
                } else if (i % 2 == 0 && j % 2 != 0) {
                    a = GridData[i / 2][(j - 1) / 2];
                    b = GridData[i / 2][(j - 1) / 2 + 1];
                    dList = [];
                    if (a != unDefData) {
                        dList.push(a);
                    }
                    if (b != unDefData) {
                        dList.push(b);
                    }

                    if (dList.length===0) {
                        nGridData[i][j] = unDefData;
                    } else if (dList.length == 1) {
                        nGridData[i][j] = dList[0];
                    } else {
                        nGridData[i][j] = (a + b) / 2;
                    }
                } else if (i % 2 != 0 && j % 2 == 0) {
                    a = GridData[(i - 1) / 2][j / 2];
                    b = GridData[(i - 1) / 2 + 1][j / 2];
                    dList =[];
                    if (a != unDefData) {
                        dList.push(a);
                    }
                    if (b != unDefData) {
                        dList.push(b);
                    }

                    if (dList.length===0) {
                        nGridData[i][j] = unDefData;
                    } else if (dList.length == 1) {
                        nGridData[i][j] = dList[0];
                    } else {
                        nGridData[i][j] = (a + b) / 2;
                    }
                } else {
                    a = GridData[(i - 1) / 2][(j - 1) / 2];
                    b = GridData[(i - 1) / 2][(j - 1) / 2 + 1];
                    c = GridData[(i - 1) / 2 + 1][(j - 1) / 2 + 1];
                    d = GridData[(i - 1) / 2 + 1][(j - 1) / 2];
                    dList = [];
                    if (a != unDefData) {
                        dList.push(a);
                    }
                    if (b != unDefData) {
                        dList.push(b);
                    }
                    if (c != unDefData) {
                        dList.push(c);
                    }
                    if (d != unDefData) {
                        dList.push(d);
                    }

                    if (dList.length) {
                        nGridData[i][j] = unDefData;
                    } else if (dList.length == 1) {
                        nGridData[i][j] = dList[0];
                    } else {
                        let aSum = 0;
                        for (let dd of dList) {
                            aSum += dd;
                        }
                        nGridData[i][j] = aSum / dList.length;
                    }
                }
            }
        }

        return nGridData;
    }

    // </editor-fold>
    // <editor-fold desc="Cressman">
    /**
     * Cressman analysis
     *克雷斯曼分析
     * @param stationData station data array - x,y,value
     * @param X x array
     * @param Y y array
     * @param unDefData undefine data
     * @return grid data
     */
    public static cressman(stationData: number[][], X: number[], Y: number[], unDefData: number): number[][] {
        let radList: number[] = [];
        radList.push(10.0);
        radList.push(7.0);
        radList.push(4.0);
        radList.push(2.0);
        radList.push(1.0);

        return Interpolate.cressman_rad(stationData, X, Y, unDefData, radList);
    }

    /**
     * Cressman analysis
     *克雷斯曼分析
     * @param stData station data array - x,y,value
     * @param X x array
     * @param Y y array
     * @param unDefData undefine data
     * @param radList radii list
     * @return result grid data
     */
    public static cressman_rad(stData: number[][], X: number[], Y: number[], unDefData: number, radList: number[]): number[][] {
        let xNum = X.length;
        let yNum = Y.length;
        let pNum = stData.length;
        let gridData: number[][] = [];
        let irad = radList.length;
        let i: number, j: number;

        //Loop through each stn report and convert stn lat/lon to grid coordinates
        let xMin = X[0];
        let xMax = X[X.length - 1];
        let yMin = Y[0];
        let yMax = Y[Y.length - 1];
        let xDelt = X[1] - X[0];
        let yDelt = Y[1] - Y[0];
        let x: number, y: number;
        let sum = 0, total = 0;
        let stNum = 0;
        let stationData: number[][] = [];
        for (i = 0; i < pNum; i++) {
            stationData[i] = [];
            x = stData[i][0];
            y = stData[i][1];
            stationData[i][0] = Math.floor((x - xMin) / xDelt);
            stationData[i][1] = Math.floor((y - yMin) / yDelt);
            stationData[i][2] = stData[i][2];
            if (stationData[i][2] != unDefData) {
                total += stationData[i][2];
                stNum += 1;
            }
        }
        total = total / stNum;

        ////Initial grid values are average of station reports
        //for (i = 0; i < yNum; i++)
        //{
        //    for (j = 0; j < xNum; j++)
        //    {
        //        gridData[i, j] = sum;
        //    }
        //}
        //Initial the arrays
        let HITOP = -999900000000000000000.0;
        let HIBOT = 999900000000000000000.0;
        let TOP: number[][] = [];
        let BOT: number[][] = [];
        //double[,] GRID = new double[yNum, xNum];
        //int[,] NG = new int[yNum, xNum];
        for (i = 0; i < yNum; i++) {
            TOP[i]=[];
            BOT[i]=[];
            for (j = 0; j < xNum; j++) {
                TOP[i][j] = HITOP;
                BOT[i][j] = HIBOT;
                //GRID[i, j] = 0;
                //NG[i, j] = 0;
            }
        }

        //Initial grid values are average of station reports within the first radius
        let rad: number;
        if (radList.length > 0) {
            rad = radList[0];
        } else {
            rad = 4;
        }
        for (i = 0; i < yNum; i++) {
            y = i;
            yMin = y - rad;
            yMax = y + rad;
            gridData[i] = [];
            for (j = 0; j < xNum; j++) {
                x = j;
                xMin = x - rad;
                xMax = x + rad;
                stNum = 0;
                sum = 0;
                for (let s = 0; s < pNum; s++) {
                    let val = stationData[s][2];
                    let sx = stationData[s][0];
                    let sy = stationData[s][1];
                    if (sx < 0 || sx >= xNum - 1 || sy < 0 || sy >= yNum - 1) {
                        continue;
                    }

                    if (val == unDefData || sx < xMin || sx > xMax || sy < yMin || sy > yMax) {
                        continue;
                    }

                    let dis = Math.sqrt(Math.pow(sx - x, 2) + Math.pow(sy - y, 2));
                    if (dis > rad) {
                        continue;
                    }

                    sum += val;
                    stNum += 1;
                    if (TOP[i][j] < val) {
                        TOP[i][j] = val;
                    }
                    if (BOT[i][j] > val) {
                        BOT[i][j] = val;
                    }
                }
                if (stNum == 0) {
                    gridData[i][j] = unDefData;
                    //gridData[i, j] = total;
                } else {
                    gridData[i][j] = sum / stNum;
                }
            }
        }

        //Perform the objective analysis
        for (let p = 0; p < irad; p++) {
            rad = radList[p];
            for (i = 0; i < yNum; i++) {
                y = i;
                yMin = y - rad;
                yMax = y + rad;
                for (j = 0; j < xNum; j++) {
                    if (gridData[i][j] == unDefData) {
                        continue;
                    }

                    x = j;
                    xMin = x - rad;
                    xMax = x + rad;
                    sum = 0;
                    let wSum = 0;
                    for (let s = 0; s < pNum; s++) {
                        let val = stationData[s][2];
                        let sx = stationData[s][0];
                        let sy = stationData[s][1];
                        if (sx < 0 || sx >= xNum - 1 || sy < 0 || sy >= yNum - 1) {
                            continue;
                        }

                        if (val == unDefData || sx < xMin || sx > xMax || sy < yMin || sy > yMax) {
                            continue;
                        }

                        let dis = Math.sqrt(Math.pow(sx - x, 2) + Math.pow(sy - y, 2));
                        if (dis > rad) {
                            continue;
                        }

                        let i1 = sy;
                        let j1 =  sx;
                        let i2 = i1 + 1;
                        let j2 = j1 + 1;
                        let a = gridData[i1][j1];
                        let b = gridData[i1][j2];
                        let c = gridData[i2][j1];
                        let d = gridData[i2][j2];
                        let dList: number[] = [];
                        if (a != unDefData) {
                            dList.push(a);
                        }
                        if (b != unDefData) {
                            dList.push(b);
                        }
                        if (c != unDefData) {
                            dList.push(c);
                        }
                        if (d != unDefData) {
                            dList.push(d);
                        }

                        let calVal: number;
                        if (dList.length===0) {
                            continue;
                        } else if (dList.length == 1) {
                            calVal = dList[0];
                        } else if (dList.length <= 3) {
                            let aSum = 0;
                            for (let dd of dList) {
                                aSum += dd;
                            }
                            calVal = aSum / dList.length;
                        } else {
                            let x1val = a + (c - a) * (sy - i1);
                            let x2val = b + (d - b) * (sy - i1);
                            calVal = x1val + (x2val - x1val) * (sx - j1);
                        }
                        let eVal = val - calVal;
                        let w = (rad * rad - dis * dis) / (rad * rad + dis * dis);
                        sum += eVal * w;
                        wSum += w;
                    }
                    if (wSum < 0.000001) {
                        gridData[i][j] = unDefData;
                    } else {
                        let aData = gridData[i][j] + sum / wSum;
                        gridData[i][j] = Math.max(BOT[i][j], Math.min(TOP[i][j], aData));
                    }
                }
            }
        }

        //Return
        return gridData;
    }

    // </editor-fold>
    // <editor-fold desc="Others">
    /**
     * Assign point value to grid value
     *将点值分配给网格值
     * @param SCoords point value array
     * @param X x coordinate
     * @param Y y coordinate
     * @param unDefData undefine value
     * @return grid data
     */
    public static assignPointToGrid(SCoords: number[][], X: number[], Y: number[],
        unDefData: number): number[][] {
        let rowNum: number, colNum: number, pNum: number;
        colNum = X.length;
        rowNum = Y.length;
        pNum = SCoords.length;
        let GCoords: number[][] = [];
        let dX = X[1] - X[0];
        let dY = Y[1] - Y[0];
        let pNums: number[][] = [];

        for (let i = 0; i < rowNum; i++) {
            pNums[i] = [];
            GCoords[i] = [];
            for (let j = 0; j < colNum; j++) {
                pNums[i][j] = 0;
                GCoords[i][j] = 0.0;
            }
        }

        for (let p = 0; p < pNum; p++) {
            if (Interpolate.doubleEquals(SCoords[p][2], unDefData)) {
                continue;
            }

            let x = SCoords[p][0];
            let y = SCoords[p][1];
            if (x < X[0] || x > X[colNum - 1]) {
                continue;
            }
            if (y < Y[0] || y > Y[rowNum - 1]) {
                continue;
            }

            let j = ((x - X[0]) / dX).toFixed(0);
            let i = ((y - Y[0]) / dY).toFixed(0);
            pNums[i][j] += 1;
            GCoords[i][j] += SCoords[p][2];
        }

        for (let i = 0; i < rowNum; i++) {
            for (let j = 0; j < colNum; j++) {
                if (pNums[i][j] == 0) {
                    GCoords[i][j] = unDefData;
                } else {
                    GCoords[i][j] = GCoords[i][j] / pNums[i][j];
                }
            }
        }

        return GCoords;
    }

    private static doubleEquals(a: number, b: number): boolean {
        //if (Math.Abs(a - b) < 0.000001)
        if (Math.abs(a / b - 1) < 0.00000000001) {
            return true;
        } else {
            return false;
        }
    }
    // </editor-fold>
}
