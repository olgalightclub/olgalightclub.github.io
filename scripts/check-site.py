from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
import hashlib,json,subprocess
root=Path(__file__).resolve().parents[1]
errors=[]
class Parser(HTMLParser):
 def __init__(self):super().__init__();self.links=[];self.ids=set()
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if 'id' in a:self.ids.add(a['id'])
  if tag=='a':self.links.append(a.get('href',''))
parsers={}
for f in root.rglob('*.html'):
 if '.git' in f.parts or 'dist' in f.parts:continue
 parser=Parser();parser.feed(f.read_text());parsers[f]=parser
for f,parser in parsers.items():
 for href in parser.links:
  u=urlsplit(href)
  if u.scheme or u.netloc:continue
  target=root/unquote(u.path).lstrip('/') if u.path.startswith('/') else f.parent/unquote(u.path)
  if not u.path:target=f
  if target.is_dir():target=target/'index.html'
  if not target.exists():errors.append(f'{f.relative_to(root)}: missing {href}')
  elif u.fragment and target in parsers and u.fragment not in parsers[target].ids:errors.append(f'{f.relative_to(root)}: missing anchor {href}')
base=json.loads((root/'docs/baseline-sha256.json').read_text())
scoped=json.loads((root/'docs/revision-scoped-changes.json').read_text()) if (root/'docs/revision-scoped-changes.json').exists() else {}
for path,digest in base.items():
 if path=='index.html':continue
 actual=hashlib.sha256((root/path).read_bytes()).hexdigest()
 if actual!=digest and actual!=scoped.get(path,{}).get('review_sha256'):errors.append('Protected file changed outside documented revision: '+path)
for rel in ['tarotschool-model/index.html','magic-camp/index.html']:
 previous=Parser();previous.feed(subprocess.check_output(['git','show','origin/main:'+rel],cwd=root,text=True))
 for href in previous.links:
  if href and href not in parsers[root/rel].links:errors.append(rel+': lost production URL '+href)
old=subprocess.check_output(['git','show','ea044c26e961e2b36b488ea721d5575917498abe:index.html'],cwd=root,text=True)
a=Parser();a.feed(old)
b=parsers[root/'magic-camp/index.html']
for href in a.links:
 if urlsplit(href).scheme and href not in b.links:errors.append('Lost original URL: '+href)
for anchor in ['club','about','register','community','subscribe']:
 if anchor not in parsers[root/'index.html'].ids:errors.append('Lost root anchor '+anchor)
assert not errors,'\n'.join(errors)
print(f'PASS: {len(parsers)} HTML pages; internal links and anchors; protected files; original external URLs; historical homepage anchors.')
