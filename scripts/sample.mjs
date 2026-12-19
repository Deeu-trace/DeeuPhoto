import sharp from 'sharp';
import fs from 'node:fs';

export async function sample(file, i, w, h) {
  fs.mkdirSync(file.slice(0,file.lastIndexOf('/')), {recursive:true});
  const palettes = [
    ['#b4cfd6','#f8eee2','#688897','#294452'],
    ['#eeb18c','#f9e3cd','#af7167','#633e50'],
    ['#bacdb8','#ffefd6','#618981','#193e41'],
    ['#666495','#f5c1ad','#564775','#201f40']
  ];
  const [sky,haze,hill,sea]=palettes[i%4];
  const x=20+(i*31)%60, y=20+(i*13)%24;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 100 100" preserveAspectRatio="none">
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${haze}"/></linearGradient>
    <rect width="100" height="100" fill="url(#sky)"/>
    <ellipse cx="${x}" cy="${y}" rx="9" ry="${9*w/h}" fill="#fff6d9"/>
    <path d="M0 50 Q${x} ${y} 100 67V100H0Z" fill="${hill}"/>
    <path d="M0 75 Q${100-x} 78 100 ${y+10}V100H0Z" fill="${sea}"/>
    <path d="M0 80H100 M0 82H100 M0 89H100" stroke="${haze}" opacity=".25" stroke-width=".15"/>
  </svg>`;
  await sharp(Buffer.from(svg)).toFile(file);
}
