// The program shown in the terminal at the start of the PV (C with Japanese identifiers), saved as 計算理論.c.
// The assembly and machine code shown on screen come from compiling this file (see make.sh).
#include "計算理論.h"

void 計算理論(色 画面[]) {
  for (int t = 1; t <= 7290; t++) {
    for (int p = 0; p < 1920 * 1080; p++)
      画面[p] = 計算する(t, p);
    書き出す(画面);
  }
}
