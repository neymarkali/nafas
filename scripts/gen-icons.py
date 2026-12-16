#!/usr/bin/env python3
"""Generate Android launcher icons programmatically (pure Python, no deps)."""
import struct, zlib, os, sys

OUT_BASE = "android/app/src/main/res"
SIZES = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}

def make_icon(size):
    img = bytearray(size * size * 4)
    cx = cy = size / 2.0
    for y in range(size):
        for x in range(size):
            dx = x - cx + 0.5
            dy = y - cy + 0.5
            r = (dx*dx + dy*dy) ** 0.5
            i = (y*size + x)*4
            img[i] = 7; img[i+1] = 19; img[i+2] = 15; img[i+3] = 255
            if 0.78*size/2 <= r <= 0.92*size/2:
                t = (r - 0.78*size/2) / (0.14*size/2)
                img[i] = int(39 + (229-39)*t)
                img[i+1] = int(196 + (185-196)*t)
                img[i+2] = int(133 + (76-133)*t)
            if 0.55*size/2 <= r <= 0.62*size/2:
                img[i] = 39; img[i+1] = 196; img[i+2] = 133
            if r <= 0.22*size/2:
                img[i] = 229; img[i+1] = 185; img[i+2] = 76
    return bytes(img)

def write_png(path, w, h, rgba):
    def chunk(typ, data):
        return struct.pack(">I", len(data)) + typ + data + struct.pack(">I", zlib.crc32(typ + data) & 0xffffffff)
    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
    stride = w * 4
    raw = bytearray()
    for y in range(h):
        raw.append(0)
        raw += rgba[y*stride:(y+1)*stride]
    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n")
        f.write(chunk(b"IHDR", ihdr))
        f.write(chunk(b"IDAT", zlib.compress(bytes(raw), 9)))
        f.write(chunk(b"IEND", b""))

def main():
    for folder, size in SIZES.items():
        outdir = os.path.join(OUT_BASE, folder)
        os.makedirs(outdir, exist_ok=True)
        px = make_icon(size)
        for name in ("ic_launcher.png", "ic_launcher_round.png"):
            write_png(os.path.join(outdir, name), size, size, px)
    print("generated icons")

if __name__ == "__main__":
    main()
