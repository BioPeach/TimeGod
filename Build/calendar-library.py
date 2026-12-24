"""Install the pinned ical.js distribution without executing package scripts."""
import base64,hashlib,io,json,pathlib,tarfile,urllib.request
root=pathlib.Path(__file__).resolve().parents[1]
def read(url):
    return urllib.request.urlopen(url,timeout=30).read()
dist=json.loads(read('https://registry.npmjs.org/ical.js/2.2.1'))['dist']
assert dist['tarball'].startswith('https://registry.npmjs.org/ical.js/')
raw=read(dist['tarball'])
assert dist['integrity']=='sha512-'+base64.b64encode(hashlib.sha512(raw).digest()).decode()
print(dist['integrity'])
t=tarfile.open(fileobj=io.BytesIO(raw))
print([k for k in t.getnames() if 'dist/ical' in k or 'LICENSE' in k][:14])
(root/'public/lib/ical.mjs').write_bytes(t.extractfile('package/dist/ical.js').read())
license_path=next(k for k in t.getnames() if k.lower() in ('package/license','package/license.md','package/license.txt'))
(root/'licenses/ical.txt').write_bytes(t.extractfile(license_path).read())
