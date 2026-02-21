const fs = require('fs');
const parser = require('@babel/parser');
try {
  const code = fs.readFileSync('c:/Users/Mahir/Herd/real-estate/frontend/src/app/contracts-archive/page.jsx','utf8');
  parser.parse(code, { sourceType: 'module', plugins: ['jsx'] });
  console.log('parsed ok');
} catch (e) {
  console.error('Error message:', e.message);
  if (e.loc) console.error('Location:', e.loc.line, e.loc.column);
  if (e.codeFrame) console.error(e.codeFrame);
}