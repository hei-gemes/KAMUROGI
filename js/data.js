// カード・敵・マップ・お守りのデータ
// バランス調整は基本的にこのファイルだけ触ればOK
//   n=名前 g=札の真ん中の漢字 p=パワー k=キーワード fx=効果
//   効果の種類は README の「効果の種類」を参照
'use strict';

const KW={狂乱:'狂',狩猟:'狩',猛毒:'毒',隠密:'隠',強靭:'靭'};
const KWD={狂乱:'生き残れば、1回の手番に2回攻撃できる',狩猟:'攻撃するとき、ブロックさせる相手を指名できる',猛毒:'戦った相手を、パワーに関係なく必ず破壊する',隠密:'隠密を持つ妖怪にしかブロックされない',強靭:'1度だけ、破壊される代わりに消耗状態になる'};
const C={
 tanuki:{n:'豆狸',g:'狸',p:1,k:['隠密'],fx:{t:'P_DIS',n:1}},
 hitotsume:{n:'一つ目小僧',g:'目',p:1,k:['猛毒']},
 azuki:{n:'小豆洗い',g:'豆',p:2,k:[],fx:{t:'P_HEAL',n:1}},
 zashiki:{n:'座敷童子',g:'童',p:2,k:['強靭'],fx:{t:'P_RECALL'}},
 ittan:{n:'一反木綿',g:'布',p:2,k:['隠密'],fx:{t:'S_MYTURN',n:3}},
 yamabiko:{n:'山彦',g:'山',p:2,k:[],fx:{t:'P_DMG',n:1}},
 amanojaku:{n:'天邪鬼',g:'邪',p:2,k:[],fx:{t:'P_KILL_GE',n:7}},
 kappa:{n:'河童',g:'河',p:3,k:['猛毒']},
 kamaitachi:{n:'鎌鼬',g:'鎌',p:3,k:['狂乱']},
 bakeneko:{n:'化け猫',g:'猫',p:3,k:['狩猟'],fx:{t:'D_KILL'}},
 yukionna:{n:'雪女',g:'雪',p:4,k:[],fx:{t:'P_KILL_LE',n:4}},
 rokuro:{n:'ろくろ首',g:'首',p:4,k:[],fx:{t:'A_DMG',n:1}},
 kitsune:{n:'妖狐',g:'狐',p:4,k:[],fx:{t:'P_STEAL_LE',n:5}},
 nurikabe:{n:'塗壁',g:'壁',p:5,k:['強靭'],fx:{t:'S_ALLY',n:1}},
 tsuchigumo:{n:'土蜘蛛',g:'蜘',p:5,k:['猛毒']},
 nekomata:{n:'猫又',g:'又',p:5,k:['狂乱']},
 tengu:{n:'天狗',g:'天',p:6,k:['狩猟']},
 nue:{n:'鵺',g:'鵺',p:6,k:['隠密']},
 ushioni:{n:'牛鬼',g:'牛',p:7,k:[],fx:{t:'D_KILL'}},
 umibouzu:{n:'海坊主',g:'海',p:7,k:['強靭']},
 gasha:{n:'がしゃどくろ',g:'骨',p:7,k:[],fx:{t:'P_SWEEP_LE',n:3}},
 oni:{n:'鬼',g:'鬼',p:8,k:['狂乱']},
 kyubi:{n:'九尾の狐',g:'九',p:8,k:[],fx:{t:'P_DMG',n:1}},
 shuten:{n:'酒呑童子',g:'酒',p:9,k:['強靭']},
 orochi:{n:'八岐大蛇',g:'蛇',p:10,k:[]}
};
// デッキ編成で「必ず入れる」と固定できる枚数
const PIN_MAX=3;

// はじめのデッキ（10枚）。ランの最初に、この中から1つを選ぶ
//   id=セーブ用の名前 n=デッキ名 g=印の漢字 d=ひとこと説明 tip=戦い方のコツ
const STARTERS=[
 {id:'hayate',n:'疾風の群れ',g:'風',d:'狂乱・狩猟・隠密で、先に攻めてライフを削りきる',tip:'小さい妖怪を早めに並べて、どんどん攻撃。ブロックされにくい札が多い',
  deck:['tanuki','yamabiko','ittan','nue','kamaitachi','kamaitachi','bakeneko','rokuro','nekomata','tengu']},
 {id:'doku',n:'猛毒の沼',g:'毒',d:'猛毒と強靭で受け止め、大物を相打ちで倒す',tip:'猛毒の妖怪でブロックすれば、どんな大物も道連れ。回復と強靭でじっくり粘る',
  deck:['hitotsume','ushioni','azuki','zashiki','kappa','kappa','yukionna','nurikabe','tsuchigumo','umibouzu']},
 {id:'yojutsu',n:'妖術の座',g:'術',d:'出したときの効果で、相手の場を崩して奪う',tip:'相手が強い妖怪を出したら、天邪鬼や雪女で破壊、妖狐で横取り。札を出す順番が大事',
  deck:['tanuki','hitotsume','zashiki','amanojaku','yamabiko','bakeneko','kitsune','yukionna','ushioni','gasha']}
];
// 敵。id → name=名前 g=印の漢字 life=ライフ bugs=憑依の回数 desc=説明 deck=山札（10枚）
const FOES={
 // 最初の1戦（誰でも勝てるくらい）
 warashi:{name:'迷子の座敷童子',g:'童',life:2,bugs:0,desc:'小さな妖怪ばかり。憑依してこない',deck:['zashiki','zashiki','zashiki','azuki','azuki','amanojaku','amanojaku','amanojaku','yamabiko','kamaitachi']},
 azukijii:{name:'小豆洗いの爺',g:'豆',life:2,bugs:0,desc:'小さな妖怪ばかり。憑依してこない',deck:['azuki','azuki','azuki','azuki','zashiki','zashiki','amanojaku','amanojaku','yamabiko','kamaitachi']},
 // 1階のザコ（前半）
 hitotsume_mure:{name:'一つ目小僧の群れ',g:'目',life:2,bugs:1,desc:'小さな妖怪の群れ。猛毒に注意',deck:['hitotsume','tanuki','azuki','azuki','amanojaku','zashiki','amanojaku','kamaitachi','zashiki','azuki']},
 neko_kobun:{name:'化け猫の子分',g:'猫',life:2,bugs:1,desc:'狩猟で狙ってくる',deck:['bakeneko','kamaitachi','azuki','azuki','tanuki','amanojaku','ittan','zashiki','hitotsume','kappa']},
 // 1階のザコ（後半）
 kappa_kobun:{name:'河童の子分',g:'河',life:3,bugs:1,desc:'猛毒の河童が2体',deck:['kappa','kappa','hitotsume','azuki','amanojaku','kamaitachi','bakeneko','azuki','zashiki','tanuki']},
 rokurokubi:{name:'ろくろ首',g:'首',life:3,bugs:1,desc:'攻撃するだけでライフを削ってくる',deck:['rokuro','kamaitachi','azuki','zashiki','tanuki','zashiki','bakeneko','amanojaku','hitotsume','azuki']},
 // 1階のエリート
 tsuchigumo_e:{name:'土蜘蛛',g:'蜘',life:3,bugs:1,desc:'猛毒の群れ。ブロックは命がけ',deck:['tsuchigumo','tsuchigumo','kappa','hitotsume','hitotsume','yukionna','bakeneko','azuki','yamabiko','zashiki']},
 nekomata_e:{name:'猫又',g:'又',life:3,bugs:1,desc:'狂乱で2回攻撃してくる',deck:['nekomata','kamaitachi','bakeneko','azuki','tanuki','azuki','zashiki','yamabiko','zashiki','hitotsume']},
 // 1階のボス
 kappa_oyabun:{name:'河童の親分',g:'河',life:3,bugs:1,desc:'猛毒持ちが多い。憑依は1回だけ',deck:['kappa','kappa','yamabiko','kamaitachi','azuki','hitotsume','bakeneko','tsuchigumo','nekomata','umibouzu']},
 // 2階のザコ
 ittan_z:{name:'一反木綿',g:'布',life:3,bugs:1,desc:'隠密で止めにくい',deck:['ittan','tanuki','yukionna','zashiki','bakeneko','azuki','kamaitachi','azuki','nurikabe','kappa']},
 yukionna_z:{name:'雪女',g:'雪',life:3,bugs:1,desc:'場に出た妖怪を凍らせて壊す',deck:['yukionna','yukionna','kitsune','rokuro','nurikabe','kappa','zashiki','azuki','amanojaku','bakeneko']},
 // 2階のエリート
 ushioni_e:{name:'牛鬼',g:'牛',life:3,bugs:2,desc:'大きくてしぶとい',deck:['ushioni','umibouzu','tsuchigumo','nurikabe','bakeneko','kappa','yukionna','rokuro','azuki','zashiki']},
 oni_e:{name:'鬼の一団',g:'鬼',life:3,bugs:2,desc:'狂乱で暴れまわる',deck:['oni','kappa','kamaitachi','kamaitachi','bakeneko','rokuro','bakeneko','yamabiko','azuki','tanuki']},
 // 2階のボス
 daitengu:{name:'大天狗',g:'天',life:3,bugs:2,desc:'狩猟と隠密で攻めてくる',deck:['tengu','kamaitachi','nue','rokuro','ittan','kitsune','amanojaku','oni','hitotsume','azuki']},
 // 3階のザコ
 kitsune_z:{name:'妖狐',g:'狐',life:3,bugs:2,desc:'場の妖怪を奪ってくる',deck:['kitsune','kappa','yukionna','nue','ittan','tanuki','rokuro','nurikabe','yamabiko','azuki']},
 umibouzu_z:{name:'海坊主',g:'海',life:3,bugs:2,desc:'強靭で倒れにくい',deck:['umibouzu','nurikabe','gasha','kappa','tsuchigumo','zashiki','azuki','yukionna','bakeneko','hitotsume']},
 // 3階のエリート
 shuten_e:{name:'酒呑童子',g:'酒',life:4,bugs:2,desc:'鬼の頭領',deck:['shuten','oni','ushioni','nekomata','tengu','kamaitachi','rokuro','zashiki','azuki','yamabiko']},
 gasha_e:{name:'がしゃどくろ',g:'骨',life:4,bugs:2,desc:'小さな妖怪をまとめて壊す',deck:['gasha','gasha','ushioni','umibouzu','tsuchigumo','kappa','yukionna','zashiki','tanuki','amanojaku']},
 // 3階のボス（最後）
 orochi_b:{name:'八岐大蛇',g:'蛇',life:4,bugs:2,desc:'最後のボス。ライフ4で大物ぞろい',deck:['orochi','shuten','gasha','ushioni','kyubi','tsuchigumo','yukionna','bakeneko','tanuki','zashiki']}
};
// どのマスで、どの敵が出るか（リストの中からランダム）
const ENC={
 first:['warashi','azukijii'],                    // 1階の1マス目
 zako:[                                          // ザコ戦（だんだん強くなる）
  ['hitotsume_mure','neko_kobun'],               // 1階の2〜3マス目
  ['kappa_kobun','rokurokubi'],                  // 1階の4マス目から
  ['ittan_z','yukionna_z'],                      // 2階
  ['kitsune_z','umibouzu_z']                     // 3階
 ],
 elite:[['tsuchigumo_e','nekomata_e'],['ushioni_e','oni_e'],['shuten_e','gasha_e']], // 階ごと
 boss:['kappa_oyabun','daitengu','orochi_b']     // 階ごと
};

// マップ：FLOORS階まで。1階は MAP_ROWS マス＋ボス。横は MAP_COLS 列、道は MAP_PATHS 本
const FLOORS=3,MAP_ROWS=7,MAP_COLS=4,MAP_PATHS=4;
// マスの種類 g=印 n=名前 d=説明
const NODE={
 zako:{g:'戦',n:'ザコ戦',d:'ふつうの妖怪と戦う。勝つと札を1枚選べる'},
 event:{g:'？',n:'「？」',d:'何が起きるかわからない'},
 elite:{g:'強',n:'エリート',d:'強い妖怪と戦う。勝つとパワー4以上の札から選べる'},
 boss:{g:'主',n:'ボス',d:'この階のぬし。勝つとパワー6以上の札から選べる'}
};
// マスの種類の出やすさ（重み）。1マス目は必ずザコ戦。エリートは ELITE_FROM マス目から
const NODE_W={zako:50,event:30,elite:20};
const ELITE_FROM=[4,3,3]; // 階ごと（1階は4マス目から）
// 「？」マスで起きること（重み）
const EVENTS={card:35,burn:20,ambush:20,shrine:25};
// 報酬の札の候補（パワーの下限）
const REWARD_MIN={zako:0,event:0,elite:4,boss:6};
const RELICS=[
 {id:'magatama',n:'勾玉',g:'玉',d:'ライフ4で戦いを始める'},
 {id:'kitsunemen',n:'狐の面',g:'面',d:'憑依を3回使える'},
 {id:'kozuchi',n:'打ち出の小槌',g:'槌',d:'自分の場の妖怪は、すべてパワー+1'}
];
const TRG={P:'プ',A:'攻',D:'戦',S:'常'};

// 効果の説明文（新しい効果を作ったら、ここに文章を足す）
function fxText(f){
 if(!f) return '';
 const n=f.n;
 return ({
  P_DMG:`プレイ：相手はライフを${n}失う`,
  P_HEAL:`プレイ：自分のライフを${n}回復（最大5）`,
  P_DIS:`プレイ：相手は手札をランダムに${n}枚捨てる`,
  P_RECALL:'プレイ：自分の捨て札からランダムに1枚を手札に戻す',
  P_KILL_GE:`プレイ：相手のパワー${n}以上の妖怪1体を破壊`,
  P_KILL_LE:`プレイ：相手のパワー${n}以下の妖怪1体を破壊`,
  P_STEAL_LE:`プレイ：相手のパワー${n}以下の妖怪1体を奪う`,
  P_SWEEP_LE:`プレイ：相手のパワー${n}以下の妖怪をすべて破壊`,
  A_DMG:`攻撃：相手はライフを${n}失う`,
  D_KILL:'戦死：相手の妖怪1体を破壊',
  S_MYTURN:`自分の手番中はパワー+${n}`,
  S_ALLY:`自分の場のほかの妖怪はパワー+${n}`
 })[f.t];
}
