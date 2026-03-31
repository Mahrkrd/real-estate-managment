const fs = require('fs');
const path = require('path');

try {
  const filePath = path.join(__dirname, 'src/components/OwnerArchivePanel.jsx');
  const c = fs.readFileSync(filePath, 'utf8');
  console.log('File size:', c.length);
  console.log('Has export default:', c.includes('export default'));
  console.log('Has all imports:', c.includes('apiClient') && c.includes('normalizeProperty') && c.includes('Pagination'));
  console.log('Lines:', c.split('\n').length);
} catch (err) {
  console.error('Error:', err.message);
}
