(function () {
  'use strict';

  window.Momo = window.Momo || {};

  // Money unit: integer 万円 (1 = 1万円, 1000 = 1000万円, 10000 = 1億円)
  var CARDS = [
    // ==================== Move / Dice (12) ====================
    {
      id: 'kyuko',
      name: '急行カード',
      category: 'move',
      price: 1000,
      rarity: 1,
      diceCount: 2,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: 'サイコロを2個ふって進める基本の移動カード。'
    },
    {
      id: 'tokkyu',
      name: '特急カード',
      category: 'move',
      price: 4000,
      rarity: 2,
      diceCount: 3,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: 'サイコロを3個ふって一気に進める便利な移動カード。'
    },
    {
      id: 'shinkansen',
      name: '新幹線カード',
      category: 'move',
      price: 10000,
      rarity: 3,
      diceCount: 4,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: 'サイコロを4個ふって日本列島を高速で駆け抜ける！'
    },
    {
      id: 'nozomi',
      name: 'のぞみカード',
      category: 'move',
      price: 20000,
      rarity: 4,
      diceCount: 5,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: 'サイコロを5個ふって大移動！遠方の目的地も一気に射程圏内。'
    },
    {
      id: 'linear',
      name: 'リニアカード',
      category: 'move',
      price: 60000,
      rarity: 5,
      diceCount: 6,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: 'サイコロを6個もふれる夢の超特急！日本縦断も夢じゃない！'
    },
    {
      id: 'kyuko_shuyu',
      name: '急行周遊カード',
      category: 'move',
      price: 3000,
      rarity: 2,
      diceCount: 2,
      uses: 5,
      breakChance: 0.2,
      isShuyu: true,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '何回もサイコロ2個で進める周遊カード。使うと一定の確率で割れる。'
    },
    {
      id: 'tokkyu_shuyu',
      name: '特急周遊カード',
      category: 'move',
      price: 12000,
      rarity: 3,
      diceCount: 3,
      uses: 5,
      breakChance: 0.2,
      isShuyu: true,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '何回もサイコロ3個で進める周遊カード。使うと一定の確率で割れる。'
    },
    {
      id: 'shinkansen_shuyu',
      name: '新幹線周遊カード',
      category: 'move',
      price: 35000,
      rarity: 4,
      diceCount: 4,
      uses: 5,
      breakChance: 0.2,
      isShuyu: true,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '何回もサイコロ4個で進める強力な周遊カード！'
    },
    {
      id: 'rikyu',
      name: 'リニア周遊カード',
      category: 'move',
      price: 150000,
      rarity: 5,
      diceCount: 6,
      uses: 5,
      breakChance: 0.2,
      isShuyu: true,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: 'サイコロ6個をくり返し使える最強クラスの周遊カード！'
    },
    {
      id: 'shinkansen_pass',
      name: '新幹線パスカード',
      category: 'move',
      price: 24000,
      rarity: 4,
      diceCount: 4,
      uses: 3,
      breakChance: 0.15,
      isShuyu: true,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: 'サイコロ4個で移動できる新幹線定期パス。数回使うと期限が切れる。'
    },
    {
      id: 'special',
      name: 'スペシャルカード',
      category: 'move',
      price: 8000,
      rarity: 3,
      diceCount: 1,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '1〜6の好きな出目を選んで確実に進める！目的地ぴったり到着を狙おう。'
    },
    {
      id: 'ashibumi',
      name: '足踏みカード',
      category: 'move',
      price: 2000,
      rarity: 2,
      diceCount: 0,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '0マス進んで現在地の駅イベントをもう1度発動できる。'
    },

    // ==================== Jump / Teleport (7) + Special (1) ====================
    {
      id: 'buttobi',
      name: 'ぶっとびカード',
      category: 'jump',
      price: 1000,
      rarity: 1,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '日本全国のどこか遠い駅へ運まかせに一気にワープする！'
    },
    {
      id: 'hoshi_tobi',
      name: '☆飛びカード',
      category: 'jump',
      price: 3000,
      rarity: 2,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: 'カード売場駅やナイスカード駅へ一気に飛び込んで買い物できる！'
    },
    {
      id: 'bukken_tobi',
      name: '物件飛びカード',
      category: 'property',
      price: 6000,
      rarity: 3,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '自分の所有物件駅（なければ全国の物件駅）へ一気にワープする！'
    },
    {
      id: 'kita_he',
      name: '北へ！カード',
      category: 'jump',
      price: 2000,
      rarity: 2,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '今いる場所より北にある駅へ大きくジャンプ移動する！'
    },
    {
      id: 'kin_buttobi',
      name: '近距離ぶっとびカード',
      category: 'jump',
      price: 2000,
      rarity: 2,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '近くの駅候補からどこかへちょこっとワープする！'
    },
    {
      id: 'teleport',
      name: 'テレポートカード',
      category: 'jump',
      price: 5000,
      rarity: 3,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'player',
      desc: '選んだ他社長のすぐ近くの駅へ瞬時にテレポートする！'
    },
    {
      id: 'summit',
      name: 'サミットカード',
      category: 'jump',
      price: 8000,
      rarity: 4,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'none',
      desc: '他の全社長を自分のいる駅へ強制集合させる！貧乏神対策にも。'
    },
    {
      id: 'san_mai',
      name: 'もう1回カード',
      category: 'special',
      price: 10000,
      rarity: 4,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: 'このターンの終了後、連続でもう1回自分のターンを行える強力カード！'
    },

    // ==================== Economy (13) ====================
    {
      id: 'tokuseirei',
      name: '徳政令カード',
      category: 'economy',
      price: 1000,
      rarity: 2,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'none',
      desc: '全社長の借金（マイナスの持ち金）をすべて帳消しにして0円に戻す！'
    },
    {
      id: 'nottori',
      name: '乗っ取りカード',
      category: 'property',
      price: 12000,
      rarity: 4,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'player',
      desc: '他社長の物件を1件選んで奪う（または表示価格で買い取る）。'
    },
    {
      id: 'godatsu',
      name: '強奪カード',
      category: 'economy',
      price: 16000,
      rarity: 4,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'player',
      desc: '指定したライバルが所有している物件をランダムで1件奪い取る！'
    },
    {
      id: 'ittouchi',
      name: '一頭地を抜くカード',
      category: 'economy',
      price: 15000,
      rarity: 4,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '他社長が持つ最高額物件より高い金額の現金を一気に獲得する大逆転カード！'
    },
    {
      id: 'gold',
      name: 'ゴールドカード',
      category: 'economy',
      price: 10000,
      rarity: 4,
      uses: 1,
      keepable: true,
      passive: true,
      targetType: 'self',
      desc: '持っているだけで次の物件購入がなんと10分の1の価格になる！'
    },
    {
      id: 'silver',
      name: 'シルバーカード',
      category: 'economy',
      price: 4000,
      rarity: 3,
      uses: 1,
      keepable: true,
      passive: true,
      targetType: 'self',
      desc: '持っているだけで次の物件購入が半額（50%オフ）になる！'
    },
    {
      id: 'platinum',
      name: 'プラチナカード',
      category: 'property',
      price: 25000,
      rarity: 5,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '次の物件購入時、物件価格が9割引（10分の1）になる！'
    },
    {
      id: 'cinderella',
      name: 'シンデレラカード',
      category: 'economy',
      price: 5000,
      rarity: 4,
      uses: 1,
      keepable: true,
      passive: true,
      targetType: 'self',
      desc: '12月限定で高額物件1件をなんと無料で購入できる魔法のカード！'
    },
    {
      id: 'rinji',
      name: '臨時収入カード',
      category: 'economy',
      price: 3000,
      rarity: 2,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '使うと現在の年数に応じた臨時収入の現金がもらえる！'
    },
    {
      id: 'tora',
      name: '虎につばさカード',
      category: 'economy',
      price: 12000,
      rarity: 4,
      uses: 1,
      keepable: true,
      passive: true,
      targetType: 'self',
      desc: '所持していると次に目的地へ到着した際の連続到着・援助金が2倍になる！'
    },
    {
      id: 'dubbing',
      name: 'ダビングカード',
      category: 'economy',
      price: 8000,
      rarity: 3,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '手持ちのカードを1枚選んで複製し、同じカードをもう1枚増やせる！'
    },
    {
      id: 'card_bank',
      name: 'カードバンクカード',
      category: 'economy',
      price: 4000,
      rarity: 2,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '現金を使ってその場で新しいカードを補充・購入できる移動カード屋！'
    },
    {
      id: 'fukubukuro',
      name: '福袋カード',
      category: 'economy',
      price: 5000,
      rarity: 3,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '開けるとランダムでカードが2〜3枚飛び出すお楽しみ袋！'
    },

    // ==================== Attack / Interference (8) ====================
    {
      id: 'katanagari',
      name: '刀狩りカード',
      category: 'attack',
      price: 6000,
      rarity: 3,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'player',
      desc: '狙った他社長の手持ちカードをランダムで1枚奪い取る！'
    },
    {
      id: 'gosokkyu',
      name: '豪速球カード',
      category: 'attack',
      price: 5000,
      rarity: 3,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'player',
      desc: '他社長へ豪速球を投げつけ、手持ちカードを1〜2枚破壊する！'
    },
    {
      id: 'gyuho',
      name: '牛歩カード',
      category: 'attack',
      price: 4000,
      rarity: 2,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'player',
      desc: '対象にした社長の移動を2ターンのあいだ1マスだけに制限する！'
    },
    {
      id: 'tomin',
      name: '冬眠カード',
      category: 'attack',
      price: 7000,
      rarity: 3,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'player',
      desc: '対象にした社長を1〜2ターンぐっすり冬眠させて行動不能にする！'
    },
    {
      id: 'unchi',
      name: 'うんちカード',
      category: 'attack',
      price: 2000,
      rarity: 2,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'unchi_tile',
      desc: '各社長が動ける範囲から6マスより遠いマスを選び、3か月間通行止めにします。'
    },
    {
      id: 'vacuum',
      name: 'バキュームカード',
      category: 'attack',
      price: 1500,
      rarity: 1,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'none',
      desc: '全国に置かれたすべてのうんちを一瞬で吸い取って除去する！'
    },
    {
      id: 'shuyu_kinshi',
      name: '周遊禁止カード',
      category: 'attack',
      price: 6000,
      rarity: 3,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'player',
      desc: '対象社長が持っている周遊系カードをすべて消し去る妨害カード！'
    },
    {
      id: 'saikai',
      name: '最下位カード',
      category: 'attack',
      price: 3000,
      rarity: 3,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'none',
      desc: '現在最下位の社長に特別ボーナスを与えるか、1位と持ち金を揺さぶる起死回生カード！'
    },

    // ==================== Defense / Buff / Devil (7) ====================
    {
      id: 'pato',
      name: 'パトカード',
      category: 'defense',
      price: 3000,
      rarity: 2,
      uses: 1,
      keepable: true,
      passive: true,
      targetType: 'self',
      desc: '所持しているだけで、変装して現れたスリの銀次を自動撃退してくれる！'
    },
    {
      id: 'oharai',
      name: 'おはらいカード',
      category: 'defense',
      price: 2000,
      rarity: 2,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '取り憑いたデビル系カードをすべてスッキリ消去するお清めカード！'
    },
    {
      id: 'zekkocho',
      name: '絶好調カード',
      category: 'defense',
      price: 15000,
      rarity: 5,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '3ターンのあいだ絶好調！サイコロが3個になり青マス収入が3倍に！'
    },
    {
      id: 'angel',
      name: 'エンジェルカード',
      category: 'defense',
      price: 0,
      rarity: 3,
      uses: 1,
      keepable: true,
      passive: true,
      targetType: 'self',
      desc: '持っているだけで毎ターン天使が少額の現金を届けてくれる幸せのカード。'
    },
    {
      id: 'devil',
      name: 'デビルカード',
      category: 'devil',
      price: 0,
      rarity: 2,
      uses: 1,
      keepable: false,
      passive: true,
      isDevil: true,
      targetType: 'self',
      desc: '捨てられない厄介なデビル。毎ターン持ち金を少しずつ奪っていく！'
    },
    {
      id: 'mini_devil',
      name: 'ミニデビルカード',
      category: 'devil',
      price: 0,
      rarity: 1,
      uses: 1,
      keepable: false,
      passive: true,
      isDevil: true,
      targetType: 'self',
      desc: '小柄でも油断禁物！毎ターンわずかな現金をこっそり奪っていく。'
    },
    {
      id: 'king_devil',
      name: 'キングデビルカード',
      category: 'devil',
      price: 0,
      rarity: 5,
      uses: 1,
      keepable: false,
      passive: true,
      isDevil: true,
      targetType: 'self',
      desc: '最凶のデビル！毎ターン高額の現金を奪い続ける！おはらいカードで追い払おう。'
    },

    // ==================== Property Cards (物件系追加分) ====================
    {
      id: 'zoushi',
      name: '臨時配当カード',
      category: 'property',
      price: 5000,
      rarity: 3,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '所有物件の定価と収益率に応じて一度だけ臨時配当を受け取る。'
    },
    {
      id: 'gold_card',
      name: 'ゴールド割引カード',
      category: 'property',
      price: 10000,
      rarity: 4,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '次の物件購入時、物件価格が半額（5割引）になる！'
    },
    {
      id: 'silver_card',
      name: 'シルバー割引カード',
      category: 'property',
      price: 4000,
      rarity: 2,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '次の物件購入時、物件価格が3割引になる！'
    },
    {
      id: 'tada_bukken',
      name: 'タダで物件カード',
      category: 'property',
      price: 15000,
      rarity: 4,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '今いる物件駅（または買える最寄りの未購入物件）を0円で1件手に入れる！'
    },
    {
      id: 'rinji_kessan',
      name: '臨時決算カード',
      category: 'property',
      price: 8000,
      rarity: 3,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '今持っている全物件の年間収益をその場で臨時配当として受け取る！'
    },
    {
      id: 'chika_koto',
      name: '地価高騰カード',
      category: 'property',
      price: 9000,
      rarity: 3,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '自分の所有物件の収益を底上げし、臨時ボーナスを受け取る！'
    },
    {
      id: 'dokusen_ouen',
      name: '独占応援カード',
      category: 'property',
      price: 7000,
      rarity: 3,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '今いる物件駅の未購入物件を最大2件まで半額で購入できる！'
    },
    {
      id: 'takane_baikyaku',
      name: '高値売却カード',
      category: 'property',
      price: 3000,
      rarity: 2,
      uses: 1,
      keepable: true,
      passive: false,
      targetType: 'self',
      desc: '手持ち物件1件を定価の1.5倍で売却して大金を得る！'
    },
    {
      id: 'bukken_guard',
      name: '物件ガードカード',
      category: 'property',
      price: 4500,
      rarity: 2,
      uses: 1,
      keepable: true,
      passive: true,
      targetType: 'self',
      desc: '所持しているだけで乗っ取りや怪獣から物件を1回守る！'
    }
  ];

  var CARDS_BY_ID = {};
  for (var ci = 0; ci < CARDS.length; ci++) {
    CARDS_BY_ID[CARDS[ci].id] = CARDS[ci];
  }

  // ==================== 22 Historical Heroes (including all 20 required stationIds) ====================
  var HEROES = [
    {
      id: 'hero_mito',
      stationId: 'mito',
      stationName: '水戸',
      name: '水戸黄門',
      title: '天下の副将軍',
      effectType: 'block_ginji_bonus_dice',
      triggerChance: 0.45,
      color: '#7b4fe0',
      quote: 'この紋所が目に入らぬか！悪い奴らはわしが懲らしめて進ぜよう！',
      desc: 'スリの銀次を撃退し、さらに追加サイコロや応援金を授けてくれる。'
    },
    {
      id: 'hero_nagoya',
      stationId: 'nagoya',
      stationName: '名古屋',
      name: '織田信長',
      title: '第六天魔王',
      effectType: 'attack_rival_property',
      triggerChance: 0.35,
      color: '#d62828',
      quote: '是非もなし！ライバルの陣地へ切り込んでやるわ！',
      desc: 'ときどき他社長の物件を1件奪うか割り引き買収の好機をもたらす。'
    },
    {
      id: 'hero_nagasaki',
      stationId: 'nagasaki',
      stationName: '長崎',
      name: '坂本龍馬',
      title: '維新の風雲児',
      effectType: 'bonus_money_card',
      triggerChance: 0.40,
      color: '#1d7ff2',
      quote: '日本の夜明けは近いぜよ！おんしゃに良いもんをやるきに！',
      desc: '海援隊の貿易利益として現金や便利な移動・経済カードをプレゼントしてくれる。'
    },
    {
      id: 'hero_kobe',
      stationId: 'kobe',
      stationName: '神戸',
      name: '源義経',
      title: '八艘飛びの若武者',
      effectType: 'warp_near_goal',
      triggerChance: 0.32,
      color: '#3a86ff',
      quote: '一の谷の逆落とし！目的地そばまで一飛びで案内しよう！',
      desc: 'ときどき目的地に近い駅へと身軽にジャンプさせてくれる。'
    },
    {
      id: 'hero_sapporo',
      stationId: 'sapporo',
      stationName: '札幌',
      name: 'クラーク博士',
      title: '大志の指導者',
      effectType: 'boost_income',
      triggerChance: 0.50,
      color: '#2a9d8f',
      quote: 'Boys, be ambitious! 少年よ、大志を抱いて稼ぐのです！',
      desc: '毎月の収益や保有物件の利益を底上げして資金を増やしてくれる。'
    },
    {
      id: 'hero_kyoto',
      stationId: 'kyoto',
      stationName: '京都',
      name: '明智光秀',
      title: '知略の将',
      effectType: 'reveal_or_bonus',
      triggerChance: 0.38,
      color: '#5f4bb6',
      quote: '敵は本能寺にあり…ここは機を見て知略の一手をお貸ししましょう。',
      desc: '情勢を見極めて強力なカード補給や臨時資金を届けてくれる。'
    },
    {
      id: 'hero_osaka',
      stationId: 'osaka',
      stationName: '大阪',
      name: '豊臣秀吉',
      title: '太閤天下人',
      effectType: 'cheap_property_bonus',
      triggerChance: 0.42,
      color: '#f4a261',
      quote: 'わしに任せとき！千成瓢箪の勢いで儲け話を持ってくるで！',
      desc: '商人の都の機転で臨時収入や割安物件のチャンスを運んでくる。'
    },
    {
      id: 'hero_sendai',
      stationId: 'sendai',
      stationName: '仙台',
      name: '伊達政宗',
      title: '独眼竜',
      effectType: 'card_gift',
      triggerChance: 0.40,
      color: '#2b2d42',
      quote: '伊達の伊達男が見立てた切り札、遠慮なく受け取るがいい！',
      desc: '進行や攻撃に役立つカードを気前よく授けてくれる。'
    },
    {
      id: 'hero_kofu',
      stationId: 'kofu',
      stationName: '甲府',
      name: '武田信玄',
      title: '甲斐の虎',
      effectType: 'shield_attack',
      triggerChance: 0.55,
      color: '#c1121f',
      quote: '動かざること山の如し！他社の攻撃などびくともせんわ！',
      desc: '風林火山の陣でライバルの妨害や悪天候を跳ね返してくれる。'
    },
    {
      id: 'hero_niigata',
      stationId: 'niigata',
      stationName: '新潟',
      name: '上杉謙信',
      title: '越後の龍',
      effectType: 'rival_money_shift',
      triggerChance: 0.36,
      color: '#118ab2',
      quote: '義を見てせざるは勇なきなり。敵に塩を送り、天秤を正そう！',
      desc: '強大なライバルから資金の一部を分けてもらったりバランスを整える。'
    },
    {
      id: 'hero_kagoshima',
      stationId: 'kagoshima',
      stationName: '鹿児島',
      name: '西郷隆盛',
      title: '敬天愛人の大人物',
      effectType: 'goal_support',
      triggerChance: 0.40,
      color: '#457b9d',
      quote: 'チェストー！おいどんも一緒に目的地を目指すごわす！',
      desc: '目的地到着への支援金や大らかな臨時ボーナスを贈ってくれる。'
    },
    {
      id: 'hero_kochi',
      stationId: 'kochi',
      stationName: '高知',
      name: 'ジョン万次郎',
      title: '太平洋の架け橋',
      effectType: 'extra_money',
      triggerChance: 0.45,
      color: '#0077b6',
      quote: '世界の海を渡った知恵で、新しい商売の利益をお届けしますぞ！',
      desc: '海外貿易の知見により定期的にまとまった現金収入をもたらす。'
    },
    {
      id: 'hero_shimonoseki',
      stationId: 'shimonoseki',
      stationName: '下関',
      name: '高杉晋作',
      title: '奇兵隊の総督',
      effectType: 'aggressive_buff',
      triggerChance: 0.38,
      color: '#e63946',
      quote: '面白きこともなき世を面白く！一気に攻め上がるぞ！',
      desc: '攻撃カードや移動カードを送り込み、勝負を大胆に動かす。'
    },
    {
      id: 'hero_odawara',
      stationId: 'odawara',
      stationName: '小田原',
      name: 'ペリー',
      title: '黒船の提督',
      effectType: 'card_trade_gift',
      triggerChance: 0.38,
      color: '#1d3557',
      quote: '開国シテクダサイ！珍シイ洋行カードヲプレゼントシマショウ！',
      desc: '珍しいレアカードや移動系カードを黒船で届けてくれる。'
    },
    {
      id: 'hero_izumo',
      stationId: 'izumo',
      stationName: '出雲',
      name: '大国主命',
      title: '縁結びの神様',
      effectType: 'heal_debuff',
      triggerChance: 0.60,
      color: '#e07a5f',
      quote: '良き縁を結び、災いやデビルの障りをお祓いいたしましょう。',
      desc: 'デビル系カードや状態異常を浄化し、幸運な縁を引き寄せる。'
    },
    {
      id: 'hero_okayama',
      stationId: 'okayama',
      stationName: '岡山',
      name: '吉備津彦・桃太郎',
      title: '鬼退治の英雄',
      effectType: 'anti_bomby',
      triggerChance: 0.50,
      color: '#ff5d8f',
      quote: 'きびだんごの力で、悪い貧乏神を追い払ってあげるよ！',
      desc: '貧乏神の悪行を弱めたり、時おり他の社長へ押し返す加護を与える。'
    },
    {
      id: 'hero_hamamatsu',
      stationId: 'hamamatsu',
      stationName: '浜松',
      name: '徳川家康',
      title: '泰平の開祖',
      effectType: 'steady_income',
      triggerChance: 0.50,
      color: '#b5838d',
      quote: '鳴かぬなら鳴くまで待とうホトトギス。堅実に富を蓄えるがよい。',
      desc: '毎ターンの安定収入で社長業の足元を固めてくれる。'
    },
    {
      id: 'hero_kanazawa',
      stationId: 'kanazawa',
      stationName: '金沢',
      name: '前田利家',
      title: '加賀百万石の祖',
      effectType: 'gold_bonus',
      triggerChance: 0.42,
      color: '#ffb703',
      quote: '加賀百万石の金箔の輝き、その軍資金に役立てるがよい！',
      desc: '豪華な黄金ボーナスで資金を大きく増やしてくれる。'
    },
    {
      id: 'hero_hirosaki',
      stationId: 'hirosaki',
      stationName: '弘前',
      name: '津軽為信',
      title: '北の知勇将',
      effectType: 'winter_income',
      triggerChance: 0.45,
      color: '#4ea8de',
      quote: '北国の厳しさにも負けぬ実りを、冬のボーナスとして届けようぞ！',
      desc: '冬の季節（12〜3月）にとくに大きな資金支援を届けてくれる。'
    },
    {
      id: 'hero_naha',
      stationId: 'naha',
      stationName: '那覇',
      name: '尚巴志',
      title: '琉球統一の王',
      effectType: 'sea_trade_bonus',
      triggerChance: 0.42,
      color: '#06d6a0',
      quote: '万国津梁の精神で、南の海から豊かな交易の恵みを届けよう！',
      desc: '海の貿易による安定した特別収入を運んでくれる。'
    },
    {
      id: 'hero_hiroshima',
      stationId: 'hiroshima',
      stationName: '広島',
      name: '毛利元就',
      title: '三本の矢の智将',
      effectType: 'steady_income',
      triggerChance: 0.42,
      color: '#264653',
      quote: '一本の矢より三本の矢。物件も仲間も束ねて強くなるのじゃ！',
      desc: '所有物件の連携を高めて着実な収益アップを助ける。'
    },
    {
      id: 'hero_fukuoka',
      stationId: 'fukuoka',
      stationName: '福岡',
      name: '黒田官兵衛',
      title: '希代の軍師',
      effectType: 'card_gift',
      triggerChance: 0.40,
      color: '#3d405b',
      quote: 'すでに策は成っております。この一手を次にお使いください。',
      desc: '戦局を読む鋭い策として有用なカードを差し出してくれる。'
    }
  ];

  var HEROES_BY_STATION = {};
  for (var hi = 0; hi < HEROES.length; hi++) {
    HEROES_BY_STATION[HEROES[hi].stationId] = HEROES[hi];
  }

  // ==================== 12 Meisan Kaiju ====================
  var KAIJU = [
    {
      id: 'kaiju_akita',
      stationId: 'akita',
      stationName: '秋田',
      name: 'ナマハーゲン',
      good: false,
      effectType: 'scare_or_money_loss',
      triggerChance: 0.30,
      color: '#d90429',
      quote: 'ナマハーゲン「泣ぐ社長はいねぇが〜！怠け者の財布を揺らすぞ！」',
      desc: '秋田名物怪獣。近くの社長を脅かして持ち金やカードを少し奪うことがある。'
    },
    {
      id: 'kaiju_kushiro',
      stationId: 'kushiro',
      stationName: '釧路',
      name: 'マリモーン',
      good: true,
      effectType: 'bonus_money',
      triggerChance: 0.35,
      color: '#2b9348',
      quote: 'マリモーン「コロコロ〜♪ きれいな湿原から幸運のお小遣いだモーン！」',
      desc: '釧路湿原の癒やし系怪獣。優しい社長に現金ボーナスをくれる。'
    },
    {
      id: 'kaiju_yubari',
      stationId: 'yubari',
      stationName: '夕張',
      name: 'メロメロン',
      good: false,
      effectType: 'discard_or_delay',
      triggerChance: 0.30,
      color: '#ff9f1c',
      quote: 'メロメロン「甘い香りでメロメロ〜♪ ついつい足が止まっちゃうメロン！」',
      desc: '甘すぎる誘惑で通りかかった社長の足を止めたり散財させたりする。'
    },
    {
      id: 'kaiju_shizuoka',
      stationId: 'shizuoka',
      stationName: '静岡',
      name: 'チャカテキーン',
      good: true,
      effectType: 'heal_and_money',
      triggerChance: 0.35,
      color: '#55a630',
      quote: 'チャカテキーン「香り高い緑茶のカテキンパワーでシャキッとリフレッシュ！」',
      desc: '静岡茶の怪獣。デビルや疲れを癒やし、元気と資金を分けてくれる。'
    },
    {
      id: 'kaiju_osaka',
      stationId: 'osaka',
      stationName: '大阪',
      name: 'タコヤキング',
      good: true,
      effectType: 'bonus_money_or_card',
      triggerChance: 0.35,
      color: '#e76f51',
      quote: 'タコヤキング「アツアツのたこ焼き食べて気合入れてきや〜！」',
      desc: '大阪名物の陽気な王様怪獣。ボーナス資金やカードを景気よくふるまう。'
    },
    {
      id: 'kaiju_morioka',
      stationId: 'morioka',
      stationName: '盛岡',
      name: 'アイアンナンブ',
      good: true,
      effectType: 'shield_or_income',
      triggerChance: 0.35,
      color: '#577590',
      quote: 'アイアンナンブ「南部鉄器の頑丈さで、大切な財産をガッチリ守る鉄！」',
      desc: '鉄壁の守りを持つ怪獣。堅実な資金や防衛の助けをもたらす。'
    },
    {
      id: 'kaiju_matsuyama',
      stationId: 'matsuyama',
      stationName: '松山',
      name: 'イヨカンダー',
      good: true,
      effectType: 'bonus_money',
      triggerChance: 0.35,
      color: '#f8961e',
      quote: 'イヨカンダー「いい予感しかしないダー！もぎたて資金をお届け！」',
      desc: 'いい予感をもたらす柑橘怪獣。明るい臨時収入を届けてくれる。'
    },
    {
      id: 'kaiju_naha',
      stationId: 'naha',
      stationName: '那覇',
      name: 'シーサーン',
      good: true,
      effectType: 'guard_bomby',
      triggerChance: 0.35,
      color: '#ef476f',
      quote: 'シーサーン「魔除けの咆哮だサー！悪いヤツは寄せつけないサー！」',
      desc: '沖縄の守り神怪獣。災いや貧乏神の悪さを食い止めてくれる。'
    },
    {
      id: 'kaiju_hiroshima',
      stationId: 'hiroshima',
      stationName: '広島',
      name: 'オコノミヤキング',
      good: true,
      effectType: 'feast_income',
      triggerChance: 0.35,
      color: '#d62828',
      quote: 'オコノミヤキング「山盛りキャベツにソースたっぷり！大盛りの利益じゃ！」',
      desc: 'ボリューム満点の広島怪獣。みんなが笑顔になる大盛りボーナスをくれる。'
    },
    {
      id: 'kaiju_fukuoka',
      stationId: 'fukuoka',
      stationName: '福岡',
      name: 'メンタイコーン',
      good: false,
      effectType: 'spicy_warp_or_loss',
      triggerChance: 0.30,
      color: '#e63946',
      quote: 'メンタイコーン「ピリッと激辛すぎて思わず飛び上がっちゃうメンタ〜イ！」',
      desc: '激辛の衝撃で社長を少し離れた駅へ弾き飛ばすことがあるお騒がせ怪獣。'
    },
    {
      id: 'kaiju_nagano',
      stationId: 'nagano',
      stationName: '長野',
      name: 'リンゴーン',
      good: true,
      effectType: 'fresh_card_or_money',
      triggerChance: 0.35,
      color: '#e5383b',
      quote: 'リンゴーン「シャキッとみずみずしい信州りんごで好調スタートゴーン！」',
      desc: '爽やかな信州の怪獣。新しいカードや収益をプレゼントしてくれる。'
    },
    {
      id: 'kaiju_utsunomiya',
      stationId: 'utsunomiya',
      stationName: '宇都宮',
      name: 'ギョウザウルス',
      good: true,
      effectType: 'stamina_dice_or_money',
      triggerChance: 0.35,
      color: '#f4a261',
      quote: 'ギョウザウルス「パリッと焼き立てパワーでスタミナ満点ギョウザ！」',
      desc: 'スタミナ満点の餃子恐竜。活気あふれる応援資金や移動の後押しをくれる。'
    }
  ];

  var KAIJU_BY_STATION = {};
  for (var ki = 0; ki < KAIJU.length; ki++) {
    KAIJU_BY_STATION[KAIJU[ki].stationId] = KAIJU[ki];
  }

  // ==================== 6 Bomby Forms ====================
  var BOMBIES = {
    normal: {
      id: 'normal',
      name: '貧乏神',
      shortName: 'ボンビー',
      color: '#4f8df5',
      auraColor: '#a3c8ff',
      dangerLevel: 2,
      transformQuote: '貧乏神「なすりつけられてやってきたなのねん！よろしくなのねん！」',
      actions: [
        { id: 'lose_money', text: '貧乏神が変な商品を勝手に大量購入してしまった！', type: 'lose_money' },
        { id: 'lose_money_small', text: '貧乏神「ちょっとお腹がすいたから高級弁当を食べたなのねん！」', type: 'lose_money_small' },
        { id: 'sell_property', text: '貧乏神「いらない物件を勝手に安く売ってきたなのねん！」', type: 'sell_property' },
        { id: 'add_devil', text: '貧乏神「おともだちのデビルを連れてきたなのねん！」', type: 'add_devil' },
        { id: 'noop', text: '貧乏神はぐうぐう昼寝をしておとなしくしていた！', type: 'noop' }
      ]
    },
    mini: {
      id: 'mini',
      name: 'ミニボンビー',
      shortName: 'ミニ',
      color: '#ffd166',
      auraColor: '#fff2b2',
      dangerLevel: 1,
      transformQuote: 'ミニボンビー「ちっちゃく変身したなのね〜ん！悪さもちょっぴりなのねん！」',
      actions: [
        { id: 'lose_money_tiny', text: 'ミニボンビー「駄菓子屋でちょっとだけお小遣いを使ったなのねん！」', type: 'lose_money_tiny' },
        { id: 'lose_money_tiny_2', text: 'ミニボンビー「切符を落として買い直したなのねん…」', type: 'lose_money_tiny' },
        { id: 'noop', text: 'ミニボンビーは可愛く手を振って楽しそうにしている！', type: 'noop' }
      ]
    },
    pokon: {
      id: 'pokon',
      name: 'ポコン',
      shortName: 'ポコン',
      color: '#ff8a5b',
      auraColor: '#ffd4c2',
      dangerLevel: 3,
      transformQuote: 'ポコン「ポコポコ変身だポコ！ハリケーンで吹き飛ばしちゃうポコ！」',
      actions: [
        { id: 'destroy_property', text: 'ポコンの大くしゃみハリケーン！物件が1件吹き飛んでしまった！', type: 'destroy_property' },
        { id: 'lose_money', text: 'ポコン「おやつを山ほど食べて大出費になったポコ！」', type: 'lose_money' },
        { id: 'lose_card', text: 'ポコン「風に吹かれてカードが1枚飛んでいっちゃったポコ！」', type: 'lose_card' }
      ]
    },
    big: {
      id: 'big',
      name: 'ビッグボンビー',
      shortName: 'ビッグ',
      color: '#9b5de5',
      auraColor: '#dfc2ff',
      dangerLevel: 4,
      transformQuote: 'ビッグボンビー「ドーンと巨大化したぞ！使うお金もビッグだぜ！」',
      actions: [
        { id: 'lose_money_big', text: 'ビッグボンビーが豪華パーティーを開いて大金を使ってしまった！', type: 'lose_money_big' },
        { id: 'sell_property', text: 'ビッグボンビーが所有物件を1件まとめて投げ売りしてしまった！', type: 'sell_property' },
        { id: 'replace_devil', text: 'ビッグボンビーが手持ちカードをデビルカードにすり替えた！', type: 'replace_devil' }
      ]
    },
    king: {
      id: 'king',
      name: 'キングボンビー',
      shortName: 'キング',
      color: '#7a1fa2',
      auraColor: '#4c0070',
      dangerLevel: 5,
      transformQuote: 'キングボンビー「グワハハハ！キングボンビーさまのお通りだー！！覚悟しろ！」',
      actions: [
        { id: 'lose_money_huge', text: 'キングボンビーの「サイコロふって大金ぶんどり！」巨額の資金が奪われた！', type: 'lose_money_huge' },
        { id: 'sell_property_multi', text: 'キングボンビーが自慢の物件を次々と叩き売ってしまった！', type: 'sell_property_multi' },
        { id: 'lose_cards_multi', text: 'キングボンビーが大切なカードをまとめて破り捨てた！', type: 'lose_cards_multi' },
        { id: 'force_warp', text: 'キングボンビーに遠い地方へ思い切りぶっ飛ばされた！', type: 'force_warp' },
        { id: 'add_king_devil', text: 'キングボンビー「キングデビルカードをプレゼントだ！」', type: 'add_king_devil' }
      ]
    },
    destroy: {
      id: 'destroy',
      name: 'デストロイ号',
      shortName: 'デストロイ',
      color: '#e63946',
      auraColor: '#8d0801',
      dangerLevel: 5,
      transformQuote: 'デストロイ号「ギギギ…起動完了。進路上ノ物件ヲ容赦ナク破壊スル…！」',
      actions: [
        { id: 'destroy_nearby_properties', text: 'デストロイ号が暴走！周辺駅の物件を破壊して回った！', type: 'destroy_nearby_properties' },
        { id: 'lose_money_huge', text: 'デストロイ号の線路復旧費用として巨額の請求書が届いた！', type: 'lose_money_huge' },
        { id: 'drop_unchi', text: 'デストロイ号が線路上に巨大な妨害物を投下した！', type: 'drop_unchi' }
      ]
    }
  };

  var BOMBIES_LIST = [
    BOMBIES.normal,
    BOMBIES.mini,
    BOMBIES.pokon,
    BOMBIES.big,
    BOMBIES.king,
    BOMBIES.destroy
  ];

  // ==================== 8 Suri no Ginji Disguises ====================
  var GINJI_DISGUISES = [
    {
      id: 'delivery',
      title: '宅配便のお兄さん',
      introText: '「お荷物をお届けにまいりました〜！…って、中身はキミのお金だ！」',
      stealRate: 0.25,
      revealText: '「ケケケ！俺さまは宅配便じゃねぇ、天下の大泥棒・スリの銀次だ！」'
    },
    {
      id: 'station_master',
      title: '親切な駅長さん',
      introText: '「お疲れさまです社長！特別サービスで金庫をお預かりしましょうか？」',
      stealRate: 0.5,
      revealText: '「ヒャッハー！騙されたな、おれがスリの銀次だよ！」'
    },
    {
      id: 'traveler',
      title: '迷子の旅行客',
      introText: '「すみませーん、切符売り場はどこですか？…そのカバン素敵ですねぇ！」',
      stealRate: 0.25,
      revealText: '「あばよ！旅行客に変装したスリの銀次さまだぜ！」'
    },
    {
      id: 'guide',
      title: 'ご当地観光ガイド',
      introText: '「社長さん！絶景スポットへご案内しますよ〜…財布も軽くなる絶景へね！」',
      stealRate: 0.5,
      revealText: '「ご愛顧ありがとうよ！ガイドなんて真っ赤なウソ、スリの銀次だ！」'
    },
    {
      id: 'camera',
      title: 'テレビ局の取材班',
      introText: '「密着取材です！今のお財布の中身をカメラに見せてください〜！」',
      stealRate: 0.5,
      revealText: '「はいカット！このまま現金ごとお持ち帰りだ！スリの銀次参上！」'
    },
    {
      id: 'nurse',
      title: 'やさしそうな保健師',
      introText: '「長旅でお疲れですね。金庫の健康診断をしてさしあげましょう♪」',
      stealRate: 0.25,
      revealText: '「診断結果：持ち金半分以下の症状だ！スリの銀次でした〜！」'
    },
    {
      id: 'santa',
      title: '真っ赤なサンタクロース',
      introText: '「メリークリスマス！良い子の社長の財産、ぜんぶ袋に入れちゃうぞ〜！」',
      stealRate: 1.0,
      revealText: '「ホーッホッホ！プレゼントを配るんじゃなく根こそぎ奪うスリの銀次だ！」'
    },
    {
      id: 'prince',
      title: '異国のオイル王',
      introText: '「ワタシ大金持チ！アナタノお金モ全部ワタシノ口座ニ預カリマス！」',
      stealRate: 1.0,
      revealText: '「バーカ！オイル王なわけあるか、全額いただきのスリの銀次さまだ！」'
    }
  ];

  // ==================== Seasonal Events & Oidon ====================
  var SEASONAL_EVENTS = {
    MONTHLY: [
      {
        month: 4,
        season: 'spring',
        name: '新年度スタート・桜満開',
        desc: '新年度の門出！春の行楽シーズンで青マスと観光物件が活気づく！',
        effectType: 'spring_tourism',
        bonusMult: 1.15
      },
      {
        month: 5,
        season: 'spring',
        name: 'ゴールデンウィーク',
        desc: '大型連休で各地の観光地が大賑わい！青マス収入が少しアップ。',
        effectType: 'gw_boom',
        bonusMult: 1.2
      },
      {
        month: 6,
        season: 'spring',
        name: '梅雨前線到来',
        desc: 'しとしと雨の季節。農林物件や紫陽花の名所がうるおう季節。',
        effectType: 'rainy_season',
        bonusMult: 1.0
      },
      {
        month: 7,
        season: 'summer',
        name: '夏休み＆七夕まつり',
        desc: '夏のボーナスシーズン！七夕の願いが思わぬ臨時収入を呼ぶかも？',
        effectType: 'summer_bonus',
        bonusMult: 1.25
      },
      {
        month: 8,
        season: 'summer',
        name: '真夏の海水浴・花火大会',
        desc: '夏の旅行客が全国に殺到！ただし熱帯低気圧にはご注意を。',
        effectType: 'midsummer',
        bonusMult: 1.3
      },
      {
        month: 9,
        season: 'autumn',
        name: '秋の台風シーズン',
        desc: '台風接近で赤マスの被害が増えがち？油断禁物の秋のはじまり。',
        effectType: 'typhoon_watch',
        bonusMult: 1.0
      },
      {
        month: 10,
        season: 'autumn',
        name: '実りの秋・大収穫祭',
        desc: '全国で農林・食品物件が大豊作！収益アップのチャンス到来！',
        effectType: 'harvest',
        bonusMult: 1.2
      },
      {
        month: 11,
        season: 'autumn',
        name: '紅葉狩りシーズン',
        desc: '山々が鮮やかに色づく季節。観光・温泉の物件収益に追い風！',
        effectType: 'autumn_leaves',
        bonusMult: 1.15
      },
      {
        month: 12,
        season: 'winter',
        name: '年末商戦＆シンデレラ月間',
        desc: '年末の大売り出し！シンデレラカードの魔法が目を覚ます12月！',
        effectType: 'december_sale',
        bonusMult: 1.35
      },
      {
        month: 1,
        season: 'winter',
        name: 'お正月・初詣＆お年玉',
        desc: '新年おめでとう！お年玉チャンスや初夢の吉報が届くかも！',
        effectType: 'new_year',
        bonusMult: 1.25
      },
      {
        month: 2,
        season: 'winter',
        name: 'さっぽろ雪まつり・大寒波',
        desc: '日本列島が真っ白な雪化粧！冬の味覚・水産物件が人気絶頂！',
        effectType: 'snow_festival',
        bonusMult: 1.15
      },
      {
        month: 3,
        season: 'winter',
        name: '年度末・決算カウントダウン',
        desc: 'いよいよ3月決算目前！赤字転落を防ぎつつ物件を買い増そう！',
        effectType: 'pre_settlement',
        bonusMult: 1.2
      }
    ],
    OIDON: {
      id: 'oidon',
      name: 'おいどん',
      fullName: '大物助っ人 おいどん',
      spawnChance: 0.003,
      durationTurns: 3,
      introText: 'おいどん「おやっとさあ！今月からおいどんが手伝うごわす！」',
      leaveText: 'おいどん「そろそろ帰るごわす！また会う日まで元気でごわすよ〜！」',
      actions: [
        { id: 'oidon_money', text: 'おいどんが豪快な特別援助金を差し入れてくれた！', type: 'gift_money' },
        { id: 'oidon_card', text: 'おいどんが旅に役立つカードをプレゼントしてくれた！', type: 'gift_card' },
        { id: 'oidon_free_prop', text: 'おいどんが気前よく空き物件を1件タダで買ってくれた！', type: 'gift_property' },
        { id: 'oidon_feast', text: 'おいどんが名産品をお腹いっぱいごちそうしてくれた！', type: 'heal_and_money' }
      ]
    },
    RANDOM_EVENTS: [
      {
        id: 'tourism_boom',
        name: 'インバウンド観光ブーム',
        season: 'any',
        desc: '全国に観光客が押し寄せ、全社長に特別臨時ボーナス！',
        type: 'all_bonus'
      },
      {
        id: 'harvest_boom',
        name: '全国大豊作フェア',
        season: 'autumn',
        desc: '農林・食品系の物件が好調！所有者へ臨時配当が入る！',
        type: 'category_bonus',
        categories: ['農林', '食品']
      },
      {
        id: 'railway_expo',
        name: '鉄道博覧会開催',
        season: 'spring',
        desc: '鉄道ファン大集合！全社長に嬉しい記念カードが配られる！',
        type: 'all_card'
      },
      {
        id: 'heavy_snow',
        name: '大雪による除雪作業',
        season: 'winter',
        desc: '北日本を中心に大雪！少額の除雪コストが発生。',
        type: 'minor_cost'
      }
    ]
  };

  // --- 追加カード（銀河鉄道・へっちゃら・ミカエル・超絶好調・周遊飛び・地球帰還） ---
  var EXTRA_CARDS = [
    { id: 'ginga_tetsudo', name: '銀河鉄道カード', category: 'special', rarity: 5, uses: 1, keepable: true, passive: false, targetType: 'self', price: 80000, desc: '全21マスの宇宙路線へ！青マス収入5倍＆太陽駅ゴールで目的地直行！' },
    { id: 'chou_zekkocho', name: '超・絶好調カード', category: 'special', rarity: 5, uses: 1, keepable: true, passive: false, targetType: 'self', price: 120000, desc: '虹のオーラ発動！期間中サイコロ6個・プラス駅4倍・悪魔系消去！' },
    { id: 'buttobi_shuyu', name: 'ぶっとび周遊カード', category: 'jump', rarity: 4, uses: 4, isShuyu: true, keepable: true, passive: false, targetType: 'self', price: 12000, desc: '数回使えるぶっとび！ヘリで全国どこかへ空輸移動（残りマス表示）。' },
    { id: 'bukken_tobi_shuyu', name: '物件飛び周遊カード', category: 'jump', rarity: 5, uses: 4, isShuyu: true, keepable: true, passive: false, targetType: 'self', price: 48000, desc: '数回使える物件飛び！目的地周辺など注目物件へランダムで候補出現し空輸移動。' },
    { id: 'hechhara', name: 'へっちゃらカード', category: 'defense', rarity: 4, uses: 1, keepable: true, passive: true, targetType: 'self', price: 18000, desc: '所持している間、スリの銀次や一部マイナス損害を鉄壁ブロック！' },
    { id: 'michael', name: 'ミカエルカード', category: 'economy', rarity: 5, uses: 1, keepable: true, passive: true, isAngel: true, targetType: 'self', price: 0, sellPrice: 0, desc: 'エンジェルが進化！毎ターン巨額の神聖ボーナス配当をもたらす。' },
    { id: 'bombiras_escape_card', name: '地球帰還カード', category: 'defense', rarity: 3, uses: 1, keepable: true, passive: false, targetType: 'self', price: 5000, desc: 'ボンビラス星に飛ばされても即使えば一発で東京へ生還できる！' }
  ];
  for (var ec = 0; ec < EXTRA_CARDS.length; ec++) {
    var extraCard = EXTRA_CARDS[ec];
    if (!CARDS_BY_ID[extraCard.id]) {
      CARDS.push(extraCard);
      CARDS_BY_ID[extraCard.id] = extraCard;
    }
  }
  // 進化は最終回以外の入出金後に1回。カード説明と抽選が同じ設定を参照する。
  [
    ['angel', 5, 'michael', 0.12, '手番終了時にお小遣いをもらう。'],
    ['michael', 3, null, 0, '手番終了時に高額のボーナスをもらう。'],
    ['mini_devil', 4, 'devil', 0.15, '手番終了時に少額を奪われる。'],
    ['devil', 3, 'king_devil', 0.08, '手番終了時に持ち金を奪われる。'],
    ['king_devil', 2, null, 0, '手番終了時に大金を奪われる。']
  ].forEach(function (rule) {
    var def = CARDS_BY_ID[rule[0]];
    def.durationTurns = rule[1];
    def.evolvesTo = rule[2];
    def.evolutionChance = rule[3];
    def.desc = rule[4] + '全' + rule[1] + '回。' +
      (rule[2] ? '最終回を除き毎回' + Math.round(rule[3] * 100) + '％で' + CARDS_BY_ID[rule[2]].name + 'に進化。' : '') +
      (def.isDevil ? 'おはらいで消去可能。' : '');
  });

  if (CARDS_BY_ID.pato) {
    CARDS_BY_ID.pato.desc = 'スリの銀次をサイレン出動で完全撃退！持ってて安心の防犯カード。';
  }

  // ドロー重み・ショップ出現重み・サイコロ上限(<=6)正規化
  // nice_card系高レア出現と zekkocho / chou_zekkocho / bukken_tobi_shuyu を合計8%未満に抑制
  var RARE_SPECIAL_IDS = { zekkocho: true, chou_zekkocho: true, bukken_tobi_shuyu: true };
  for (var wi = 0; wi < CARDS.length; wi++) {
    var cw = CARDS[wi];
    if (typeof cw.diceCount === 'number' && cw.diceCount > 6) cw.diceCount = 6;
    if (RARE_SPECIAL_IDS[cw.id]) {
      cw.rarity = 5;
      cw.weight = 0.04;
      cw.drawWeight = 0.04;
      cw.shopWeight = 0.02;
      cw.niceCardWeight = 0.04;
    } else if (cw.isDevil || cw.category === 'devil' || cw.isAngel || cw.id === 'michael') {
      cw.weight = 0;
      cw.drawWeight = 0;
      cw.shopWeight = 0;
    } else if (cw.rarity >= 5) {
      cw.weight = 2.0;
      cw.drawWeight = 2.0;
      cw.shopWeight = 0.35;
      cw.niceCardWeight = 1.5;
    } else if (cw.rarity === 4) {
      cw.weight = 3.5;
      cw.drawWeight = 3.5;
      cw.shopWeight = 0.85;
      cw.niceCardWeight = 2.5;
    } else if (cw.rarity === 3) {
      cw.weight = 6.0;
      cw.drawWeight = 6.0;
      cw.shopWeight = 5.0;
      cw.niceCardWeight = 2.0;
    } else {
      cw.weight = 11.0 - cw.rarity * 1.5;
      cw.drawWeight = cw.weight;
      cw.shopWeight = 9.0;
      cw.niceCardWeight = 0.5;
    }
  }
  var CARD_DROP_CONFIG = {
    niceCardShopWeight: 0.15,
    niceCardDrawWeight: 0.25,
    rareSpecialMaxRate: 0.08,
    rareSpecialIds: ['zekkocho', 'chou_zekkocho', 'bukken_tobi_shuyu']
  };

  // --- 本家Switch版準拠 貧乏神・5形態変身アクション拡張 ---
  if (BOMBIES && BOMBIES.normal) {
    BOMBIES.normal.actions = [
      { id: 'card_double_buy', name: '勝手にお買い物', weight: 15, desc: '「社長！おトクなカードを定価の2倍で買ってきたのねん！」' },
      { id: 'paid_lottery', name: '貧乏神の福引', weight: 13, desc: '「参加費を払って一発逆転くじを引くのねん！」' },
      { id: 'train_renewal', name: '最新車両に改造', weight: 13, desc: '「列車をピカピカに改造して莫大な修理費を請求するのねん！」' },
      { id: 'bomby_quiz', name: '三大クイズ3択', weight: 16, desc: '「クイズに正解したら許すけど、ハズレたら罰金なのねん！」' },
      { id: 'sell_property_half', name: '勝手に物件半額売却', weight: 12, desc: '「一番大事そうな物件を半額で売っぱらってあげたのねん！」' },
      { id: 'drop_unchi', name: '線路に巨大うんち', weight: 10, desc: '「線路を選んでドカンと落とすのねん！」' },
      { id: 'reverse_drive', name: '折り返し運転の呪い', weight: 7, desc: '「次のターンは来た道を戻る方向しか進めなくしたのねん！」' },
      { id: 'kawara_wari', name: '気合いの瓦割り', weight: 7, desc: '「瓦を割った枚数ぶんお小遣いをもらうのねん！」' },
      { id: 'eco_dice', name: '省エネサイコロ', weight: 8, desc: '「次のサイコロは1〜3しか出ないように細工したのねん！」' },
      { id: 'sneeze_blow', name: '特大くしゃみ吹き飛ばし', weight: 9, desc: '「ハクション！！社長を日本中どこかへ吹き飛ばしたのねん！」' }
    ];
  }
  if (BOMBIES && BOMBIES.big) {
    BOMBIES.big.name = 'ビッグボンビー';
    BOMBIES.big.triggerDesc = '持ち金マイナスの借金社長の前に巨大怪獣形態が出現！';
    BOMBIES.big.actions = [
      { id: 'big_debt_dice', name: '借金倍増サイコロ', weight: 45, desc: '「借金があるやつはもっと苦しめ！！出た目ぶん借金を何倍も増やすぞ！」' },
      { id: 'sell_property', name: '物件強制投げ売り', weight: 25, desc: '「借金返済のために大事な物件を叩き売るぞ！！」' },
      { id: 'replace_devil', name: 'デビルカード増殖', weight: 20, desc: '「カード欄をデビル系で埋め尽くしてやる！！グワハハ！！」' },
      { id: 'lose_money_big', name: '巨大重税請求', weight: 10, desc: '「ビッグな贅沢代として巨額の請求書を叩きつけてやるぞ！！」' }
    ];
  }
  if (BOMBIES && BOMBIES.pokon) {
    BOMBIES.pokon.name = 'ポコン';
    BOMBIES.pokon.triggerDesc = 'キングボンビー登場済み＆物件5件以上の社長を狙い可愛くも凶悪に変身！';
    BOMBIES.pokon.actions = [
      { id: 'hurricane_sweep', name: 'ハリケーン吹き飛ばし', weight: 60, desc: '「ハリケーン！！自分の物件も近くの他社長の物件もまとめて吹き飛ばすポコ〜ン！」' },
      { id: 'lose_money', name: 'おこづかい強奪', weight: 20, desc: '「ピカピカのお金をもらうポコ〜ン！」' },
      { id: 'lose_card', name: 'カードちぎり捨て', weight: 12, desc: '「大事そうなカードからビリビリにするポコ〜ン！」' },
      { id: 'drop_unchi', name: '線路にいたずら', weight: 8, desc: '「足元に大きな障害物を置いていくポコ〜ン！」' }
    ];
  }
  if (BOMBIES && BOMBIES.king) {
    BOMBIES.king.actions = [
      { id: 'king_black_dice_10', name: '恐怖の黒サイコロ10個振り罰金！', weight: 18, diceCount: 10, desc: '「恐怖の黒サイコロ10個を受けよ！！出た目の合計×年数依存の巨額罰金だ！！」' },
      { id: 'king_discard_props_dice', name: '物件吹き飛ばしサイコロ！', weight: 14, desc: '「サイコロを振って出た目ぶん貴様の大切な物件を吹き飛ばしてくれるわ！！」' },
      { id: 'king_buy_garbage', name: '超高額ゴミカード強制購入！', weight: 12, desc: '「超高額の邪魔＆デビルカードをカード袋いっぱいに勝手に買い占めてやったぞ！！」' },
      { id: 'king_red_10x', name: '赤マス10倍の呪い', weight: 10, desc: '「次に赤マスに止まったら損害10倍の呪いをかけておいたぞ！！」' },
      { id: 'king_destroy_all_cards', name: '全カード破棄', weight: 11, desc: '「貴様のカードをすべて灰にしてくれるわ！！」' },
      { id: 'devil_party', name: 'デビルパーティー', weight: 10, desc: '「デビルどもの宴を開いてやる！カード袋を悪魔で満たせ！！」' },
      { id: 'force_warp', name: 'ボンビラス星ツアー', weight: 11, desc: '「さあ、果てしない赤字の星『ボンビラス星』へ招待しよう！！」' },
      { id: 'king_time_bomb', name: '時限爆弾設置', weight: 5, desc: '「貴様にカウントダウン爆弾を仕掛けた！0になったら周囲ごと大爆発だ！！」' },
      { id: 'king_5_vs_10', name: '5対10サイコロ勝負', weight: 5, desc: '「余はサイコロ5個、貴様は10個振れ！負けたら全財産を差し出せ！！」' },
      { id: 'king_kakezan_oku', name: 'かけ算×1億円請求', weight: 4, desc: '「サイコロ2個のかけ算×1億円を徴収してくれるわ！！」' }
    ];
  }
  if (BOMBIES && BOMBIES.destroy) {
    BOMBIES.destroy.feintFrom = 'king';
    BOMBIES.destroy.name = 'デストロイ号';
    BOMBIES.destroy.actions = [
      { id: 'destroy_trail_burn', name: '暴走機関・周囲物件炎上破壊', weight: 55, desc: '「ポッポー！！進路上の駅と周囲の物件すべてを炎上破壊するのだ！！」' },
      { id: 'destroy_nearby_properties', name: '超破壊光線', weight: 20, desc: '「周りの駅ごと物件を焼き払うのだ！！」' },
      { id: 'lose_money_huge', name: '灼熱ボイラー課金', weight: 15, desc: '「石炭代として巨額の金をいただくのだ！！」' },
      { id: 'king_discard_props_dice', name: '超爆破サイコロ', weight: 10, desc: '「爆破サイコロの出目ぶん周囲物件をまとめて粉砕するのだ！！」' }
    ];
  }

  // 演出の種類は結果に添えて配信する。受信側で抽選はしない。
  var extraPranks = {
    normal: [
      ['over_baggage', '手荷物の追加料金', 'coins'],
      ['lunch_train', '駅弁の貸し切り販売', 'coins'],
      ['wrong_platform', 'まちがい乗り換え', 'wind']
    ],
    mini: [
      ['mini_bank', 'こぶたの貯金箱', 'coins'],
      ['mini_sweets', 'サイコロわたあめ', 'coins'],
      ['mini_post', 'みんなに絵はがき', 'coins']
    ],
    pokon: [
      ['pokon_headwind', '猛烈な向かい風', 'wind'],
      ['pokon_punch', '周遊券に風穴', 'cards'],
      ['pokon_spill', '小銭のつむじ風', 'coins']
    ],
    big: [
      ['big_interest', 'ゾロ目で倍々利息', 'coins'],
      ['big_mortgage', '借金のカタ', 'houses'],
      ['big_weight', '超重量オーバー', 'brake']
    ],
    king: [
      ['king_auction', '最高額物件を没収', 'houses'],
      ['king_last_ride', '周遊はあと一回', 'cards'],
      ['king_tribute', '王様への献上金', 'coins']
    ],
    destroy: [
      ['destroy_block', '駅前一斉取り壊し', 'houses'],
      ['destroy_fuel', 'カードを燃料に', 'cards'],
      ['destroy_track', '線路の焼け跡', 'coins']
    ]
  };
  Object.keys(extraPranks).forEach(function (form) {
    extraPranks[form].forEach(function (row) {
      BOMBIES[form].actions.push({ id: row[0], name: row[1], effect: row[2] });
    });
  });

  // --- 貧乏神 三大クイズ（本家風 地理・歴史・名物3択） ---
  var BOMBY_QUIZZES = [
    { q: '「桃太郎ランド」がある、きびだんごでも有名な都市はどこなのねん？', choices: ['岡山市', '倉敷市', '高松市'], answerIdx: 0, explain: '桃太郎ランドがあるのは岡山県岡山市！' },
    { q: '「おいどん」が初登場する一番乗り駅・西郷隆盛ゆかりの都市はどこなのねん？', choices: ['熊本', '鹿児島', '長崎'], answerIdx: 1, explain: '西郷隆盛とおいどんの故郷は鹿児島！' },
    { q: '「出雲国引きレース」が開かれる、縁結びの大社がある地域はどこなのねん？', choices: ['鳥取県', '岡山県', '島根県'], answerIdx: 2, explain: '出雲大社・出雲国引き神話の舞台は島根県！' },
    { q: '石段街がシンボルで「石段レース」の舞台にもなる温泉地はどこなのねん？', choices: ['草津温泉', '伊香保温泉', '熱海温泉'], answerIdx: 1, explain: '365段の石段で有名なのは群馬県の伊香保温泉！' },
    { q: '桃鉄で「100倍乗っ取り」が通常ルールで解禁されるのは何年目の4月からなのねん？', choices: ['10年目4月', '30年目4月', '60年目4月'], answerIdx: 2, explain: '通常ルールでは60年目4月から他人の物件を100倍で買収できる！' },
    { q: '桃鉄の「絶好調」状態になると、プラス駅の収入は何倍になるのねん？', choices: ['2倍', '3倍', '5倍'], answerIdx: 1, explain: '絶好調中は青マス収入が3倍、さらにデビル系自動消去も発動！' },
    { q: '日本三大名園「兼六園」があり、加賀百万石の城下町として有名なのはどこなのねん？', choices: ['金沢', '富山', '新潟'], answerIdx: 0, explain: '兼六園は石川県金沢市！' },
    { q: '本州と四国を結ぶ「瀬戸大橋」が架かる岡山・香川側の街の組み合わせはどれなのねん？', choices: ['岡山・松山', '児島・坂出', '尾道・今治'], answerIdx: 1, explain: '瀬戸大橋は岡山県倉敷市児島と香川県坂出市を結ぶ！' },
    { q: 'スリの銀次が物件駅にも現れるようになり、警戒報が出るのは何年目の4月からなのねん？', choices: ['3年目4月', '5年目4月', '8年目4月'], answerIdx: 2, explain: '8年目以降の4月からは当たり年でスリの銀次が物件駅にも出没！' },
    { q: '「銀河鉄道カード」で移動する宇宙マップは全部で何マスあるのねん？', choices: ['12マス', '21マス', '30マス'], answerIdx: 1, explain: '銀河鉄道は全21マス！終点まで行けば地上目的地に直行できる！' },
    { q: '日本最北端の宗谷岬がある北海道の都市「稚内」に近い名産といえばどれなのねん？', choices: ['ウニ・タコ・ホタテ', '鰹のたたき', '明太子'], answerIdx: 0, explain: '最北端の漁港・稚内は北海の海の幸が豊富！' },
    { q: '静岡・浜松の浜名湖といえば、養殖の歴史が深い名産グルメは何なのねん？', choices: ['うなぎ', 'ふぐ', 'ジンギスカン'], answerIdx: 0, explain: '浜名湖は全国屈指のうなぎ名産地！' }
  ];

  // --- おいどん 全7種の太っ腹アクション ---
  var OIDON_ACTIONS = [
    { id: 'oidon_5dice_money', name: 'サイコロ5個ご祝儀', desc: 'サイコロ5個を振って出た目に応じたお小遣いをくれるでごわす！' },
    { id: 'oidon_free_props_multi', name: '物件1〜2件無料贈呈', desc: '日本中の未購入物件を1〜2件タダで買ってプレゼントするでごわす！' },
    { id: 'oidon_free_station_all', name: '1駅全物件独占プレゼント', desc: 'なんと1駅ぶんの全物件をまとめて無料で買ってやるでごわす！' },
    { id: 'oidon_1dice_reroll', name: '追加サイコロ＆再発動', desc: 'サイコロ1個だけ進ませて、さらにもう1回おいどんパワー発動でごわす！' },
    { id: 'oidon_super_card_world', name: 'スーパーカード大盤振る舞い', desc: '今月は全国のカード駅を強化し、さらに極上S級カードを1枚進呈でごわす！' },
    { id: 'oidon_freeze_rivals', name: '他社長みんな足止め', desc: '他の社長全員を次のターン動けなくしてやったでごわす！今のうちに走るでごわす！' },
    { id: 'oidon_goal_warp_farewell', name: '目的地ワープ＆感動のお別れ', desc: '社長を直接目的地まで運んでやるでごわす！おいどんの旅はここまででごわすな…！' }
  ];

  // --- 歴史ヒーロー追加・能力強化（渋沢栄一・加藤清正・明智光秀裏切り・西郷隆盛おいどん等） ---
  var EXTRA_HEROES = [
    { id: 'hero_saitama', stationId: 'saitama', stationName: 'さいたま', name: '渋沢栄一', title: '日本資本主義の父', trait: '全物件の収益率強化＆銀行投資による巨額配当', power: 'dividend_boost', color: '#1d4ed8', desc: '毎決算の収益力強化＆ターン開始時に巨額配当を授ける！' },
    { id: 'hero_kumamoto', stationId: 'kumamoto', stationName: '熊本', name: '加藤清正', title: '築城の名手', trait: 'ボンビー・災害被害ガード＆築城臨時収入', power: 'castle_defense', color: '#047857', desc: '堅牢な熊本城パワーで損害を大幅軽減＆城下町収入をもたらす！' },
    { id: 'hero_kyoto_mitsuhide', stationId: 'kyoto', stationName: '京都', name: '明智光秀', title: '本能寺の謀将', trait: '強力な援護の反面、ごく稀に「裏切り」を起こす危険人物！', power: 'mitsuhide_betrayal', betrayalRate: 0.14, color: '#6b21a8', desc: 'カード強奪や資金支援を行うが、時々裏切って物件や金を奪い去る！' }
  ];
  for (var eh = 0; eh < EXTRA_HEROES.length; eh++) {
    var heroObj = EXTRA_HEROES[eh];
    if (!HEROES_BY_STATION[heroObj.stationId]) {
      HEROES.push(heroObj);
      HEROES_BY_STATION[heroObj.stationId] = heroObj;
    } else if (heroObj.stationId === 'kyoto') {
      // 京都ヒーローに明智光秀の裏切り属性または専用別枠として利用可能に
      HEROES_BY_STATION['kyoto_mitsuhide'] = heroObj;
    }
  }
  if (HEROES_BY_STATION.kagoshima) {
    HEROES_BY_STATION.kagoshima.spawnsOidon = true;
    HEROES_BY_STATION.kagoshima.desc = '一番乗り＆独占でおいどんを召喚！さらに鹿児島の支援効果も発動！';
  }
  if (HEROES_BY_STATION.mito) {
    HEROES_BY_STATION.mito.blocksGinji = true;
    HEROES_BY_STATION.mito.desc = '「この紋所が目に入らぬか！」スリの銀次を撃退し貧乏神の悪行も抑える！';
  }

  // --- 景気サイクル（5段階） ---
  var ECONOMY_STATES = {
    normal:     { id: 'normal',     name: '平年景気',     mult: 1.0,  badgeColor: '#3b82f6', desc: '日本経済は安定成長。いつもの収益力で堅実に稼ごう！' },
    boom:       { id: 'boom',       name: '好景気',       mult: 1.5,  badgeColor: '#16a34a', desc: '街に活気があふれる好景気！全物件の収益が1.5倍・プラス駅も好調！' },
    bubble:     { id: 'bubble',     name: 'バブル景気',   mult: 2.0,  badgeColor: '#eab308', desc: '空前のバブル到来！！すべての物件収益＆臨時収入が2倍に跳ね上がる！' },
    recession:  { id: 'recession',  name: '不景気',       mult: 0.75, badgeColor: '#64748b', desc: '景気が減速気味…。物件収益が0.75倍になり緊縮経営が求められる！' },
    depression: { id: 'depression', name: '大恐慌',       mult: 0.5,  badgeColor: '#dc2626', desc: '嵐のような大恐慌！！全物件収益が半減し赤字リスクが急増！' }
  };

  // --- ニュース速報イベント ---
  var NEWS_EVENTS = [
    { id: 'boom_food',       title: 'グルメ番組大ヒット！',       type: 'industry_bonus', category: '食品', mult: 0.5, desc: '全国の「食品」物件オーナーに特別ブーム配当！' },
    { id: 'boom_tourism',    title: 'インバウンド観光ラッシュ！', type: 'industry_bonus', category: '観光', mult: 0.5, desc: '全国の「観光」物件が満員御礼！臨時ボーナス支給！' },
    { id: 'boom_industry',   title: 'モノづくり日本再評価！',     type: 'industry_bonus', category: '工業', mult: 0.5, desc: '全国の「工業」物件に海外から大量受注！臨時収入！' },
    { id: 'boom_agriculture',title: 'ブランド農作物大豊作！',     type: 'industry_bonus', category: '農林', mult: 0.6, desc: '全国の「農林」物件が記録的豊作で臨時収入！' },
    { id: 'boom_fishery',    title: '黒潮の大漁祭り！',           type: 'industry_bonus', category: '水産', mult: 0.6, desc: '全国の「水産」物件に大漁ボーナスが舞い込む！' },
    { id: 'boom_commerce',   title: '駅前再開発オープン！',       type: 'industry_bonus', category: '商業', mult: 0.5, desc: '全国の「商業」物件に来店客殺到！特別配当！' },
    { id: 'boom_railway',    title: '全国ダイヤ改正大成功！',     type: 'industry_bonus', category: '鉄道', mult: 0.75, desc: '全国の「鉄道」物件利用者が急増！鉄道オーナー大儲け！' },
    { id: 'japan_no1_event', title: '日本一業種王 表彰式！',      type: 'japan_no1',      desc: '特定業種で日本一多くの物件を持つ社長に豪華な表彰賞金！' },
    { id: 'sakura_front',    title: '桜前線 満開ニュース！',      type: 'sakura_front',   desc: '春の桜前線北上！青マス収入アップ＆観光物件に臨時配当のチャンス！' },
    { id: 'autumn_front',    title: '紅葉前線 見頃到来！',        type: 'autumn_front',   desc: '列島が紅に染まる！観光客急増で各地の観光業に恵み！' },
    { id: 'typhoon_alert',   title: '大型台風 上陸警報！',        type: 'typhoon',        desc: '交通網が乱れ一部社長の資金に修繕費ダメージ…！' },
    { id: 'heavy_snow_alert',title: '記録的豪雪 ニュース！',      type: 'blizzard',       desc: '北国・山沿いで豪雪！一部の社長に除雪費が発生！' }
  ];

  // --- 記念仙人マイルストーン ---
  var HERMIT_MILESTONES = {
    goals:      [5, 10, 20, 30, 50],
    properties: [20, 50, 100, 200, 300],
    netWorth:   [100000, 1000000, 5000000, 10000000]
  };

  // --- ショッカーO野 レースイベント ---
  var SHOCKER_RACES = [
    { id: 'izumo_race', name: '出雲・神話国引きレース！', location: '出雲', desc: '全社長が巨大綱を引いて競う出雲名物レース！1着には豪華賞金＆レアカード！' },
    { id: 'ikaho_race', name: '伊香保・365段石段ダッシュレース！', location: '伊香保', desc: '石段を駆け上がり頂上の温泉まんじゅうを奪い合え！1着に大ボーナス！' },
    { id: 'suwa_race',  name: '諏訪・御柱激走レース！', location: '諏訪', desc: '大木に乗って坂を駆け降りる大迫力レース！度胸と運で1位を目指せ！' }
  ];

  window.Momo.ContentData = {
    CARDS: CARDS,
    CARDS_BY_ID: CARDS_BY_ID,
    HEROES: HEROES,
    HEROES_BY_STATION: HEROES_BY_STATION,
    KAIJU: KAIJU,
    KAIJU_BY_STATION: KAIJU_BY_STATION,
    BOMBIES: BOMBIES,
    BOMBIES_LIST: BOMBIES_LIST,
    BOMBY_QUIZZES: BOMBY_QUIZZES,
    OIDON_ACTIONS: OIDON_ACTIONS,
    GINJI_DISGUISES: GINJI_DISGUISES,
    ECONOMY_STATES: ECONOMY_STATES,
    NEWS_EVENTS: NEWS_EVENTS,
    HERMIT_MILESTONES: HERMIT_MILESTONES,
    SHOCKER_RACES: SHOCKER_RACES,
    SEASONAL_EVENTS: SEASONAL_EVENTS,
    CARD_DROP_CONFIG: CARD_DROP_CONFIG
  };
})();
