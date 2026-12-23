# Builds index.html (a single self-contained file) from src/. Run: python3 build.py
import os
S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'src')
parts=['sfx.js','common.js','merge.js','run.js','sprites.js','fx.js','ui.js','synergy.js','tips.js','runlog.js','bot.js']
t=open(os.path.join(S,'template.html'),encoding='utf-8').read()
js='\n'.join(open(os.path.join(S,f),encoding='utf-8').read() for f in parts)
open(os.path.join(os.path.dirname(S),'index.html'),'w',encoding='utf-8').write(t.replace('{{JS}}',js))
print('built index.html')
