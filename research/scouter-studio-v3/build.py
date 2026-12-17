from pathlib import Path
p=Path(__file__).resolve().parent
v2=(p/'../vpl3repo/research/scouter-studio-v2').resolve()
if not v2.exists(): v2=p/'../scouter-studio-v2'
class Input:
 def __init__(self,n): self.n=n
 def read_text(self):
  n=self.n
  if n=='window.html':
   t=(v2/n).read_text()
   i=t.index('<h3>読み取り比較（参加者用）')
   j=t.index('</section>',i)
   return t[:i]+'<div hidden aria-hidden="true">'+t[i:j]+'</div>'+t[j:]
  if n=='window.js':
   return (v2/n).read_text().replace('stamp(sample(25))',"stamp({title:'演出見本（採点対象外）',text:'41 mm｜根拠：合成図 C-3｜標本'})")
  if n=='host.js':
   return (v2/n).read_text().replace("version:'V2'","version:'V3'").replace("操作可能｜オフライン標本・実AI未接続","操作可能｜第3次・オフライン標本・実AI未接続")
  return (v2/n).read_text()
class Files:
 def __truediv__(self,name):return Input(name)
src=(v2/'make.py').read_text()
src=src.replace('p=Path(__file__).parent','p=files')
src=src.replace('V2','V3').replace("p/'window.html'", "p/'window.html'")
src=src.replace("static=h+", """body=body.replace('<section id="r3">', (p3/'timeline.html').read_text()+'<section id="r3">',1)
body=body.replace('<a href="#r2">読み取り課題へ戻る</a>',(p3/'eval.html').read_text())
body=body.replace('読み取り課題とJSON出力は「走査演出工房」にあります。','読み取り課題と用途別の試行票はこちらです。')
body=body.replace('「走査演出工房」に読み取り課題があります。','「評価・検証工房」に読み取り課題があります。')
static=h+""")
src=src.replace('観測値 25 mm','観測値 41 mm').replace('図A-2（合成）','図C-3（合成）')
src=src.replace("(p/'Scouter-Studio-V3.html').write_text", """static+='<section><h2>第3次：演出と事実を分ける</h2><p>演出時計を巻き戻しても、解析・出典・証拠の状態は巻き戻りません。操作版では「走査演出工房」のタイムラインで再生・停止・時間移動と故障対照を比較できます。</p><p>評価課題は開始前に答えを出さず、中断も記録します。用途別に読みやすさ・美的魅力・没入感を比較します。ただし、誤った情報や警告を隠す問題は美しさで相殺しません。</p><a href="https://github.com/tetsujisugimori-coder/visual-presentation-lab/issues/23#issuecomment-7725402634">「閑話休題」× Math-Art（別の発展案・未実装）</a></section>'
(p3/'Scouter-Studio-V3.html').write_text""")
src=src.replace("(p/'Scouter-Studio-V3-Static.html').write_text","(p3/'Scouter-Studio-V3-Static.html').write_text")
src=src.replace("['engine.js','window.js','host.js'])),", "['engine.js','window.js','host.js'])+'\\n'+(p3/'timeline.js').read_text()+'\\n'+(p3/'eval.js').read_text()+'\\nsetupTimeline();setupEvaluation();'),")
# Preserve canonical V2 HTML while supplying a label for V3's standalone module.
exec(compile(src,'v2-original-make.py','exec'),{'files':Files(),'p3':p,'__file__':str(p/'build.py')})
