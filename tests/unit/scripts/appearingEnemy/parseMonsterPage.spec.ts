import { describe, it, expect } from "vitest";
import { parseMonsterPage } from "../../../../scripts/appearingEnemy/parseMonsterPage.mts";

// 元資料（ミルマーナ・空中城のページ）の構造を写した最小の HTML。\u3000 は元資料にある全角スペース
const millmanaLikeHtml = `
<p>
【<b>ミルマーナ</b>】
<br>
<table border=1 bgcolor="#ffffe8">
<tr align="center" bgcolor="#daded8">
 <td>モンスター名<br>LV、武器</td>
 <td>手に入るアイテム</td>
 <td>出現場所</td>
</tr>
<tr>
 <td><b>スライムボンバー\u3000</b><br>63 フィスト</td>
 <td>盗|爆弾<br>落|爆弾 [\u3000\u3000] メタルボールズ\u3000\u3000</td>
 <td>ラゼンの沼\u3000\u3000\u3000</td>
</tr>
<tr>
 <td><b>マンイーター</b><br>62 クロー</td>
 <td>盗|パワークラブ<br>落|パワークラブ 回復果物 鬼灯</td>
 <td>(最初の戦闘)<br>ニエンの森</td>
</tr>
</table>
<p>
【<b>グラウノルン</b>】
<br>
<table border=1 bgcolor="#ffffe8">
<tr>
 <td><b>シーフ</b><br>63 ダガー</td>
 <td>盗|万能薬<br>落|万能薬</td>
 <td>(赤外線に触れる)<br>Ｓ５Ｆ左端の部屋</td>
</tr>
</table>
`;

const castleLikeHtml = `
【<b>空中城・セクション Ｉ<br>】<br>
<table border=1 bgcolor="#ffffe8">
<tr><td colspan=3>
<pre>
＜＜セクションＩの大体のマップ＞＞
</pre>
</td></tr>
<tr>
 <td><b>ブラックスカル</b><br>112ライトフレイル</td>
 <td>盗|爆弾<br>落|爆弾 [\u3000\u3000] 究極の爆弾</td>
 <td>Ｓ#1</td>
</tr>
</table>
`;

describe("parseMonsterPage", () => {
  it("【見出し】ごとに区分を作り、各行のモンスターの欄と出現場所の欄を行に分ける", () => {
    expect(parseMonsterPage(millmanaLikeHtml)).toEqual([
      {
        heading: "ミルマーナ",
        rows: [
          {
            monsterLines: ["スライムボンバー", "63 フィスト"],
            locationLines: ["ラゼンの沼"]
          },
          {
            monsterLines: ["マンイーター", "62 クロー"],
            locationLines: ["(最初の戦闘)", "ニエンの森"]
          }
        ]
      },
      {
        heading: "グラウノルン",
        rows: [
          {
            monsterLines: ["シーフ", "63 ダガー"],
            locationLines: ["(赤外線に触れる)", "Ｓ５Ｆ左端の部屋"]
          }
        ]
      }
    ]);
  });

  it("空中城の書き方の見出し（<br>】）を読み、3 列でない地図の行を読み飛ばす", () => {
    expect(parseMonsterPage(castleLikeHtml)).toEqual([
      {
        heading: "空中城・セクション Ｉ",
        rows: [
          {
            monsterLines: ["ブラックスカル", "112ライトフレイル"],
            locationLines: ["Ｓ#1"]
          }
        ]
      }
    ]);
  });
});
