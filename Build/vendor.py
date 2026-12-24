"""Fetch pinned browser distributions and licenses. No dependency install scripts."""
import pathlib,urllib.request,json,hashlib,base64,tarfile,io,shutil
root=pathlib.Path(__file__).resolve().parents[1]
for package,ver,files in [
 ('fullcalendar','6.1.19',{'index.global.min.js':'calendar.js'}),
 ('lunar-javascript','1.7.4',{'lunar.js':'lunar.js'}),
 ('qrcode-generator','1.4.4',{'qrcode.js':'qr.js'}),
 ('lucide-static','0.468.0',{'sprite.svg':'sprite.svg'}),
]:
 def dl(url):
  return urllib.request.urlopen(url,timeout=28).read()
 data=json.loads(dl(f'https://registry.npmjs.org/{package}/{ver}'))['dist']
 assert data['tarball'].startswith('https://registry.npmjs.org/')
 buf=dl(data['tarball'])
 assert data['integrity']=='sha512-'+base64.b64encode(hashlib.sha512(buf).digest()).decode()
 t=tarfile.open(fileobj=io.BytesIO(buf))
 for file,dest in files.items():
  (root/('tmp' if dest=='sprite.svg' else 'public/lib')/dest).write_bytes(t.extractfile('package/'+file).read())
 lic=next((n for n in t.getnames() if n.lower() in ('package/license','package/license.md','package/license.txt')),None)
 if lic: (root/'licenses'/(package+'.txt')).write_bytes(t.extractfile(lic).read())
 print(package,ver,data['integrity'],lic)
