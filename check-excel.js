const xlsx = require('xlsx');

const wb = xlsx.readFile('İLAÇ_LİSTESİ.xlsx');
const ws = wb.Sheets[wb.SheetNames[0]];
const data = xlsx.utils.sheet_to_json(ws, { defval: '' });

console.log('\n=== EXCEL DOSYASI ANALİZİ ===\n');
console.log('Toplam satır sayısı:', data.length);
console.log('\nSütun isimleri:');
console.log(Object.keys(data[0]).join('\n'));
console.log('\n\nİlk 3 satır:');
console.log(JSON.stringify(data.slice(0, 3), null, 2));
