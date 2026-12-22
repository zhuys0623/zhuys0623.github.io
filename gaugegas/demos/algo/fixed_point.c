/* fixed_point.c —— Q15 定点 vs float：SOC 迭代 / OCV 反查 / 溢出陷阱（Demo 2）
 *
 * 目的：电量计算法最终要跑在 MCU 上，多数电量计（含 bq27Z561 一类）内部用
 *       Q15/Q16 定点做库仑积分与 OCV 查表。这个 demo 用同一组电流样本，
 *       对比 double / float / Q15 三种实现，看截断、四舍五入、余数反馈
 *       分别把 SOC 带偏多少，并演示两个真正常见的溢出坑。
 *
 * 编译：gcc -std=c11 -O2 -Wall -Wextra -o fixed_point fixed_point.c
 * 运行：./fixed_point
 */
#include <stdint.h>
#include <stdio.h>

#define Q15_ONE 32768
#define DT_S 1 /* 采样周期 1 s */
#define STEPS 1800 /* 模拟 30 min */
#define QMAX_MAH 3000 /* 设计容量 mAh */
#define I_NOM_MA 2500 /* 恒流放电 2.5 A */
#define SEED 12345u /* 固定随机种子：抖动电流可复现 */

/* ---- 固定种子的 LCG，给电流加 ±1 mA 抖动（模拟采样噪声） ---- */
static uint32_t lcg_state = SEED;

static uint32_t lcg_next(void)
{
    lcg_state = lcg_state * 1664525u + 1013904223u;
    return lcg_state;
}

static int32_t current_ma(void)
{
    return I_NOM_MA + (int32_t)(lcg_next() % 3u) - 1; /* 2499 / 2500 / 2501 mA */
}

/* ---- OCV(SOC) 表：0~100% 每 5% 一个点，单位 mV（5% 步长省 Flash 的典型做法） ---- */
static const int32_t OCV_MV[21] = {
    3075, 3126, 3192, 3265, 3329, 3376, 3408, 3430, 3446, 3458, 3469,
    3480, 3491, 3506, 3529, 3568, 3641, 3760, 3908, 4035, 4117,
};

/* 定点 OCV 反查：返回 SOC 的 Q15 比例（0 .. 32768，对应 0 .. 100%） */
static int32_t ocv_to_soc_q15(int32_t mv)
{
    if (mv <= OCV_MV[0]) {
        return 0;
    }
    if (mv >= OCV_MV[20]) {
        return Q15_ONE;
    }
    for (int32_t i = 0; i < 20; i++) {
        if (mv <= OCV_MV[i + 1]) {
            int32_t lo = OCV_MV[i];
            int32_t hi = OCV_MV[i + 1];
            int32_t base = (i * Q15_ONE + 10) / 20; /* 第 i 段的起点，Q15 */
            int32_t span = (Q15_ONE + 10) / 20;     /* 5% 折合 Q15 */
            int32_t num = (mv - lo) * span;
            /* 四舍五入：+ (hi-lo)/2 再整除；截断版去掉这一项，误差会累积 */
            return base + (num + (hi - lo) / 2) / (hi - lo);
        }
    }
    return Q15_ONE;
}

/* float（double）参考实现：对同一张表做线性插值 */
static double ocv_to_soc_double(int32_t mv)
{
    if (mv <= OCV_MV[0]) {
        return 0.0;
    }
    if (mv >= OCV_MV[20]) {
        return 100.0;
    }
    for (int32_t i = 0; i < 20; i++) {
        if (mv <= OCV_MV[i + 1]) {
            double f = (double)(mv - OCV_MV[i]) / (double)(OCV_MV[i + 1] - OCV_MV[i]);
            return 5.0 * (double)i + 5.0 * f;
        }
    }
    return 100.0;
}

int main(void)
{
    printf("=== Demo 2：Q15 定点 vs float（SOC 迭代 / OCV 反查 / 溢出） ===\n");
    printf("工况：%.1f A 恒流放电 %d s，Qmax=%d mAh，电流抖动 ±1 mA，seed=%u\n",
           I_NOM_MA / 1000.0, STEPS, QMAX_MAH, SEED);
    printf("初始 SOC 90.00%%；Q15 的 1 LSB = 1/32768 = 0.00305%% SOC\n\n");

    const int32_t soc0_q15 = (int32_t)(0.90 * Q15_ONE); /* 90% */
    const int32_t den = 3600 * QMAX_MAH;               /* ΔSOC(比例) 的分母 */
    int32_t q_trunc = soc0_q15;   /* 每步直接整除（向零截断） */
    int32_t q_round = soc0_q15;   /* 每步先加半个 LSB 再整除 */
    int32_t q_fb = soc0_q15;      /* 余数反馈（Bresenham）：亏掉的分数位进累加器 */
    int32_t fb_acc = 0;
    double soc_d = 90.0;
    float soc_f = 90.0f;
    double max_f = 0.0, max_tr = 0.0, max_rd = 0.0, max_fb = 0.0;

    for (int k = 0; k < STEPS; k++) {
        int32_t i_ma = current_ma();
        int32_t num = i_ma * Q15_ONE * DT_S; /* 本步电荷折合 Q15 SOC */

        /* double 参考 */
        soc_d -= (double)i_ma * (double)DT_S / 3600.0 / (double)QMAX_MAH * 100.0;
        /* 单精度 float：同样公式，看小数的舍入是否可忽略 */
        soc_f -= (float)i_ma * (float)DT_S / 3600.0f / (float)QMAX_MAH * 100.0f;

        /* Q15 截断：num/den 的余数直接丢掉 */
        q_trunc -= num / den;
        /* Q15 四舍五入：加 den/2 再整除 */
        q_round -= (num + den / 2) / den;
        /* Q15 余数反馈：把丢掉的余数留到下一步 */
        fb_acc += num;
        q_fb -= fb_acc / den;
        fb_acc %= den;

        double tr = (double)q_trunc * 100.0 / Q15_ONE;
        double rd = (double)q_round * 100.0 / Q15_ONE;
        double fb = (double)q_fb * 100.0 / Q15_ONE;
        double e;
        e = tr - soc_d; if (e < 0) e = -e; if (e > max_tr) max_tr = e;
        e = rd - soc_d; if (e < 0) e = -e; if (e > max_rd) max_rd = e;
        e = fb - soc_d; if (e < 0) e = -e; if (e > max_fb) max_fb = e;
        e = (double)soc_f - soc_d; if (e < 0) e = -e; if (e > max_f) max_f = e;
    }

    printf("[1] 库仑积分 30 min 后的 SOC（同一组电流样本，四种实现）\n");
    printf("%-16s %12s %12s %14s\n", "实现", "最终SOC(%)", "误差(%SOC)", "最大偏差(%SOC)");
    printf("%-16s %12.4f %+12.4f %14.4f\n", "double 参考", soc_d, 0.0, 0.0);
    printf("%-16s %12.4f %+12.4f %14.4f\n", "float 单精度", soc_f, soc_f - soc_d, max_f);
    printf("%-16s %12.4f %+12.4f %14.4f\n", "Q15 截断",
           (double)q_trunc * 100.0 / Q15_ONE, (double)q_trunc * 100.0 / Q15_ONE - soc_d, max_tr);
    printf("%-16s %12.4f %+12.4f %14.4f\n", "Q15 四舍五入",
           (double)q_round * 100.0 / Q15_ONE, (double)q_round * 100.0 / Q15_ONE - soc_d, max_rd);
    printf("%-16s %12.4f %+12.4f %14.4f\n\n", "Q15 余数反馈",
           (double)q_fb * 100.0 / Q15_ONE, (double)q_fb * 100.0 / Q15_ONE - soc_d, max_fb);

    printf("[2] OCV 反查：同一张 5%% 表，float 插值 vs Q15 定点插值\n");
    printf("%-10s %12s %12s %12s %10s\n", "电压(mV)", "float SOC(%)", "定点 SOC(%)", "差(%SOC)", "差(LSB)");
    const int32_t probe[] = {3300, 3450, 3550, 3700, 3900, 4080};
    double worst = 0.0;
    for (unsigned p = 0; p < (unsigned)(sizeof(probe) / sizeof(probe[0])); p++) {
        double sd = ocv_to_soc_double(probe[p]);
        int32_t sq = ocv_to_soc_q15(probe[p]);
        double sqp = (double)sq * 100.0 / Q15_ONE;
        double diff = sqp - sd;
        if (diff < 0) diff = -diff;
        if (diff > worst) worst = diff;
        printf("%-10d %12.4f %12.4f %+12.4f %10.1f\n",
               probe[p], sd, sqp, sqp - sd, (sqp - sd) / (100.0 / Q15_ONE));
    }
    /* 扫全量程找最大误差 */
    for (int32_t mv = OCV_MV[0]; mv <= OCV_MV[20]; mv++) {
        double sd = ocv_to_soc_double(mv);
        double sqp = (double)ocv_to_soc_q15(mv) * 100.0 / Q15_ONE;
        double diff = sqp - sd;
        if (diff < 0) diff = -diff;
        if (diff > worst) worst = diff;
    }
    printf("  全量程最大反查误差：%.4f%% SOC（≈ %.1f LSB，来自段内整除与四舍五入）\n\n",
           worst, worst / (100.0 / Q15_ONE));

    printf("[3] 两个真实的溢出坑\n");
    /* 坑 1：用 int16 存“百分比 × 328”的 Q15，满电 100% 时溢出 */
    int32_t scale = 328; /* 100% × 328 = 32800 > 32767 */
    int16_t bad = (int16_t)(100 * scale);
    printf("  int16 存 100%%×328 = 32800 -> 实际得到 %d（约 %.1f%%），满电瞬间跳变\n",
           (int)bad, (double)bad / scale);
    /* 坑 2：两个接近满量程的 Q15 值相加，16 位溢出 */
    int16_t a = 30000, b = 30000;
    int16_t wrapped = (int16_t)(a + b);
    int32_t sat = a + b;
    if (sat > 32767) sat = 32767;
    printf("  Q15 相加 30000+30000 = %d（16 位回绕），饱和处理后 = %d\n",
           (int)wrapped, (int)sat);
    printf("  结论：SOC 用 0..32767 的比例存，不用“百分比×328”；加法前先升到 int32 再饱和。\n");

    return 0;
}
