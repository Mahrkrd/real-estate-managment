const fs = require('fs');
const text = fs.readFileSync('src/locales/ar.json', 'utf8');
const data = JSON.parse(text);
const lines = text.split('\n');

// For each section, find the last key line before closing brace
const sections = ['actions','admin','contracts','dashboard','errors','listings','map','messages','pagination','rentContract','status'];

for (const s of sections) {
  // Find section start
  let sectionLine = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim().startsWith('"' + s + '"') && lines[i].includes('{')) {
      sectionLine = i;
      break;
    }
  }
  if (sectionLine === -1) { console.log(s + ': NOT FOUND'); continue; }
  
  // Find section end by tracking braces
  let depth = 0;
  let endLine = -1;
  for (let i = sectionLine; i < lines.length; i++) {
    for (const ch of lines[i]) {
      if (ch === '{') depth++;
      if (ch === '}') depth--;
    }
    if (depth === 0) { endLine = i; break; }
  }
  
  // Find last non-brace line before end
  let lastKeyLine = endLine - 1;
  while (lastKeyLine > sectionLine && lines[lastKeyLine].trim().match(/^[}\]]/)) lastKeyLine--;
  
  console.log(s + ': L' + (sectionLine+1) + '-L' + (endLine+1) + ', last key at L' + (lastKeyLine+1) + ': ' + lines[lastKeyLine].trim().substring(0, 60));
}
