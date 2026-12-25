"""Build a portable Windows archive from an explicit file manifest."""
from pathlib import Path
import zipfile,hashlib,re,posixpath
root=Path(__file__).resolve().parents[1]
entries=['LICENSE','README.md','使用说明.md','组件说明.md','日历迁移.md','API.md','release.pub','掌控时间的神.exe','runtime/node.exe',
 'server.mjs','sync.mjs','store.mjs','assistant.mjs','api.mjs','update.mjs',
 'public/app.mjs','public/core.mjs','public/forms.mjs','public/charts.mjs','public/ical-import.mjs','public/transfer.mjs',
 'public/conversation.mjs','public/fitness.mjs','public/life.mjs','public/projects.mjs','public/index.html','public/styles.css',
 'public/life.css','public/icon.png','public/cat.png','public/icons.svg','public/manifest.webmanifest',
 'public/lib/calendar.js','public/lib/lunar.js','public/lib/qr.js','public/lib/ical.mjs',
 'licenses/TimeGod-original.txt','licenses/ical.txt','licenses/lucide-static.txt','licenses/fullcalendar.txt',
 'licenses/lunar-javascript.txt','licenses/node.txt','licenses/qrcode-generator.txt',
 'Build/Clock.cs','Build/build.ps1','Build/clock.ico','Build/release.mjs','Build/package.py','Build/assets.cjs','Build/vendor.py','Build/calendar-library.py',
 'tests/core.mjs','tests/features.mjs','tests/network.mjs','docs/calendar.png','docs/fitness.png','docs/habits.png','docs/review.png','docs/san.png','docs/san-moods.png','docs/san-rules.png','docs/san-trend.png','docs/conversation.png','docs/mobile.png',
 'docs/mobile.md','docs/pair.png','docs/focus.png','docs/investment.png','docs/logs.png','docs/hours.png','docs/tasks.png']

def package_bytes(name, file):
    data=file.read_bytes()
    if name not in ('README.md','docs/mobile.md'):
        return data
    # The portable guides always use the bundled images, even without a connection.
    def bundled(match):
        image=match.group(1)
        if image not in entries:
            raise ValueError('Missing bundled image '+image)
        return posixpath.relpath(image,posixpath.dirname(name) or '.')
    pattern=r'https://gcore\.jsdelivr\.net/gh/BioPeach/TimeGod@[^/\s]+/((?:docs|public)/[\w.-]+\.png)'
    return re.sub(pattern,bundled,data.decode('utf-8')).encode('utf-8')

if __name__=='__main__':
    folder=root/'tmp'
    folder.mkdir(exist_ok=True)
    out=folder/'TimeGod-1.2.4-win-x64.zip'
    with zipfile.ZipFile(out,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for name in entries:
            f=root/name
            if f.resolve()!=f or not f.is_file():raise SystemExit('Invalid input '+name)
            z.writestr(zipfile.ZipInfo(name,(2026,1,1,0,0,0)),package_bytes(name,f),compress_type=zipfile.ZIP_DEFLATED,compresslevel=6)
    with zipfile.ZipFile(out) as z:
        assert z.testzip() is None and z.namelist()==entries
    print(out.name,out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
