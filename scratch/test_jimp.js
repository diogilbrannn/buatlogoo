import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const jimp = require('jimp');

console.log('========================================');
console.log('Jimp exports keys:', Object.keys(jimp));
console.log('Type of jimp:', typeof jimp);
if (jimp.Jimp) {
  console.log('Keys of jimp.Jimp:', Object.keys(jimp.Jimp));
  console.log('Type of jimp.Jimp:', typeof jimp.Jimp);
}
console.log('========================================');
