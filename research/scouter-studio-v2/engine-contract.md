# 共通解析エンジン 0.2 試行契約

対象捕捉（ホスト）→ 不変の対象票 → 解析要求 → 専門アダプター → 根拠付き結果票 → 照合 → 任意の演出窓。演出窓は結果票なしでも使用可能。エンジンは DOM レンダリングや演出窓を持たない。DOM を読むのは UI アダプターに限定。

| 項目 | 0.1 固定版 | 0.2 |
|---|---|---|
| 捕捉 | capture でホスト標本を複製 | select で対象識別票を凍結。対象消失・差替え・版変更時にホストが再捕捉、または画面解除 |
| 解析 | resolve で内部処理 | 独立アダプターをホストが選択 |
| 結果 | accept、一回限り | deliver、対象6項目、要求本人性、同一対象内の最新要求、重複ID、時間窓、根拠欄、誤差欄を検査 |
| 接続 | 同一処理内 | 同一処理内。0.1 と呼び出し互換なし、移行はホスト側で明示 |
| 方式 | 非AI・模擬AI・混合・手動 | deterministic / mock / mixed / manual。模擬は inferred、手動は manual。混合の確定値と解釈はホストが別欄で表現 |

## 最小インターフェース
- `target({id,version,generation,domain,units,coordinateSystem})`：domain は math/code/ui/space、generation は非負整数。各文字情報必須。別領域や単位の同一視禁止。
- `create({clock,maxAgeMs})`：時計は既定 Date.now、鮮度は既定30秒（プロトタイプ値、最適閾値ではない）。
- `engine.select(target)`：同一 ID でも選び直しは新捕捉。結果と未完了要求を無効化。
- `engine.request(mode)`：要求票は操作中にポインタで保持。新規の同一対象要求は既存の未完了要求を supersede し、以前の表示結果をクリア。
- `engine.deliver(request,{id,target,provenance,evidence,acquiredAt,data,error})`：結果 ID、対象票、由来、根拠、ローカル時刻（ms）、JSON 値、任意の非負誤差。由来は observed/computed/inferred/manual/unknown。未測定の定量誤差は null。未知の情報を観測済みとしない。
- `engine.cancel(request)`、`engine.fail(request,reason)`、`engine.state()`。拒否時 `{ok:false,reason}`。例：STALE_TARGET、SUPERSEDED_REQUEST、DUPLICATE_RESULT、PROVENANCE_MISMATCH、RESULT_TARGET_MISMATCH、EXPIRED。拒否は受理済みの正当な結果を上書きしない。
- 数式は二次式のみ。曲線点・現時点の y・微分・区間極値は同じ関数評価。コードは固定教材の正規表現トークン抽出。構文外は警告、参照候補は解決済み依存関係ではない。UI は宣言と実測 DOMRect・中心ヒットを別管理。3D は軸平行箱の接触・重なり・水平断面で、耐力や CAD 正本ではない。
- 同一 JS プロセス内の契約。情報取得権限、誠実な時刻入力、真正な根拠、永続性、署名、認証、外部通信、操作発行、AI実性能を保証しない。JS非対応時は静的版を利用。
