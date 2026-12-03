/* ビルド時だけ使う。ソースのUTF-8バイト列をそのまま埋め込む。 */
#include <stdio.h>
int main(void) {
  int c;
  puts("static const unsigned char source[] = {");
  while ((c = getchar()) != EOF) printf("%u,", (unsigned)c);
  puts("0};");
  return ferror(stdin) || ferror(stdout);
}
