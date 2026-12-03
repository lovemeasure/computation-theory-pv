# 計算理論【PV】〜この計算はまだ止まらない〜

Sipser『計算理論の基礎』をもとにした、4分の計算理論PVです。
有限オートマトンからチューリングマシン、停止性問題、P vs NPまで。図形・文字・アニメーションをRemotionで作っています。

[![計算理論PVをYouTubeで再生](https://i.ytimg.com/vi/w-qu1TiSrR0/maxresdefault.jpg)](https://www.youtube.com/watch?v=w-qu1TiSrR0)

画像をクリックするとYouTubeで再生できます（4:03）。

- [YouTubeで見る](https://www.youtube.com/watch?v=w-qu1TiSrR0)
- [ニコニコ動画で見る](https://www.nicovideo.jp/watch/sm46983971)
- [動画ページとチャプター](docs/review/v29/index.html)
- [内容解説](docs/guide/README.md)／[パートごとの詳細](docs/guide/parts.md)／[構成表](docs/structure.md)
- [確認用プレーヤーの使い方](tools/review-player/README.md)
- [AIと作った制作方法](docs/making-of/README.md)
- [AI生成のYouTube風コメント](docs/review/v28-comments/index.html)
- [実行できる「計算理論.pv」](c/README.md)

このリポジトリは公開用です。映像コードは第29版。解説と静止画には制作途中の版を含むため、各資料の注記も参照してください。制作中の会話ログ、外部音源、参考動画、完成動画ファイルは含めていません。

## 映像を作る

必要なもの：Node.js 22以降とnpm、Python 3、[uv](https://docs.astral.sh/uv/)、ffmpeg、bc。高画質版の音声エンコードはmacOS専用です。アセンブリの再生成や9言語のクワインの検証には、それぞれのコンパイラ・実行環境が必要です。

1. このリポジトリをcloneします。
2. [BOOTH](https://ucchii0.booth.pm/items/5228076)から「LOGIC MAGIC」の無料版を入手し、`video/public/audio/logic_magic.wav` に置きます。WAV以外ならffmpegなどで変換してください。ファイル名だけを変更しても形式は変換されません。
3. [OtoLogic](https://otologic.jp/free/se/pc-keyboard01.html)から「PCキーボード04」を入手し、次の2ファイルをリポジトリ直下の `PC-Keyboard04/` に置きます。
    - `PC-Keyboard04-04(Single-Mid).mp3`
    - `PC-Keyboard04-08(Enter-Mid).mp3`
4. 次を実行します。

```sh
cd video
npm ci
node scripts/fonts/fetch.mjs
npm run audio
npm run studio
```

`video/public/audio/` がなければ作成してください。フォント取得スクリプトはGoogle Fontsのファイルをローカルに保存します。音源・フォントはGit管理対象外です。

```sh
npm run typecheck                 # 型の確認
npm run render                    # out/keisan-riron.mp4（4:03、1920×1080、30fps）
sh scripts/render-hq.sh            # 高画質版（macOS）
node scripts/stills.mjs out/stills.jpg 64 145 320  # 指定した拍の静止画一覧
```

各スクリプトの冒頭に、用途と必要な環境を書いています。外部素材を含めた作品の公開・利用には、各配布元の条件が適用されます。

制作時のRemotion 4.0.538を固定しています。公開準備時の `npm audit` では間接依存に12件のhighの指摘が残っています。互換範囲で直せる間接依存は更新しましたが、破壊的変更を含む自動修正は適用していません。

## 確認用プレーヤー

リポジトリ直下で起動します。表示されたURLを開き、手元の動画を選ぶかドロップしてください。動画をアップロードする処理はありません。

```sh
node tools/review-player/serve.mjs
```

倍速・コマ送り・画質変更・スマホ表示・流れるコメント・秒数つきメモが使えます。画質変更は解像度の模擬で、配信サイトの圧縮ノイズは再現しません。付属のコメント・投稿者名・いいね数は、AI生成の架空のものです。

## ページを表示する

GitHub上ではMarkdownとソースを読めます。HTMLのページは、上記のローカルサーバーかGitHub Pagesで開けます。動画ページはYouTube公開版を埋め込み、確認用プレーヤーでは手元のファイルを使います。

GitHub Pages用のビルド：

```sh
uv run --with 'Markdown>=3.7,<4' python tools/build-pages.py
python3 -m http.server 8766 --directory _site
```

GitHubの Settings → Pages で Source を GitHub Actions にすると、付属のワークフローでmainの更新時に公開できます。

## ライセンス・クレジット

自作のソースコードは[MITライセンス](LICENSE)です。解説文・静止画は、個別に明示した場合を除きMITの対象に含めません。外部素材と引用の条件は[THIRD_PARTY.md](THIRD_PARTY.md)を参照してください。

- BGM："LOGIC MAGIC" Prod.Ucchii0 — [配布元](https://ucchii0.booth.pm/items/5228076)
- 効果音：OtoLogic — [配布元](https://otologic.jp/free/se/pc-keyboard01.html)
- 参考：Michael Sipser『計算理論の基礎』（共立出版）
- 制作：Claude Opus 5.5 & 愛計

[X（Twitter）](https://x.com/lovemeasure9)
