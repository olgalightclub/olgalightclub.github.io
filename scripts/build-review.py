"""Prepare a local static preview. No deployment or hosting identity is created."""
from pathlib import Path
import shutil,json
root=Path(__file__).resolve().parents[1]
dist=root/'dist'
if dist.exists():shutil.rmtree(dist)
dist.mkdir()
for src in root.iterdir():
 if src.name in {'spravochnik','marina-lessons','assets','codes','about','blog','community','cookies','library','magic-camp','my-codes','privacy','refunds','tarotschool-model','team','terms'}:
  shutil.copytree(src,dist/src.name)
 elif src.suffix in {'.html','.js','.txt','.xml'} or src.name in {'CNAME','.nojekyll'}:
  shutil.copy2(src,dist/src.name)
config=root/'.openai/hosting.json';config.parent.mkdir(exist_ok=True)
config.write_text(json.dumps({'static':{'directory':'dist'}}))
print('Local review prepared:',dist)

(dist/'review.html').write_text('<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Проверка макета Olga Light</title><style>body{margin:0;background:#edf2f4;font:16px Arial;color:#174744}.toolbar{padding:14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}button{padding:10px 14px;border:1px solid #aac6c8;background:white;border-radius:6px;color:#174744;font:inherit;cursor:pointer}button[aria-pressed=true]{background:#174744;color:white}iframe{display:block;width:390px;height:900px;border:0;background:#fcfbf8;margin:0 auto;box-shadow:0 0 0 1px #cad5d6}.stage{overflow:auto;padding:10px 0 30px}.notice{padding:0 14px;margin:0;font-size:14px}</style></head><body><div class="toolbar"><b>Olga Light: макет для проверки</b><button data-width="320" aria-pressed="false">320 px</button><button data-width="390" aria-pressed="true">Телефон 390 px</button><button data-width="768" aria-pressed="false">Планшет 768 px</button><button data-width="1024" aria-pressed="false">1024 px</button><button data-width="1440" aria-pressed="false">Компьютер 1440 px</button><a href="/">Открыть без рамки</a></div><p class="notice">Рабочая версия для согласования. Основной сайт пока не изменён. Юридические страницы помечены как черновики.</p><div class="stage"><iframe src="/" title="Макет сайта Olga Light"></iframe></div><script>document.querySelectorAll(\'[data-width]\').forEach(b=>b.onclick=()=>{document.querySelector(\'iframe\').style.width=b.dataset.width+\'px\';document.querySelectorAll(\'[data-width]\').forEach(x=>x.setAttribute(\'aria-pressed\',x===b))})</script></body></html>')
