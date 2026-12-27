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
entries += [
    'Build/Widgets.cs',
    'Build/iphone-calendar.js',
    'Build/iphone-entry.mjs',
    'Build/iphone-home.js',
    'Build/iphone-studio.js',
    'Build/iphone-update.js',
    'Build/iphone.js',
    'Build/iphone.mjs',
    'Build/moods.mjs',
    'Build/phone-bridge.js',
    'Build/phone-shell.js',
    'docs/anniversary.png',
    'docs/appearance.png',
    'docs/archive.png',
    'docs/backup.png',
    'docs/bad-day.png',
    'docs/bad-detail.png',
    'docs/birthday-cover.png',
    'docs/birthday-edit.png',
    'docs/calendar-check.png',
    'docs/calendar-import.png',
    'docs/confirm.png',
    'docs/conflict.png',
    'docs/connect.png',
    'docs/dot-connect.png',
    'docs/dot-ready.png',
    'docs/shift-note.png',
    'docs/reminder-center.png',
    'docs/edit-conflict.png',
    'docs/model-settings.png',
    'docs/paired-network.png',
    'docs/review-followup.png','docs/review-distribution.png',
    'docs/first.png',
    'docs/holiday-source.png',
    'docs/holiday-strip.png',
    'docs/holidays.png',
    'docs/install.md',
    'docs/investment-chart.png',
    'docs/iphone-file.png',
    'docs/iphone-pair.png',
    'docs/log-day.png',
    'docs/new-entry.png',
    'docs/phone-prefs.png',
    'docs/phone-setup.png',
    'docs/phone-update.png',
    'docs/projects.png',
    'docs/runtime-file.png',
    'docs/say.png',
    'docs/unpack.png',
    'docs/updates.png',
    'docs/webdav.png',
    'docs/widget-calendar.png',
    'docs/widget-cat.png',
    'docs/widget-design.png',
    'docs/widget-medium.png',
    'docs/widget-record.png',
    'docs/widget-slots.png',
    'holiday-source.mjs',
    'holiday-update.mjs',
    'iPhone/TimeGod.js',
    'licenses/tweetnacl.txt',
    'moods/cat-0.ico',
    'moods/cat-1.ico',
    'moods/cat-2.ico',
    'moods/cat-3.ico',
    'moods/cat-4.ico',
    'moods/cat-5.ico',
    'moods/cat-6.ico',
    'moods/cat-7.ico',
    'moods/cat-8.ico',
    'moods/cat-9.ico',
    'pocket-server.mjs',
    'public/apple-touch-icon.png',
    'public/cat-0.png',
    'public/cat-1.png',
    'public/cat-2.png',
    'public/cat-3.png',
    'public/cat-4.png',
    'public/cat-5.png',
    'public/cat-6.png',
    'public/cat-7.png',
    'public/cat-8.png',
    'public/cat-9.png',
    'public/cat-home.html',
    'public/cat-home.js',
    'public/cover-art.mjs',
    'public/cover-ui.mjs',
    'public/covers.mjs',
    'public/holiday-seed.mjs',
    'public/holidays.mjs',
    'public/iphone-install.js',
    'public/iphone.html',
    'public/lib/nacl-fast.min.js',
    'public/moods.mjs',
    'public/phone.mjs',
    'public/pocket-ui.mjs',
    'public/pocket.css',
    'public/pocket.mjs',
    'public/records.mjs',
    'public/studio.css',
    'public/sw.js',
    'public/widget-art.mjs',
    'public/widget-studio.mjs',
    'tests/assistant-read.mjs',
    'tests/independent.mjs',
    'tests/iphone.mjs',
    'tests/pocket.mjs',
    'widgets.mjs',
    'TimeGodWidgets.exe',
    *[f'docs/mood-{day}.png' for day in range(16,23)],
    'docs/crash.png','docs/crash-detail.png','docs/crash-comfort.png',
]

def package_bytes(name, file):
    data=file.read_bytes()
    if not name.endswith('.md'):
        return data
    # GitHub uses versioned images. The portable guides must work without a network.
    def local_image(match):
        image=match.group(1)
        if image not in entries:
            raise ValueError('Missing documentation image '+image)
        return posixpath.relpath(image,posixpath.dirname(name) or '.')
    pattern=r'https://gcore\.jsdelivr\.net/gh/BioPeach/TimeGod@[^/\s]+/(docs/[a-z0-9-]+\.png)'
    return re.sub(pattern,local_image,data.decode('utf8')).encode('utf8')

if __name__=='__main__':
    folder=root/'tmp'
    folder.mkdir(exist_ok=True)
    out=folder/'TimeGod-1.3.6-win-x64.zip'
    with zipfile.ZipFile(out,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for name in entries:
            f=root/name
            if f.resolve()!=f or not f.is_file():raise SystemExit('Invalid input '+name)
            z.writestr(zipfile.ZipInfo(name,(2026,1,1,0,0,0)),package_bytes(name,f),compress_type=zipfile.ZIP_DEFLATED,compresslevel=6)
    with zipfile.ZipFile(out) as z:
        assert z.testzip() is None and z.namelist()==entries
    print(out.name,out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
