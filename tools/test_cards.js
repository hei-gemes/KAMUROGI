// 通常札のテスト：node tools/test_cards.js
// 「ただの上位互換・下位互換」（パワー・キーワード・効果のどれでも負けていて、勝っている所がひとつもない札）の組がないかを調べる
// 変わり札はランダムなので対象外。データの場所を引数で渡すと、別の版の js フォルダも調べられる
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const dir=process.argv[2]||path.join(__dirname,'..','js');
const src=fs.readFileSync(path.join(dir,'data.js'),'utf8').replace("'use strict';",'');
const {C,FOES,STARTERS,fxText}=vm.runInNewContext(src+';({C,FOES,STARTERS,fxText})');

// 効果 a が b と同じか、それより良いか。種類がちがう効果どうしは、比べられない（＝持ち味がちがう）とみなす
function fxGE(a,b){
 if(!b) return true;
 if(!a||a.t!==b.t||(a.sac||0)>(b.sac||0)) return false;
 return a.t.endsWith('_GE')?a.n<=b.n:(a.n||0)>=(b.n||0);
}
const covers=(a,b)=>a.p>=b.p&&b.k.every(k=>a.k.includes(k))&&fxGE(a.fx,b.fx);

const bad=[],ids=Object.keys(C);
for(const x of ids) for(const y of ids) if(x!==y&&covers(C[x],C[y])) bad.push(`${C[x].n} は ${C[y].n} の上位互換`);
for(const id of ids) if(C[id].fx&&!fxText(C[id].fx)) bad.push(`${C[id].n} の効果の説明文がない`);
for(const d of [...Object.values(FOES),...STARTERS]) for(const id of d.deck) if(!C[id]) bad.push(`デッキに、ない札がある：${id}`);
if(bad.length){ console.log(bad.join('\n')); console.log(`NG ${bad.length}件`); process.exit(1); }
console.log(`OK 通常札${ids.length}枚、上位互換の組なし`);
