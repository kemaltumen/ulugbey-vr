import { writeFileSync } from 'node:fs';

const tsvUrl =
  'https://vizier.cfa.harvard.edu/viz-bin/asu-tsv?-source=J/A+A/544/A31/ulughbeg&-out.max=unlimited';
const htmlUrl = 'https://vizier.idia.ac.za/vizier/cat.html?id=J%2fA%2bA%2f544%2fA31';

const tsv = await fetch(tsvUrl);
const tsvText = await tsv.text();
writeFileSync('assets/source/heritage-vr-package/_ulughbeg.tsv', tsvText);
const lines = tsvText.split(/\r?\n/);
const content = lines.filter((line) => line.length > 0 && !line.startsWith('#'));
console.log(
  JSON.stringify({
    status: tsv.status,
    bytes: tsvText.length,
    lines: lines.length,
    contentLines: content.length,
    sample: content.slice(0, 8),
  }),
);

const html = await fetch(htmlUrl);
const htmlText = await html.text();
writeFileSync('assets/source/heritage-vr-package/_cat.html', htmlText);
const hrefs = [...htmlText.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
console.log(JSON.stringify({ htmlStatus: html.status, hrefs }));
