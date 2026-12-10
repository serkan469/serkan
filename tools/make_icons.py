"""Uygulama simgelerini ve iPhone açılış ekranlarını üretir.
Gereksinim: Python 3 + Pillow (pip install pillow). Çalıştır: python tools/make_icons.py
Yazı tipi olarak tools/Baloo2.ttf kullanılır."""
import math, os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = os.path.join(ROOT, "tools", "Baloo2.ttf")
INK = (43, 38, 66)


def font(size, weight=800):
    f = ImageFont.truetype(FONT, size)
    f.set_variation_by_axes([weight])
    return f


def sky(w, h, top=(70, 170, 255), bot=(205, 240, 255)):
    im = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(im)
    for y in range(h):
        t = y / max(1, h - 1)
        d.line([(0, y), (w, y)], fill=tuple(int(top[k] + (bot[k] - top[k]) * t) for k in range(3)))
    return im


def hills(d, w, h, base, lw):
    for b, col, amp, ph in ((base, (150, 222, 115), 0.05, 0.4), (base + 0.09, (100, 196, 84), 0.04, 2.1)):
        pts = [(x, h * b + math.sin(x / w * math.pi * 1.6 + ph) * h * amp) for x in range(-20, w + 30, max(4, w // 200))]
        d.polygon(pts + [(w + 30, h + 10), (-20, h + 10)], fill=col)
        d.line(pts, fill=INK, width=lw, joint="curve")


def icon(size, pad_ratio=0.0):
    S = 1024
    im = sky(S, S)
    d = ImageDraw.Draw(im)
    lw = 22
    # güneş
    d.ellipse((690 - lw, 110 - lw, 900 + lw, 320 + lw), fill=INK)
    d.ellipse((690, 110, 900, 320), fill=(255, 216, 74))
    hills(d, S, S, 0.68, lw)
    # kart (hafif eğik)
    card = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    c = ImageDraw.Draw(card)
    x0, y0, x1, y1 = 170, 250, 854, 760
    c.rounded_rectangle((x0 + 30, y0 + 30, x1 + 30, y1 + 30), 90, fill=INK)
    c.rounded_rectangle((x0, y0, x1, y1), 90, fill=(255, 251, 232), outline=INK, width=lw)
    c.text((512, 445), "Aa", font=font(300, 800), fill=INK, anchor="mm")
    c.text((512, 640), "Ağ · YBS", font=font(110, 700), fill=(226, 70, 128), anchor="mm")
    card = card.rotate(-6, resample=Image.BICUBIC, center=(512, 512))
    im = Image.alpha_composite(im.convert("RGBA"), card).convert("RGB")
    if pad_ratio:  # maskelenebilir simge: içeriği güvenli alana küçült
        inner = int(S * (1 - 2 * pad_ratio))
        bg = sky(S, S)
        bg.paste(im.resize((inner, inner), Image.LANCZOS), ((S - inner) // 2, (S - inner) // 2))
        im = bg
    return im.resize((size, size), Image.LANCZOS)


def splash(w, h):
    im = sky(w, h)
    d = ImageDraw.Draw(im)
    hills(d, w, h, 0.78, max(4, w // 160))
    ic = icon(int(w * 0.36))
    m = Image.new("L", ic.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, ic.width - 1, ic.height - 1), int(ic.width * 0.225), fill=255)
    im.paste(ic, ((w - ic.width) // 2, int(h * 0.33)), m)
    d.text((w / 2, h * 0.33 + ic.height + w * 0.1), "Kelime Kartları", font=font(int(w * 0.085), 800), fill=INK, anchor="mm")
    d.text((w / 2, h * 0.33 + ic.height + w * 0.19), "Kilit ekranında terim kartları", font=font(int(w * 0.045), 600), fill=(61, 74, 106), anchor="mm")
    return im


def main():
    out = os.path.join(ROOT, "icons")
    os.makedirs(out, exist_ok=True)
    icon(180).save(os.path.join(out, "apple-touch-icon.png"))
    icon(192).save(os.path.join(out, "icon-192.png"))
    icon(512).save(os.path.join(out, "icon-512.png"))
    icon(512, pad_ratio=0.1).save(os.path.join(out, "icon-maskable-512.png"))
    # iPhone açılış ekranları (piksel boyutları)
    for w, h in [(1179, 2556), (1290, 2796), (1170, 2532), (1284, 2778), (1125, 2436), (828, 1792), (750, 1334)]:
        splash(w, h).save(os.path.join(out, f"splash-{w}x{h}.png"), optimize=True)
    print("simgeler ve açılış ekranları hazır:", out)


if __name__ == "__main__":
    main()
