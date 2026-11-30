#!/usr/bin/env node
/**
 * Salin CONCERTS dan ARTIST_IMAGES dari app.js repo web ke src/data/concerts.ts.
 * ARTIST_SOCIALS, SETLISTS, dan SPOTIFY_ARTISTS (bagian bawah concerts.ts) tidak diubah.
 *
 * Pakai: npm run sync [-- ../list-concert-tour-claude/app.js]
 * Lalu: npx tsc --noEmit && eas update --branch preview --message "sync data konser" --environment preview
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const webPath = path.resolve(process.argv[2] || path.join(__dirname, '../../list-concert-tour-claude/app.js'));
const outPath = path.join(__dirname, '../src/data/concerts.ts');

const web = fs.readFileSync(webPath, 'utf8');
const concerts = vm.runInNewContext('(' + web.match(/const CONCERTS = (\[[\s\S]*?\n\]);/)[1] + ')', {});
const imgBlock = web.match(/const ARTIST_IMAGES = \{([\s\S]*?)\n\};/)[1];
const images = [...imgBlock.matchAll(/'([^']+)':\s*WEB_BASE \+ '(\/images\/[^']+)'/g)].map(m => [m[1], m[2]]);

const q = s => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n') + "'";
const arr = a => '[' + a.map(q).join(', ') + ']';
const date = d => `new Date('${d.toISOString().slice(0, 10)}')`;

// 'past' di web dihitung dari tanggal oleh isPast di app, jadi di sini jadi 'confirmed'.
const entry = c => {
  const status = c.confirmStatus === 'past' ? 'confirmed' : c.confirmStatus;
  const L = [
    `    id: ${q(c.id)},`, `    artist: ${q(c.artist)},`, `    tour: ${q(c.tour)},`,
    `    genre: ${q(c.genre)}, emoji: ${q(c.emoji)},`, `    dates: ${arr(c.dates)},`, `    rawDate: ${date(c.rawDate)},`,
  ];
  if (c.endDate) L.push(`    endDate: ${date(c.endDate)},`);
  L.push(
    `    time: ${q(c.time)},`, `    venue: ${q(c.venue)},`, `    city: ${q(c.city)},`, `    promotor: ${q(c.promotor)},`,
    `    ticketPlatform: ${q(c.ticketPlatform)},`, `    ticketUrl: ${q(c.ticketUrl)},`, `    priceRange: ${q(c.priceRange)},`,
    `    priceMin: ${c.priceMin}, priceMax: ${c.priceMax},`, `    ticketCategories: [`,
    ...c.ticketCategories.map(t => `      { name: ${q(t.name)}, price: ${q(t.price)} },`),
    `    ],`, `    confirmStatus: ${q(status)}, hot: ${c.hot},`,
  );
  if (c.rumorDetail) L.push(`    rumorDetail: ${q(c.rumorDetail)},`);
  if (c.lineup) L.push(`    lineup: ${arr(c.lineup)},`);
  L.push(`    description: ${q(c.description)},`, `    sources: ${arr(c.sources)},`);
  return '  {\n' + L.join('\n') + '\n  },';
};

const old = fs.readFileSync(outPath, 'utf8');
const tail = old.slice(old.indexOf('export const ARTIST_SOCIALS'));
const today = new Date().toISOString().slice(0, 10);

const head = `/**
 * concerts.ts — Mobile App
 *
 * SOURCE OF TRUTH: app.js dari list-concert-tour-claude (web)
 * Bagian CONCERTS dan ARTIST_IMAGES dibuat oleh scripts/sync-from-web.js, jangan diedit manual.
 * Image diambil langsung dari web: https://www.list-concert-tour.web.id/images/[id].jpeg
 *
 * Last synced: ${today}
 */
import { Concert } from '../types';
const WEB_BASE = 'https://www.list-concert-tour.web.id';
// Image URLs dari web (source of truth)
export const ARTIST_IMAGES: Record<string, string> = {
${images.map(([id, p]) => `  ${q(id)}: \`\${WEB_BASE}${p}\`,`).join('\n')}
};
// Status 'past' di web = 'confirmed' di sini (past dihitung dari tanggal oleh isPast).
export const CONCERTS: Concert[] = [
${concerts.map(entry).join('\n')}
];
`;
fs.writeFileSync(outPath, head + tail);
console.log(`concerts ${concerts.length}, images ${images.length}, synced ${today}`);
