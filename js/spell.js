// 復活の呪文：変わり札の中身を、ひらがな8文字に変える・もどす。呪文はゲームには保存せず、遊ぶ人がスクショやメモで残す
//   呪文に入っているのは「版・キャラ・キーワード・効果・パワー」の番号だけ。番号の意味は rnd.js（RND の no、KW_BIT、RFX）で決まるので、
//   能力の数値を調整すると、古い呪文から出る札も今の数値になる
//   守ること：下の SPELL_KANA・ビット数・まぜ方（spellMix）は変えない。変えると、これまでの呪文がすべて使えなくなる
//   （tools/test_spell.js に、公開ずみの呪文がずっと同じ札になるかの確認がある）
'use strict';

// オーラのある札は、10文字の呪文になる：中身28ビット＋オーラ10ビット＋確認用12ビット。8文字の呪文の作り方は変えていない
const AURA_LEN=10;
const auraCheck=(body,m)=>spellMix((body^spellMix(m+0x4d41524b))+0x4b414d55)%4096;
const auraMask=chk=>spellMix(chk+0x53485253)%1024;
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
 const [ch,rest]=id.split('~'),[v,k,f,p,m=0]=rest.split('.').map(Number);
 const body=[v,RND[ch].no,k,f,p].reduce((t,n,i)=>t*2**SPELL_BITS[i]+n,0);
 const kana=bits=>bits.match(/.{5}/g).map(b=>SPELL_KANA[parseInt(b,2)]).join(''),bin=(x,n)=>x.toString(2).padStart(n,'0');
 if(m){ const chk=auraCheck(body,m); return kana(bin((body^spellMask(chk))>>>0,28)+bin(m^auraMask(chk),10)+bin(chk,12)); }
 const chk=spellCheck(body);
 const bits=((body^spellMask(chk))>>>0).toString(2).padStart(28,'0')+chk.toString(2).padStart(12,'0');
 return kana(bits);
}
// 入力をそろえる：カタカナ→ひらがな、濁点・空白・記号を取る、似た字を直す
function normSpell(s){
 return s.normalize('NFKC').replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60))
  .normalize('NFD').replace(/[\u3099\u309a\s・、。,.「」]/g,'').replace(/./gu,c=>SPELL_FIX[c]||c);
}
// 呪文 → {id} か {err:'理由'}
function readSpell(text){
 let s=normSpell(text);
 // 「コピー」した文（名前＋呪文）をそのまま貼りつけたときは、最後の10文字か8文字だけを読む
 for(const l of [AURA_LEN,SPELL_LEN]) if([...s].length>l&&readSpell([...s].slice(-l).join('')).id){ s=[...s].slice(-l).join(''); break; }
 if(!s) return {err:'呪文を入力してください'};
 if(!/^[\u3041-\u3096ー]+$/.test(s)) return {err:'呪文はひらがなで唱えよう'};
 const n=[...s].length;
 if(n!==SPELL_LEN&&n!==AURA_LEN) return {err:`呪文は${SPELL_LEN}文字（オーラのある札は${AURA_LEN}文字）。今は${n}文字になっている`};
 const no={err:'何も起きなかった…。文字に写しまちがいがないか、たしかめよう'};
 const at=[...s].map(c=>SPELL_KANA.indexOf(c));
 if(at.includes(-1)) return no;
 const bits=at.map(i=>i.toString(2).padStart(5,'0')).join('');
 const big=n===AURA_LEN,chk=parseInt(bits.slice(-12),2),body=(parseInt(bits.slice(0,28),2)^spellMask(chk))>>>0,m=big?parseInt(bits.slice(28,38),2)^auraMask(chk):0;
 if(big&&!m||(big?auraCheck(body,m):spellCheck(body))!==chk) return no;
 const b=body.toString(2).padStart(28,'0');
 let i=0;
 const [v,c,k,f,p]=SPELL_BITS.map(w=>parseInt(b.slice(i,i+=w),2));
 const ch=Object.keys(RND).find(x=>RND[x].no===c),id=`${ch}~${v}.${k}.${f}.${p}${m?'.'+m:''}`;
 return ch&&regCard(id)?{id}:no;
}
const spellText=s=>s.slice(0,s.length/2)+'　'+s.slice(s.length/2);

/* ---------- 呪文を見せる・唱える ---------- */
// 札をデッキに加える。変わり札なら、next（次の画面）のうえに呪文を大きく見せる（known＝呪文で出した札なので、見せなくてよい）
//   RUN.found＝この旅で手に入れた変わり札（手放したものも含む）。同じ札は、同じ旅で2枚は出せない
function gainCard(id,next,known){
 RUN.deck.push(id);
 addFound(id);
 next();
 if(!known) showSpell(id);
}
function addFound(id){ if(isRnd(id)&&!RUN.found.includes(id)) RUN.found.push(id); }
function showSpell(id){ if(isRnd(id)){ UI.learn=id; renderModal(); } }
const spellMemo=id=>`${C[id].n}（パワー${C[id].p}） ${spellText(spellOf(id))}`;
const copyBtn=ids=>`<button class="btn ghost" data-copy="${ids.join(' ')}">${ids.length>1?'まとめてコピー':'コピー'}</button>`;
function learnHTML(){
 const id=UI.learn;
 return `<div class="box learn" role="dialog" aria-modal="true"><h2>呪文を授かった</h2>${cardHTML(def(id),'big',true)}<p class="cfs">${C[id].n}</p><p class="spl big${C[id].aura?' ten':''}">${spellText(spellOf(id))}</p><p class="note">この画面をスクショするか、メモに残しておこう。次からの旅で唱えると、同じ札が手に入ります。友達に教えてもOK！</p><div class="btns" style="margin-top:14px"><button class="btn" data-a="x">進む</button>${copyBtn([id])}</div></div>`;
}
// この旅で手に入れた呪文の一覧（結果の画面と、メニューの「デッキ」）。1枚のスクショでまとめて残せる
function spellListHTML(){
 const a=RUN.found;
 return a.length?`<div class="spls"><h3>この旅の呪文</h3><ul>${a.map(id=>`<li><span>${C[id].n}<small>パワー${C[id].p}</small></span><span class="spl">${spellText(spellOf(id))}</span></li>`).join('')}</ul><p class="note">スクショかメモで残しておくと、次の旅で唱えられます。</p>${copyBtn(a)}</div>`:'';
}
// 呪文の入力欄（go＝「唱える」を押したときの動き）
const spellForm=(go,msg)=>`<div class="spell"><input id="spell" type="text" inputmode="text" maxlength="60" placeholder="ひらがなで呪文を入力" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="呪文"><button class="btn" data-go="${go}">唱える</button></div>${msg?`<p class="hint" role="status">${msg}</p>`:''}`;

// iPhoneなどで新しいコピーの機能が使えないときは、昔ながらの方法でコピーする
async function copySpell(btn,ids){
 const t=ids.split(' ').map(spellMemo).join('\n'),label=btn.textContent;
 let ok=false;
 btn.disabled=true;
 try{ await navigator.clipboard.writeText(t); ok=true; }catch(e){
  const i=document.createElement('textarea');
  i.value=t; i.readOnly=true; i.style.cssText='position:fixed;top:0;opacity:0;font-size:16px';
  document.body.append(i); i.select(); i.setSelectionRange(0,t.length);
  try{ ok=document.execCommand('copy'); }catch(e2){}
  i.remove();
 }
 btn.textContent=ok?'コピーしました':'コピーできません';
 setTimeout(()=>{ btn.textContent=label; btn.disabled=false; },1600);
}
