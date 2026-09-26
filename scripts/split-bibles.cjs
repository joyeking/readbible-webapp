const fs = require('fs');
const path = require('path');

const biblesDir = path.join(__dirname, '..', 'public', 'bibles');
const booksDir = path.join(biblesDir, 'books');

const files = {
  kjv: 'en_kjv.json',
  web: 'en_web.json',
  asv: 'en_asv.json',
  bbe: 'en_bbe.json',
  dra: 'en_dra.json',
  darby: 'en_darby.json',
  niv: 'en_niv.json',
};

function normalize(name) {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

if (!fs.existsSync(booksDir)) {
  fs.mkdirSync(booksDir, { recursive: true });
}

for (const [translation, filename] of Object.entries(files)) {
  const fullPath = path.join(biblesDir, filename);
  if (!fs.existsSync(fullPath)) {
    console.error(`MISSING ${filename}`);
    continue;
  }
  const bible = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  const outDir = path.join(booksDir, translation);
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }
  let count = 0;
  for (const book of bible) {
    const bookFile = path.join(outDir, `${normalize(book.name)}.json`);
    fs.writeFileSync(
      bookFile,
      JSON.stringify({ name: book.name, chapters: book.chapters }),
    );
    count += 1;
  }
  console.log(`${translation}: ${count} books -> ${outDir}`);
}
console.log('done');
