from __future__ import annotations

import argparse
import math
import shutil
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw

FPS = 24
DURATION = 6
TOTAL_FRAMES = FPS * DURATION


def mix(a: int, b: int, t: float) -> int:
    return round(a + (b - a) * max(0.0, min(1.0, t)))


def gradient(size: tuple[int, int]) -> Image.Image:
    width, height = size
    image = Image.new("RGB", size)
    pixels = image.load()
    for y in range(height):
        t = y / max(1, height - 1)
        color = (mix(18, 94, t), mix(28, 105, t), mix(65, 145, t))
        for x in range(width):
            pixels[x, y] = color
    return image


def render_frame(size: tuple[int, int], frame: int) -> Image.Image:
    width, height = size
    scale = min(width / 720, height / 1280)
    image = gradient(size)
    draw = ImageDraw.Draw(image, "RGBA")
    progress = frame / max(1, TOTAL_FRAMES - 1)

    for i in range(34):
        x, y = (i * 97 + 31) % width, (i * 173 + 47) % int(height * .52)
        r = max(1, round(2 * scale))
        draw.ellipse((x, y, x+r, y+r), fill=(220, 235, 255, 150))

    mx, my, mr = width*.78, height*.17, 34*scale
    for ring in range(5, 0, -1):
        r = mr * (1 + ring*.18)
        draw.ellipse((mx-r, my-r, mx+r, my+r), fill=(255, 225, 150, 9))
    draw.ellipse((mx-mr, my-mr, mx+mr, my+mr), fill=(255, 232, 177, 255))

    def hill(points, color):
        pts = [(int(x*width + progress*.10*width), int(y*height)) for x, y in points]
        draw.polygon(pts + [(width, height), (0, height)], fill=color)

    hill([(-.2,.54),(.12,.31),(.34,.55),(.55,.36),(.82,.57),(1.1,.35)], (49,77,117,255))
    hill([(-.2,.66),(.18,.46),(.42,.68),(.68,.43),(1.08,.67)], (34,92,91,255))
    hill([(-.2,.78),(.2,.62),(.48,.78),(.77,.59),(1.1,.79)], (22,67,65,255))
    draw.rectangle((0, int(height*.73), width, height), fill=(18,43,49,255))
    draw.polygon([(width*.42,height),(width*.58,height),(width*.55,height*.76),(width*.49,height*.76)],
                 fill=(87,91,82,255))

    ox, oy = width*(.58-progress*.12), height*(.64-progress*.045)
    pulse = 1 + .10*math.sin(frame*.22)
    orb = 17*scale*pulse
    for ring in range(4, 0, -1):
        r = orb*(1+ring*.55)
        draw.ellipse((ox-r,oy-r,ox+r,oy+r), fill=(255,205,90,15))
    draw.ellipse((ox-orb,oy-orb,ox+orb,oy+orb), fill=(255,218,112,255))

    bob = math.sin(frame*.32)*4*scale
    cx, cy = width*.43, height*.80+bob
    head = 24*scale
    bw, bh = 46*scale, 68*scale
    draw.ellipse((cx-34*scale,cy-6*scale,cx+32*scale,cy+65*scale), fill=(5,15,25,75))
    draw.rounded_rectangle((cx-bw/2,cy,cx+bw/2,cy+bh), radius=12*scale, fill=(239,129,72,255))
    draw.ellipse((cx-head,cy-2*head,cx+head,cy), fill=(245,194,151,255))
    for ex in (cx-7*scale, cx+7*scale):
        draw.ellipse((ex-2*scale,cy-13*scale,ex+3*scale,cy-8*scale), fill=(22,35,48,255))
    draw.rounded_rectangle((cx-30*scale,cy+13*scale,cx-21*scale,cy+48*scale),
                           radius=4*scale, fill=(65,90,132,255))
    swing = math.sin(frame*.32)*9*scale
    draw.line((cx-10*scale,cy+bh,cx-14*scale+swing,cy+bh+30*scale),
              fill=(25,31,48,255), width=max(2,round(9*scale)))
    draw.line((cx+10*scale,cy+bh,cx+14*scale-swing,cy+bh+30*scale),
              fill=(25,31,48,255), width=max(2,round(9*scale)))
    draw.rectangle((0,0,width-1,height-1), outline=(255,255,255,25), width=2)
    return image.convert("RGB")


def render_video(size: tuple[int, int], destination: Path) -> None:
    if shutil.which("ffmpeg") is None:
        raise RuntimeError("FFmpeg tidak ditemukan.")
    width, height = size
    destination.parent.mkdir(parents=True, exist_ok=True)
    command = ["ffmpeg","-y","-loglevel","error","-f","rawvideo","-vcodec","rawvideo",
               "-pix_fmt","rgb24","-s",f"{width}x{height}","-r",str(FPS),"-i","-",
               "-an","-c:v","libx264","-preset","ultrafast","-pix_fmt","yuv420p",
               "-movflags","+faststart",str(destination)]
    process = subprocess.Popen(command, stdin=subprocess.PIPE)
    try:
        assert process.stdin is not None
        for number in range(TOTAL_FRAMES):
            process.stdin.write(render_frame(size, number).tobytes())
        process.stdin.close()
        code = process.wait()
    except Exception:
        process.kill()
        process.wait()
        raise
    if code:
        raise RuntimeError(f"FFmpeg gagal membuat {destination}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Render prototipe animasi.")
    parser.add_argument("--output-dir", default="output")
    output = Path(parser.parse_args().output_dir)
    render_video((720,1280), output/"preview-vertical.mp4")
    render_video((1280,720), output/"preview-horizontal.mp4")
    print(f"Video selesai: {output.resolve()}")


if __name__ == "__main__":
    main()
