# Scouter Studio V5
Windows: 展開して START-SCOUTER.cmd。iPhone: Scouter-Studio-V5-Static.html。操作版のプレビューが動かない場合は静的版へ。
開発: `python build.py`。入力 v4.html は #27 の固定HTMLで SHA-256 682aed2802fd57055ab0a396c3f6de5b65a555f4f3efac7206ad73b602ea8d6a。GitHub版で同梱されていなければ前工程固定版から取得して v4.html に配置する。オフライン再開用ZIPには同じ固定入力を含む。
`node host.cjs` は別のDOMなしホスト。`node evidence/review-core.cjs core.js` は独立コア審査。HTML原票は evidence/browser-final.json。ブラウザー自動化は別途Playwrightと対応エンジンが必要。Windowsの通常閲覧には不要。
再開用bundleはオフラインV5ソースの独立スナップショット。履歴正本はGitHub Draft。旧ブランチの完全ミラーではない。
