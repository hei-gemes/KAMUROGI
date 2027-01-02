// 図鑑：出会った敵の名前と文を、あとから読み返せる。出会った敵と最高記録は、このブラウザにだけ残る
//   ブラウザの記録は消えることがあるので、「図鑑の呪文」（ひらがな）に書き出して、あとで戻せるようにしてある
//   守ること：ZUKAN の並びは変えない・消さない。敵を増やすときは、最後に足すだけ（順番が呪文に入っているため）
//   札の呪文（js/spell.js）とは別のもの。文字の表と、まぜる計算だけを借りている。tools/test_zukan.js で確かめる
'use strict';

const ZUKAN=('nomin nusubito rojin tabibito shonin soryo kusuri kikori fuefuki monban sendo karyudo hikyaku kajiya murabito daiku ishiku ryorinin tofu dango sakaya yadoya uranai isha hakamori eshi ningyoshi hanabi niwashi taikouchi ameuri kasa sumiyaki ushikai hikeshi samurai yojinbo shichiya komori kanetsuki'
 +' tsuchigumo_e nekomata_e ushioni_e ibaraki_e shuten_e gasha_e'
 +' kappa_oyabun sarutahiko_b omoikane_b nue_b otakemaru_b tsukuyomi_b orochi_b susanoo_b amaterasu_b').split(' ');
// 図鑑の1人分：n＝名前 t＝文 k＝どの見出しに出すか
function zukanOf(id){
 if(JOBS[id]) return {n:JOBS[id].n,t:JOBS[id].t,k:'zako'};
 if(GUESTS[id]) return {n:GUESTS[id].n,t:GUESTS[id].t,k:'guest',z:GUESTS[id].z};
 const f=FOES[id];
 return f?{n:f.name,t:f.desc+'。',k:ENC.boss.flat().includes(id)?'boss':'elite'}:null;
}

/* ---------- 記録（このブラウザにだけ残る） ---------- */
// s＝出会った敵 n＝そのうち、まだ図鑑で見ていない敵
const ZUKAN_KEY='kamurogi-zukan';
function loadZukan(){
 let d=null;
 try{ d=JSON.parse(localStorage.getItem(ZUKAN_KEY)||'null'); }catch(e){}
 const ok=a=>Array.isArray(a)?ZUKAN.filter(id=>a.includes(id)):[],s=ok(d&&d.s);
 return {s,n:ok(d&&d.n).filter(id=>s.includes(id))};
}
function saveZukan(z){ try{ localStorage.setItem(ZUKAN_KEY,JSON.stringify(z)); }catch(e){} }
// ids を図鑑に加える。新しく加わった人数を返す
function addZukan(ids){
 const z=loadZukan(),add=ids.filter(id=>ZUKAN.includes(id)&&!z.s.includes(id));
 if(add.length) saveZukan({s:[...z.s,...add],n:[...z.n,...add]});
 return add.length;
}
const meetFoe=()=>addZukan([FOES[RUN.foe].mask?JOBS[RUN.job]||GUESTS[RUN.job]?RUN.job:'tabibito':RUN.foe]);

/* ---------- 無限夜行の客人（GUESTS は data.js） ---------- */
// 1回の旅で、5戦ごとの組から GUEST_PICK 人まで。会っていない客人は、2倍出やすい
function pickGuest(no){
 const z=Math.ceil(no/GUEST_STEP),of=Object.keys(GUESTS).filter(id=>GUESTS[id].z===z),met=of.filter(id=>RUN.guests.includes(id));
 const l=of.filter(id=>!met.includes(id));
 if(!l.length||met.length>=GUEST_PICK||Math.random()>=GUEST_RATE) return null;
 const seen=loadZukan().s,id=pickOf(l.flatMap(x=>seen.includes(x)?[x]:[x,x]));
 RUN.guests.push(id);
 return id;
}

/* ---------- 図鑑の呪文 ---------- */
// 1文字＝5ビット。最高記録2文字（1023戦目まで）＋図鑑5人ごとに1文字＋確認用3文字
// 敵が増えると長くなるが、短いころの呪文もそのまま読める
const ZS_MIN=16,ZS_BEST=1023;
const zsLen=()=>5+Math.ceil(ZUKAN.length/5);
const zsCheck=v=>v.reduce((h,x,i)=>spellMix(h+x*977+i*7919+0x5a554b41),v.length)%32768;
const zsMask=(chk,i)=>spellMix(chk*131+i*6151+0x4e495445)%32;
function zukanSpell(){
 const s=loadZukan().s,b=Math.min(ZS_BEST,yakoBest()),v=[b>>5,b&31];
 for(let i=0;i<ZUKAN.length;i+=5) v.push([0,1,2,3,4].reduce((t,j)=>t*2+(s.includes(ZUKAN[i+j])?1:0),0));
 const c=zsCheck(v);
 return [...v.map((x,i)=>x^zsMask(c,i)),c>>10,c>>5&31,c&31].map(x=>SPELL_KANA[x]).join('');
}
// 呪文 → {s:出会った敵, best:最高記録} か {err:'理由'}
function readZukan(text){
 // 「コピー」した文をそのまま貼りつけたときは、見出しの ） より後ろだけを読む
 const s=normSpell(text).split(')').pop(),n=[...s].length;
 if(!s) return {err:'呪文を入力してください'};
 if(readSpell(s).id) return {err:'これは札の呪文です。旅の途中の祠で唱えると、札が手に入ります'};
 if(n<ZS_MIN||n>zsLen()) return {err:`文字の数が合いません。今は${n}文字になっています`};
 const no={err:'図鑑は開きませんでした。文字に写しまちがいがないか、確かめてください'};
 const a=[...s].map(c=>SPELL_KANA.indexOf(c));
 if(a.includes(-1)) return no;
 const [x,y,w]=a.slice(-3),c=x*1024+y*32+w,v=a.slice(0,-3).map((q,i)=>q^zsMask(c,i));
 if(zsCheck(v)!==c) return no;
 return {best:v[0]*32+v[1],s:ZUKAN.filter((_,i)=>v[2+Math.floor(i/5)]>>(4-i%5)&1)};
}
const groupKana=s=>s.match(/.{1,4}/gu).join('　');
// 唱える。今の図鑑に足すだけで、減ることはない
function castZukan(text){
 const r=readZukan(text),m=UI.menu;
 m.ztext=r.err?text:''; m.zok=!r.err;
 if(r.err) m.zmsg=r.err;
 else{
  const n=addZukan(r.s),up=r.best>yakoBest();
  yakoRecord(r.best);
  m.zmsg=[n?`図鑑に${n}人が加わった`:'',up?`最高記録が${r.best}戦目になった`:''].filter(Boolean).join('。')||'この呪文の中身は、もうすべて図鑑にある';
  m.fresh=null;
 }
 render();
}
const zukanCopy=()=>`あやかし札の図鑑（${loadZukan().s.length}人・無限夜行${yakoBest()}戦目）\n${groupKana(zukanSpell())}`;

/* ---------- 画面（タイトル・旅の終わり・相手の捨て札の画面から開く） ---------- */
const ZTABS={zako:'札使い',elite:'強敵',boss:'ヌシ',guest:'夜の客人',save:'呪文'};
function zukanHTML(){
 const m=UI.menu,z=loadZukan();
 // 開いたときに「新」をつける敵を決めて、次からは出さない
 if(!m.fresh){ m.fresh=z.n; if(z.n.length) saveZukan({s:z.s,n:[]}); document.querySelectorAll('.zkn').forEach(e=>e.remove()); }
 const all=ZUKAN.map(id=>({id,...zukanOf(id)})),tabs=Object.keys(ZTABS).filter(k=>k==='save'||all.some(x=>x.k===k));
 const at=tabs.includes(m.zk)?m.zk:m.zk=(all.find(x=>m.fresh.includes(x.id))||all[0]).k;
 const dot=k=>all.some(x=>x.k===k&&m.fresh.includes(x.id));
 const bar=`<div class="tabs" role="tablist">${tabs.map(k=>`<button class="tab${k===at?' on':''}" role="tab" aria-selected="${k===at}" data-zk="${k}">${ZTABS[k]}${dot(k)?'<i class="nw">新</i>':''}</button>`).join('')}</div>`;
 return `<div class="box tx menu zk" role="dialog" aria-modal="true" aria-label="図鑑">${bar}${at==='save'?zukanSave(z):zukanList(all.filter(x=>x.k===at),z)}<div class="mfoot"><div class="btns"><button class="btn" data-a="x">閉じる</button></div></div></div>`;
}
function zukanList(l,z){
 const row=x=>z.s.includes(x.id)?`<li><b>${x.n}${UI.menu.fresh.includes(x.id)?'<i class="nw">新</i>':''}</b><p>${x.t}</p></li>`:'<li class="un"><b>？？？</b></li>';
 const ul=a=>`<ul class="zl">${a.map(row).join('')}</ul>`;
 const met=l.filter(x=>z.s.includes(x.id)).length,lead=met?'':'<p class="note">まだ、誰にも出会っていない。</p>';
 const zs=[...new Set(l.map(x=>x.z))];
 return `<h2>図鑑</h2><p class="zc">${ZTABS[l[0].k]}　${met} / ${l.length}人</p>${lead}${l[0].k==='guest'?zs.map(k=>`<h3>無限夜行 ${(k-1)*GUEST_STEP+1}〜${k*GUEST_STEP}戦目</h3>${ul(l.filter(x=>x.z===k))}`).join(''):ul(l)}<p class="note zw1">図鑑はこのブラウザにだけ残り、消えることがあります。</p><div class="btns"><button class="btn ghost" data-zk="save">呪文にして残す</button></div>`;
}
function zukanSave(z){
 const m=UI.menu,b=yakoBest(),empty=!z.s.length&&!b;
 return `<h2>図鑑の呪文</h2><p>図鑑と無限夜行の最高記録は、このブラウザにだけ残ります。履歴を消したり、しばらく遊ばなかったりすると、消えることがあります。</p>`
 +(empty?'<p class="note">敵に出会うと、ここに呪文が出ます。</p>':`<p>下の呪文をスクショかメモに残しておくと、いつでも元に戻せます。</p><p class="zc">図鑑 ${z.s.length}人${b?`・最高記録 ${b}戦目`:''}</p><p class="spl zsp">${[...zukanSpell().match(/.{1,4}/gu)].map(x=>`<span>${x}</span>`).join('')}</p><div class="btns"><button class="btn ghost" data-zcopy="1">コピー</button></div><p class="note">新しい敵に出会うたびに、呪文も変わります。旅が終わったら、残しなおすのがおすすめです。</p>`)
 +`<h3>呪文で元に戻す</h3><p>今の図鑑に、呪文の分が加わります。今ある記録が減ることはありません。</p><div class="spell"><input id="zspell" type="text" inputmode="text" maxlength="120" placeholder="図鑑の呪文を入力" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="図鑑の呪文" value="${(m.ztext||'').replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`)}"><button class="btn" data-zgo="1">唱える</button></div>${m.zmsg?`<p class="hint${m.zok?' ok':''}" role="status">${m.zmsg}</p>`:''}`;
}
// 図鑑を開くボタン。まだ見ていない敵がいれば、人数を添える
const zukanBtn=()=>{ const n=loadZukan().n.length; return `<button class="btn ghost" data-a="menu" data-t="zukan">図鑑${n?`<span class="zkn">　新しく${n}人</span>`:''}</button>`; };
