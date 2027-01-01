// 画像の先読み：タイトルを見ているあいだに全部の画像を読み込んでおき、ゲーム中に遅れて出ないようにする
// 2回目からは、端末にしまっておいた画像（sw.js が出す）をすぐ使い、差し替えられた画像だけ読み込み直す
'use strict';

const IMG_CACHE='ayakashi-img'; // sw.js と同じ名前
// 早く使うものから順に並べる。絵を足したときは、ここにも入っているかを tools/test_assets.js で確かめる
const imgList=()=>{
 const bg=k=>`img/bg-${k}.webp`;
 return [...new Set([
  'img/card_frame.svg',bg('title'),bg('common'),bg('map'),
  ...['map','bag','menu','pile'].map(k=>`img/nav/${k}.webp`),
  ...['life-p','life-e','possess'].map(k=>`img/bar/${k}.webp`),
  ...['crow',...Object.keys(NODE)].map(k=>`img/map/${k}.webp`),
  bg('normal'),
  ...[FXIMG.nail,FXIMG.fire,FXIMG.skull,FXIMG.seal,...Object.values(FXIMG.kw)].map(f=>`img/fx/${f}`),
  ...AURAS.map(a=>`img/fx/aura-${a.id}.webp`),
  ...CHARMS.filter(x=>!x.g).map(x=>`img/charm/${x.id}.webp`),
  ...ART.flatMap(id=>[`img/cards/${id}-s.webp`,`img/cards/${id}.webp`]),
  bg('reward'),
  ...Object.keys(EV_INTRO).map(k=>bg('ev-'+k)),
  bg('elite'),bg('boss'),bg('lose'),bg('clear')
 ])];
};
const heldImgs=[]; // 読み込んだ画像を手放さないように持っておく（手放すと、次に出すときにまた読み込みになる）

// 端末にしまってある画像が最新かを確かめ、ちがうときや無いときだけ読み込んでしまう
async function refreshImg(url,cache){
 const old=await cache.match(url),tag=old&&old.headers.get('etag');
 const res=await fetch(url,tag?{headers:{'If-None-Match':tag}}:{cache:'no-cache'});
 // 画像でない返事（Wi-Fiのログイン画面など）は、しまわない
 if(res.status===200&&/^image\//.test(res.headers.get('content-type')||'')) await cache.put(url,res);
}
function holdImg(url){
 return new Promise(done=>{ const i=new Image(); i.onload=i.onerror=done; i.src=url; heldImgs.push(i); });
}
async function preloadImgs(){
 let cache=null;
 // ファイルを直接開いたときなど、しまっておけない環境では、先読みだけする
 try{
  if(/^https?:$/.test(location.protocol)&&navigator.serviceWorker&&window.caches){
   navigator.serviceWorker.register('sw.js').catch(()=>{});
   cache=await caches.open(IMG_CACHE);
  }
 }catch(e){ cache=null; }
 const list=imgList(),all=new Set(list.map(u=>new URL(u,location.href).href));
 // 一度に全部頼むと、今見えている画面の絵まで遅くなるので、4つずつ
 const work=async()=>{ for(let u;(u=list.shift());){ if(cache) try{ await refreshImg(u,cache); }catch(e){} await holdImg(u); } };
 await Promise.all([work(),work(),work(),work()]);
 // もう使っていない画像を片づける
 if(cache) try{ for(const r of await cache.keys()) if(!all.has(r.url)) await cache.delete(r); }catch(e){}
}
