// 図鑑のテスト：node tools/test_zukan.js
// 1) 敵がもれなく図鑑に入っているか  2) 図鑑の呪文が元にもどるか・写しまちがいをはじくか  3) 公開ずみの呪文が、今も同じ中身になるか
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const src=['data','rnd','core','map','spell','yako','yakoplus','zukan'].map(f=>fs.readFileSync(path.join(__dirname,'..','js',f+'.js'),'utf8').replace("'use strict';",'')).join('\n');
const mem={},localStorage={getItem:k=>k in mem?mem[k]:null,setItem:(k,v)=>{mem[k]=v;}};
const Z=vm.runInNewContext(src+';({ZUKAN,JOBS,GUESTS,FOES,ENC,GUEST_PICK,zukanOf,zukanSpell,readZukan,addZukan,loadZukan,zukanCopy,pickGuest,spellOf,rndPool,setRun:r=>{RUN=r;}})',{localStorage,document:{}});
const set=(ids,best)=>{ for(const k in mem) delete mem[k]; Z.addZukan(ids); mem['kamurogi-yako']=JSON.stringify(best); };
const same=(r,ids,best)=>{ assert.ok(!r.err,r.err); assert.equal(r.best,best); assert.equal(r.s.join(),Z.ZUKAN.filter(x=>ids.includes(x)).join()); };

// 公開ずみの図鑑の呪文 [呪文, 最高記録, 出会った敵]。ここが失敗したら、プレイヤーが残した図鑑の呪文が使えなくなっている。期待する値を書きかえて通さないこと
const GOLDEN=[
 ['すたえまやよなすくたせしきしため',23,'nomin tabibito kusuri monban hikyaku daiku tofu yadoya hakamori hanabi ameuri ushikai yojinbo kanetsuki ushioni_e gasha_e omoikane_b tsukuyomi_b amaterasu_b'],
 ['はようさうさすかけすむにみきうめ',0,'nomin nusubito rojin tabibito'],
 ['せまるしむうゆすあのひるみたたゆ',107,'nomin nusubito rojin tabibito shonin soryo kusuri kikori fuefuki monban sendo karyudo hikyaku kajiya murabito daiku ishiku ryorinin tofu dango sakaya yadoya uranai isha hakamori eshi ningyoshi hanabi niwashi taikouchi ameuri kasa sumiyaki ushikai hikeshi samurai yojinbo shichiya komori kanetsuki tsuchigumo_e nekomata_e ushioni_e ibaraki_e shuten_e gasha_e kappa_oyabun sarutahiko_b omoikane_b nue_b otakemaru_b tsukuyomi_b orochi_b susanoo_b amaterasu_b']
];
const want=[...Object.keys(Z.JOBS),...Object.keys(Z.GUESTS),...Object.keys(Z.FOES).filter(id=>!Z.FOES[id].mask)];
assert.deepEqual([...Z.ZUKAN].sort(),want.sort(),'図鑑（ZUKAN）にない敵か、いない敵がいる');
assert.equal(new Set(Z.ZUKAN).size,Z.ZUKAN.length);
for(const id of Z.ZUKAN){ const x=Z.zukanOf(id); assert.ok(x.n&&x.t&&x.k,id); }

let n=0,bad=0;
for(let i=0;i<400;i++){
 const r=i%5/4,ids=Z.ZUKAN.filter(()=>Math.random()<r),best=i%7?Math.floor(Math.random()*120):0;
 set(ids,best);
 const s=Z.zukanSpell();
 assert.equal(s.length,5+Math.ceil(Z.ZUKAN.length/5));
 same(Z.readZukan(s),ids,best); same(Z.readZukan(Z.zukanCopy()),ids,best); same(Z.readZukan(Z.zukanCopy().replace('\n','')),ids,best);
 for(let j=0;j<s.length;j++){
  const k=s[(j+1)%s.length];
  for(const x of [s.slice(0,j)+k+s.slice(j+1),s.slice(0,j)+(s[j+1]||'')+s[j]+s.slice(j+2)]) if(x!==s){ n++; if(!Z.readZukan(x).err) bad++; }
 }
}
assert.ok(bad<=3,`写しまちがいのすりぬけ ${bad}/${n}`);
for(const x of ['','ひらけごま','あ'.repeat(60),'<b>',Z.spellOf([...Z.rndPool('kappa','boss')].flat()[0])]) assert.ok(Z.readZukan(x).err,x);
for(const [s,best,ids] of GOLDEN) same(Z.readZukan(s),ids.split(' '),best);

// 敵が増えても、短いころの呪文が読めるか
set(Z.ZUKAN.slice(0,9),12); const old=Z.zukanSpell(),had=Z.ZUKAN.slice(0,9);
for(let i=0;i<20;i++){ const id='test'+i; Z.ZUKAN.push(id); Z.GUESTS[id]={n:id,t:id,g:'客',z:1+Math.floor(i/5)}; }
same(Z.readZukan(old),had,12);
// 客人は、5戦ごとの組から2人まで。同じ人には会わない
for(let t=0;t<300;t++){
 const run={guests:[]}; Z.setRun(run);
 for(let no=1;no<=25;no++){ const g=Z.pickGuest(no); if(g) assert.equal(Z.GUESTS[g].z,Math.ceil(no/5)); }
 assert.equal(new Set(run.guests).size,run.guests.length);
 for(let z=1;z<=4;z++) assert.ok(run.guests.filter(g=>Z.GUESTS[g].z===z).length<=Z.GUEST_PICK);
}
console.log(`OK：図鑑${want.length}人、写しまちがいのすりぬけ ${bad}/${n}`);
