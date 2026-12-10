"""src/ をまとめて、配る用の1ファイル quiz-maker.html を作る"""
import pathlib, re, json, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent / 'tools'))
import samples
root = pathlib.Path(__file__).parent
src = root / 'src'
order = ['util.js', 'icons.js', 'db.js', 'tips.js', 'audio.js', 'audio2.js', 'audio3.js', 'sound.js', 'kb.js', 'lib.js', 'editor.js', 'play.js', 'io.js', 'tut.js', 'app.js']
css = (src / 'style.css').read_text(encoding='utf-8')
# 画面の文字の大きさ（設定）：font-size を --uis でかける
css = re.sub(r'font-size:(\d+)px', r'font-size:calc(\1px*var(--uis,1))', css)
js = 'const SAMPLE_SETS=' + json.dumps(samples.sets(), ensure_ascii=False) + ';\n' + '\n'.join((src / f).read_text(encoding='utf-8') for f in order)
html = (src / 'index.html').read_text(encoding='utf-8').replace('/*CSS*/', css).replace('/*JS*/', js)
(root / 'quiz-maker.html').write_text(html, encoding='utf-8')
# GitHub Pages 用（https://nochi-jpg.github.io/quiz-maker/ で開く）
(root / 'index.html').write_text(html, encoding='utf-8')
print('built', len(html.encode('utf-8')), 'bytes')
