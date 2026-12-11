/**
 * Builds every icon and splash image from one vector source.
 *
 *   node scripts/generate-assets.mjs
 *
 * Outputs
 *   public/icon.svg, public/icons/*.png, public/favicon-32.png
 *   android/app/src/main/res/mipmap-* / ic_launcher*.png
 *   android/app/src/main/res/drawable* / splash.png
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const res = path.join(root, 'android/app/src/main/res');

const DARK = '#05060a';

/** The mark: a champagne play ring on a near-black glass plate. */
const svg = ({ size = 512, radius = 116, scale = 1, plate = true }) => {
  const emblem = 256; // centre of the emblem inside the 512 viewBox
  const s = scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="plate" cx="26%" cy="12%" r="98%">
      <stop offset="0" stop-color="#262c3b"/>
      <stop offset=".46" stop-color="#10141c"/>
      <stop offset="1" stop-color="${DARK}"/>
    </radialGradient>
    <linearGradient id="gold" x1=".14" y1="0" x2=".86" y2="1">
      <stop offset="0" stop-color="#fbeed2"/>
      <stop offset=".46" stop-color="#e9c98f"/>
      <stop offset="1" stop-color="#c19a58"/>
    </linearGradient>
    <radialGradient id="halo" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#e9c98f" stop-opacity=".34"/>
      <stop offset=".62" stop-color="#e9c98f" stop-opacity=".10"/>
      <stop offset="1" stop-color="#e9c98f" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="sheen" cx="30%" cy="8%" r="70%">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".14"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  ${plate ? `<rect width="512" height="512" rx="${radius}" fill="url(#plate)"/><rect width="512" height="512" rx="${radius}" fill="url(#sheen)"/>` : ''}
  <g transform="translate(${emblem} ${emblem}) scale(${s}) translate(${-emblem} ${-emblem})">
    <circle cx="256" cy="256" r="188" fill="url(#halo)"/>
    <circle cx="256" cy="256" r="140" fill="none" stroke="url(#gold)" stroke-width="21" opacity=".96"/>
    <circle cx="256" cy="256" r="111" fill="none" stroke="#ffffff" stroke-opacity=".12" stroke-width="2"/>
    <path d="M229 194 L345 256 L229 318 Z" fill="url(#gold)"/>
  </g>
</svg>`;
};

/** Circular version, for launchers that crop to a circle. */
const roundSvg = (size, scale = 1) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <defs><clipPath id="c"><circle cx="256" cy="256" r="256"/></clipPath></defs>
  <g clip-path="url(#c)">${svg({ size, radius: 0, scale }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>
</svg>`;

const png = (markup, size) =>
  sharp(Buffer.from(markup)).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

const write = async (file, buffer) => {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, buffer);
  console.log(`  ${path.relative(root, file).replace(/\\/g, '/')}`);
};

// --- Web -------------------------------------------------------------------
console.log('web icons');
const iconSvg = svg({});
await write(path.join(root, 'public/icon.svg'), Buffer.from(iconSvg));

await write(path.join(root, 'public/icons/icon-192.png'), await png(iconSvg, 192));
await write(path.join(root, 'public/icons/icon-512.png'), await png(iconSvg, 512));
await write(path.join(root, 'public/favicon-32.png'), await png(iconSvg, 32));

// Maskable art must survive an aggressive circular crop: full-bleed plate and a
// smaller emblem (the safe zone is the middle 80%).
const maskable = svg({ radius: 0, scale: 0.78 });
await write(path.join(root, 'public/icons/maskable-512.png'), await png(maskable, 512));

// iOS masks the corners itself, so hand it a flat square.
await write(path.join(root, 'public/icons/apple-touch-icon.png'), await png(svg({ radius: 0, scale: 0.88 }), 180));

// --- Android launcher ------------------------------------------------------
console.log('android launcher icons');
const density = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

for (const [name, factor] of Object.entries(density)) {
  const legacy = Math.round(48 * factor);
  const adaptive = Math.round(108 * factor);
  const dir = path.join(res, `mipmap-${name}`);
  await write(path.join(dir, 'ic_launcher.png'), await png(iconSvg, legacy));
  await write(path.join(dir, 'ic_launcher_round.png'), await png(roundSvg(legacy), legacy));
  // 108dp canvas, emblem kept inside the 72dp safe zone.
  await write(
    path.join(dir, 'ic_launcher_foreground.png'),
    await png(svg({ radius: 0, scale: 0.62, plate: false }), adaptive),
  );
}

// --- Android splash --------------------------------------------------------
console.log('android splash screens');

const splash = (width, height) => {
  const mark = Math.round(Math.min(width, height) * 0.2);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <radialGradient id="room" cx="50%" cy="42%" r="72%">
      <stop offset="0" stop-color="#12161f"/>
      <stop offset="1" stop-color="${DARK}"/>
    </radialGradient>
    <radialGradient id="warm" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#e9c98f" stop-opacity=".14"/>
      <stop offset="1" stop-color="#e9c98f" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#room)"/>
  <ellipse cx="${width / 2}" cy="${height / 2}" rx="${mark * 1.9}" ry="${mark * 1.9}" fill="url(#warm)"/>
  <image x="${width / 2 - mark / 2}" y="${height / 2 - mark / 2}" width="${mark}" height="${mark}"
    href="data:image/svg+xml;base64,${Buffer.from(svg({ radius: 0, scale: 1 })).toString('base64')}"/>
</svg>`;
};

const splashSizes = {
  drawable: [720, 1280],
  'drawable-port-mdpi': [320, 480],
  'drawable-port-hdpi': [480, 800],
  'drawable-port-xhdpi': [720, 1280],
  'drawable-port-xxhdpi': [960, 1600],
  'drawable-port-xxxhdpi': [1280, 1920],
  'drawable-land-mdpi': [480, 320],
  'drawable-land-hdpi': [800, 480],
  'drawable-land-xhdpi': [1280, 720],
  'drawable-land-xxhdpi': [1600, 960],
  'drawable-land-xxxhdpi': [1920, 1280],
};

for (const [dir, [width, height]] of Object.entries(splashSizes)) {
  const buffer = await sharp(Buffer.from(splash(width, height)))
    .png({ compressionLevel: 9 })
    .toBuffer();
  await write(path.join(res, dir, 'splash.png'), buffer);
}

// Adaptive-icon background colour (was pure white).
await write(
  path.join(res, 'values/ic_launcher_background.xml'),
  Buffer.from(`<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">${DARK}</color>
</resources>
`),
);

// The legacy vector plate shipped with a teal grid; keep a plain dark plate.
await write(
  path.join(res, 'drawable/ic_launcher_background.xml'),
  Buffer.from(`<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path android:fillColor="${DARK}" android:pathData="M0,0h108v108h-108z" />
</vector>
`),
);

console.log('done');
