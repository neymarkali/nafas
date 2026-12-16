#!/usr/bin/env python3
"""Generate Android launcher icons from www/icons/icon-512.png (pure Python, no deps)."""
import struct, zlib, os, sys

SRC = "www/icons/icon-512.png"
OUT_BASE = "android/app/src/main/res"

SIZES = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}

def read_png(path):
    with open(path, "rb") as f:
        data = f.read()
    assert data[:8] == b"\x89PNG\r\n\x1a\n", "not a png"
    pos = 8
    width = height = bit_depth = color_type = None
    idat = b""
    while pos < len(data):
        (length,) = struct.unpack(">I", data[pos:pos+4]); pos += 4
        typ = data[pos:pos+4]; pos += 4
        chunk = data[pos:pos+length]; pos += length
        pos += 4  # crc
        if typ == b"IHDR":
            width, height, bit_depth, color_type, comp, filt, interlace = struct.unpack(">IIBBBBB", chunk)
            assert bit_depth == 8 and interlace == 0, "unsupported png"
            assert color_type in (2, 6), "need rgb/rgba"
        elif typ == b"IDAT":
            idat += chunk
        elif typ == b"IEND":
            break
    raw = zlib.decompress(idat)
    channels = 4 if color_type == 6 else 3
    stride = width * channels
    prev = bytearray(stride)
    pixels = bytearray(width * height * channels)
    i = 0
    for y in range(height):
        filt = raw[i]; i += 1
        row = bytearray(raw[i:i+stride]); i += stride
        for x in range(stride):
            left = row[x-channels] if x >= channels else 0
            up = prev[x]
            upleft = prev[x-channels] if x >= channels else 0
            val = row[x]
            if filt == 0:
                pass
            elif filt == 1:
                val = (val + left) & 0xff
            elif filt == 2:
                val = (val + up) & 0xff
            elif filt == 3:
                val = (val + ((left + up) // 2)) & 0xff
            elif filt == 4:
                p = left + up - upleft
                pa = abs(p - left); pb = abs(p - up); pc = abs(p - upleft)
                if pa <= pb and pa <= pc:
                    pred = left
                elif pb <= pc:
                    pred = up
                else:
                    pred = upleft
                val = (val + pred) & 0xff
            row[x] = val
        pixels[y*stride:(y+1)*stride] = row
        prev = row
    return width, height, channels, bytes(pixels)

def write_png(path, w, h, rgba_bytes):
    def chunk(typ, data):
        return struct.pack(">I", len(data)) + typ + data + struct.pack(">I", zlib.crc32(typ + data) & 0xffffffff)
    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
    stride = w * 4
    raw = bytearray()
    for y in range(h):
        raw.append(0)
        raw += rgba_bytes[y*stride:(y+1)*stride]
    idat = zlib.compress(bytes(raw), 9)
    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n")
        f.write(chunk(b"IHDR", ihdr))
        f.write(chunk(b"IDAT", idat))
        f.write(chunk(b"IEND", b""))

def main():
    if not os.path.exists(SRC):
        print("source missing", file=sys.stderr); sys.exit(1)
    w, h, ch, px = read_png(SRC)
    if ch == 3:
        rgba = bytearray(w*h*4)
        for i in range(w*h):
            rgba[i*4] = px[i*3]
            rgba[i*4+1] = px[i*3+1]
            rgba[i*4+2] = px[i*3+2]
            rgba[i*4+3] = 255
        px = bytes(rgba)
    for folder, size in SIZES.items():
        outdir = os.path.join(OUT_BASE, folder)
        os.makedirs(outdir, exist_ok=True)
        out = bytearray(size*size*4)
        for yy in range(size):
            for xx in range(size):
                sx = int(xx * w / size)
                sy = int(yy * h / size)
                si = (sy*w + sx)*4
                oi = (yy*size + xx)*4
                out[oi:oi+4] = px[si:si+4]
        for name in ("ic_launcher.png", "ic_launcher_round.png"):
            write_png(os.path.join(outdir, name), size, size, bytes(out))
    print("generated icons")

if __name__ == "__main__":
    main()
