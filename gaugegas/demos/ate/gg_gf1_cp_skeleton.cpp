/* gg_gf1_cp_skeleton.cpp —— CP 程序骨架（C++ / SmarTest 风格）
 *
 * 这不是可独立编译的完整程序：Program 是平台封装（SmarTest / IG-XL / 自研框架），
 * 真实项目里由测试机 SDK 提供。保留它是为了让读者看清 CP 程序的分层：
 *   程序本体只负责「加载配置 -> 上电 -> 逐 site 跑测试块 -> 出数据」，
 *   流程、限值、向量全部外置成文本。
 */
#include "gg_gf1_pinmap.h"        /* pin 定义与通道映射 */
#include "gg_gf1_testblocks.h"    /* 每个测试项 = 一个 TEST_BLOCK */

int main() {
  Program program;
  program.loadFlow("gg_gf1_cp.flow");      /* 流程文本：可 diff、可评审 */
  program.loadLimits("limits.json");       /* 限值外置，改限值不重编译 */
  program.loadVectors("gg_gf1_scan.stil");  /* DFT 交付的扫描向量 */
  program.powerUpSequence();               /* VBAT -> VDD -> 通信上拉 */
  if (!program.dibSelfTest()) return 2;    /* DIB ID / 继电器 / 地电位自检 */

  for (int site = 0; site < program.sites(); ++site) {
    if (!program.contactCheck(site)) {
      program.bin(site, BIN_CONTACT); continue;   /* 接触失败不进入测量 */
    }
    program.runSuite(site, "DC_SUITE");    /* OFFSET / GAIN / VBAT / ISLEEP */
    program.runSuite(site, "AC_SUITE");    /* LFO 频率、通信时序 */
    program.runSuite(site, "SCAN_SUITE");  /* STIL 向量 + MBIST */
  }
  program.dumpSTDF("lot25a_w01.stdf");     /* 原始数据进 STDF，可追溯 */
  return 0;
}
