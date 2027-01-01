// Draws the 1080×1920 share card in the browser, so Arabic titles use the phone's own fonts.
export const CARD = { width: 1080, height: 1920 };

export type CardContent = { title: string; price: string; place: string; link: string; qr: CanvasImageSource; image: HTMLImageElement | null };

// A canvas may only read pictures from this site, so anything else goes through the image proxy.
export function sameSiteSrc(photo: string, origin: string): string {
  const url = new URL(photo, origin);
  return url.origin === origin ? url.href : `/_next/image?url=${encodeURIComponent(url.href)}&w=1080&q=75`;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image failed'));
    img.src = src;
  });
}

// Splits text into at most `max` lines that fit; the last line ends with … when cut.
export function wrapLines(measure: (s: string) => number, text: string, width: number, max: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (measure(next) <= width || !line) line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  const cut = lines.length > max;
  const out = lines.slice(0, max);
  if (cut || measure(out[out.length - 1]) > width) {
    let last = out[out.length - 1];
    while (last.length > 1 && measure(`${last}…`) > width) last = last.slice(0, -1);
    out[out.length - 1] = `${last}…`;
  }
  return out;
}

export function drawShareCard(canvas: HTMLCanvasElement, c: CardContent) {
  canvas.width = CARD.width;
  canvas.height = CARD.height;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('no canvas');
  const font = (size: number, weight = 700) => `${weight} ${size}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;

  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, CARD.width, CARD.height);
  g.fillStyle = '#1e3a8a';
  g.fillRect(0, 0, CARD.width, 1080);
  if (c.image) {
    // Cover the square, keeping the middle of the photo.
    const side = Math.min(c.image.naturalWidth, c.image.naturalHeight);
    g.drawImage(c.image, (c.image.naturalWidth - side) / 2, (c.image.naturalHeight - side) / 2, side, side, 0, 0, 1080, 1080);
  } else {
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.font = font(180, 900);
    g.fillText('Suqly', 540, 600);
  }

  g.textAlign = 'center';
  g.direction = /[\u0600-\u06FF]/.test(c.title) ? 'rtl' : 'ltr';
  g.fillStyle = '#111827';
  g.font = font(60);
  let y = 1180;
  for (const line of wrapLines((s) => g.measureText(s).width, c.title, 980, 2)) {
    g.fillText(line, 540, y);
    y += 76;
  }
  g.direction = 'ltr';
  g.fillStyle = '#1d4ed8';
  g.font = font(84, 900);
  g.fillText(c.price, 540, y + 40, 980);
  g.fillStyle = '#4b5563';
  g.font = font(42, 500);
  g.fillText(c.place, 540, y + 110, 980);

  g.drawImage(c.qr, 60, 1540, 320, 320);
  g.textAlign = 'left';
  g.fillStyle = '#111827';
  g.font = font(50);
  g.fillText('Scan to see the ad', 420, 1640, 600);
  g.fillStyle = '#4b5563';
  g.font = font(34, 500);
  g.fillText(c.link, 420, 1710, 600);
  g.fillStyle = '#1d4ed8';
  g.font = font(72, 900);
  g.fillText('Suqly', 420, 1820);
}
