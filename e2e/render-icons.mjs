// Renders brand/*.svg into the PNGs that app.json and the stores use.
import sharp from 'sharp';
const b = (f) => new URL(`../brand/${f}`, import.meta.url).pathname;
const a = (f) => new URL(`../assets/${f}`, import.meta.url).pathname;
await sharp(b('icon.svg')).resize(1024, 1024).flatten({ background: '#F4EFE6' }).png().toFile(a('icon.png'));
await sharp(b('icon.svg')).resize(512, 512).flatten({ background: '#F4EFE6' }).png().toFile(a('icon-512.png'));
await sharp(b('icon.svg')).resize(96, 96).png().toFile(a('favicon.png'));
await sharp(b('adaptive-fg.svg')).resize(1024, 1024).png().toFile(a('android-icon-foreground.png'));
await sharp(b('adaptive-mono.svg')).resize(1024, 1024).png().toFile(a('android-icon-monochrome.png'));
await sharp(b('splash.svg')).resize(512, 512).png().toFile(a('splash-icon.png'));
console.log('icons rendered');
