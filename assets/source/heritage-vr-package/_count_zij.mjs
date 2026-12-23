import { readFileSync } from 'node:fs';

const text = readFileSync('assets/source/heritage-vr-package/_ulughbeg.tsv', 'utf8');
const rows = text
  .split(/\r?\n/)
  .filter((line) => /^\s*\d+/.test(line));
const parsed = rows.map((line) => {
  const cols = line.split('\t');
  return {
    u: Number(cols[0]),
    copied: (cols[1] ?? '').trim() === 'c',
    hip: (cols[11] ?? '').trim(),
    flag: (cols[12] ?? '').trim(),
    elon: (cols[7] ?? '').trim(),
    elat: (cols[8] ?? '').trim(),
    dist: (cols[18] ?? '').trim(),
  };
});
const ids = parsed.map((row) => row.u);
console.log(
  JSON.stringify({
    count: parsed.length,
    first: parsed[0],
    last: parsed[parsed.length - 1],
    sequential: ids.every((id, index) => id === index + 1),
    copied: parsed.filter((row) => row.copied).length,
    missingHip: parsed.filter((row) => row.hip.length === 0).length,
  }),
);
