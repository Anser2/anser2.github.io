#!/usr/bin/env python3
"""Add a photo, GIF or short video to the Extras page, or take one off.

    python3 tools/add_capture.py ~/Downloads/lake.heic
    python3 tools/add_capture.py IMG_0157.mov --name "A squirrel and its lunch"
    python3 tools/add_capture.py --remove squirrel-and-its-lunch

It makes small copies in captures/ and lists them in captures/list.json, newest first.
The copies carry no location, date, device name or sound. The original is not changed.
The caption is the file name, unless --name gives one.

Needs ffmpeg, Pillow, and pillow-heif for iPhone photos.
"""
import argparse, base64, hashlib, io, json, re, subprocess, sys, tempfile
from pathlib import Path

from PIL import Image, ImageCms, ImageOps

try:
    import pillow_heif
    pillow_heif.register_heif_opener()
except ImportError:
    pass

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'captures'
LIST = OUT / 'list.json'
CLIPS = {'.mov', '.mp4', '.m4v', '.webm', '.gif', '.avi', '.mkv'}
CAMERA_WORDS = re.compile(r'\d+|e|img|dsc|dscn|dscf|pxl|vid|mvimg|image|video|photo|screenshot|screen|shot|recording|whatsapp|at|am|pm', re.I)
CLIP_LIMIT = 4_000_000

# The site's five browns, darkest first, and the grid that spreads them into dots
TONES = [(29, 22, 17), (77, 53, 39), (143, 98, 67), (207, 174, 135), (246, 237, 220)]
BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]


def pixels(im, long_side):
    """A tiny five-tone PNG of the picture, for it to develop from."""
    grey = im.convert('L')
    grey.thumbnail((long_side, long_side), Image.LANCZOS)
    grey = ImageOps.autocontrast(grey, cutoff=2)
    w, h = grey.size
    out = Image.new('P', (w, h))
    out.putpalette([v for tone in TONES for v in tone])
    out.putdata([
        min(4, int(v / 255 * 4 + (BAYER[(i // w % 4) * 4 + i % w % 4] + 0.5) / 16))
        for i, v in enumerate(grey.tobytes())
    ])
    f = io.BytesIO()
    out.save(f, 'PNG', bits=4)
    return f.getvalue()


def load_photo(path):
    im = ImageOps.exif_transpose(Image.open(path))
    profile = im.info.get('icc_profile')
    if profile:
        srgb = ImageCms.createProfile('sRGB')
        mode = 'RGB' if im.mode in ('RGB', 'RGBA', 'P') else im.mode
        im = ImageCms.profileToProfile(im.convert(mode), ImageCms.ImageCmsProfile(io.BytesIO(profile)), srgb, outputMode='RGB')
    # a fresh image, so nothing from the original file can come along
    clean = Image.new('RGB', im.size)
    clean.paste(im.convert('RGB'))
    return clean


def save_jpeg(im, path, long_side):
    im = im.copy()
    im.thumbnail((long_side, long_side), Image.LANCZOS)
    im.save(path, quality=82, optimize=True, progressive=True)


def ffmpeg(*args):
    run = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', *map(str, args)], capture_output=True, text=True)
    if run.returncode:
        sys.exit(run.stderr)


def save_clip(src, dst):
    info = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(src)], capture_output=True, text=True).stderr
    video = re.search(r'Video:.*', info)
    if not video:
        sys.exit(f'{src.name} has no video in it')
    # iPhone HDR would look washed out without this
    hdr = 'zscale=t=linear:npl=203,tonemap=hable:desat=0,zscale=p=bt709:t=bt709:m=bt709:r=tv,' if re.search(r'arib-std-b67|smpte2084', video[0]) else ''
    for side, crf in ((1080, 27), (900, 30), (720, 33)):
        fit = f"scale='trunc(iw*min(1,{side}/max(iw,ih))/2)*2':'trunc(ih*min(1,{side}/max(iw,ih))/2)*2':flags=lanczos"
        ffmpeg('-i', src, '-map', '0:v:0', '-an', '-map_metadata', -1, '-map_chapters', -1, '-vf', f'{hdr}{fit},format=yuv420p',
               '-c:v', 'libx264', '-preset', 'slow', '-crf', crf, '-movflags', '+faststart', '-fflags', '+bitexact', dst)
        if dst.stat().st_size <= CLIP_LIMIT:
            return
    print(f'Note: this clip is still {dst.stat().st_size / 1e6:.1f} MB. A shorter one would load faster.')


def check_clean(path):
    data = path.read_bytes()
    for mark in (b'Exif\0', b'com.apple', b'http://ns.adobe.com', b'ISO6709', b'\xa9xyz'):
        if mark in data:
            path.unlink()
            sys.exit(f'{path.name} still carried data from the original, so it was not added')


def add(src, name, key):
    entries = json.loads(LIST.read_text()) if LIST.exists() else []
    name = name or src.stem.replace('_', ' ').strip()
    if all(CAMERA_WORDS.fullmatch(w) for w in re.findall(r'[^\W\d_]+|\d+', name)):
        sys.exit(f'"{src.name}" is a camera name. Give a caption with --name')
    key = key or hashlib.sha256(src.read_bytes()).hexdigest()[:16]
    if any(e['key'] == key for e in entries):
        print('Already on the page:', name)
        return
    words = [w for w in re.findall(r'[a-z0-9]+', name.lower()) if w not in ('a', 'an', 'the')]
    slug = base = '-'.join(words[:6]) or 'capture'
    n = 2
    while any(e['id'] == slug for e in entries):
        slug, n = f'{base}-{n}', n + 1

    OUT.mkdir(exist_ok=True)
    entry = {'id': slug, 'name': name, 'key': key}
    clip = src.suffix.lower() in CLIPS
    if clip:
        save_clip(src, OUT / f'{slug}.mp4')
        with tempfile.TemporaryDirectory() as tmp:
            ffmpeg('-i', OUT / f'{slug}.mp4', '-frames:v', 1, f'{tmp}/first.png')
            im = Image.open(f'{tmp}/first.png').convert('RGB')
        entry['clip'] = f'captures/{slug}.mp4'
    else:
        im = load_photo(src)
        save_jpeg(im, OUT / f'{slug}-large.jpg', 1800)
        entry['large'] = f'captures/{slug}-large.jpg'
    save_jpeg(im, OUT / f'{slug}.jpg', 1000)
    (OUT / f'{slug}-pixels.png').write_bytes(pixels(im, 120))
    entry |= {
        'small': f'captures/{slug}.jpg', 'width': im.width, 'height': im.height, 'pixels': f'captures/{slug}-pixels.png',
        'tiny': 'data:image/png;base64,' + base64.b64encode(pixels(im, 40)).decode(),
    }
    for f in files(entry):
        check_clean(f)
    save([entry, *entries])
    print(f'Added "{name}":', ', '.join(f'{f.name} {f.stat().st_size // 1000} KB' for f in files(entry)))


def files(entry):
    return [ROOT / entry[k] for k in ('clip', 'large', 'small', 'pixels') if k in entry]


def remove(slug):
    entries = json.loads(LIST.read_text())
    gone = [e for e in entries if e['id'] == slug]
    if not gone:
        sys.exit(f'Nothing on the page is called {slug}')
    for f in files(gone[0]):
        f.unlink(missing_ok=True)
    save([e for e in entries if e['id'] != slug])
    print('Removed', gone[0]['name'])


def save(entries):
    LIST.write_text(json.dumps(entries, indent=2, ensure_ascii=False) + '\n')


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('file', nargs='?', type=Path)
    p.add_argument('--name', help='caption')
    p.add_argument('--key', help='marks where the original came from, so it is not added twice')
    p.add_argument('--remove', metavar='ID', help='take a capture off the page')
    a = p.parse_args()
    if a.remove:
        remove(a.remove)
    elif a.file:
        add(a.file, a.name, a.key)
    else:
        p.error('give a file to add')
