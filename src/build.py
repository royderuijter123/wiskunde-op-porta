import pathlib, base64
d=pathlib.Path(__file__).parent
code=(d/'code.js').read_text()
APP='/* ===== App ===== */'
assert code.count(APP)==1
js=code.replace(APP,(d/'voortgang.js').read_text()+'\n'+APP)
assert '</script' not in js
logo='data:image/png;base64,'+base64.b64encode((d/'logo-pm.png').read_bytes()).decode()
js=js.replace('__LOGO__',logo)
(d.parent/'index.html').write_text((d/'shell.html').read_text().replace('/*__JS__*/',js))
print('ok', len(js))
