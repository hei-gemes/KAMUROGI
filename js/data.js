// カード・敵・マップ・お守りのデータ
// バランス調整は基本的にこのファイルだけ触ればOK
//   n=名前 r=振り仮名（漢字の名前だけ。カタカナ・ひらがなの名前はなし） g=絵がない札の仮の漢字 p=パワー k=キーワード fx=効果
//   効果の種類は README の「効果の種類」を参照
//   どの札にも持ち味があるように、ただの上位互換・下位互換は作らない（node tools/test_cards.js で確かめる）
'use strict';

const KW={修羅:'修',奇襲:'奇',祟り:'祟',幻影:'幻',回生:'生'};
const KWD={修羅:'1回の手番に2回攻撃できる（1回目のあと、場に残っていれば）',奇襲:'攻撃するとき、戦う相手の札を選べる',祟り:'戦った相手を、パワーに関係なく必ず破壊する',幻影:'幻影を持つ札にしかブロックされない',回生:'1度だけ、討死しても復活する。討死の効果が出るのは、復活するときだけ'};
const C={
 // ── 神さま ──
 amaterasu:{n:'アマテラス',g:'日',p:8,k:[],fx:{t:'S_SUN',n:0,ban:'幻影'}},
 susanoo:{n:'スサノオ',g:'嵐',p:8,k:['修羅'],fx:{t:'P_SEAL'}},
 tsukuyomi:{n:'ツクヨミ',g:'月',p:5,k:['幻影'],fx:{t:'S_MOON'}},
 kushinada:{n:'クシナダ',g:'櫛',p:4,k:[],fx:{t:'P_BLESS'}},
 izanagi:{n:'イザナギ',g:'凪',p:5,k:[],fx:{t:'P_REVIVE'}},
 izanami:{n:'イザナミ',g:'冥',p:5,k:[],fx:{t:'D_STEAL',n:5}},
 okuninushi:{n:'オオクニヌシ',g:'国',p:6,k:['回生'],fx:{t:'D_HEAL',n:2}},
 sukuna:{n:'スクナビコナ',g:'少',p:1,k:['幻影'],fx:{t:'P_HEAL',n:2}},
 takemikazuchi:{n:'タケミカヅチ',g:'雷',p:9,k:[],fx:{t:'S_BAN',ban:'回生'}},
 uzume:{n:'アメノウズメ',g:'舞',p:2,k:[],fx:{t:'S_ALLY',n:2}},
 sarutahiko:{n:'サルタヒコ',g:'導',p:4,k:['奇襲'],fx:{t:'P_EXTRA'}},
 omoikane:{n:'オモイカネ',g:'思',p:3,k:[],fx:{t:'P_DIS',n:2}},
 yamato:{n:'ヤマトタケル',g:'剣',p:4,k:['奇襲','幻影']},
 tajikarao:{n:'アメノタヂカラオ',g:'力',p:7,k:['奇襲','回生']},
 watatsumi:{n:'ワタツミ',g:'潮',p:6,k:[],fx:{t:'P_RECALL_ALL'}},
 // ── 大妖怪・英雄 ──
 orochi:{n:'八岐大蛇',r:'やまたのおろち',g:'蛇',p:10,k:['修羅','祟り'],fx:{t:'A_KILL_RND',sac:1}},
 yatagarasu:{n:'八咫烏',r:'やたがらす',g:'烏',p:2,k:['幻影'],fx:{t:'P_DMG',n:1}},
 yato:{n:'夜刀神',r:'やとのかみ',g:'夜',p:4,k:['祟り'],fx:{t:'A_DIS',n:1}},
 otakemaru:{n:'大嶽丸',r:'おおたけまる',g:'嶽',p:8,k:['回生'],fx:{t:'S_NOKW',n:4}},
 omukade:{n:'大百足',r:'おおむかで',g:'百',p:6,k:['祟り','回生']},
 nue:{n:'鵺',r:'ぬえ',g:'鵺',p:6,k:['幻影'],fx:{t:'P_SAC',n:1}},
 shuten:{n:'酒呑童子',r:'しゅてんどうじ',g:'酒',p:9,k:['奇襲'],fx:{t:'P_EAT'}},
 tamuramaro:{n:'坂上田村麻呂',r:'さかのうえのたむらまろ',g:'田',p:4,k:[],fx:{t:'P_SWEEP_GE',n:7}},
 raiko:{n:'源頼光',r:'みなもとのよりみつ',g:'頼',p:5,k:['奇襲'],fx:{t:'D_KILL'}},
 tamamo:{n:'玉藻前',r:'たまものまえ',g:'玉',p:4,k:[],fx:{t:'P_STEAL_LE',n:6}},
 gasha:{n:'がしゃどくろ',g:'骨',p:5,k:['回生'],fx:{t:'S_GRAVE',n:2}},
 ushioni:{n:'牛鬼',r:'うしおに',g:'牛',p:7,k:[],fx:{t:'D_TAKE'}},
 tsuchigumo:{n:'土蜘蛛',r:'つちぐも',g:'蜘',p:5,k:['奇襲','祟り']},
 daidara:{n:'ダイダラボッチ',g:'巨',p:9,k:[],fx:{t:'A_SWEEP_LE',n:2}},
 ibaraki:{n:'茨木童子',r:'いばらきどうじ',g:'茨',p:6,k:['修羅'],fx:{t:'D_NULL',n:2}},
 ura:{n:'温羅',r:'うら',g:'温',p:7,k:['修羅','回生']},
 // ── 妖怪 ──
 kappa:{n:'河童',r:'かっぱ',g:'河',p:3,k:[],fx:{t:'P_STEAL_MIN',n:3}},
 zashiki:{n:'座敷童子',r:'ざしきわらし',g:'童',p:2,k:['回生'],fx:{t:'D_DMG',n:1}},
 nurarihyon:{n:'ぬらりひょん',g:'瓢',p:3,k:['幻影'],fx:{t:'S_LEAD',n:4}},
 kamaitachi:{n:'鎌鼬',r:'かまいたち',g:'鎌',p:3,k:['修羅'],fx:{t:'S_MYTURN',n:4}},
 umibouzu:{n:'海坊主',r:'うみぼうず',g:'海',p:7,k:['回生'],fx:{t:'P_DIS',n:1}},
 nurikabe:{n:'塗壁',r:'ぬりかべ',g:'壁',p:6,k:['回生'],fx:{t:'S_NOATK_LE',n:3}},
 nekomata:{n:'猫又',r:'ねこまた',g:'猫',p:6,k:['修羅'],fx:{t:'P_RECALL'}},
 ittan:{n:'一反木綿',r:'いったんもめん',g:'布',p:2,k:['幻影'],fx:{t:'S_MYTURN',n:3}},
 hitotsume:{n:'一つ目小僧',r:'ひとつめこぞう',g:'目',p:1,k:['祟り'],fx:{t:'S_NOSTAND'}},
 sunekosuri:{n:'すねこすり',g:'脛',p:1,k:['幻影'],fx:{t:'P_KILL_MAX'}},
 gaki:{n:'餓鬼',r:'がき',g:'餓',p:2,k:[],fx:{t:'A_DMG',n:1}}
};
// イラストがある札（次の2つを置いたら、ここに id を足す。縦横は5:7、文字や枠は描かない）
//   img/cards/<id>.webp　 大きい札用の全身（800×1120px）
//   img/cards/<id>-s.webp 手札・場などの小さい札用。顔が見えるように上半身に寄せる（330×462px）
//   ない札は、仮に g の漢字を大きく表示する
const ART=['kushinada','amaterasu','orochi','kappa','nekomata','izanami','uzume'];
// 神社で「必ず入れる」と固定できる枚数（縁結びの糸があれば1枚多い。core.js の pinMax）
const PIN_MAX=2;
// 場に出せる札の上限（本家マインドバグには上限がないが、画面に収めるため10枚まで。ふだんは5枚前後に収まる）
const FIELD_MAX=10;

// はじめのデッキ（10枚）。ランの最初に、この中から1つを選ぶ
//   id=セーブ用の名前 n=デッキ名 g=印の漢字 d=ひとこと説明 tip=戦い方のコツ
const STARTERS=[
 {id:'hayate',n:'疾風の群れ',g:'風',d:'修羅・奇襲・幻影で、先に攻めてライフを削りきる',tip:'小さい札を早めに並べて、どんどん攻撃。八咫烏やすねこすりはブロックされにくい',
  deck:['sunekosuri','yatagarasu','ittan','gaki','kamaitachi','sarutahiko','nekomata','yamato','nue','ibaraki']},
 {id:'doku',n:'祟りの沼',g:'祟',d:'祟りと回生で受け止め、大物を相打ちで倒す',tip:'祟りの札でブロックすれば、どんな大物も道連れ。回復と回生でじっくり粘る',
  deck:['hitotsume','sukuna','zashiki','tsukuyomi','okuninushi','yato','tsuchigumo','nurikabe','umibouzu','ushioni']},
 {id:'yojutsu',n:'妖術の座',g:'術',d:'出したときの効果で、相手の場を崩して奪う',tip:'相手が強い札を出したら、坂上田村麻呂で一掃、玉藻前で横取り。イザナミは、倒されても相手の札を2枚まで奪う',
  deck:['sunekosuri','tajikarao','zashiki','yatagarasu','omoikane','tamuramaro','tamamo','raiko','izanami','gasha']}
];
// 敵は、札に取り憑かれて面をかぶった札使い（人間）。札のキャラや、有名な人物の名前は使わない（あとで札になるかもしれないため）
// 一度決めた id は、セーブに入るので変えない。id → g=印の漢字 life=ライフ bugs=憑依の回数 deck=山札（10枚）
//  ザコ：mask=面（狐・鬼・天狗・般若・おかめ・ひょっとこ・翁の7種だけ。同じ面でも、階ごとに山札がちがう） memo=山札の特徴（作る人のためのメモ。画面には出ない）。名前は「面の肩書き」で、肩書きは戦うたびに JOBS から選ぶ
//  エリートとボス：name=固有の名前 desc=短い物語の文（強さや効果の説明は書かない。ボスはマップと相手の捨て札の画面、ほかは相手の捨て札の画面に出る）
const FOES={
 // 最初の1戦（誰でも勝てるくらい）
 warashi:{mask:'おかめ面',g:'福',life:2,bugs:0,memo:'小さな札ばかり。憑依してこない',deck:['zashiki','gaki','hitotsume','uzume','uzume','omoikane','omoikane','tamuramaro','kushinada','kappa']},
 sukuna_f:{mask:'ひょっとこ面',g:'瓢',life:2,bugs:0,memo:'札を持ちたての新米。憑依してこない',deck:['sukuna','sunekosuri','omoikane','omoikane','hitotsume','zashiki','uzume','tamuramaro','tamuramaro','kappa']},
 // 1階のザコ（前半）
 hitotsume_mure:{mask:'鬼面',g:'鬼',life:2,bugs:1,memo:'小さな札の群れ。祟りに注意',deck:['hitotsume','hitotsume','sunekosuri','uzume','uzume','gaki','omoikane','omoikane','zashiki','sukuna']},
 kamaitachi_mure:{mask:'天狗面',g:'天',life:2,bugs:1,memo:'修羅で2回切りかかってくる',deck:['kamaitachi','kamaitachi','uzume','sunekosuri','gaki','ittan','zashiki','hitotsume','kappa','uzume']},
 // 1階のザコ（後半）
 kappa_kobun:{mask:'狐面',g:'狐',life:3,bugs:1,memo:'弱い札をさらっていく河童が2枚',deck:['kappa','kappa','hitotsume','uzume','gaki','kamaitachi','omoikane','omoikane','zashiki','uzume']},
 gaki_mure:{mask:'般若面',g:'般',life:3,bugs:1,memo:'攻撃するだけでライフを削ってくる',deck:['gaki','gaki','uzume','uzume','zashiki','omoikane','omoikane','yatagarasu','hitotsume','tamuramaro']},
 // 1階のエリート
 tsuchigumo_e:{name:'蜘蛛面の機織り',g:'織',life:3,bugs:1,desc:'織りあがるのは、布ではなく糸の巣。からめとられた者は、みな静かになる',deck:['tsuchigumo','omukade','gaki','hitotsume','hitotsume','omoikane','yato','uzume','yatagarasu','zashiki']},
 nekomata_e:{name:'猫面の踊り子',g:'猫',life:3,bugs:1,desc:'鈴の音にあわせて、影がふたつ踊っている。踊り子は、ひとりのはずなのに',deck:['nekomata','nekomata','omoikane','sarutahiko','uzume','uzume','zashiki','tamuramaro','gaki','hitotsume']},
 // 1階のボス
 kappa_oyabun:{name:'河童面の漁師',g:'河',life:3,bugs:1,desc:'川に網を打つ手は、もう自分のものではない。札が、次の獲物をほしがっている',deck:['kappa','kappa','uzume','kamaitachi','uzume','hitotsume','sarutahiko','tsuchigumo','nekomata','umibouzu']},
 sarutahiko_b:{name:'天狗面の山伏',g:'山',life:3,bugs:1,desc:'山道に迷った者の前に、音もなく立つ。この先へ通す気はないらしい',deck:['sarutahiko','sarutahiko','kamaitachi','uzume','tsuchigumo','uzume','nekomata','hitotsume','umibouzu','gaki']},
 omoikane_b:{name:'翁面の軍師',g:'謀',life:3,bugs:1,desc:'面の奥で、しずかに笑っている。あなたの次の一手を、もう知っているかのように',deck:['omoikane','omoikane','umibouzu','kamaitachi','uzume','yato','uzume','tsuchigumo','hitotsume','zashiki']},
 // 2階のザコ
 ittan_z:{mask:'天狗面',g:'天',life:3,bugs:1,memo:'幻影で止めにくい',deck:['ittan','hitotsume','tamamo','zashiki','sarutahiko','uzume','kamaitachi','okuninushi','nurikabe','kappa']},
 yato_z:{mask:'般若面',g:'般',life:3,bugs:1,memo:'祟りの札をあやつる。ブロックは命がけ',deck:['yato','yato','tsukuyomi','gaki','nurikabe','hitotsume','zashiki','uzume','omoikane','sarutahiko']},
 nurikabe_z:{mask:'鬼面',g:'鬼',life:3,bugs:1,memo:'小さな札の攻撃を止めてくる',deck:['nurikabe','nurikabe','umibouzu','okuninushi','zashiki','ittan','hitotsume','kappa','kamaitachi','yato']},
 nurarihyon_z:{mask:'翁面',g:'翁',life:3,bugs:1,memo:'小さな札に、奇襲と祟りを持たせる',deck:['nurarihyon','nurarihyon','hitotsume','kappa','gaki','omoikane','zashiki','uzume','uzume','sarutahiko']},
 uzume_z:{mask:'ひょっとこ面',g:'瓢',life:3,bugs:1,memo:'笛の音で、仲間の札のパワーを上げる',deck:['uzume','uzume','uzume','kamaitachi','ittan','zashiki','sarutahiko','omoikane','gaki','nekomata']},
 okuninushi_z:{mask:'おかめ面',g:'福',life:3,bugs:1,memo:'ライフを回復して、ねばり強く戦う',deck:['okuninushi','okuninushi','uzume','sukuna','sukuna','gasha','hitotsume','omoikane','sarutahiko','tsuchigumo']},
 // 2階のエリート
 ushioni_e:{name:'牛面の力士',g:'牛',life:3,bugs:2,desc:'土俵のまわりには、もう誰もいない。それでも、次の相手を待ちつづけている',deck:['ushioni','umibouzu','tsuchigumo','uzume','raiko','kappa','izanami','gaki','uzume','zashiki']},
 ibaraki_e:{name:'鬼面の浪人',g:'浪',life:3,bugs:2,desc:'仕える主を失い、札に仕えることにした。その腕は、もう人のものではない',deck:['ibaraki','ura','kamaitachi','kamaitachi','raiko','gaki','sarutahiko','yatagarasu','uzume','sunekosuri']},
 // 2階のボス
 nue_b:{name:'猿面の忍者',g:'忍',life:3,bugs:2,desc:'闇の中から、鳥とも獣ともつかない声がする。振り向いたときには、もう遅い',deck:['nue','kamaitachi','yamato','gaki','ittan','tamamo','tamuramaro','ibaraki','omoikane','uzume']},
 otakemaru_b:{name:'赤鬼面の山賊',g:'賊',life:3,bugs:2,desc:'奪った札に、いつしか心を奪われた。峠には、今夜も笑い声がひびく',deck:['otakemaru','ibaraki','yato','kamaitachi','kappa','omoikane','nurikabe','yamato','sarutahiko','tamamo']},
 tsukuyomi_b:{name:'三日月面の陰陽師',g:'月',life:3,bugs:2,desc:'月を見上げたまま、動かない。その影だけが、ゆっくりとこちらを向いた',deck:['tsukuyomi','tsukuyomi','ittan','yatagarasu','ushioni','kamaitachi','omoikane','tsuchigumo','uzume','nurikabe']},
 // 3階のザコ
 tamamo_z:{mask:'狐面',g:'狐',life:3,bugs:2,memo:'場の札を奪ってくる',deck:['tamamo','kappa','izanami','nue','ittan','sunekosuri','gaki','tsuchigumo','yatagarasu','uzume']},
 umibouzu_z:{mask:'翁面',g:'翁',life:3,bugs:2,memo:'回生の札が多く、倒れにくい',deck:['umibouzu','zashiki','gasha','kappa','tsuchigumo','zashiki','uzume','watatsumi','daidara','hitotsume']},
 omukade_z:{mask:'おかめ面',g:'福',life:3,bugs:2,memo:'祟りと回生で、なかなか倒れない',deck:['omukade','omukade','tsuchigumo','yato','gasha','ushioni','tamamo','uzume','gaki','yatagarasu']},
 ura_z:{mask:'鬼面',g:'鬼',life:3,bugs:2,memo:'修羅の札で、2回ずつ攻撃してくる',deck:['ura','ibaraki','kamaitachi','nekomata','tamamo','yatagarasu','gaki','tsuchigumo','uzume','raiko']},
 izanami_z:{mask:'般若面',g:'般',life:3,bugs:2,memo:'札が倒されると、場の札を奪っていく',deck:['izanami','izanami','ushioni','raiko','izanagi','zashiki','kappa','yatagarasu','tsuchigumo','uzume']},
 raiko_z:{mask:'天狗面',g:'天',life:3,bugs:2,memo:'奇襲で、場の札をねらい撃ちにする',deck:['raiko','raiko','yamato','tajikarao','sarutahiko','tsuchigumo','tamuramaro','yatagarasu','uzume','gaki']},
 // 3階のエリート
 shuten_e:{name:'大鬼面の頭領',g:'頭',life:4,bugs:2,desc:'盃を干すたびに、手下が増えていく。どの顔にも、同じ面がついている',deck:['shuten','ibaraki','ushioni','nekomata','yamato','kamaitachi','gaki','zashiki','uzume','yatagarasu']},
 gasha_e:{name:'髑髏面の琵琶法師',g:'骨',life:4,bugs:2,desc:'語るのは、いくさで散った者たちの名。琵琶の音にまじって、骨の鳴る音がする',deck:['gasha','gasha','ushioni','umibouzu','tsuchigumo','tamamo','izanami','zashiki','sunekosuri','tamuramaro']},
 // 3階のボス（最後の1体は、この中から決まる）
 orochi_b:{name:'大蛇面の呪術師',g:'蛇',life:4,bugs:2,desc:'いくつもの声が、ひとつの口からもれてくる。どれが本人の声なのか、もう誰にもわからない',deck:['orochi','shuten','gasha','ushioni','otakemaru','tsuchigumo','izanami','ibaraki','sunekosuri','zashiki']},
 susanoo_b:{name:'龍面の剣豪',g:'剣',life:4,bugs:2,desc:'刀を抜くと、嵐が来る。強い相手を探すうちに、帰る道を忘れてしまった',deck:['susanoo','ura','ibaraki','tajikarao','kushinada','raiko','tsuchigumo','yatagarasu','tamamo','umibouzu']},
 amaterasu_b:{name:'日輪面の巫女',g:'日',life:4,bugs:2,desc:'祈りの声はやまず、夜が来ない。面の下の素顔を、覚えている者はもういない',deck:['amaterasu','tsukuyomi','takemikazuchi','izanagi','uzume','yatagarasu','tsuchigumo','ushioni','sukuna','nurikabe']}
};
// ザコの肩書き。どの面とも組み合わさる。n=肩書き t=相手の捨て札の画面に出る短い物語の文（面の話は書かない。もとはどんな人か・札を手に入れたいきさつ・取り憑かれてからの行動のどれかを書いて、背景を想像できるようにする）
// 種類を増やすときは、面ではなくここに足す（だれでも知っている、ふつうの仕事や立場の言葉にする）。id はセーブに入るので変えない
const JOBS={
 nomin:{n:'農民',t:'日照りの年、札に雨を願った。村は救われたが、何をかわりに差し出したのか、誰にも言おうとしない。'},
 nusubito:{n:'盗人',t:'この札を三度売った。三度とも札は懐に戻り、買った者は誰も戻らなかった。'},
 rojin:{n:'老人',t:'長年連れそった妻の声が、札から聞こえるという。妻の名は、もう思い出せないのに。'},
 tabibito:{n:'旅人',t:'病の母を救う札を探して、旅に出た。手に入れた今も、帰ろうとしない。帰れば、札を使わねばならないから。'},
 shonin:{n:'商人',t:'娘の薬代のために、店も家も売った。最後にこの札を売れば足りたのに、それだけは売らなかった。'},
 soryo:{n:'僧侶',t:'札を封じるため、寺にこもって経を上げつづけた。百日目の朝、寺から出てきたのは、札のほうだった。'},
 kusuri:{n:'薬売り',t:'病の村に、薬だと言って札を配った。みな起き上がったが、その日から誰も眠らない。'},
 kikori:{n:'木こり',t:'切るなと言われた神木の、うろの中に札があった。止めてくれた弟は、あの日から見つかっていない。'},
 fuefuki:{n:'笛吹き',t:'指をなくし、笛をあきらめた。札を手にした夜からまた吹けるようになったが、動いているのは自分の指ではない。'},
 monban:{n:'門番',t:'城から札を持ち出そうとした主を、命令どおりに斬った。その札を、今は自分が持っている。'},
 sendo:{n:'船頭',t:'沈む舟で、客の手より先に札をつかんだ。岸に着いたのは、ひとりと一枚だけ。'},
 karyudo:{n:'狩人',t:'仕留めた狼の腹から、札が出てきた。その夜から、火を通した肉を口にしない。'},
 hikyaku:{n:'飛脚',t:'決して中を見るなと言われた文箱を、途中で開けた。札に添えられた届け先は、自分の名だった。'},
 kajiya:{n:'鍛冶屋',t:'息子を斬った刀は、自分が打ったものだった。その刀をとかした炉の底に、札が残っていた。'},
 murabito:{n:'村人',t:'くじで選ばれ、村の札を預かる役になった。次の年のくじは、引く者がもういなかった。'},
 daiku:{n:'大工',t:'古い社を壊し、その柱で家を建てた。住んだ家族が消えたあと、柱の中から札が出てきた。'},
 ishiku:{n:'石工',t:'札を封じた石塚は、祖父が彫ったものだった。そうとは知らず、割って石垣に使ってしまった。'},
 ryorinin:{n:'料理人',t:'主君の膳に毒を盛れと、札がささやいた。断ったはずなのに、翌朝、城は静まりかえっていた。'},
 tofu:{n:'豆腐屋',t:'毎朝買いに来る子が、ある日、お代に札を置いていった。その子の葬式には、前の年に出たはずだった。'},
 dango:{n:'団子屋',t:'飢えた旅の者に、団子ひとつを断った。翌朝、店先の亡きがらが、札をにぎっていた。'},
 sakaya:{n:'酒屋',t:'水で薄めた酒で財をなし、札にその先を願った。今は、何を飲んでも渇きが消えない。'},
 yadoya:{n:'宿屋',t:'泊まり客が忘れた札を、返さずに隠した。取りに戻った客がどうなったかは、誰にも話していない。'},
 uranai:{n:'占い師',t:'はじめて本当に当たったのは、札で占った日だった。自分の死ぬ日も占った。その日は、もう過ぎている。'},
 isha:{n:'医者',t:'救えなかった子の枕元に、札が落ちていた。もう誰も死なせないと誓い、それから患者をひとりも帰していない。'},
 hakamori:{n:'墓守',t:'亡きがらと一緒に、札を埋めてくれと頼まれた。惜しくなって掘り返した夜、棺の中は札だけだった。'},
 eshi:{n:'絵師',t:'札に描かれたものを、どうしても写したくなった。一枚描きあげるたびに、親しい者の顔をひとつ忘れる。'},
 ningyoshi:{n:'人形師',t:'亡くした娘に似せて人形を作り、胸に札を納めた。目を開けた人形は、妹もほしいとせがんだ。'},
 hanabi:{n:'花火師',t:'弔いの花火で名を上げた。札を手にしてからは、弔う相手のほうを先に探している。'},
 niwashi:{n:'庭師',t:'枯れた桜の根元に札を埋めると、花が咲いた。花を絶やさぬよう、毎年なにかを埋めている。'},
 taikouchi:{n:'太鼓打ち',t:'いくさ場で太鼓を打ち、大勢を死地へ送り出した。札を持つと、あの足音がまた後ろにそろう。'},
 ameuri:{n:'飴売り',t:'泣く子に飴をやるのが好きだった。札を拾ってからは、飴をやるために、子を泣かせている。'},
 kasa:{n:'傘職人',t:'雨の夜、ずぶぬれの客が傘のお代に札を置いていった。雨のたびに、返してくれと戸をたたかれるが、もう返す気はない。'},
 sumiyaki:{n:'炭焼き',t:'燃やせば終わると聞いて、札を窯に入れた。三日後、灰の中から拾いあげた札は、まだ冷たかった。'},
 ushikai:{n:'牛飼い',t:'売られていった牛を、返してくれと札に願った。牛は帰ってきた。角を赤くぬらして。'},
 hikeshi:{n:'火消し',t:'燃える屋敷から救い出せたのは、札一枚だけだった。それからは、札を持つ者の屋敷ばかりが燃える。'},
 samurai:{n:'侍',t:'主君の仇を討つために、札の力を借りた。仇を討ったあとも、札は次の名をささやいてくる。'},
 yojinbo:{n:'用心棒',t:'札の持ち主を守る仕事だった。一番あぶない相手が自分だとは、最後まで言わなかった。'},
 shichiya:{n:'質屋',t:'流れた札を蔵にしまった夜から、客の持ちこむ品が変わった。みな、声や、残りの寿命を置いていく。'},
 komori:{n:'子守り',t:'泣きやまない子に、札をにぎらせた。子はそれきり泣かず、笑いもしない。それでも毎晩、子守唄を聞かせている。'},
 kanetsuki:{n:'鐘つき',t:'鐘の音で札を鎮める役目を、代々継いできた。たった一度寝過ごした朝、札は枕元にあった。'}
};
// 無限夜行の客人：話がつながる、凝った敵。札使いのマスで、肩書き（JOBS）のかわりに出る。山札と強さは、ほかの札使いと同じ
//   n=名前（面もふくむ） g=対戦画面の1文字 t=文 z=出る組（1＝1〜5戦目、2＝6〜10戦目…）。足したら、js/zukan.js の ZUKAN の最後にも id を足す
const GUESTS={};
const GUEST_STEP=5,GUEST_PICK=2,GUEST_RATE=.8; // 何戦ごとに組が変わるか・1回の旅で1つの組から会える人数・札使いのマスで客人になる割合
// どのマスで、どの敵が出るか（リストの中からランダム。1回の旅で、まだ戦っていない敵から先に出る）
const ENC={
 first:['warashi','sukuna_f'],                    // 1階の1マス目
 zako:[                                          // ザコ戦（だんだん強くなる）
  ['hitotsume_mure','kamaitachi_mure'],               // 1階の2〜3マス目
  ['kappa_kobun','gaki_mure'],                  // 1階の4マス目から
  ['ittan_z','yato_z','nurikabe_z','nurarihyon_z','uzume_z','okuninushi_z'], // 2階
  ['tamamo_z','umibouzu_z','omukade_z','ura_z','izanami_z','raiko_z']        // 3階
 ],
 elite:[['tsuchigumo_e','nekomata_e'],['ushioni_e','ibaraki_e'],['shuten_e','gasha_e']], // 階ごと
 boss:[['kappa_oyabun','sarutahiko_b','omoikane_b'],['nue_b','otakemaru_b','tsukuyomi_b'],['orochi_b','susanoo_b','amaterasu_b']] // 階ごと
};

// マップ：FLOORS階まで。1階は MAP_ROWS マス＋ボス。横は MAP_COLS 列、道は MAP_PATHS 本
const FLOORS=3,MAP_ROWS=9,MAP_COLS=4,MAP_PATHS=4;
// マスの種類（画面に出す言葉。「ザコ戦」「エリート」「ボス」は世界観に合わないので、画面では使わない） n=名前 d=説明 m=マップの下に出すマークの名前（なければ n と同じ）
const NODE={
 zako:{n:'札使い',d:'面をかぶった札使いと戦う。勝つと札を1枚選べる'},
 event:{n:'「？」',m:'できごと',d:'何が起きるかわからない'},
 jinja:{n:'神社',d:'戦いで必ず使う札を決めるか、お守りの枠を増やすか、どちらかを選べる'},
 elite:{n:'強敵',d:'強い札使いと戦う。勝つと札を1枚とお守りを1つ選べて、呪文も唱えられる'},
 boss:{n:'ヌシ',d:'強い札に取り憑かれた、この階のヌシ。勝つとレアかエピックの「変わり札」が1枚もらえて、1・2階ではお守りも選べる'}
};
// マスの種類の出やすさ（重み）。1マス目は必ずザコ戦、ボスの1つ手前は必ず神社。エリートは ELITE_FROM マス目から
// 神社は、途中にも JINJA_FROM マス目から出る（神社が2つ続くことはない）
const NODE_W={zako:44,event:33,elite:18,jinja:12};
const JINJA_FROM=3;
const ELITE_FROM=[4,3,3]; // 階ごと（1階は4マス目から）
// 「？」マスで起きること（重み）。rare＝変わり札（中身は rnd.js）が1枚もらえる
// burn＝お焚き上げ prank＝座敷童子のいたずら tea＝茶屋でひと休み shrine＝古い祠
const EVENTS={rare:20,burn:20,shrine:20,prank:20,tea:20};
// 勝ったあとに必ず呪文を唱えられる戦い（「？」の祠は、上の EVENTS の shrine の割合で出る）
const CHANT_AFTER=['elite','boss'];
// お守り。エリートか1・2階のボスに勝つと、まだ持っていないものから CHARM_PICKS 個が出て、1つ選べる。
// 持てるのは CHARM_MAX 個まで（いっぱいなら入れ替え。同じものは持てない）。神社で、1回の旅に1つだけ枠を増やせる（core.js の charmMax）
// yako のお守りは、無限夜行（js/yako.js）だけで出る
// 効果の処理は、id を charmOn・charmOnce で見ている場所にある（battle.js と、run.js の startBattle・deckSize・takeCharm、core.js の pinMax）
const CHARM_PICKS=3,CHARM_MAX=2;
const YOMI_MAX=5; // 黄泉の手形で出せる札のパワーの上限（変えたら下の説明文も直す）
const CHARMS=[
 {id:'ningyo',n:'身代わり人形',d:'戦いで最初に破壊される自分の場の札は、破壊されずに残る（回生で復活できる札には使わない）'},
 {id:'suzu',n:'魔除けの鈴',d:'戦いで最初に出す自分の札は、憑依されない'},
 {id:'noroi',n:'呪い返しの札',d:'戦いで最初に自分の札が憑依されたとき、相手は手札をランダムに1枚捨てる'},
 {id:'taiko',n:'陣太鼓',d:'戦いは、必ず自分の先攻で始まる'},
 {id:'hangon',n:'反魂香',d:'戦いで最初に破壊された自分の札は、捨て札にならず手札に戻る（回生で復活できる札には使わない）'},
 {id:'yomi',n:'黄泉の手形',d:'戦いで最初に相手の捨て札になった札が、もとのパワー5以下なら、自分の場に出す（召喚の効果は出ない）'},
 {id:'kasha',n:'火車の車輪',d:'戦いで最初に自分の場の札が破壊されたとき、相手の場で一番パワーの低い札1枚を破壊する'},
 {id:'sanzu',n:'三途の渡し賃',d:'自分のライフが1になったら、自分の捨て札からランダムに1枚を場に出す（戦いで1回だけ。召喚の効果は出ない）'},
 {id:'koban',n:'福の神の小判',d:'戦いで使う札が1枚多い、11枚になる'},
 {id:'yomigaeri',n:'蘇りの勾玉',d:'自分の札が憑依されたら、自分の捨て札からランダムに1枚を場に出す（戦いで1回だけ。召喚の効果は出ない）'},
 {id:'enmusubi',n:'縁結びの糸',d:'必ず使う札として固定できる枚数が1枚増える。もらったとき、その場で固定する札を選べる'},
 {id:'hyotan',n:'人魂の瓢箪',d:'憑依を残して戦いに勝つと、次の戦いだけ、憑依が1回多い'},
 // ここから、無限夜行だけで出る少し強いお守り（yako）。g＝絵（img/charm/<id>.webp）がまだないものの、仮の漢字。絵を置いたら g を消す
 {id:'chochin',yako:true,g:'灯',n:'百鬼の提灯',d:'自分の場の札は、いつもパワー+1'},
 {id:'uroko',yako:true,g:'鱗',n:'龍神の鱗',d:'戦いは、ライフが2多い状態で始まる'},
 {id:'koro',yako:true,g:'炉',n:'狐火の香炉',d:'戦いのたびに、憑依が1回多い'},
 {id:'kagami',yako:true,g:'鏡',n:'魔封じの鏡',d:'戦いのたびに、相手の憑依が1回少ない'},
 {id:'uchiwa',yako:true,g:'扇',n:'天狗の団扇',d:'戦いの始まりに、相手は手札をランダムに2枚捨てる'},
 {id:'kozuchi',yako:true,g:'槌',n:'打ち出の小槌',d:'ヌシの落とす変わり札が、2倍エピックになりやすい'}
];
const TRG={P:'召',A:'攻',D:'討',S:'常'};

// 効果の説明文（新しい効果を作ったら、ここに文章を足す）
function fxText(f){
 if(!f) return '';
 const n=f.n;
 // sac＝代償。どの効果にもつけられる（例 {t:'A_KILL_RND',sac:1}）
 if(f.sac) return `${fxText({...f,sac:0})}（この札を出すとき、自分の手札${f.sac}枚を選んで捨てる）`;
 // ban＝相手に使わせないキーワード。S_BAN のほか、どの「常時」にもつけられる（例 {t:'S_SUN',n:1,ban:'幻影'}）
 if(f.ban&&f.t!=='S_BAN') return `${fxText({...f,ban:''})}。相手の札は${f.ban}を使えない`;
 return ({
  P_DMG:`召喚：相手はライフを${n}失う`,
  P_HEAL:`召喚：自分のライフを${n}回復（最大5）`,
  P_EVEN:'召喚：自分のライフが相手より少なければ、相手と同じになるまで回復（最大5）',
  P_DIS:`召喚：相手は手札をランダムに${n}枚捨てる`,
  P_RECALL:'召喚：自分の捨て札からランダムに1枚を手札に戻す',
  P_RECALL_ALL:'召喚：自分の捨て札をすべて手札に戻す',
  P_EXTRA:'召喚：自分の場にこの札だけなら、追加で手札から1枚召喚できる',
  P_KILL_GE:`召喚：相手のパワー${n}以上の札1枚を選んで破壊`,
  P_KILL_LE:`召喚：相手のパワー${n}以下の札1枚を選んで破壊`,
  P_STEAL_LE:`召喚：相手のパワー${n}以下の札1枚を選んで奪う`,
  P_KILL_MAX:'召喚：相手の場で一番パワーの高い札1枚を破壊（同じなら選ぶ）',
  P_STEAL_MIN:`召喚：相手の場で一番パワーの低い札が${n}以下なら、その札1枚を奪う（同じなら選ぶ）`,
  P_EAT:'召喚：自分の場のほかの札1枚を選んで捨て札にし、そのパワーをこの札に足す',
  P_SWEEP_LE:`召喚：相手のパワー${n}以下の札をすべて破壊`,
  P_SWEEP_GE:`召喚：相手のパワー${n}以上の札をすべて破壊`,
  P_REVIVE:'召喚：自分の捨て札から1枚を選んで場に出す',
  P_ROB:'召喚：相手の捨て札から1枚を選んで自分の場に出す',
  P_SAC:`召喚：自分の手札${n}枚を選んで捨てる`,
  P_SEAL:'召喚：相手の札1枚を選ぶ。この札が場にいるあいだ、そのキーワードを奪って自分のものにする',
  P_BLESS:'召喚：自分の場のほかの札1枚を選ぶ。この札が場にいるあいだ、選んだ札は幻影と回生を持つ',
  P_FEW:'召喚：自分の場の札が相手より少なければ、相手の札1枚を選んで破壊',
  P_SWAP:'召喚：自分と相手のライフを入れ替える',
  P_SNATCH:`召喚：相手の手札をランダムに${n}枚奪い、自分の手札にする`,
  P_SELF:`召喚：自分はライフを${n}失う`,
  P_DROP:`召喚：自分の手札をランダムに${n}枚捨てる`,
  A_DMG:`攻撃：相手はライフを${n}失う`,
  A_BLOCKED_DIS:`攻撃：ブロックされたら、相手は手札をランダムに${n}枚捨てる`,
  A_DIS:`攻撃：相手は手札をランダムに${n}枚捨てる`,
  A_SWEEP_LE:`攻撃：相手のパワー${n}以下の札をすべて破壊`,
  A_KILL_RND:'攻撃：相手の札をランダムに1枚破壊',
  A_COPY:'攻撃：相手の札1枚を選び、自分の手番中は同じパワーと能力に化けられる',
  D_DIS:`討死：相手は手札をランダムに${n}枚捨てる`,
  D_KILL:'討死：相手の札1枚を選んで破壊',
  D_STEAL:`討死：相手のパワー${n}以下の札を2枚まで選んで奪う`,
  D_NULL:`討死：相手の札を${n}枚まで選び、キーワードと効果を無効にする`,
  D_TAKE:'討死：自分を倒した札を奪う',
  D_HEAL:`討死：自分のライフを${n}回復（最大5）`,
  D_DMG:`討死：相手はライフを${n}失う`,
  S_MYTURN:`自分の手番中はパワー+${n}`,
  S_OPTURN:`相手の手番中はパワー+${n}`,
  S_NOATK_LE:`相手のパワー${n}以下の札は攻撃できない`,
  S_NOKW:`相手のパワー${n}以下の札はキーワードを使えない`,
  S_BAN:`相手の札は${f.ban}を使えない`,
  S_WARD:'相手の札の効果に選ばれない（憑依と奇襲はのぞく）',
  S_NOSTAND:'相手は「常時」の効果を使えない',
  S_LEAD:`自分の場のほかのパワー${n}以下の札は、奇襲と祟りを持つ`,
  S_LAST:`自分のライフが1のあいだ、パワー+${n}と修羅を持つ`,
  S_REV:'場にいるあいだ、戦いはパワーの低い方が勝つ',
  S_GUARD:'自分の場のほかの札が破壊されるとき、身代わりになれる',
  S_AVENGE:`自分の場のほかの札が破壊されるたび、パワー+${n}`,
  S_FOES:`相手の場の札1枚につき、パワー+${n}`,
  S_GRAVE:`自分の捨て札1枚につき、パワー+${n}`,
  S_ALLY:`自分の場のほかの札はパワー+${n}`,
  S_SUN:n?`自分の場のほかの札はパワー+${n}、さらに回生を持つ`:'自分の場のほかの札は回生を持つ',
  S_MOON:'自分の場のほかの札は幻影を持つ'
 })[f.t];
}

// 効果の補足（札をタップしたときの説明にだけ、小さく出す。札そのものには書かない）
const FX_NOW='パワーは、増えた分もふくむ今の数字で見る';
function fxNote(f){
 if(!f) return '';
 const out=[],t=f.t;
 if(['P_STEAL_LE','P_STEAL_MIN','D_STEAL','D_TAKE'].includes(t)) out.push('奪った札の、召喚の効果は出ない');
 if(t==='P_REVIVE'||t==='P_ROB') out.push('出した札の、召喚の効果も出る');
 if(['P_DIS','A_DIS','A_BLOCKED_DIS','D_DIS','P_SNATCH'].includes(t)) out.push('相手は、減った手札をすぐ山札から5枚まで引き直す（そのぶん山札が減る）');
 if(t==='D_NULL') out.push('無効は、その札が場を離れるまで続く');
 if(t==='S_NOSTAND') out.push('おたがいの場にあると、両方の「常時」が止まる。ただし、この効果どうしは止め合わない');
 if(['P_KILL_GE','P_KILL_LE','P_KILL_MAX','P_STEAL_LE','P_STEAL_MIN','P_SWEEP_LE','P_SWEEP_GE','A_SWEEP_LE','D_STEAL','S_NOATK_LE','S_NOKW','S_LEAD'].includes(t)) out.push(FX_NOW);
 return out.map(x=>x+'。').join('');
}

// 演出に使う絵（img/fx/）。差し替えるときは、画像を置いて、ここの名前を変える（背景は透明にする）
// nail＝祟りの五寸釘（縦長、頭が上） fire＝修羅の赤紫の炎 kw＝キーワードの筆文字（1語1枚、横長） skull＝祟りの重さ seal＝覚醒の御札。kw にない言葉は、文字のフォントで出す
// 筆文字のまわりの色のにじみは、動かすたびに計算しないよう、絵に焼きこんである
const FXIMG={nail:'nail.webp',fire:'honoo.webp',skull:'dokuro.webp',seal:'fuu.webp',kw:{'祟り':'kw-tatari.webp','回生':'kw-kaisei.webp','幻影':'kw-genei.webp','修羅':'kw-shura.webp','奇襲':'kw-kishu.webp'}};
