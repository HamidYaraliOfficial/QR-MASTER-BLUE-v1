// Generates independent barcode fixtures with bwip-js (node) for scanner tests
import bwipjs from 'bwip-js';import fs from 'node:fs';
fs.mkdirSync('tests/fixtures',{recursive:true});
const L=[['code93','code93','CODE93'],['codabar','rationalizedCodabar','A12345B'],['upce','upce','04252614'],['ean8','ean8','96385074'],['upca','upca','036000291452'],['code39','code39','HELLO 39'],['itf','interleaved2of5','12345670'],['ean13','ean13','4006381333931'],['code128','code128','ABC-123'],['datamatrix','datamatrix','Hello DM'],['pdf417','pdf417','Hello PDF417'],['aztec','azteccode','Hello Aztec'],['qr','qrcode','https://example.com/test']];
for(const[n,b,t]of L){const o={bcid:b,text:t,scale:3,paddingwidth:12,paddingheight:12};if(!['datamatrix','pdf417','azteccode','qrcode'].includes(n)){o.height=14;o.includetext=true}
fs.writeFileSync(`tests/fixtures/${n}.png`,await bwipjs.toBuffer(o));fs.writeFileSync(`tests/fixtures/${n}.txt`,t)}
