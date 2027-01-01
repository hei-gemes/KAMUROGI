// 復活の呪文のテスト：node tools/test_spell.js
// 1) 出る可能性のある変わり札すべてが、呪文にして元にもどるか  2) 打ちまちがいをはじくか  3) 公開ずみの呪文が、今も同じ札になるか
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const src=['data','rnd','core','map','spell','yakoplus'].map(f=>fs.readFileSync(path.join(__dirname,'..','js',f+'.js'),'utf8').replace("'use strict';",'')).join('\n');
const {rerollOpts,isJack,partsOf,buildCard,kizamiOpts,AURAS,isWeaker,RFX,C,fxText,spellOf,readSpell,rndPool,RND,RND_TIER,SPELL_KANA}=vm.runInNewContext(src+';({rerollOpts,isJack,partsOf,buildCard,kizamiOpts,AURAS,isWeaker,RFX,C,fxText,spellOf,readSpell,rndPool,RND,RND_TIER,SPELL_KANA})',{localStorage:{getItem:()=>null}});

// 公開ずみの呪文。ここが失敗したら、友達やプレイヤーが持っている呪文が使えなくなっている。期待する値を書きかえて通さないこと
const GOLDEN={
 よしにのよめけわ:'shuten~1.0.0.6',やけのしはもしさ:'izanami~1.0.8.6',たてゆもわよたさ:'ushioni~1.16.1.6',ゆすけてすのにみ:'gaki~1.17.20.4'
};

const seen=new Map();
for(const ch of Object.keys(RND)) for(const t of Object.keys(RND_TIER)) for(const id of [...rndPool(ch,t)].flat()){
 const s=spellOf(id);
 assert.equal(s.length,8,id);
 assert.equal(readSpell(s).id,id);
 assert.ok(!seen.has(s)||seen.get(s)===id,'同じ呪文が2つの札に: '+s);
 seen.set(s,id);
}
// 入力のゆれ（空白・カタカナ・濁点・似た字）は直して読む
const [s0,id0]=[...seen][0];
const kata=[...s0].map(c=>String.fromCharCode(c.charCodeAt(0)+0x60)).join('');
for(const x of [s0.slice(0,4)+'　'+s0.slice(4),' '+s0+' ',kata,s0.replace(/[かきくけさしすせたつてとはひふ]/g,c=>(c+'\u3099').normalize('NFC')),s0.replace(/あ/g,'お').replace(/る/g,'ろ').replace(/に/g,'こ')]) assert.equal(readSpell(x).id,id0,x);
for(const x of ['','ひらけごま','阿井上','あ'.repeat(9),'<b>']) assert.ok(readSpell(x).err,x);
// 1文字まちがい・となり同士の入れかえは、ほぼすべてはじく（すりぬけは、まちがい約4000回に1回より少ない）
let n=0,bad=0;
for(const [s,id] of seen) for(let i=0;i<8;i++){
 const k=SPELL_KANA[(SPELL_KANA.indexOf(s[i])+1+(n*7)%31)%32];
 const a=[s.slice(0,i)+k+s.slice(i+1)];
 if(i<7&&s[i]!==s[i+1]) a.push(s.slice(0,i)+s[i+1]+s[i]+s.slice(i+2));
 for(const x of a){ n++; if(readSpell(x).id) bad++; }
}
assert.ok(bad/n<1/4000,`すりぬけ ${bad}/${n}`);
// オーラのある札（10文字）と、通常札に刻んだ札：呪文にして元にもどるか。打ちまちがいをはじくか
const marks=new Set(); let mn=0,mbad=0,kz=0;
for(const base of [...Object.keys(C),...[...seen.values()].filter((_,i)=>i%20===0)]){
 const o=partsOf(base),plain=buildCard(o);
 assert.ok(plain,base); assert.deepEqual([C[plain].p,C[plain].k.length,fxText(C[plain].fx)],[C[base].p,C[base].k.length,fxText(C[base].fx)],base);
 for(const x of kizamiOpts(base)){ kz++; assert.ok(C[x.id].k.length<=3); assert.equal(readSpell(spellOf(x.id)).id,x.id); }
 assert.ok(kizamiOpts(base).length>=2,'刻める力が少ない：'+base);
 // 今の効果と同じもの・弱いだけのものが、候補に並ばない
 for(const x of kizamiOpts(base)) if(x.t.includes('効果')){ assert.notEqual(x.d,fxText(C[base].fx),base); assert.ok(!isWeaker(C[base].fx,C[x.id].fx),base+' '+x.d); }
 for(let m=1;m<=AURAS.length;m++){
  const id=buildCard({...o,m}),s=spellOf(id);
  assert.equal(s.length,10,id); assert.equal(readSpell(s).id,id); assert.ok(!marks.has(s)); marks.add(s);
  assert.equal(readSpell(`${C[id].n}（パワー${C[id].p}） ${s.slice(0,5)}　${s.slice(5)}`).id,id,'貼りつけ');
  for(let i=0;i<10;i++){ const t=s.slice(0,i)+SPELL_KANA[(SPELL_KANA.indexOf(s[i])+1+mn%31)%32]+s.slice(i+1); mn++; if(readSpell(t).id) mbad++; }
 }
}
assert.ok(mbad/mn<1/1000,`オーラのすりぬけ ${mbad}/${mn}`);
// 20戦目の引き直し：変わり札すべてで、今とちがう正しい札だけが出るか（パワーとオーラはそのまま）
let rr=0,stuck=0;
for(const ch of Object.keys(RND)) for(const t of Object.keys(RND_TIER)) for(const id of rndPool(ch,t).flat()) for(const w of ['k','f']){
 const l=rerollOpts(id,w),a=partsOf(id); if(!l.length) stuck++;
 for(const x of l){ const b=partsOf(x.id); rr++; assert.notEqual(x.id,id); assert.ok(a.p===b.p&&a.m===b.m&&a.ch===b.ch&&a[w==='k'?'f':'k']===b[w==='k'?'f':'k']); assert.ok(w==='f'||b.k>0); assert.equal(readSpell(spellOf(x.id)).id,x.id); }
}
console.log(`OK 引き直し${rr}通り / 出るものがない${stuck}`);
console.log(`OK オーラのある呪文${marks.size}種類、すりぬけ${mbad}回 / 刻める力${kz}通り`);
for(const [s,id] of Object.entries(GOLDEN)){ assert.equal(readSpell(s).id,id); assert.equal(spellOf(id),s); }
console.log(`OK 札${seen.size}種類 / まちがい${n}回のうち、すりぬけ${bad}回 / 公開ずみの呪文${Object.keys(GOLDEN).length}個`);
module.exports={seen};
