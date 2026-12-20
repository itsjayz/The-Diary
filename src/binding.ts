import type { FlipBook } from "./vendor/flipbook/core/FlipBook";
import {
  Mesh,
  TorusGeometry,
  MeshStandardMaterial,
  MeshBasicMaterial,
  CanvasTexture,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";

export const ringRadius = 0.085;
export const ringHeights = [0.438, 0.063, -0.288];

// Visual adapter for happyqu/flipbook at 7c99069.
const ringTilt = 1.29;

export function bind(flip: FlipBook, cover: HTMLImageElement) {
  const book = flip.book;
  for (const sheet of [book.turningLeft, book.turningRight]) {
    sheet.mesh.material.uniforms.uRingTilt = { value: ringTilt };
    sheet.mesh.material.needsUpdate = true;
  }
  for (const page of [book.leftPage, book.rightPage]) {
    page.material.alphaTest = 0.5;
    page.material.needsUpdate = true;
  }
  const metal = new MeshStandardMaterial({
    color: 0xc9c6bf,
    metalness: 0.36,
    roughness: 0.2,
  });
  const hoop = new TorusGeometry(ringRadius, 0.0065, 16, 80);
  for (const y of ringHeights) {
    const ring = new Mesh(hoop, metal);
    ring.rotation.x = ringTilt;
    ring.position.set(0, y, -0.002);
    book.group.add(ring);
    // The template clears depth before drawing the active sheet. Render
    // the near half of each hoop in that pass to keep the spine visible.
    const arc = new Mesh(
      new TorusGeometry(ringRadius, 0.0065, 16, 40, Math.PI),
      metal,
    );
    arc.layers.set(1);
    ring.add(arc);
  }
  const ribbon = document.createElement("canvas");
  ribbon.width = 90;
  ribbon.height = 186;
  const ctx = ribbon.getContext("2d")!;
  ctx.drawImage(cover, 292, 1018, 90, 186, 0, 0, 90, 186);
  const pixels = ctx.getImageData(0, 0, 90, 186);
  for (let i = 0; i < pixels.data.length; i += 4)
    pixels.data[i + 3] = Math.min(
      255,
      Math.max(0, (220 - pixels.data[i + 1]) * 3),
    );
  ctx.putImageData(pixels, 0, 0);
  const map = new CanvasTexture(ribbon);
  map.colorSpace = SRGBColorSpace;
  const tail = new Mesh(
    new PlaneGeometry(0.129, 0.266),
    new MeshBasicMaterial({ map, transparent: true }),
  );
  tail.position.set(0.045, -0.74, -0.005);
  book.group.add(tail);
}
