// 変わり札（ランダムカード）：同じキャラでも、パワー・キーワード・効果が毎回変わる札
//   札のid は「キャラ~版.キーワード.効果.パワー」（例 shuten~1.17.13.9）。数字だけで中身が決まるので、
//   あとで「復活の呪文」（ひらがな）に変えられる。札のデータは C に自動で登録されるので、ほかの所では普通の札と同じに扱える
//   番号のルール：RFX の番号・KW_BIT・no は、一度決めたら変えない（足すときは最後に足す）
'use strict';

const RND_VER=1;
// キーワードの番号（足し算で組み合わせを表す。例：隠密+狂乱=8+1=9）
const KW_BIT={狂乱:1,狩猟:2,猛毒:4,隠密:8,強靭:16};
// キーワードが付くと、パワーの上限がこれだけ下がる
const KW_DOWN={狂乱:2,狩猟:1,猛毒:4,隠密:3,強靭:1};
// 効果の番号 → fx=効果 p=[パワーの下限,上限]（キーワードなしのとき） v=効果の強さの点数 ng=いっしょに付けないキーワード
const RFX={
 0:{fx:null,p:[1,10],v:0},
 1:{fx:{t:'P_DMG',n:1},p:[1,8],v:3.5},
 2:{fx:{t:'P_HEAL',n:1},p:[1,9],v:1.5},
 3:{fx:{t:'P_HEAL',n:2},p:[1,8],v:3},
 4:{fx:{t:'P_DIS',n:1},p:[1,9],v:1.5},
 5:{fx:{t:'P_DIS',n:2},p:[1,8],v:2.5},
 6:{fx:{t:'P_RECALL'},p:[1,8],v:2},
 7:{fx:{t:'P_KILL_GE',n:7},p:[1,7],v:3.5},
 8:{fx:{t:'P_KILL_LE',n:4},p:[1,8],v:3},
 9:{fx:{t:'P_STEAL_LE',n:3},p:[2,7],v:4},
 10:{fx:{t:'P_STEAL_LE',n:5},p:[1,6],v:5.5},
 11:{fx:{t:'P_SWEEP_LE',n:2},p:[3,8],v:2},
 12:{fx:{t:'P_SWEEP_LE',n:3},p:[4,8],v:3.5},
 13:{fx:{t:'A_DMG',n:1},p:[1,8],v:3,ng:['狂乱','隠密']},
 14:{fx:{t:'D_KILL'},p:[1,8],v:2.5},
 15:{fx:{t:'S_MYTURN',n:2},p:[1,8],v:1.5},
 16:{fx:{t:'S_MYTURN',n:4},p:[1,6],v:2.5},
 17:{fx:{t:'S_ALLY',n:1},p:[1,8],v:2},
 18:{fx:{t:'S_ALLY',n:2},p:[1,7],v:4},
 // ここから欠点つき（「癖あり」だけに出る）
 19:{fx:{t:'P_SELF',n:1},p:[4,10],v:-2.5,bad:true},
 20:{fx:{t:'P_DROP',n:2},p:[4,10],v:-1.5,bad:true}
};
// 変わり札になるキャラ → no=番号 p=パワーの候補 k=付くかもしれないキーワード f=付くかもしれない効果（RFX の番号）
//   そのキャラらしい候補だけを書き、その中から抽選する。パワーは、候補のうち効果ごとの範囲（RFX の p）にも入るものだけが出る
//   まずは6キャラで試作
const RND={
 shuten:{no:1,p:[6,7,8,9,10],k:['','強靭','狂乱','隠密','狂乱+強靭'],f:[0,9,11,12,14,20]},            // 鬼の頭領。人さらい、酔って手札を落とす
 tamamo:{no:2,p:[2,3,4,5,6],k:['','隠密','猛毒','隠密+強靭'],f:[4,5,7,9,10,14,19]},                  // 傾国の美女、のちに殺生石
 yatagarasu:{no:3,p:[1,2,3,4,5],k:['隠密','狩猟','隠密+狩猟','隠密+狂乱'],f:[0,1,2,6,13,17,18,20]},  // 導きの烏
 kappa:{no:4,p:[1,2,3,4,5],k:['猛毒','強靭','猛毒+隠密','猛毒+強靭'],f:[0,2,3,4,5,9,19]},            // 河童の妙薬、尻子玉、皿の水
 nekomata:{no:5,p:[3,4,5,6,7],k:['狂乱','隠密','狂乱+隠密','狂乱+狩猟','狂乱+強靭'],f:[0,6,14,15,16,20]}, // 猫に九生、死者をあやつる
 amaterasu:{no:6,p:[6,7,8,9,10],k:['','強靭','狩猟'],f:[2,3,11,13,15,16,17,18,20]}                    // 日の光、岩戸がくれ
};
// 強さの段階（点数の範囲）。weak=弱い mid=それなり boss=強い odd=癖あり。点数の目安：普通の札で強いもの（酒呑童子・がしゃどくろ）が10.5、河童が6
const RND_TIER={weak:[3.5,6.5],mid:[8,10],boss:[11,13],odd:[3.5,11.5]};
// ボスの札だけ、効果ごとのパワーの上限をこれだけ超えられる
const BOSS_UP=2;
// 「？」マスで出る強さの割合（重み）
const RND_EVENT_W={weak:30,mid:30,boss:15,odd:25};

// 「？」マスで、札をめくる前に出る文（どれかひとつ）。強いか弱いか、めくるまでわからないことを伝える
const RND_TALES=[
 '石の下で、札がひとりでに光っている。大妖怪が眠っているのか、それとも小物のいたずらか。めくるまで、誰にもわからない。',
 '風に乗って、裏向きの札が一枚、足もとに落ちてきた。吉と出るか、凶と出るか。',
 '古い木の根元に、封じられた札がある。宿っているのは強い力か、かすかな力か、それともひと癖ある力か。',
 '狐が札をくわえて、じっとこちらを見ている。宝か、がらくたか。狐は目を細めるばかりだ。'
];

const kwList=s=>s?s.split('+'):[];
const kwNo=ks=>ks.reduce((t,k)=>t+KW_BIT[k],0);
const isRnd=id=>typeof id==='string'&&id.includes('~');
const baseId=id=>isRnd(id)?id.split('~')[0]:id;
const KW_V={狂乱:2,狩猟:1.5,隠密:2,強靭:1.5};
// 札の強さの点数＝パワー＋キーワード＋効果
function rndScore(p,ks,f){ return p+ks.reduce((t,k)=>t+(k==='猛毒'?(p<=4?3:2):KW_V[k]),0)+RFX[f].v; }
// 癖あり＝欠点つきか、小さいのにキーワードが2つ
const rndOdd=(p,ks,f)=>!!RFX[f].bad||(p<=2&&ks.length>=2);

// id から札のデータを作って C に登録する。おかしな id なら false
function regCard(id){
 if(!isRnd(id)) return typeof id==='string'&&Object.hasOwn(C,id);
 if(Object.hasOwn(C,id)) return true;
 const m=/^([a-z]+)~(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(id);
 if(!m||!Object.hasOwn(RND,m[1])) return false;
 const [v,k,f,p]=m.slice(2).map(Number);
 if(v!==RND_VER||k>31||!RFX[f]||p<1||p>10||id!==`${m[1]}~${v}.${k}.${f}.${p}`) return false;
 const b=C[m[1]],d={n:b.n,g:b.g,p,k:Object.keys(KW_BIT).filter(x=>k&KW_BIT[x]),rnd:true};
 if(b.r) d.r=b.r;
 if(RFX[f].fx) d.fx=RFX[f].fx;
 // 数え上げ（報酬の候補など）には出てこないように登録する
 Object.defineProperty(C,id,{value:d,enumerable:false});
 return true;
}
// ふだんの札とまったく同じ能力になってしまう組み合わせは出さない
function sameAsBase(ch,p,ks,f){ const b=C[ch]; return b.p===p&&kwNo(b.k)===kwNo(ks)&&fxText(b.fx)===fxText(RFX[f].fx); }
// そのキャラの、強さ tier に合う組み合わせ → [[id,…同じ能力でパワーちがい], …]
const rndCache={};
function rndPool(ch,tier){
 const key=ch+tier;
 if(rndCache[key]) return rndCache[key];
 const out=[],[lo,hi]=RND_TIER[tier];
 for(const s of RND[ch].k) for(const f of RND[ch].f){
  const ks=kwList(s),r=RFX[f];
  if(r.ng&&r.ng.some(k=>ks.includes(k))) continue;
  const max=Math.min(10,r.p[1]-ks.reduce((t,k)=>t+KW_DOWN[k],0)+(tier==='boss'?BOSS_UP:0)),ids=[];
  for(const p of RND[ch].p){
   if(p<r.p[0]||p>max) continue;
   const sc=rndScore(p,ks,f);
   if(sc>=lo&&sc<=hi&&rndOdd(p,ks,f)===(tier==='odd')&&!sameAsBase(ch,p,ks,f)) ids.push(`${ch}~${RND_VER}.${kwNo(ks)}.${f}.${p}`);
  }
  if(ids.length) out.push(ids);
 }
 return rndCache[key]=out;
}
// 1枚つくる：キャラ → 能力 → パワー の順に抽選。where＝boss / event
function rollCard(where){
 const tier=where==='event'?wpick(RND_EVENT_W):where;
 // その強さの組み合わせがほとんどないキャラは外す（同じ札ばかり出ないように。例：弱い酒呑童子）
 const ch=pickOf(Object.keys(RND).filter(c=>rndPool(c,tier).length>=3));
 const id=pickOf(pickOf(rndPool(ch,tier)));
 regCard(id);
 return id;
}
