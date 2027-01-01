#!/usr/bin/env python3
"""Two helpers for a build that is cut into CI jobs.

refit.py fix <src>             bring a tree saved by an earlier run up to date with our own patches
refit.py targets <src> <ninja> the ninja targets of the files our patches touch, to compile first:
                               a mistake of ours then shows in the first hour, and all of them at once
"""
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import patches  # pylint: disable=wrong-import-position
sys.path.pop(0)

_OURS = Path(__file__).resolve().parent.parent / 'patches' / 'extra'
# patches a saved tree may lack: what shows that it does
_LATER = (
    ('029-names-of-159.patch', 'third_party/blink/renderer/platform/fonts/font_cache.cc', 'kCreateFontByFamily'),
    ('030-same-answer-everywhere.patch', 'components/ungoogled/fingerprint_data.h', 'kChromeVersions'),
    ('031-text-as-it-is.patch', 'third_party/blink/renderer/modules/canvas/canvas2d/base_rendering_context_2d.cc', 'clientrects_noise_x'),
    ('032-edges-of-this-screen.patch', 'ui/display/display_util.cc', 'int bottom = 48;'),
)
_IDL = 'third_party/blink/renderer/core/dom/element.idl'


def fix(src, patch_bin=None):
    """Safe to run on any tree: does only what the tree still lacks."""
    src = Path(src)
    for name, file, old in _LATER:
        if old in (src / file).read_text(encoding='utf-8'):
            patches.apply_patches([_OURS / 'local' / name], src, patch_bin_path=patch_bin)
            print('refit: applied', name)
    # Without it a computer that has no graphics card has no WebGL either; a real Chrome draws it in software
    args = src / 'out' / 'Default' / 'args.gn'
    text = args.read_text(encoding='utf-8')
    if 'enable_swiftshader=false' in text:
        args.write_text(text.replace('enable_swiftshader=false', 'enable_swiftshader=true'), encoding='utf-8')
        print('refit: software WebGL switched on')
    # An attribute no real Chrome has, on every element: a page could tell the engine by it
    idl = src / _IDL
    lines = idl.read_bytes().splitlines(keepends=True)
    kept = [line for line in lines if b'fakeShadowRoot' not in line]
    if len(kept) != len(lines):
        idl.write_bytes(b''.join(kept))
        print('refit: fakeShadowRoot removed from element.idl')


def targets(src, ninja):
    """Every .cc our patches touch that this platform's build knows, as ninja's "<source>^"."""
    names = set()
    for folder in ('fingerprint', 'local'):
        for path in (_OURS / folder).glob('*.patch'):
            names.update(re.findall(r'(?m)^\+\+\+ (?:b/)?(\S+\.cc)\b', path.read_text(encoding='utf-8')))
    # not part of the browser
    names = sorted(name for name in names if not name.startswith('headless/'))
    while names:
        run = subprocess.run([str(ninja), '-C', 'out/Default', '-n'] + [f'../../{name}^' for name in names],
                             cwd=str(src), capture_output=True, encoding='utf-8', errors='replace', check=False)
        if run.returncode == 0:
            break
        said = (run.stdout[-2000:] + run.stderr[-2000:]).replace('\\', '/')
        gone = [name for name in names if f"'../../{name}'" in said or f"'../../{name}^'" in said]
        if not gone:
            raise RuntimeError('ninja refused the check: ' + said)
        print('refit: not in this build:', *gone, file=sys.stderr)
        names = [name for name in names if name not in gone]
    if not names:  # ninja without a target would build everything there is
        raise RuntimeError('none of our files is in this build')
    return [f'../../{name}^' for name in names]


if __name__ == '__main__':
    if sys.argv[1] == 'fix':
        fix(Path(sys.argv[2]))
    else:
        print('\n'.join(targets(Path(sys.argv[2]), sys.argv[3])))
