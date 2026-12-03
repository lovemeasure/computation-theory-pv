// Declarations for the program shown in the terminal at the start of the PV (keisan_riron.c).
// 計算する and 書き出す, and main, live in another file (画面.c in the terminal's cc command).
#include <stdint.h>

typedef uint32_t 色;
色 計算する(int t, int p);
void 書き出す(色 画面[]);
