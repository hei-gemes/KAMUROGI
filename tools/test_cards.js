// 通常札のテスト：node tools/test_cards.js
// 「ただの上位互換・下位互換」（パワー・キーワード・効果のどれでも負けていて、勝っている所がひとつもない札）の組がないかを調べる
// 変わり札はランダムなので対象外。データの場所を引数で渡すと、別の版の js フォルダも調べられる
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const dir=process.argv[2]||path.join(__dirname,'..','js');
const src=fs.readFileSync(path.join(dir,'data.js'),'utf8').replace("'use strict';",'');
const {C,FOES,ENC,JOBS,STARTERS,fxText}=vm.runInNewContext(src+';({C,FOES,ENC,JOBS,STARTERS,fxText})');

// 効果 a が b と同じか、それより良いか。種類がちがう効果どうしは、比べられない（＝持ち味がちがう）とみなす
// 代償（手札を捨てる・自分の札を喰らう）は、効果がない札より良いとは言い切れない
const cost=f=>!!f&&(!!f.sac||f.t==='P_SAC'||f.t==='P_EAT');
function fxGE(a,b){
 if(!b) return !cost(a);
 if(!a||a.t!==b.t||(a.sac||0)>(b.sac||0)) return false;
 return a.t.endsWith('_GE')?a.n<=b.n:(a.n||0)>=(b.n||0);
}
const covers=(a,b)=>a.p>=b.p&&b.k.every(k=>a.k.includes(k))&&fxGE(a.fx,b.fx);

const bad=[],ids=Object.keys(C);
for(const x of ids) for(const y of ids) if(x!==y&&covers(C[x],C[y])) bad.push(`${C[x].n} は ${C[y].n} の上位互換`);
for(const id of ids) if(C[id].fx&&!fxText(C[id].fx)) bad.push(`${C[id].n} の効果の説明文がない`);
// 通常札のきまり：効果つきの札のキーワードは1個まで、効果なしは2個まで。例外は八岐大蛇（キーワード2個＋効果）だけ
for(const id of ids) if(id!=='orochi'&&C[id].k.length>(C[id].fx?1:2)) bad.push(`${C[id].n} のキーワードが多すぎる`);
if(C.orochi.k.length>2) bad.push('八岐大蛇のキーワードは2個まで');
for(const d of [...Object.values(FOES),...STARTERS]) for(const id of d.deck) if(!C[id]) bad.push(`デッキに、ない札がある：${id}`);
// 敵：山札は10枚。どの敵も、どこかのマスで出る（ENC の書きまちがい・入れ忘れを見つける）
for(const [id,f] of Object.entries(FOES)) if(f.deck.length!==10) bad.push(`${f.name}（${id}）の山札が10枚でない`);
const enc=[ENC.first,ENC.zako,ENC.elite,ENC.boss].flat(2);
for(const id of enc) if(!FOES[id]) bad.push(`ENC に、ない敵がある：${id}`);
for(const id of Object.keys(FOES)) if(!enc.includes(id)) bad.push(`どこにも出てこない敵がある：${id}`);
// ザコは面（mask）、エリートとボスは固有の名前（name）と物語の文（desc）を持つ。肩書きは、固有の名前とかぶらない
const zako=[ENC.first,ENC.zako].flat(2),jobs=Object.values(JOBS).map(j=>j.n);
for(const [id,f] of Object.entries(FOES)) if(zako.includes(id)?!f.mask||f.name:!f.name||!f.desc||f.mask) bad.push(`${id} の名前の形がちがう`);
for(const f of Object.values(FOES)) if(f.name&&jobs.includes(f.name.split('面の')[1])) bad.push(`肩書きがザコとかぶっている：${f.name}`);
// ザコの面は7種まで（聞きなれない面を増やさない）。同じ段階の敵どうしでは、面がかぶらない
if(new Set(zako.map(id=>FOES[id].mask)).size>7) bad.push('ザコの面が7種より多い');
for(const l of [ENC.first,...ENC.zako]) if(new Set(l.map(id=>FOES[id].mask)).size!==l.length) bad.push(`同じ段階で面がかぶっている：${l}`);
if(new Set(jobs).size!==jobs.length) bad.push('同じ肩書きが2つある');
for(const j of Object.values(JOBS)) if(!j.n||!j.t) bad.push('肩書きの文がない');
if(bad.length){ console.log(bad.join('\n')); console.log(`NG ${bad.length}件`); process.exit(1); }
console.log(`OK 通常札${ids.length}枚、上位互換の組なし`);
