import pathlib, base64
d=pathlib.Path(__file__).parent
BESTANDEN=['code.js']
js='\n'.join((d/f).read_text() for f in BESTANDEN)
assert '</script' not in js
logo='data:image/png;base64,'+base64.b64encode((d/'logo-pm.png').read_bytes()).decode()
js=js.replace('__LOGO__',logo)
(d.parent/'index.html').write_text((d/'shell.html').read_text().replace('/*__JS__*/',js))
print('ok', len(js))
