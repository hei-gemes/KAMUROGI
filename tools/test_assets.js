// 画像の先読みのテスト：node tools/test_assets.js
// img フォルダの画像が、先読みの一覧（js/assets.js の imgList）にもれなく入っているかと、一覧の画像が実際にあるかを調べる
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,'js',f),'utf8').replace("'use strict';",'');
const intro=read('map.js').match(/const EV_INTRO=\{[\s\S]*?\n\};/)[0];
const list=vm.runInNewContext(`${read('data.js')};${read('rnd.js')};${intro};${read('assets.js')};imgList()`);
const walk=d=>fs.readdirSync(path.join(root,d),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(d+'/'+e.name):e.name.startsWith('.')?[]:[d+'/'+e.name]);
const files=walk('img');
const bad=[...files.filter(f=>!list.includes(f)).map(f=>`先読みの一覧にない：${f}`),...list.filter(f=>!files.includes(f)).map(f=>`ファイルがない：${f}`)];
if(bad.length){ console.log(bad.join('\n')); process.exit(1); }
console.log(`OK：画像${files.length}枚`);
