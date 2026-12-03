# 角の説明の一覧（第19版。文言は第20版に更新、スクショは第19版のまま）

> 制作途中の解説資料です。画像・文言・検証時の指摘には旧版のものが含まれます。公開ソースは第29版です。最新の場面順は[動画ページ](../review/v29/index.html)で確認できます。

画面の角に出る説明（左上のパネルと見出し、右下・右上のラベル）を、出そろった瞬間のスクショで並べたもの。時刻は動画の時刻（冒頭の無音3秒を含む）、拍はPV上の拍。画像は `node scripts/stills.mjs` で書き出した（`corners-img/b<拍>.jpg`）。

- **パネル**：左上。左が項目名（OBJECT・MEMORY・QUESTION・METHOD など）、右が内容
- **ラベル**：右下（ときどき右上）。名前と、CLASS または METHOD

| 時刻 | 拍 | 場所 | 内容 |
| --- | --- | --- | --- |
| 0:18.9 | 41 | 左上 | ERA：紙と鉛筆の時代 |
| 0:28.5 | 66 | 左上 | OBJECT：言語 L ／ DEFINITION：文字列の集合（Σ* の部分集合） |
| 0:34.2 | 81 | 左上 | OBJECT：DFA（決定性有限オートマトン）／ MEMORY：なし ／ QUESTION：2進数 w は 3 の倍数か？ ／ METHOD：状態 ＝ 3で割った余り |
| 0:40.3 | 97 | 左上・右上 | OBJECT：NFA（非決定性有限オートマトン）／ ABILITY：分岐で自分を複製。全ての分岐を同時に試す ／ QUESTION：最後から3文字目は 1 か？ ／ ラベル NFA（CLASS: REGULAR） |
| 0:45.3 | 110 | 左上・右上・右下 | OBJECT：RE（正規表現）／ SYMBOLS ／ 意味「01」のくり返し ／ ラベル RE（CLASS: REGULAR） |
| 0:51.0 | 125 | 左上・右上 | 証明：正規言語の3つの表し方は同値 ／ 正規表現 → NFA ／ 右上に3つの関係の三角形（トンプソンの構成法） |
| 0:58.3 | 144 | 左上・右上 | OBJECT：ポンピング補題 ／ LANGUAGE：0*1* ／ ラベル 鳩の巣論法（METHOD: PIGEONHOLE PRINCIPLE） |
| 1:01.0 | 151 | 左上 | QUESTION：0ⁿ1ⁿ を DFA で判定できるか？ ／ METHOD：ポンピング補題 |
| 1:07.9 | 169 | 左上・右下 | OBJECT：PDA ／ MEMORY：スタック ／ QUESTION：w は 0ⁿ1ⁿ の形か？ ／ ラベル PDA（CLASS: CONTEXT-FREE） |
| 1:11.9 | 179.5 | 左上・右上・右下 | OBJECT：CFG ／ RULE 1〜3 ／ 意味　算術式の構文を定める文法 ／ ラベル CFG（CLASS: CONTEXT-FREE） |
| 1:13.0 | 182.5 | 左上 | パネル：CFL ／ 文脈自由言語 |
| 1:15.9 | 190 | 左上・右上 | LANGUAGE：w wᴿ ／ PROBLEM：読み終わるまで真ん中がわからない ／ METHOD：複製して、今が「真ん中」かを同時に試す ／ ラベル w wᴿ（CLASS: NOT DETERMINISTIC） |
| 1:18.7 | 197.5 | 右下 | ラベル {0ⁿ1ⁿ}（CLASS: NON-REGULAR） |
| 1:21.0 | 203.5 | 右下 | ラベル {0ⁿ1ⁿ2ⁿ}（CLASS: NOT CONTEXT-FREE） |
| 1:30.4 | 228 | 左上・右下 | OBJECT：チューリングマシン ／ MEMORY：無限のテープ ／ QUESTION：w は 0ⁿ1ⁿ2ⁿ の形か？ ／ METHOD：0・1・2を1個ずつ組で消す ／ ラベル Turing Machine（CLASS: TURING-RECOGNIZABLE） |
| 1:50.3 | 280 | 右上 | DEPTH（万能TMの入れ子の深さ） |
| 2:03.6 | 314.8 | 右下 | ラベル Turing Machine（CLASS: COUNTABLE INFINITY） |
| 2:05.6 | 320 | 右下 | ラベル Quine（CLASS: SELF-REFERENCE） |
| 2:08.2 | 327 | 左上 | QUESTION：このプログラムは、いつか止まるか？ ／ METHOD：背理法 |
| 2:10.2 | 332 | 右上 | 表：機械 Mᵢ に（Mⱼ）を入力した結果 |
| 2:11.3 | 335 | 右上・中央 | 表の説明 ／ ラベル 対角線論法（METHOD: DIAGONALIZATION） |
| 2:25.8 | 373 | 左上 | MAP：言語クラスの包含関係 |
| 2:31.6 | 388 | 中央 | ラベル すべての言語（CLASS: UNCOUNTABLE INFINITY） |
| 2:35.8 | 399 | 左上 | METHOD：多対一帰着（解けない問題を、別の問題に運ぶ） |
| 2:38.8 | 407 | 中央 | ラベル HALT_TM ≤m A_TM（METHOD: 多対一帰着 / MANY-ONE REDUCTION） |
| 2:47.0 | 428.5 | 右下 | ラベル ライスの定理（CLASS: UNDECIDABLE） |
| 2:51.4 | 440 | 右上 | 変数 n ＝ 6 ／ 2⁶ ＝ 64 通り |
| 3:03.3 | 471 | 左上 | P：多項式時間で解ける ／ NP：YES の証拠を多項式時間で検証できる |
| 3:13.6 | 498 | 右上 | ラベル 3SAT ≤p CLIQUE（METHOD: POLY-TIME REDUCTION） |
| 3:18.2 | 510 | 左上 | P ／ NP ／ QUESTION：P と NP は同じか？ |
| 3:22.0 | 520 | 左上 | P = NP なら |
| 3:23.5 | 524 | 左上 | P ≠ NP なら |
| 3:24.7 | 527 | 右下 | ラベル ハミルトン路問題（CLASS: NP-COMPLETE）。以降の NP完全問題も同じ形 |
| 3:29.3 | 539 | 右下 | ラベル グラフ3彩色問題（CLASS: NP-COMPLETE） |
| 3:32.3 | 547 | 右上 | P：最短経路・ソート・素数判定（計算量クラスの輪。NP・PSPACE・EXPTIME と続く） |
| 3:44.9 | 580 | 左上 | P対NP問題 ／ 理論計算機科学で最も重要な未解決問題 |

## スクショ

<table>
<tr><td><img src="corners-img/b41.jpg"><br>0:18.9</td><td><img src="corners-img/b66.jpg"><br>0:28.5</td></tr>
<tr><td><img src="corners-img/b81.jpg"><br>0:34.2</td><td><img src="corners-img/b97.jpg"><br>0:40.3</td></tr>
<tr><td><img src="corners-img/b110.jpg"><br>0:45.3</td><td><img src="corners-img/b125.jpg"><br>0:51.0</td></tr>
<tr><td><img src="corners-img/b144.jpg"><br>0:58.3</td><td><img src="corners-img/b151.jpg"><br>1:01.0</td></tr>
<tr><td><img src="corners-img/b169.jpg"><br>1:07.9</td><td><img src="corners-img/b179.5.jpg"><br>1:11.9</td></tr>
<tr><td><img src="corners-img/b182.5.jpg"><br>1:13.0</td><td><img src="corners-img/b190.jpg"><br>1:15.9</td></tr>
<tr><td><img src="corners-img/b197.5.jpg"><br>1:18.7</td><td><img src="corners-img/b203.5.jpg"><br>1:21.0</td></tr>
<tr><td><img src="corners-img/b228.jpg"><br>1:30.4</td><td><img src="corners-img/b280.jpg"><br>1:50.3</td></tr>
<tr><td><img src="corners-img/b314.8.jpg"><br>2:03.6</td><td><img src="corners-img/b320.jpg"><br>2:05.6</td></tr>
<tr><td><img src="corners-img/b327.jpg"><br>2:08.2</td><td><img src="corners-img/b332.jpg"><br>2:10.2</td></tr>
<tr><td><img src="corners-img/b335.jpg"><br>2:11.3</td><td><img src="corners-img/b373.jpg"><br>2:25.8</td></tr>
<tr><td><img src="corners-img/b388.jpg"><br>2:31.6</td><td><img src="corners-img/b399.jpg"><br>2:35.8</td></tr>
<tr><td><img src="corners-img/b407.jpg"><br>2:38.8</td><td><img src="corners-img/b428.5.jpg"><br>2:47.0</td></tr>
<tr><td><img src="corners-img/b440.jpg"><br>2:51.4</td><td><img src="corners-img/b471.jpg"><br>3:03.3</td></tr>
<tr><td><img src="corners-img/b498.jpg"><br>3:13.6</td><td><img src="corners-img/b510.jpg"><br>3:18.2</td></tr>
<tr><td><img src="corners-img/b520.jpg"><br>3:22.0</td><td><img src="corners-img/b524.jpg"><br>3:23.5</td></tr>
<tr><td><img src="corners-img/b527.jpg"><br>3:24.7</td><td><img src="corners-img/b539.jpg"><br>3:29.3</td></tr>
<tr><td><img src="corners-img/b547.jpg"><br>3:32.3</td><td><img src="corners-img/b580.jpg"><br>3:44.9</td></tr>
</table>
