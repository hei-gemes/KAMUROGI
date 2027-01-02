// ⚙ の「あそびかた」「アイコン」：図つきの説明（1ページずつめくる）
// 図は写真ではなく、対戦画面と同じ部品（cardHTML・barHTML と css/board.css）で組み立てる。札や画面の見た目を変えると、図もいっしょに変わる
'use strict';

/* ---------- 図の部品 ---------- */
// 図の札。cl＝対戦画面と同じ印のクラス（stolen・cand・ex など）。dead＝破壊される、no＝使えない（図だけの印）
const hc=(id,cl='')=>cardHTML({...def(id),ex:/\bex\b/.test(cl)},cl,true);
// パワーが上がっている札（数字が黄色）
const hcUp=(id,v)=>`<div class="cd">${cardFace(id,C[id],v,true,true)}</div>`;
// 図。w・h＝図の中での大きさ。箱の幅に合わせて、中身をまるごと拡大縮小する（fitHelp）
const fig=(w,h,body,cl='')=>`<div class="dm ${cl}" style="aspect-ratio:${w}/${h}" data-w="${w}" aria-hidden="true" inert><div class="dmi" style="width:${w}px;height:${h}px">${body}</div></div>`;
function fitHelp(){ document.querySelectorAll('.dm').forEach(e=>{ e.firstElementChild.style.transform=`scale(${e.clientWidth/e.dataset.w})`; }); }
addEventListener('resize',fitHelp);
const arw=(cl='')=>`<svg class="ar ${cl}" viewBox="0 0 24 24"><path d="M3 12h16M13 5l7 7-7 7"/></svg>`;
const no=(n,x,y)=>`<b class="no-b" style="left:${x}px;top:${y}px">${n}</b>`;
const dotsOf=(n,max,sk)=>`<span class="bar ${sk} in"><span class="dots">${Array.from({length:max},(_,i)=>`<i class="${i<n?'':'off'}"></i>`).join('')}</span></span>`;
const bugsOf=(n,max)=>`<span class="bugs in">${Array.from({length:max},(_,i)=>`<i class="${i<n?'':'off'}"></i>`).join('')}</span>`;
const sealOf=sk=>`<span class="bar ${sk} in"><span class="seal">${sk==='e'?'敵':'我'}</span></span>`;
// 番号つきの説明（図の番号とそろえる）
const nums=l=>`<ol class="hn">${l.map(([t,d],i)=>`<li><b class="no-b">${i+1}</b><span><b>${t}</b>${d}</span></li>`).join('')}</ol>`;
// 絵を左、説明を右に置いた行
const row=(pic,t,d)=>`<div class="kr"><div class="kp" aria-hidden="true">${pic}</div><div><b>${t}</b><p>${d}</p></div></div>`;
// 図のための、対戦の途中のようす
const HELP_G={eg:'少',
 e:{name:'スクナビコナ',max:3,life:2,bmax:2,bugs:1,hand:[0,0,0,0,0],deck:[0,0,0,0],disc:[0,0]},
 p:{name:'あなた',max:3,life:3,bmax:2,bugs:2,hand:[],deck:[0,0,0,0]}};

const nodePic=k=>`<img src="img/map/${k}.webp" alt="" width="32" height="32">`;

/* ---------- あそびかた ---------- */
const RULES=[
 ['勝ちかた',()=>fig(326,132,`<div class="hl">${sealOf('e')}<b>相手のライフ</b>${dotsOf(3,3,'e')}${arw()}${dotsOf(0,3,'e')}<em>勝ち！</em></div><div class="hl">${sealOf('p')}<b>あなたのライフ</b>${dotsOf(3,3,'p')}${arw()}${dotsOf(0,3,'p')}<em class="bad">負け</em></div>`,'col')
  +`<p>相手のライフを0にしたら勝ちです。</p><h3>あなたのはじまりの持ち物</h3><ul><li>ライフ ${dotsOf(3,3,'p')} 3つ</li><li>憑依（ひょうい） ${bugsOf(2,2)} 2回</li><li>山札10枚。そのうち5枚が手札になります</li></ul><p>手札が減ったら、すぐ山札から5枚まで引きます。</p>`],
 ['自分の番にできること',()=>fig(326,216,`<div class="hp"><span class="slot"></span>${arw('up')}${hc('nekomata','sel')}<b>手札から1枚出す</b></div><em class="or">どちらか<br>1つ</em><div class="hp"><span class="hl2">${sealOf('e')}${dotsOf(3,3,'e')}</span>${arw('up')}${hc('ushioni')}<b>場の札で攻撃する</b></div>`)
  +'<p>どちらか1つをすると、相手の番になります。</p><p>何もできないと負けです（手札がなく、場の札がどれも攻撃できないときも）。</p>'],
 ['攻撃とブロック',()=>fig(326,284,`<div class="hd3"><span>攻める札</span><span>守る側</span></div>
<div class="hb">${hc('ushioni')}${arw()}${hc('kappa','dead')}<p><b>${C.ushioni.p} 対 ${C.kappa.p}</b>パワーの低い方が破壊される</p></div>
<div class="hb">${hc('tamamo','dead')}${arw()}${hc('tamuramaro','dead')}<p><b>${C.tamamo.p} 対 ${C.tamuramaro.p}</b>同じなら両方とも破壊される</p></div>
<div class="hb">${hc('ushioni')}${arw()}<span class="lf">${dotsOf(2,3,'e')}</span><p><b>ブロックしない</b>ライフが1減る</p></div>`,'col')
  +'<p>攻撃されたら、自分の場の札1枚でブロックするかを選べます。</p>'],
 ['憑依（ひょうい）',()=>fig(326,196,`<div class="hp"><i class="stp">1</i>${hc('ushioni')}<b>相手が札を<br>出した瞬間に</b></div>${arw()}<div class="hp"><i class="stp">2</i><span class="poss">${bugsOf(2,2)}${arw('dn')}${bugsOf(1,2)}</span><b>憑依を1回<br>使うと</b></div>${arw()}<div class="hp"><i class="stp">3</i>${hc('ushioni','stolen')}<b>あなたの場に<br>出せる</b></div>`)
  +'<ul><li>出したときの効果（召喚）も、奪った側が使います</li><li>奪われた側は、すぐにもう1回自分の番になります</li><li>相手も、あなたの札に憑依してきます</li></ul>'],
 ['札のえらびかた',()=>fig(390,274,`<div class="sheet on">${zoomCardHTML(def('nekomata'))}<div class="sx"><h3>${C.nekomata.n}</h3>${infoHTML(def('nekomata'))}<div class="btns"><span class="btn">この札を出す</span></div></div></div>${no(1,8,4)}${no(2,140,196)}${no(3,300,206)}`)
  +nums([['札をタップ','すると、名前と効果が出ます'],['虫眼鏡','で、札を大きく見られます'],['赤いボタン','を押すまでは決まりません。外側をタップすると閉じます']])],
 ['そのほか',()=>fig(390,178,`<div class="fld p two">${['nekomata','ushioni','kappa','ittan','raiko','gaki'].map((id,i)=>hc(id,i===1?'stolen':'')).join('')}</div>`)
  +`<ul><li>場に出せるのは${FIELD_MAX}枚まで。6枚目からは2段に並びます</li><li>「奪」の印は、奪って（奪われて）場にいる札です</li><li>「パワー4以下」などの効果は、増えた分もふくむ今の数字で決まります</li><li>手札を捨てさせても、相手は山札からすぐ引き直します。そのぶん山札が減ります</li><li>札の効果で奪った札は、召喚の効果が出ません（憑依で奪ったときは出ます）</li><li>⚙や持ち物を開いているあいだは、戦いも止まります</li></ul>`],
 ['無限夜行',()=>fig(326,96,`<div class="hl">${nodePic('boss')}<b>3階のヌシに勝つ</b></div><div class="hl">${nodePic('zako')}${nodePic('elite')}${nodePic('boss')}${arw()}${nodePic('zako')}${nodePic('elite')}${nodePic('boss')}<em>…</em></div>`,'col')
  +`<p>3階のヌシに勝つと挑める、負けるまで続く夜の旅です。</p><ul><li>山札とお守りは、そのまま持っていけます。お守りの枠は1つ増えます</li><li>5マスとヌシの、短いマップが続きます。進むほど、敵は強くなります</li><li>何戦目まで行けたかが、最高記録としてタイトルに残ります</li></ul><h3>祟り（たたり）</h3><div class="hsk">${SKULL}${SKULL}${SKULL}</div><ul><li>ヌシに勝つと、3つの祟りから1つを選べます。「敵のライフが1多い」のような不利が、無限夜行が終わるまで続きます</li><li>そのかわり、変わり札がもらえます。髑髏が多いほど不利は重く、褒美は豪華です</li><li>${YK.forceFrom}戦目までは断れます。そこから先は、必ず1つ選びます</li><li>かかっている祟りは、持ち物の「夜行」と、相手の捨て札の画面で見られます</li></ul>`],
 ['無限夜行の褒美',()=>`<p>無限夜行でもらえるものの一覧です。無限夜行のあいだは、持ち物の「夜行」で、次の褒美まであと何戦かも見られます。</p>${yakoPrizes()}`]
];

/* ---------- アイコン ---------- */
const HELP_NAV=()=>`<div class="hnav"><span class="here"><span class="crw"><img src="img/map/crow.webp" alt=""></span>1-3</span><span class="chn">${charmIcon('suzu')}</span><span class="nv" data-nav="map">${navIcon('map')}</span><span class="nv">${navIcon('menu')}</span></div>`;
const ICONS=[
 ['画面の上（相手）',()=>fig(390,284,`${HELP_NAV()}<div class="bar e">${barHTML('e',HELP_G)}</div><div class="fld e">${hc('kappa')}${hc('nurikabe')}</div><div class="mid"><div class="msg">あなたの手番</div><div class="prm">札を1枚出すか、場の札で攻撃しよう</div></div>${no(1,56,33)}${no(2,120,33)}${no(3,295,33)}${no(4,347,33)}${no(5,222,80)}${no(6,264,80)}${no(7,304,87)}${no(8,346,87)}${no(9,78,224)}`,'stg up')
  +nums([['今いるところ','「1-3」は1階の3マス目'],['お守り','持っているお守り'],['マップ','今の階のマップを見る'],['メニュー','この説明や設定、中断'],['相手のライフ','紫の勾玉。0にすると勝ち'],['相手の憑依','人魂の数だけ、まだ奪える'],['相手の手札と山札','残りの枚数'],['相手の捨て札','タップすると、中身を見られる'],['今の出来事','起きたことと、次にすること']])],
 ['画面の下（あなた）',()=>fig(390,322,`<div class="fld p">${hc('nekomata')}${hc('ushioni')}</div><div class="bar p">${barHTML('p',HELP_G)}</div><div class="hand" style="--n:4">${['yatagarasu','gaki','raiko','yamato','ittan'].map((id,i)=>cardHTML(def(id),'',true,fanStyle(i,5,-1))).join('')}</div>${no(1,96,34)}${no(2,235,172)}${no(3,276,172)}${no(4,312,172)}${no(5,355,172)}${no(6,3,238)}`,'stg low')
  +nums([['あなたの場','出した札が並ぶ。ここの札で攻撃する'],['あなたのライフ','赤い勾玉。0になると負け'],['あなたの憑依','人魂の数だけ、まだ奪える'],['山札','残りの枚数'],['持ち物','デッキ・お守り・戦いの記録を見る'],['手札','ここから1枚出す']])],
 ['札の見かた',()=>fig(326,172,`<div class="bigc">${hc('nekomata')}${no(1,50,8)}${no(2,8,92)}${no(3,78,92)}</div><ul class="cal"><li><b class="no-b">1</b>パワー（強さ）</li><li><b class="no-b">2</b>丸：キーワード</li><li><b class="no-b">3</b>四角：効果が出るとき</li></ul>`)
  +'<h3>札につく印</h3>'
  +fig(326,124,[[hc('nekomata','stolen'),'奪った・<br>奪われた'],[hc('zashiki','ex'),'回生を<br>使った'],[hcUp('ittan',5),'黄色は<br>パワー増'],[hc('kappa','cand'),'今えらべる<br>札'],[hc('raiko','rnd'),'色のふちは<br>変わり札']].map(([c,t])=>`<div class="mk">${c}<span>${t}</span></div>`).join(''),'mks')
  +`<p>変わり札は、ふちの色で強さがわかります。</p><p class="rns">${rankTag('')}${rankTag('tsuyo')}${rankTag('jack')}<span class="rn awa">覚醒</span></p>`],
 ['丸：キーワード',()=>[
   ['修羅',hc('kamaitachi')+`<span class="arx">${arw()}${arw()}</span>`],
   ['奇襲',hc('sarutahiko')+arw()+hc('kappa','cand')],
   ['祟り',hc('hitotsume','dead')+arw()+hc('daidara','dead')],
   ['幻影',hc('sukuna')+arw()+hc('nurikabe','no')],
   ['回生',hc('zashiki')+arw()+hc('zashiki','ex')]
  ].map(([k,p])=>row(p,iconKW(k)+k,KWD[k])).join('')],
 ['四角：効果が出るとき',()=>[
   ['yatagarasu','場に出たとき'],['gaki','攻撃したとき（ブロックが決まる前）'],['izanami','破壊されたとき（回生で復活するときも）'],['uzume','場にいるあいだずっと']
  ].map(([id,d])=>{ const t=C[id].fx.t[0]; return row(hc(id),iconFX(t)+TRGN[t],`${d}<small>例：${C[id].n}「${fxParts(C[id].fx).body}」</small>`); }).join('')+'<p>場の札の「常」の印がうすいときは、一つ目小僧の力で、効果が止まっています。</p>']
];
const HELP={rules:RULES,kw:ICONS};
function helpTab(m){
 const l=HELP[m.tab],i=m.pg||0;
 return `<div class="hh"><h3>${l[i][0]}</h3><span>${i+1} / ${l.length}</span></div><div class="help">${l[i][1]()}</div>`;
}
// めくるボタン。はしのページでは、見えないまま場所だけ残す（閉じるボタンが動かないように）
function pagerHTML(m){
 const i=m.pg||0,n=HELP[m.tab].length;
 const b=(to,t,ok)=>`<button class="btn ghost pgb" data-pg="${to}"${ok?'':' disabled style="visibility:hidden"'}>${t}</button>`;
 return `<div class="btns pgs">${b(i-1,'‹ まえ',i>0)}<button class="btn" data-a="x">閉じる</button>${b(i+1,'つぎ ›',i<n-1)}</div>`;
}
