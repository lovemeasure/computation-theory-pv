#define _POSIX_C_SOURCE 200809L
#include "計算理論.h"
#include "build/source.h"
#include <errno.h>
#include <fcntl.h>
#include <setjmp.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <sys/wait.h>
#include <unistd.h>

enum { PIXELS = 1920 * 1080, BYTES = PIXELS * 3 };
static unsigned char rgb[BYTES];
static 色 screen[PIXELS];
static FILE *decoder, *encoder;
static pid_t decoder_pid = -1, encoder_pid = -1;
static int limit = 7290, written;
static jmp_buf finished;

static int reap(pid_t pid) {
  int status;
  if (pid <= 0) return 0;
  while (waitpid(pid, &status, 0) < 0) {
    if (errno != EINTR) return 1;
  }
  return !WIFEXITED(status) || WEXITSTATUS(status) != 0;
}

static void fail(const char *message) {
  fprintf(stderr, "エラー: %s\n", message);
  if (decoder_pid > 0) kill(decoder_pid, SIGTERM);
  if (encoder_pid > 0) kill(encoder_pid, SIGTERM);
  if (decoder) fclose(decoder);
  if (encoder) fclose(encoder);
  reap(decoder_pid);
  reap(encoder_pid);
  exit(EXIT_FAILURE);
}

/* シェルを介さず引数を渡す。空白・引用符を含むパスも扱える。 */
static FILE *start(char *const args[], int reading, pid_t *pid) {
  int fds[2];
  if (pipe(fds) < 0) fail("pipeを作れません");
  if (fcntl(fds[0], F_SETFD, FD_CLOEXEC) < 0 ||
      fcntl(fds[1], F_SETFD, FD_CLOEXEC) < 0) fail("fcntl失敗");
  *pid = fork();
  if (*pid < 0) fail("fork失敗");
  if (*pid == 0) {
    /* 親で無視したSIGPIPEを子では通常の動作へ戻す。 */
    signal(SIGPIPE, SIG_DFL);
    if (dup2(fds[reading ? 1 : 0], reading ? STDOUT_FILENO : STDIN_FILENO) < 0)
      _exit(127);
    close(fds[0]);
    close(fds[1]);
    execvp(args[0], args);
    perror("ffmpeg");
    _exit(127);
  }
  close(fds[reading ? 1 : 0]);
  FILE *stream = fdopen(fds[reading ? 0 : 1], reading ? "rb" : "wb");
  if (!stream) fail("fdopen失敗");
  return stream;
}

色 計算する(int t, int p) {
  /* t=1 が入力の第0フレーム。1枚だけ保持し、全編をメモリに展開しない。 */
  if (p == 0) {
    if (t != written + 1) fail("フレームの順序が不正です");
    if (fread(rgb, 1, BYTES, decoder) != BYTES)
      fail("入力動画が短いか、RGBへの復号に失敗しました");
  }
  const unsigned char *v = rgb + 3 * p;
  return ((色)v[0] << 16) | ((色)v[1] << 8) | v[2];
}

void 書き出す(色 画面[]) {
  for (int p = 0; p < PIXELS; p++) {
    rgb[3 * p] = (unsigned char)(画面[p] >> 16);
    rgb[3 * p + 1] = (unsigned char)(画面[p] >> 8);
    rgb[3 * p + 2] = (unsigned char)画面[p];
  }
  if (fwrite(rgb, 1, BYTES, encoder) != BYTES) fail("動画の書き込みに失敗しました");
  written++;
  if (written == 1 || written % 30 == 0 || written == limit)
    fprintf(stderr, "\r計算中: %d / %d フレーム", written, limit);
  /* 画面に出る関数は変えず、確認用の短縮実行だけここで戻る。 */
  if (written == limit && limit < 7290) longjmp(finished, 1);
}

int main(int argc, char **argv) {
  const char *input = "../video/out/keisan-riron.mp4";
  const char *output = "keisan-riron.mkv";
  if (argc == 2 && strcmp(argv[1], "--source") == 0) {
    return fwrite(source, 1, sizeof source - 1, stdout) != sizeof source - 1;
  }
  if (argc > 4) {
    fprintf(stderr, "使い方: %s [入力動画 [出力.mkv [フレーム数1..7290]]]\n", argv[0]);
    return EXIT_FAILURE;
  }
  if (argc > 1) input = argv[1];
  if (argc > 2) output = argv[2];
  if (argc > 3) {
    char *end;
    errno = 0;
    long n = strtol(argv[3], &end, 10);
    if (errno || end == argv[3] || *end || n < 1 || n > 7290)
      fail("フレーム数は1..7290の整数で指定してください");
    limit = (int)n;
  }
  /* 計算に先立ち、埋め込まれたソースを標準出力へ確実に出す。 */
  if (fwrite(source, 1, sizeof source - 1, stdout) != sizeof source - 1 || fflush(stdout))
    fail("ソースの出力に失敗しました");
  struct stat st;
  if (stat(input, &st) || !S_ISREG(st.st_mode)) fail("入力動画がありません");
  if (lstat(output, &st) == 0 || errno != ENOENT)
    fail("出力先が既に存在するか、アクセスできません（上書きしません）");
  char count[16], duration[32];
  snprintf(count, sizeof count, "%d", limit);
  snprintf(duration, sizeof duration, "%.6f", limit / 30.0);
  char *decode_args[] = {"ffmpeg", "-v", "error", "-nostdin", "-i", (char *)input,
    "-map", "0:v:0", "-vf", "scale=1920:1080,fps=30", "-frames:v", count,
    "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1", NULL};
  char *encode_args[] = {"ffmpeg", "-v", "error", "-nostdin", "-n",
    "-f", "rawvideo", "-pix_fmt", "rgb24", "-video_size", "1920x1080",
    "-framerate", "30", "-i", "pipe:0", "-i", (char *)input,
    "-map", "0:v:0", "-map", "1:a:0?", "-c:v", "ffv1", "-level", "3",
    "-pix_fmt", "bgr0", "-c:a", "copy", "-t", duration,
    "-f", "matroska", (char *)output, NULL};
  signal(SIGPIPE, SIG_IGN);
  decoder = start(decode_args, 1, &decoder_pid);
  encoder = start(encode_args, 0, &encoder_pid);
  if (setjmp(finished) == 0) 計算理論(screen);
  int bad = fclose(encoder) != 0;
  encoder = NULL;
  bad |= fclose(decoder) != 0;
  decoder = NULL;
  bad |= reap(decoder_pid);
  bad |= reap(encoder_pid);
  if (bad) {
    fprintf(stderr, "\nffmpegが失敗しました。出力は未完成です。\n");
    return EXIT_FAILURE;
  }
  fprintf(stderr, "\n完了: %s (%dフレーム)\n", output, written);
  return EXIT_SUCCESS;
}
