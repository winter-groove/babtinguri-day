// SVG 아이콘을 PWA용 PNG로 래스터화 — 아이콘 수정 후 `npm run icons` 실행
import sharp from 'sharp'

const jobs = [
  ['public/icon.svg', 'public/icon-192.png', 192],
  ['public/icon.svg', 'public/icon-512.png', 512],
  ['public/icon-maskable.svg', 'public/icon-maskable-192.png', 192],
  ['public/icon-maskable.svg', 'public/icon-maskable-512.png', 512],
]

for (const [src, out, size] of jobs) {
  await sharp(src, { density: (size / 64) * 72 })
    .resize(size, size)
    .png()
    .toFile(out)
  console.log('✓', out)
}
