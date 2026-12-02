#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'fs';
import sharp from 'sharp';

const svgContent = readFileSync('public/icon-512.svg');

// Gerar icon-192.png
await sharp(svgContent)
  .resize(192, 192)
  .png()
  .toFile('public/icon-192.png');

console.log('✓ Gerado icon-192.png');

// Gerar icon-512.png
await sharp(svgContent)
  .resize(512, 512)
  .png()
  .toFile('public/icon-512.png');

console.log('✓ Gerado icon-512.png');

// Gerar icon-maskable-512.png (com padding para maskable)
const maskableSvg = `
<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <rect width="512" height="512" fill="#FFFFFF"/>
  <g transform="translate(51.2, 51.2) scale(0.8)">
    ${svgContent.toString().match(/<svg[^>]*>([\s\S]*)<\/svg>/)[1]}
  </g>
</svg>
`;

await sharp(Buffer.from(maskableSvg))
  .resize(512, 512)
  .png()
  .toFile('public/icon-maskable-512.png');

console.log('✓ Gerado icon-maskable-512.png');
console.log('Ícones PWA gerados com sucesso!');
