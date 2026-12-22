; -----------------------------------------------------------------------------
; guardring.il  --  GaugeGas 模拟版图双层 guard ring（保护环）生成脚本
; 目标工艺：0.18 um BCD（示例，实际 layer / via 名称必须按 PDK 映射表替换）
; 运行环境：Cadence Virtuoso 版图编辑器（SKILL），本仓库机器未安装，未执行
; 用法：在 CIW 中 load("demos/layout/guardring.il") 后执行
;        ggGuardRingAll()          ; 按 ggBlocks 列表批量加环
;        ggGuardRingOne("afe" ...) ; 只处理一个模块
; 设计约定：
;   1) 每个模拟模块的 bbox 由上层版图工程师提供（手工量取或 dbGetAnyInstSwitchMaster 计算），
;      脚本不做器件识别，只做"按 bbox 画环 + 打 tie + 加 label"。
;   2) P+ 环接 VSS（衬底），N+ 环接 VDD（阱），两环之间留 gap，禁止共用一条 OD。
;   3) 环外沿到模块 bbox 的距离 = ringGap + ringWidth*2 + ringGapN，留给 DRC 的
;      enclosure/space 规则（典型值以工艺 PDK 为准，不要写死成"绝对安全值"）。
; -----------------------------------------------------------------------------

; ---- 参数区（单位 um；典型值，务必按 PDK 与项目 DRC manual 复核）----
ggRingWidth      = 1.00   ; 单层环的金属/OD 宽度
ggRingGap        = 0.60   ; P+ 环与 N+ 环之间的间距
ggRingMargin     = 1.20   ; 模块 bbox 到最内环的距离
ggM1Ext          = 0.10   ; M1 相对 OD/CONT 的外扩（enclosure）
ggViaSize        = 0.26   ; CONT/VIA 尺寸
ggViaPitch       = 0.52   ; CONT/VIA 阵列 pitch（= viaSize + space）
ggTiePitch       = 2.40   ; 沿环方向 tie 孔的间距
ggLayerOD        = "OD"      ; PDK 映射：有源区
ggLayerNW        = "NW"      ; PDK 映射：N 阱
ggLayerCONT      = "CONT"    ; PDK 映射：接触孔
ggLayerM1        = "M1"      ; PDK 映射：第一层金属
ggPurposeDraw    = "drawing"
ggPurposePin     = "pin"

; 需要加保护环的模块：名称、bbox 左下角 (x y)、宽、高
ggBlocks = list(
    list("afe_bias"     list( 120.0  380.0)  60.0  90.0)
    list("afe_adc_core" list( 260.0  380.0) 180.0 220.0)
    list("pwr_ldo"      list( 120.0  700.0) 140.0 120.0)
    list("osc_32k"      list( 620.0  380.0)  90.0  70.0)
)

; ---- 工具函数 ----
; 判断 layer 名是否已存在于工艺文件（避免 layer 名写错时静默生成空图形）
procedure( ggLayerExists(cv layerName purpose)
    let( (lpp)
        lpp = dbFindLayerByName(cv layerName purpose)
        lpp != nil
    )
)

; 在给定矩形框上画一个"空心环"：四条实心矩形拼成，外扩 width
procedure( ggDrawHollowRing(cv bBox layerName purpose width)
    let( (x1 y1 x2 y2 lpp)
        lpp = dbFindLayerByName(cv layerName purpose)
        unless( lpp
            printf("[WARN] layer %s/%s 不在当前工艺文件中，跳过\n" layerName purpose)
            return(nil)
        )
        x1 = xa(car(bBox))  y1 = ya(car(bBox))
        x2 = xa(cadr(bBox)) y2 = ya(cadr(bBox))
        ; 下、上、左、右四条，角部重叠 1 个 width，保证环闭合
        dbCreateRect(cv lpp list(x1:y1  x2:(y1 + width)))
        dbCreateRect(cv lpp list(x1:(y2 - width)  x2:y2))
        dbCreateRect(cv lpp list(x1:y1  (x1 + width):y2))
        dbCreateRect(cv lpp list((x2 - width):y1  x2:y2))
        t
    )
)

; 沿环的四条边铺 CONT/VIA 阵列。pitch 取 viaSize + space，向内偏移半个 via。
procedure( ggFillViaRing(cv bBox layerName purpose viaSize pitch)
    let( (x1 y1 x2 y2 lpp half n i)
        lpp = dbFindLayerByName(cv layerName purpose)
        unless( lpp return(nil))
        x1 = xa(car(bBox))  y1 = ya(car(bBox))
        x2 = xa(cadr(bBox)) y2 = ya(cadr(bBox))
        half = viaSize / 2.0
        ; 左右两条竖边
        n = fix((y2 - y1 - viaSize) / pitch)
        for(i 0 n
            dbCreateRect(cv lpp list((x1 + half - viaSize/2.0):(y1 + half + i*pitch)
                                     (x1 + half + viaSize/2.0):(y1 + half + i*pitch + viaSize)))
            dbCreateRect(cv lpp list((x2 - half - viaSize/2.0):(y1 + half + i*pitch)
                                     (x2 - half + viaSize/2.0):(y1 + half + i*pitch + viaSize)))
        )
        ; 上下两条横边
        n = fix((x2 - x1 - viaSize) / pitch)
        for(i 0 n
            dbCreateRect(cv lpp list((x1 + half + i*pitch):(y1 + half - viaSize/2.0)
                                     (x1 + half + i*pitch + viaSize):(y1 + half + viaSize/2.0)))
            dbCreateRect(cv lpp list((x1 + half + i*pitch):(y2 - half - viaSize/2.0)
                                     (x1 + half + i*pitch + viaSize):(y2 - half + viaSize/2.0)))
        )
        t
    )
)

; 画单个模块的双层环：外层 P+（VSS），内层 N+（VDD）。
; 层次顺序：OD -> NW（仅 N 环）-> CONT -> M1，M1 比 OD 外扩 ggM1Ext 以过 enclosure。
procedure( ggGuardRingOne(cvBB name bBox)
    let( (cv x1 y1 x2 y2 pBox nBox nwBox contP contN)
        cv = ggCurrentCV
        unless( cv
            printf("[ERR] 当前没有打开的 layout cellview\n")
            return(nil)
        )
        x1 = xa(car(bBox))  y1 = ya(car(bBox))
        x2 = x1 + caar(cdr(bBox))  y2 = y1 + cadr(cdr(bBox))
        ; 内环（N+，接 VDD）：从 bbox 外扩 ggRingMargin
        nBox  = list((x1 - ggRingMargin):(y1 - ggRingMargin)
                     (x2 + ggRingMargin):(y2 + ggRingMargin))
        ; 外环（P+，接 VSS）：再向外让出 ringWidth + gap
        pBox  = list((x1 - ggRingMargin - ggRingGap - ggRingWidth):(y1 - ggRingMargin - ggRingGap - ggRingWidth)
                     (x2 + ggRingMargin + ggRingGap + ggRingWidth):(y2 + ggRingMargin + ggRingGap + ggRingWidth))
        ; N 环需要 NW 包 OD（NW 比 OD 宽 0.3，典型值）
        nwBox = list((xa(car(nBox)) - 0.30):(ya(car(nBox)) - 0.30)
                     (xa(cadr(nBox)) + 0.30):(ya(cadr(nBox)) + 0.30))

        ggDrawHollowRing(cv nwBox  ggLayerNW   ggPurposeDraw 0.30)   ; 井注入
        ggDrawHollowRing(cv nBox   ggLayerOD   ggPurposeDraw ggRingWidth)
        ggDrawHollowRing(cv pBox   ggLayerOD   ggPurposeDraw ggRingWidth)
        ggDrawHollowRing(cv nBox   ggLayerCONT ggPurposeDraw ggRingWidth)
        ggDrawHollowRing(cv pBox   ggLayerCONT ggPurposeDraw ggRingWidth)
        ; M1 覆盖整条环并外扩，做互连
        ggDrawHollowRing(cv nBox   ggLayerM1   ggPurposeDraw (ggRingWidth + 2*ggM1Ext))
        ggDrawHollowRing(cv pBox   ggLayerM1   ggPurposeDraw (ggRingWidth + 2*ggM1Ext))
        ; 打 CONT 阵列（实际项目里应改为 via array 实例，便于 LVS 认孔）
        ggFillViaRing(cv nBox ggLayerCONT ggPurposeDraw ggViaSize ggViaPitch)
        ggFillViaRing(cv pBox ggLayerCONT ggPurposeDraw ggViaSize ggViaPitch)

        ; 打 label，方便后续 LVS/DRC 定位与人工核对
        dbCreateLabel(cv dbFindLayerByName(cv ggLayerM1 ggPurposePin)
                      list(xa(car(nBox)):(ya(car(nBox)) + ggRingWidth/2.0))
                      sprintf(nil "VDD_GR_%s" name) "lowerLeft" "R0" "roman" 0.20)
        dbCreateLabel(cv dbFindLayerByName(cv ggLayerM1 ggPurposePin)
                      list(xa(car(pBox)):(ya(car(pBox)) + ggRingWidth/2.0))
                      sprintf(nil "VSS_GR_%s" name) "lowerLeft" "R0" "roman" 0.20)
        printf("[OK] %s: P+ 环 %.2fx%.2f / N+ 环 %.2fx%.2f (um)\n"
               name
               (xa(cadr(pBox)) - xa(car(pBox))) (ya(cadr(pBox)) - ya(car(pBox)))
               (xa(cadr(nBox)) - xa(car(nBox))) (ya(cadr(nBox)) - ya(car(nBox))))
        t
    )
)

; 批量入口：打开 gauge_top 版图，对 ggBlocks 里每个模块加环，最后保存
procedure( ggGuardRingAll(@optional (libName "GaugeGas") (cellName "gauge_top"))
    let( (cv n)
        cv = dbOpenCellViewByType(libName cellName "layout" "maskLayout" "a")
        unless( cv
            printf("[ERR] 打不开 %s/%s/layout\n" libName cellName)
            return(nil)
        )
        ggCurrentCV = cv
        n = 0
        foreach( b ggBlocks
            when( ggGuardRingOne(cv car(b) cadr(b)) n = n + 1 )
        )
        dbSave(cv)
        printf("[DONE] %s/%s: %d 个模块已加双层 guard ring，已保存\n" libName cellName n)
        n
    )
)

; 交互式单模块入口，供先在 GUI 里选中 bbox 后试跑
procedure( ggGuardRingSel()
    let( (sel bBox name)
        sel = geGetSelSet()
        unless( sel
            printf("[ERR] 请先在版图里选中一个模块（或其 bbox）\n")
            return(nil)
        )
        bBox = car(sel)~>bBox
        name = car(sel)~>name
        ggGuardRingOne(ggCurrentCV name
                       list(xa(car(bBox)):ya(car(bBox))
                            (xa(cadr(bBox)) - xa(car(bBox))):(ya(cadr(bBox)) - ya(car(bBox)))))
    )
)
; -----------------------------------------------------------------------------
; 说明：本脚本是本机未安装 Virtuoso 时不可执行的文件，页面/README 中只做逐行讲解，
; 不提供任何"运行结果"。真实项目里 layer 名、via 定义、enclosure 规则全部来自 PDK 映射表。
; -----------------------------------------------------------------------------
