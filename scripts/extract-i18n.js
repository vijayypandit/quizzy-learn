const fs = require('fs');
const code = fs.readFileSync('scratch_bundle.js', 'utf8');

// Find where English/Hindi text dictionaries are defined
const idx = code.indexOf('livePartnerOffers');
if (idx !== -1) {
  // Let's print out the surrounding 3000 characters
  console.log('--- SURROUNDING TRANSLATION OBJECT ---');
  console.log(code.substring(Math.max(0, idx - 1500), idx + 2500));
}
