// 復活の呪文：変わり札の中身を、ひらがな8文字に変える・もどす。手に入れた呪文は「呪文帳」に残り、ランが終わっても消えない
//   呪文に入っているのは「版・キャラ・キーワード・効果・パワー」の番号だけ。番号の意味は rnd.js（RND の no、KW_BIT、RFX）で決まるので、
//   能力の数値を調整すると、古い呪文から出る札も今の数値になる
//   守ること：下の SPELL_KANA・ビット数・まぜ方（spellMix）は変えない。変えると、これまでの呪文がすべて使えなくなる
//   （tools/test_spell.js に、公開ずみの呪文がずっと同じ札になるかの確認がある）
'use strict';

// 使う文字（32文字＝1文字で5ビット）。手書きや見まちがいで困らないように、似た形の字は片方だけにしてある
const SPELL_KANA='あいうえかきくけさしすせたつてとなにのはひふまみむめもやゆよるわ';
const SPELL_LEN=8;
// 使わない字が入力されたら、よく似た字の書きまちがいとみなして直す
const SPELL_FIX={お:'あ',り:'い',ら:'う',へ:'く',ち:'さ',そ:'て',こ:'に',ほ:'は',ぬ:'め',ろ:'る',ね:'わ',れ:'わ',ぁ:'あ',ぃ:'い',ぅ:'う',ぇ:'え',っ:'つ',ゃ:'や',ゅ:'ゆ',ょ:'よ'};
// 8文字＝40ビット。中身28ビット（版4・キャラ8・キーワード5・効果7・パワー4）＋確認用12ビット
const SPELL_BITS=[4,8,5,7,4];

function spellMix(x){
 x=Math.imul(x^(x>>>16),0x45d9f3b); x=Math.imul(x^(x>>>16),0x45d9f3b);
 return (x^(x>>>16))>>>0;
}
// 確認用の番号。打ちまちがいや、でたらめな呪文をはじく
const spellCheck=body=>spellMix(body+0x4b414d55)%4096;
// 中身をまぜて、似た札でもまったく違う呪文に見えるようにする
const spellMask=chk=>spellMix(chk+0x52414749)%(2**28);

// 札の id → 呪文（変わり札でなければ空）
function spellOf(id){
 if(!isRnd(id)) return '';
 const [ch,rest]=id.split('~'),[v,k,f,p]=rest.split('.').map(Number);
 const body=[v,RND[ch].no,k,f,p].reduce((t,n,i)=>t*2**SPELL_BITS[i]+n,0);
 const chk=spellCheck(body);
 const bits=((body^spellMask(chk))>>>0).toString(2).padStart(28,'0')+chk.toString(2).padStart(12,'0');
 return bits.match(/.{5}/g).map(b=>SPELL_KANA[parseInt(b,2)]).join('');
}
// 入力をそろえる：カタカナ→ひらがな、濁点・空白・記号を取る、似た字を直す
function normSpell(s){
 return s.normalize('NFKC').replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60))
  .normalize('NFD').replace(/[\u3099\u309a\s・、。,.「」]/g,'').replace(/./gu,c=>SPELL_FIX[c]||c);
}
// 呪文 → {id} か {err:'理由'}
function readSpell(text){
 const s=normSpell(text);
 if(!s) return {err:'呪文を入力してください'};
 if(!/^[\u3041-\u3096ー]+$/.test(s)) return {err:'呪文はひらがなで唱えよう'};
 const n=[...s].length;
 if(n!==SPELL_LEN) return {err:`呪文は${SPELL_LEN}文字。今は${n}文字になっている`};
 const no={err:'何も起きなかった…。文字に写しまちがいがないか、たしかめよう'};
 const at=[...s].map(c=>SPELL_KANA.indexOf(c));
 if(at.includes(-1)) return no;
 const bits=at.map(i=>i.toString(2).padStart(5,'0')).join('');
 const chk=parseInt(bits.slice(28),2),body=(parseInt(bits.slice(0,28),2)^spellMask(chk))>>>0;
 if(spellCheck(body)!==chk) return no;
 const b=body.toString(2).padStart(28,'0');
 let i=0;
 const [v,c,k,f,p]=SPELL_BITS.map(w=>parseInt(b.slice(i,i+=w),2));
 const ch=Object.keys(RND).find(x=>RND[x].no===c),id=`${ch}~${v}.${k}.${f}.${p}`;
 return ch&&regCard(id)?{id}:no;
}
const spellText=s=>s.slice(0,4)+'　'+s.slice(4);

/* ---------- 呪文帳（このブラウザに保存。ランのセーブとは別なので、負けても消えない） ---------- */
const BOOK_KEY='kamurogi-spells';
// 札の id ではなく呪文のまま保存する（あとで id の形が変わっても読めるように）。新しいものが先頭
function loadBook(){
 try{ const a=JSON.parse(localStorage.getItem(BOOK_KEY)||'[]'); return Array.isArray(a)?a.filter(s=>typeof s==='string'&&readSpell(s).id):[]; }catch(e){ return []; }
}
function saveBook(a){ try{ localStorage.setItem(BOOK_KEY,JSON.stringify(a)); }catch(e){} }
// 呪文帳に書く。初めての呪文なら true
function learnSpell(id){
 const s=spellOf(id),a=loadBook();
 if(!s||a.includes(s)) return false;
 saveBook([s,...a]);
 return true;
}
// 札をデッキに加える。変わり札なら呪文帳にも残し、next（次の画面）のうえに呪文を大きく見せる
function gainCard(id,next){
 RUN.deck.push(id);
 const fresh=learnSpell(id);
 next();
 if(fresh){ UI.learn=id; renderModal(); }
}

const copyBtn=s=>`<button class="btn ghost" data-copy="${s}">コピー</button>`;
function learnHTML(){
 const id=UI.learn,s=spellOf(id);
 return `<div class="box" role="dialog" aria-modal="true"><h2>呪文を授かった</h2><p class="cfs">${C[id].n}（パワー${C[id].p}）の呪文</p><p class="spl big">${spellText(s)}</p><p class="note">呪文帳に書きとめました。次からの旅で「？」マスの「古い祠」に着いたら、この呪文を唱えると同じ札が手に入ります。友達に教えてもOK！</p><div class="btns" style="margin-top:14px"><button class="btn" data-a="x">進む</button>${copyBtn(s)}</div></div>`;
}
// 祠で呪文を入力しているところか
const atShrine=()=>!!(RUN&&RUN.ev&&RUN.ev.k==='shrine'&&$('#spell'));
function bookHTML(){
 const a=loadBook(),use=atShrine();
 const rows=a.map(s=>{
  const id=readSpell(s).id,d=C[id];
  return `<li><button class="mc" data-look="${id}" aria-label="${d.n}のくわしい説明">${cardHTML(def(id),'',true)}</button><div class="dt"><b>${d.n}</b><p>パワー${d.p}${d.k.length?'・'+d.k.join('・'):''}</p><p class="spl">${spellText(s)}</p><div class="btns">${use?`<button class="btn" data-usespell="${s}">これを唱える</button>`:`${copyBtn(s)}<button class="btn ghost" data-forget="${s}" aria-label="${d.n}の呪文を消す">消す</button>`}</div></div></li>`;
 }).join('');
 // 祠の外では、友達に教わった呪文を書きとめておける
 const add=use?'':`<div class="spell"><input id="newspell" type="text" inputmode="text" maxlength="24" placeholder="友達の呪文を入力" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="友達の呪文"><button class="btn" data-go="note">書きとめる</button></div>${bookMsg?`<p class="hint" role="status">${bookMsg}</p>`:''}`;
 return `<div class="box tx book" role="dialog" aria-modal="true"><h2>呪文帳</h2><p class="note">${a.length?'手に入れた変わり札の呪文です。「？」マスの「古い祠」で唱えると、同じ札が手に入ります（1回の旅で1枚まで）。':'まだ何も書かれていません。ボスや「？」マスで変わり札を手に入れると、その呪文がここに残ります。'}</p>${add}${rows?`<ul class="dl">${rows}</ul>`:''}<div class="mfoot"><div class="btns"><button class="btn" data-a="x">閉じる</button></div></div></div>`;
}
let bookMsg='';
function openBook(){ bookMsg=''; UI.book=true; renderModal(); }
function noteSpell(){
 const v=$('#newspell').value,r=readSpell(v);
 bookMsg=r.err||(learnSpell(r.id)?`「${C[r.id].n}」の呪文を書きとめた！`:`「${C[r.id].n}」の呪文は、もう書いてある`);
 renderModal();
 if(r.err) $('#newspell').value=v;
}
function forgetSpell(s){ bookMsg=''; confirmThen('この呪文を消す？',`「${C[readSpell(s).id].n}」の呪文が、呪文帳からなくなります`,()=>{ saveBook(loadBook().filter(x=>x!==s)); renderModal(); },'消す'); }
// iPhoneなどで新しいコピーの機能が使えないときは、昔ながらの方法でコピーする
async function copySpell(btn,s){
 const t=spellText(s);
 let ok=false;
 try{ await navigator.clipboard.writeText(t); ok=true; }catch(e){
  const i=document.createElement('textarea');
  i.value=t; i.readOnly=true; i.style.cssText='position:fixed;top:0;opacity:0;font-size:16px';
  document.body.append(i); i.select(); i.setSelectionRange(0,t.length);
  try{ ok=document.execCommand('copy'); }catch(e2){}
  i.remove();
 }
 btn.textContent=ok?'コピーしました':'コピーできません';
 setTimeout(()=>{ btn.textContent='コピー'; },1600);
}
