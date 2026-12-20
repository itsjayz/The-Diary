import { ringRadius, ringHeights } from "./binding";
﻿import coverURL from "../Still-slim-cover.png";
import spreadURL from "../Still-slim-pages.png";

async function load(url: string) {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

// Texture coordinates in the two approved flat lays. The binding is rendered separately.
export async function materials() {
  const [cover, spread] = await Promise.all([load(coverURL), load(spreadURL)]);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  canvas.width = 176;
  canvas.height = 176;
  ctx.drawImage(cover, 0, 0, 176, 176, 0, 0, 176, 176);
  document.body.style.backgroundImage = "url(" + canvas.toDataURL() + ")";
  canvas.width = 800;
  canvas.height = 1000;
  function leaf(front: boolean, left = false) {
    ctx.clearRect(0, 0, 800, 1000);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, 800, 1000, left ? [42, 4, 4, 42] : [4, 42, 42, 4]);
    ctx.clip();
    if (front) ctx.drawImage(cover, 276, 141, 700, 873, 0, 0, 800, 1000);
    else ctx.drawImage(spread, left ? 194 : 793, 72, 599, 749, 0, 0, 800, 1000);
    // Sample matching material alongside the photographed hardware.
    for (const y of front ? [150, 450, 730] : [140, 490, 840]) {
      const w = front ? 105 : 99;
      const x = left ? 800 - w : 0;
      const sample = ctx.getImageData(x, y - 116, w, 80);
      const area = ctx.getImageData(x, y - 40, w, 80);
      for (let row = 0; row < 80; row++)
        for (let col = 0; col < w; col++) {
          const weight = Math.min(
            1,
            row / 12,
            (79 - row) / 12,
            (left ? col : w - 1 - col) / 10,
          );
          const offset = (row * w + col) * 4;
          for (let i = offset; i < offset + 3; i++)
            area.data[i] += (sample.data[i] - area.data[i]) * weight;
        }
      ctx.putImageData(area, x, y - 40);
    }
    // Keep each punch on the sheet, including the reverse of a moving page.
    const px = canvas.width;
    const x = (left ? 1 - ringRadius : ringRadius) * px;
    for (const height of ringHeights) {
      const y = canvas.height / 2 - height * px;
      const rim = ctx.createRadialGradient(x, y, 0, x, y, 0.018 * px);
      rim.addColorStop(0, "#100f0e");
      rim.addColorStop(0.74, "#211e1a");
      rim.addColorStop(0.85, front ? "#82796b" : "#746e65");
      rim.addColorStop(1, front ? "#3a3937" : "#d2cdc4");
      ctx.fillStyle = rim;
      ctx.beginPath();
      ctx.arc(x, y, 0.018 * px, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.restore();
    return canvas.toDataURL();
  }
  const front = leaf(true),
    left = leaf(false, true),
    right = leaf(false);
  // The last spread stays free of poem textures for the journal entry.
  return { pages: [front, left, right, left, right, left, right], cover, spread };
}
