"""Extend Deeu's Song webfont using an original Noto Serif SC variable TTF."""
import argparse
from pathlib import Path
from io import BytesIO

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen

args = argparse.ArgumentParser(description=__doc__)
args.add_argument("source", type=Path)
args.add_argument("text", help="Additional titles to support")
args.add_argument("--write", action="store_true", help="Replace the webfont after verification")
opts = args.parse_args()
target = Path(__file__).resolve().parents[1] / "assets/fonts/notoserifsc.woff2"
original = TTFont(BytesIO(target.read_bytes()))
old = original.getBestCmap()
chars = set(old) | {ord(c) for c in opts.text if not c.isspace()}
print("新增字形", "".join(map(chr, sorted(chars - old.keys()))))
if chars == set(old):
    raise SystemExit(0)

font = TTFont(opts.source)
missing = chars - font.getBestCmap().keys()
if missing:
    raise SystemExit("源文件缺字 " + "".join(map(chr, sorted(missing))))
# Subset before instancing to avoid processing unrelated glyph variations.
options = subset.Options()
options.layout_features = ["*"]
sub = subset.Subsetter(options=options)
sub.populate(unicodes=chars)
sub.subset(font)
instantiateVariableFont(font, {"wght": original["OS/2"].usWeightClass}, inplace=True)
font.flavor = "woff2"
buf = BytesIO()
font.save(buf)
result = TTFont(BytesIO(buf.getvalue()))
if not chars.issubset(result.getBestCmap()):
    raise SystemExit("字形校验失败")

def outline(f, code):
    glyphs = f.getGlyphSet()
    glyph = glyphs[f.getBestCmap()[code]]
    pen = DecomposingRecordingPen(glyphs)
    glyph.draw(pen)
    return glyph.width, pen.value

for code in old:
    if outline(original, code) != outline(result, code):
        raise SystemExit("原字形发生变化 " + chr(code))
print(len(old), "→", len(chars), "字形,", len(buf.getvalue()), "bytes")
if opts.write:
    staged = target.with_suffix(".woff2.tmp")
    staged.write_bytes(buf.getvalue())
    staged.replace(target)
