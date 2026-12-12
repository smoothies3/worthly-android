"""Bundle local images, fonts, styles and scripts into offline HTML files."""
from pathlib import Path
import base64, json, re

web = Path('web')
def uri(path, mime):
    return 'data:'+mime+';base64,'+base64.b64encode(path.read_bytes()).decode()

html = (web/'index.html').read_text(encoding='utf-8')
style = (web/'style.css').read_text(encoding='utf-8')
style = re.sub(r'url\((fonts/[^)]+)\)',lambda m:'url('+uri(web/m[1],'font/woff2')+')',style)
html = html.replace('<link rel="stylesheet" href="style.css">','<style>'+style+'</style>')
art = {p.stem:uri(p,'image/png') for p in sorted((web/'art').glob('*.png'))}
art.update({p.stem:uri(p,'image/svg+xml') for p in sorted((web/'art').glob('*.svg'))})
html = html.replace('</head>','<script>window.artwork='+json.dumps(art)+'</script></head>')
html = re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+(web/m[1]).read_text(encoding='utf-8')+'</script>', html)
Path('build/assets').mkdir(exist_ok=True,parents=True)
theme='<link rel="stylesheet" href="forest.css">'
light=html.replace(theme,'')
html=html.replace(theme,'<style>'+(web/'forest.css').read_text(encoding='utf-8')+'</style>')
Path('build/assets/Worthly.html').write_text(html,encoding='utf-8')
Path('build/Worthly-light.html').write_text(light,encoding='utf-8')
