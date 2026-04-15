//@ts-nocheck
/*
 * Copyright 2012 Yaqiang Wang,
 * yaqiang.wang@gmail.com
 * translat to js by qingfeng
 */

import {BorderLine} from './BorderLine'

/**
 * Border class - contour line border
 *
 * @author Yaqiang Wang
 * @version $Revision: 1.6 $
 */
export  class Border {
    public LineList:BorderLine[] = [];
    
    public getLineNum():number {
        return this.LineList.length;
    }
            
}
