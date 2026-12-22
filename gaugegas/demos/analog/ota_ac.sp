* ==========================================================================
* ota_ac.sp —— 两级 Miller 补偿 OTA 的 SPICE 分析模板（HSPICE 语法）
* --------------------------------------------------------------------------
* 本机没有 HSPICE / Spectre / ngspice，这个文件不能在本机执行。
* 它是「交给 EDA 跑的模板」：含 .op / .dc 失调 / .ac 稳定性 / .noise 四类分析，
* 真实项目只需替换 PDK 模型、电源条件与负载，再按 PVT 场景重复调用。
*
* 运行（HSPICE，在仓库根目录）：
*   hspice -i demos/analog/ota_ac.sp -o demos/analog/ota_ac.lis -mt 8
*   波形用 WaveView / CosmosScope 打开 ota_ac.tr0 / .ac0 / .no0
*
* 运行（Spectre，若手上有 Spectre）：先用 `simulator lang=spice` 包一层，
*   spectre -format psfascii ota_ac.sp
*
* 说明：
*   1) 器件尺寸、偏置电流、补偿电容为示例值，真实设计按 gm/ID 方法迭代后替换；
*   2) 模型库路径 './pdk/ms018.lib' 是占位，换成你手上的真实 PDK；
*   3) 设计意图：尾电流 4µA、Cc=1.5pF → GBW ≈ 4MHz；第二级 60µA 驱动 5pF 负载。
*   4) 差分激励用单端形式（VINP ac=1、VINN ac=0）：vid = 1V，增益就是 vdb(out)。
* ==========================================================================

.option post=2 accurate=1 measout=1
.temp 27
.param VDD   = 1.8
.param VCM   = 0.9
.param CL    = 5p
.param CC    = 1.5p
.param RZ    = 900

* ---- PDK 模型：TT / FF / SS / FS / SF 用 .lib 段切换，温度用 .temp 扫 ----
.lib './pdk/ms018.lib' TT

* ---- 电源与共模 ----
VDD  vdd  0  DC VDD
VSS  vss  0  DC 0
VINP vinp 0  DC VCM AC 1
VINN vinm 0  DC VCM AC 0

* ---- 偏置：NMOS 镜像 ×2（尾电流 4µA）、PMOS 镜像 ×3（第二级 60µA）----
IREF1 vdd  nb   DC 2u
M8    nb   nb   vss  vss  nch  W=8u   L=1u
M5    ntail nb  vss  vss  nch  W=16u  L=1u

IREF2 vdd  nb2  DC 20u
M9    nb2  nb2  vdd  vdd  pch  W=16u  L=2u
M7    out  nb2  vdd  vdd  pch  W=48u  L=2u

* ---- 第一级：NMOS 差分对 + PMOS 电流镜负载 ----
M1 n1 vinp ntail vss nch W=8u  L=1u
M2 n2 vinm ntail vss nch W=8u  L=1u
M3 n1 n1   vdd  vdd  pch W=16u L=2u
M4 n2 n1   vdd  vdd  pch W=16u L=2u

* ---- 第二级：NMOS 共源 + Miller 补偿（Cc 与 Rz 串联，Rz 用于推远右半平面零点）----
M6   out n2 vss vss nch W=40u L=1u
CC   n2  nz  CC
RZ   nz  out RZ

* ==========================================================================
* 分析 1：.op —— 先看工作点，所有器件必须在饱和区
* ==========================================================================
.op
* 检查：各管 Vds > Vdsat（饱和区）、镜像支路电流符合比例、总电流 ≈ VDD×(2+20+60)µA

* ==========================================================================
* 分析 2：.dc —— 系统性失调
* 对称网表在 TT 下系统性失调应≈0；换成真实 PDK 后此值会偏离，
* 但统计失调（mismatch）测不出来，必须靠 Monte Carlo。
* 扫 1µV 步长是为了在输出翻转处插值出输入电压，步长太粗会得到台阶值。
* ==========================================================================
.dc VINP 0.89995 0.90005 0.000001
.MEASURE DC vos    FIND V(VINP) WHEN V(OUT)=0.9
.MEASURE DC vos_uV PARAM='vos*1e6'

* ==========================================================================
* 分析 3：.ac —— 增益、单位增益带宽、相位裕度
* 注意相位约定：本电路是反相放大器，HSPICE 的 VP(OUT) 在 fu 处约为 +97°，
* 此时 PM = 180 - |97| ≈ 83°。不同仿真器（Spectre phase()、Ocean）相位
* 起点和是否 unwrap 都不同，量产脚本一律用 Python 后处理统一口径（见 ac_parse.py）。
* ==========================================================================
.ac dec 20 1 1g
.MEASURE AC a0_db FIND VDB(OUT) AT=1
.MEASURE AC fu    WHEN VDB(OUT)=0.0
.MEASURE AC ph_fu FIND VP(OUT) WHEN VDB(OUT)=0.0
.MEASURE AC pm_est PARAM='180-abs(ph_fu)'

* ==========================================================================
* 分析 4：.noise —— 输出噪声谱与输入参考噪声（10Hz~1MHz）
* 语法：.noise V(输出) 输入源 DEC 点数/dec 起始 终止 [summary 点]
* ==========================================================================
.noise V(OUT) VINP dec 10 10 1meg 1

* ==========================================================================
* PVT 组织方式（HSPICE 用 .alter 组；每组会重跑上述全部分析）
* --------------------------------------------------------------------------
* .alter FF_HOT
* .lib './pdk/ms018.lib' FF
* .temp 125
* .alter SS_COLD
* .lib './pdk/ms018.lib' SS
* .temp -40
* .alter SF_TYP
* .lib './pdk/ms018.lib' SF
* .temp 27
*
* Monte Carlo：HSPICE 用 .param 统计分布 + .mc 语句（不同版本差异大）；
* 更通用的做法是在脚本层对 PDK 的 mismatch 参数做抽样、批量生成网表，
* 再用 Python 汇总每次 .meas 的结果（思路见 pvt_mc.py）。
* ==========================================================================

* 时域可选：阶跃响应看建立时间与压摆率（去掉注释即可启用）
* .tran 20p 400n
* VINP vinp 0 PULSE(0.9 0.8998 10n 10p 10p 200n 400n)

.end
