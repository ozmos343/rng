# og image for rng.casuconsulto.click — 1200x630, project style.
from PIL import Image, ImageDraw, ImageFont

W, H = 1200, 630
BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

img = Image.new("RGB", (W, H), "#f4f1e8")
d = ImageDraw.Draw(img)

# chaotic blocks in the tool's palette
d.rectangle([0, 0, 1200, 90], fill="#f5c518")
d.rectangle([0, 540, 1200, 630], fill="#e63b2e")
d.rectangle([880, 150, 1140, 420], fill="#f5c518")
d.rectangle([900, 170, 1120, 400], fill="#141311")
# little browser-chrome dots
for i, c in enumerate(["#ff5f57", "#febc2e", "#28c840"]):
    d.ellipse([70 + i * 34, 28, 70 + i * 34 + 22, 50], fill=c)
d.text((180, 24), "rng.casuconsulto.click", font=ImageFont.truetype(BOLD, 30), fill="#141311")

d.text((70, 150), "RNG", font=ImageFont.truetype(BOLD, 190), fill="#141311")
d.text((70, 350), "RANDOM WEBSITE", font=ImageFont.truetype(BOLD, 72), fill="#141311")
d.text((70, 430), "GENERATOR", font=ImageFont.truetype(BOLD, 72), fill="#e63b2e")
d.text((70, 555), "roll a website, then destroy it", font=ImageFont.truetype(REG, 34), fill="#ffffff")
d.text((905, 250), "?", font=ImageFont.truetype(BOLD, 130), fill="#f5c518")

img.save("/home/hatch/workspace/vercel-apps/rng/og-image.png", "PNG")
print("saved og-image.png", img.size)
