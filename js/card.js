// 札の見た目（和風カード共通レイアウト）
//   大きい札（.big）は3枚を重ねて表示する（小さい札は cardFace の mini を参照）：
//     1. いちばん下：キャラクターのイラスト（img/cards/<id>.webp、小さい札は <id>-s.webp。まだない札は仮の漢字）
//     2. まんなか　：全キャラ共通の枠 img/card_frame.svg（朱印・御札・下の情報欄）
//     3. いちばん上：パワー・名前・振り仮名・キーワード・効果の文字（ゲームのデータから毎回作る）
//   座標はすべて 360×504 基準（card_frame.svg と同じ viewBox）。札の大きさは .cd の幅だけで変わり、
//   イラスト・枠・文字がいっしょに拡大縮小するので、位置関係はずれない。
'use strict';

const CARD_W=360,CARD_H=504;
const CARD_FONT={
 power:'Georgia,"Times New Roman",serif',
 mincho:'"Noto Serif JP","Hiragino Mincho ProN","Yu Mincho","YuMincho",serif',
 body:'"Zen Maru Gothic","Hiragino Maru Gothic ProN","Yu Gothic",sans-serif'
};
// 効果の発動条件（下の欄の1段目に出す）
const TRGN={P:'召喚',A:'攻撃',D:'討死',S:'常時'};

const esc=s=>String(s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[ch]);
let measureCtx=null;
function textCtx(){
 if(measureCtx===null){ try{ measureCtx=document.createElement('canvas').getContext('2d')||false; }catch(e){ measureCtx=false; } }
 return measureCtx;
}
// フォントの読み込みが終わったら、測り直して描き直す
const cardCache={power:new Map(),fx:new Map()};
function resetCardCache(){ cardCache.power.clear(); cardCache.fx.clear(); }
if(document.fonts&&document.fonts.ready){
 document.fonts.ready.then(()=>{ resetCardCache(); relayoutCards(); });
 // 札の文字で初めて使われたフォントが後から届いたときも測り直す
 document.fonts.addEventListener&&document.fonts.addEventListener('loadingdone',()=>{ resetCardCache(); relayoutCards(); });
}

/* ---------- パワー（朱印の中心 (38,38) に、数字の見た目の中心を合わせる） ---------- */
// 文字の基準線ではなく、実際に描かれる範囲を測って中央に置く（仕様書の setPower と同じ計算）
// S=朱印の大きさの倍率（小さい札は朱印を大きく描くので S=2.4）
function powerLayout(value,S=1){
 const label=String(value),key=label+'@'+S;
 if(cardCache.power.has(key)) return cardCache.power.get(key);
 const ctx=textCtx();
 const O=S===1?38:MINI.seal.c;
 let size=40*S,r;
 if(!ctx){
  // 測れない環境の仮の補正
  size=(label.length>1?30:40)*S;
  r={size,x:O,y:O+size*0.35};
 }else{
  ctx.textAlign='center'; ctx.textBaseline='alphabetic';
  const measure=()=>{ ctx.font=`700 ${size}px ${CARD_FONT.power}`; return ctx.measureText(label); };
  let m=measure();
  const w=(m.actualBoundingBoxLeft+m.actualBoundingBoxRight)||m.width;
  const h=(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)||size;
  // 朱印の内枠（41）に余白を残して 34 以内に収める。2桁は自然に小さくなる
  size*=Math.min(1,34*S/Math.max(1,w),34*S/Math.max(1,h));
  m=measure();
  const L=m.actualBoundingBoxLeft,R=m.actualBoundingBoxRight,A=m.actualBoundingBoxAscent,D=m.actualBoundingBoxDescent;
  r={size,x:Number.isFinite(L+R)?O+(L-R)/2:O,y:Number.isFinite(A+D)?O+(A-D)/2:O+size*0.35};
 }
 r.size=+r.size.toFixed(2); r.x=+r.x.toFixed(2); r.y=+r.y.toFixed(2);
 cardCache.power.set(key,r);
 return r;
}

/* ---------- 名前・振り仮名（御札に縦書き） ---------- */
// 御札の尖った下端を除いた範囲（y 17.6〜126.4）の中で上下中央。長い名前は文字を小さくする
// 縦書きは CSS の writing-mode を使わず、1文字ずつ自分で位置を決めて置く
//   （iPhone の Safari は、縦書きの字送りが Chrome より広く、名前が御札からはみ出すため）
const OFUDA={top:17.62,bottom:126.38,pad:4,cx:326};
// 縦書きで、マスの右上に寄せる小さい字
const SMALL_KANA='ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ';
function vertText(str,x,base,cls){
 if(!str) return '';
 const ch=[...str],room=OFUDA.bottom-OFUDA.top-OFUDA.pad*2;
 const size=Math.min(base,room/ch.length);
 const top=(OFUDA.top+OFUDA.bottom)/2-size*ch.length/2;
 const f=v=>+v.toFixed(2);
 return `<g class="${cls}" font-size="${f(size)}" text-anchor="middle">`+ch.map((c,i)=>{
  const s=SMALL_KANA.includes(c)?size*0.1:0,cy=top+size*(i+0.5);
  // 和文の字の中心は、基準線から 0.38 文字ぶん上
  const rot=c==='ー'?` transform="rotate(90 ${f(x)} ${f(cy)})"`:'';
  return `<text x="${f(x+s)}" y="${f(cy+size*0.38-s)}"${rot}>${esc(c)}</text>`;
 }).join('')+'</g>';
}

/* ---------- キーワード・固有効果（下の情報欄） ---------- */
function fxParts(f){
 if(!f) return null;
 const t=fxText(f),i=t.indexOf('：');
 return i<0?{cond:TRGN[f.t[0]]||'',body:t}:{cond:t.slice(0,i),body:t.slice(i+1)};
}
// 行頭に来てはいけない文字
const NO_HEAD='、。，．）」』ー…ぁぃぅぇぉっゃゅょァィゥェォッャュョ';
function wrapLines(ctx,text,maxW){
 const ch=[...text],lines=[];
 let cur='';
 for(const c of ch){
  if(cur&&ctx.measureText(cur+c).width>maxW&&!NO_HEAD.includes(c)){ lines.push(cur); cur=c; }
  else cur+=c;
 }
 if(cur) lines.push(cur);
 return lines;
}
// 効果本文：X=23〜337（幅314）。1行に収まらなければ2行にして、欄の中で文字を小さくする
const FX_W=314;
function fxLayout(body){
 if(cardCache.fx.has(body)) return cardCache.fx.get(body);
 const ctx=textCtx();
 let r=null;
 if(ctx){
  for(let size=16;size>=10;size-=0.5){
   ctx.font=`500 ${size}px ${CARD_FONT.body}`;
   const lines=wrapLines(ctx,body,FX_W);
   if(lines.length===1){ r={size,lines,ys:[473.8]}; break; }
   if(lines.length===2&&size<=14.5){ const lh=size*1.16; r={size,lines,ys:[+(471.5-lh/2+size*0.1).toFixed(2),+(471.5+lh/2+size*0.1).toFixed(2)]}; break; }
  }
 }
 // 測れない環境：文字数で大まかに決める
 if(!r){ const n=[...body].length,size=Math.min(16,Math.max(10,FX_W/n)); r={size,lines:[body],ys:[473.8]}; }
 cardCache.fx.set(body,r);
 return r;
}

/* ---------- 札1枚ぶん ---------- */
// value=表示するパワー  up=もとより高い  d=札のデータ（C[id]）
// mini=手札・場などの小さい札：名前と効果の文字は読めないので出さず、イラスト＋大きめの朱印＋アイコンだけにする
//   （くわしくはタップしたときの説明や、虫眼鏡の大きな表示で見る）
function cardFace(id,d,value,up,mini){
 const art=ART.includes(baseId(id))
  ?`<img class="card-art" src="img/cards/${baseId(id)}${mini?'-s':''}.webp" alt="" draggable="false" decoding="async">`
  :`<svg class="card-art ph" viewBox="0 0 ${CARD_W} ${CARD_H}" aria-hidden="true"><text x="180" y="${mini?236:262}" text-anchor="middle" dominant-baseline="central" font-size="150">${esc(d.g)}</text></svg>`;
 if(mini) return art+miniSVG(id,d,value,up)+markSVG(d,mini);
 return art+`<img class="card-frame" src="img/card_frame.svg" alt="" draggable="false">`+cardTextSVG(id,d,value,up)+markSVG(d,mini);
}
// 無限夜行で刻んだ印（小さい札は右上）
function markSVG(d,mini){
 if(!d.mark) return '';
 const r=mini?56:30,x=mini?CARD_W-r-14:47,y=mini?r+14:112; // 大きい札の右上には名前があるので、左のパワーの下に置く
 return `<svg class="card-mark" viewBox="0 0 ${CARD_W} ${CARD_H}" aria-hidden="true"><circle cx="${x}" cy="${y}" r="${r}" fill="#120c1ee6" stroke="${d.mark.c}" stroke-width="${mini?8:4}"/><text x="${x}" y="${y}" font-size="${r*1.3}" fill="${d.mark.c}" text-anchor="middle" dominant-baseline="central">${d.mark.g}</text></svg>`;
}
// 小さい札の配置（360×504基準）。朱印は共通の枠と同じ色・形で、2.4倍の大きさ
const MINI={seal:{x:10,y:10,w:120,c:70},icon:{r:46,y:448}};
// アイコンが4つ以上のときは、横に収まるように小さくする
const iconR=n=>Math.min(MINI.icon.r,(CARD_W-28-10*(n-1))/n/2);
function kwIconSVG(k,cx,r){
 return `<g class="ki"><circle cx="${cx}" cy="${MINI.icon.y}" r="${r}"/><text x="${cx}" y="${MINI.icon.y}" font-size="${(r*56/46).toFixed(1)}" text-anchor="middle" dominant-baseline="central">${esc(KW[k])}</text></g>`;
}
// off＝「常時」の効果が、相手の一つ目小僧などに止められている（印をうすくする）
function fxIconSVG(f,r,off){
 const x=CARD_W-14-r*2,y=MINI.icon.y-r;
 return `<g class="fi${off?' off':''}"><rect x="${x}" y="${y}" width="${r*2}" height="${r*2}" rx="12"/><text x="${x+r}" y="${MINI.icon.y}" font-size="${(r*54/46).toFixed(1)}" text-anchor="middle" dominant-baseline="central">${esc(TRG[f.t[0]])}</text></g>`;
}
// 描き直し（relayoutCards）でも同じ姿になるように、今のキーワードと、効果が使えるかを書いておく
const nowAttr=d=>` data-k="${d.k.join(' ')}"${d.fx?'':' data-nofx="1"'}${d.off?' data-off="1"':''}`;
function miniSVG(id,d,value,up){
 const S=2.4,p=powerLayout(value,S),sl=MINI.seal;
 const r=iconR(d.k.length+(d.fx?1:0));
 const icons=d.k.map((k,i)=>kwIconSVG(k,14+r+i*(r*2+10),r)).join('')+(d.fx?fxIconSVG(d.fx,r,d.off):'');
 return `<svg class="card-text mini" viewBox="0 0 ${CARD_W} ${CARD_H}" aria-hidden="true" data-id="${id}" data-v="${esc(value)}"${up?' data-up="1"':''} data-mini="1"${nowAttr(d)}>`
  +`<rect class="ofr" x="2" y="2" width="356" height="500" rx="9"/>`
  +`<rect class="sl" x="${sl.x}" y="${sl.y}" width="${sl.w}" height="${sl.w}" rx="10"/><rect class="sl-in" x="${sl.x+10}" y="${sl.y+10}" width="${sl.w-20}" height="${sl.w-20}" rx="5"/>`
  +`<text class="pwr${up?' up':''}" x="${p.x}" y="${p.y}" font-size="${p.size}" text-anchor="middle">${esc(value)}</text>`
  +icons+`</svg>`;
}
function cardTextSVG(id,d,value,up){
 const p=powerLayout(value);
 const kw=d.k.length?`<text class="kw" x="23" y="419" font-size="17">${d.k.map((k,i)=>`<tspan${i?' dx="9"':''}>${esc(k)}</tspan>`).join('')}</text>`:'';
 const fp=fxParts(d.fx);
 let fx='';
 if(fp){
  const L=fxLayout(fp.body);
  fx=`<text class="cond" x="23" y="449.8" font-size="13.5">${esc(fp.cond)}</text>`
   +L.lines.map((s,i)=>`<text class="fxb" x="23" y="${L.ys[i]}" font-size="${L.size}">${esc(s)}</text>`).join('');
 }
 return `<svg class="card-text" viewBox="0 0 ${CARD_W} ${CARD_H}" aria-hidden="true" data-id="${id}" data-v="${esc(value)}"${up?' data-up="1"':''}${nowAttr(d)}>`
  +`<text class="pwr${up?' up':''}" x="${p.x}" y="${p.y}" font-size="${p.size}" text-anchor="middle">${esc(value)}</text>`
  +`<g class="vt">${vertText(d.n,d.r?321.8:OFUDA.cx,22,'nmv')}${vertText(d.r,337.4,9,'ruby')}</g>`
  +kw+fx+`</svg>`;
}
// フォントが読み込まれた後など：画面に出ている札の文字だけを測り直して置き直す
function relayoutCards(){
 document.querySelectorAll('svg.card-text[data-id]').forEach(el=>{
  const id=el.dataset.id;
  if(regCard(id)) el.outerHTML=(el.dataset.mini?miniSVG:cardTextSVG)(id,{...C[id],k:el.dataset.k.split(' ').filter(Boolean),fx:el.dataset.nofx?undefined:C[id].fx,off:!!el.dataset.off},el.dataset.v,!!el.dataset.up);
 });
}
