#ifndef KEISAN_RIRON_H
#define KEISAN_RIRON_H
#include <stdint.h>

typedef uint32_t 色;
色 計算する(int t, int p);
void 書き出す(色 画面[]);
void 計算理論(色 画面[]);
#endif
