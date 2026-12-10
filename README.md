# クイズメーカー（Quiz Maker）

- 配る用：`quiz-maker.html`（このファイル1つをそのまま配る）
- ブラウザで遊ぶ：https://nochi-jpg.github.io/quiz-maker/ （`index.html` は `quiz-maker.html` と同じ中身。build.py が両方作る）
- 仕様書：`SPEC.md`
- 開発：`src/` を直して `python3 build.py` → `quiz-maker.html` ができる
- テスト：`python3 test/click.py kana kana`（もじ：kana/kanji、入力：kana/romaji）で全画面を本物のクリックで回り、はみ出し・かぶりをチェック。`python3 test/tut.py kana` でチュートリアル全章、`python3 test/logic.py` で読みこみ・書き出し・はやおし・時間ぎれを確認
- 音：ノベルメーカー教育版（nochi-jpg/novel-maker）の内蔵BGM・効果音（`src/audio*.js`）を流用
