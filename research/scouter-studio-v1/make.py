from pathlib import Path
import sys


source_root = Path.cwd()
if len(sys.argv) > 1:
    source_root = Path(sys.argv[1])
elif not (source_root / "portal" / "portal.css").is_file():
    source_root = Path(__file__).resolve().parent
output = source_root / "owner"
output.mkdir(exist_ok=True)


def source_path(name):
    legacy = source_root / name
    return legacy if legacy.is_file() else source_root / legacy.name


def read(name):
    return source_path(name).read_text(encoding="utf-8")


def write(name, html):
    (output / name).write_text(html, encoding="utf-8")


base = (
    '<!doctype html><html lang="ja"><head><meta charset="utf-8">'
    '<meta name="viewport" content="width=device-width,initial-scale=1">'
    '<title>Scouter Studio | VPL</title><style>'
)
portal_css = read("portal/portal.css")
scripts = "\n".join(
    read(name)
    for name in ("engine/scouter-engine.js", "theater/theater.js", "portal/portal.js")
)
write(
    "Scouter-Studio.html",
    base + portal_css + read("theater/theater.css") + "</style></head><body>"
    "<noscript><p>操作にはJavaScriptが必要です。静的版 <strong>"
    "Scouter-Studio-Static.html</strong> を開いてください。</p></noscript>"
    + read("portal/frame.html") + "<script>" + scripts + "</script></body></html>",
)

extra = source_path("portal/static-extra.html")
write(
    "Scouter-Studio-Static.html",
    base + portal_css + "</style></head><body>" + read("portal/static.html")
    + (extra.read_text(encoding="utf-8") if extra.is_file() else "")
    + "</body></html>",
)
