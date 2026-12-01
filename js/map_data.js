(function (global) {
  'use strict';

  var Momo = (global.Momo = global.Momo || {});
  window.Momo = Momo;

  var GRID_STEP = 3.6;

  var nodes = [
  {
    "id": "tokyo",
    "name": "東京",
    "type": "property",
    "region": "kanto",
    "gx": 20,
    "gz": 4,
    "x": 72,
    "z": 14.4,
    "properties": [
      {
        "id": "tokyo_1",
        "name": "東京もんじゃ屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.5
      },
      {
        "id": "tokyo_2",
        "name": "日本橋老舗百貨",
        "category": "商業",
        "price": 12000,
        "rate": 0.08
      },
      {
        "id": "tokyo_3",
        "name": "丸の内オフィスビル",
        "category": "商業",
        "price": 40000,
        "rate": 0.05
      },
      {
        "id": "tokyo_4",
        "name": "銀座ブランド本店",
        "category": "商業",
        "price": 60000,
        "rate": 0.05
      },
      {
        "id": "tokyo_5",
        "name": "東京駅グランスタ",
        "category": "商業",
        "price": 80000,
        "rate": 0.04
      },
      {
        "id": "tokyo_rail",
        "name": "東京特急セントラル線",
        "category": "鉄道",
        "price": 50000,
        "rate": 0.08,
        "isRailway": true
      },
      {
        "id": "tokyo_6",
        "name": "東京国際フォーラム",
        "category": "商業",
        "price": 65000,
        "rate": 0.05
      }
    ]
  },
  {
    "id": "shinagawa",
    "name": "品川",
    "type": "property",
    "region": "kanto",
    "gx": 20,
    "gz": 8,
    "x": 72,
    "z": 28.8,
    "properties": [
      {
        "id": "shinagawa_1",
        "name": "駅ナカベーカリー",
        "category": "食品",
        "price": 2000,
        "rate": 0.3
      },
      {
        "id": "shinagawa_2",
        "name": "品川アクアパーク",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "shinagawa_3",
        "name": "高輪リゾートホテル",
        "category": "観光",
        "price": 25000,
        "rate": 0.06
      },
      {
        "id": "shinagawa_4",
        "name": "リニア中央ターミナル",
        "category": "商業",
        "price": 50000,
        "rate": 0.05
      }
    ]
  },
  {
    "id": "harajuku",
    "name": "原宿",
    "type": "property",
    "region": "kanto",
    "gx": 10,
    "gz": 8,
    "x": 36,
    "z": 28.8,
    "properties": [
      {
        "id": "harajuku_1",
        "name": "原宿クレープ屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "harajuku_2",
        "name": "竹下通り雑貨店",
        "category": "商業",
        "price": 3000,
        "rate": 0.25
      },
      {
        "id": "harajuku_3",
        "name": "表参道ファッションビル",
        "category": "商業",
        "price": 18000,
        "rate": 0.07
      },
      {
        "id": "harajuku_4",
        "name": "明治の森ミュージアム",
        "category": "観光",
        "price": 10000,
        "rate": 0.1
      }
    ]
  },
  {
    "id": "sendagaya",
    "name": "千駄ヶ谷",
    "type": "blue",
    "region": "kanto",
    "gx": 14,
    "gz": 4,
    "x": 50.4,
    "z": 14.4
  },
  {
    "id": "shinjuku",
    "name": "新宿",
    "type": "property",
    "region": "kanto",
    "gx": 10,
    "gz": 4,
    "x": 36,
    "z": 14.4,
    "properties": [
      {
        "id": "shinjuku_1",
        "name": "思い出横丁やきとり屋",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "shinjuku_2",
        "name": "新宿大型家電量販店",
        "category": "商業",
        "price": 15000,
        "rate": 0.08
      },
      {
        "id": "shinjuku_3",
        "name": "歌舞伎町エンタメビル",
        "category": "商業",
        "price": 30000,
        "rate": 0.06
      },
      {
        "id": "shinjuku_4",
        "name": "西新宿超高層ビル群",
        "category": "商業",
        "price": 65000,
        "rate": 0.04
      }
    ]
  },
  {
    "id": "okubo",
    "name": "大久保",
    "type": "red",
    "region": "kanto",
    "gx": 10,
    "gz": 0,
    "x": 36,
    "z": 0
  },
  {
    "id": "korakuen",
    "name": "後楽園",
    "type": "property",
    "region": "kanto",
    "gx": 14,
    "gz": 0,
    "x": 50.4,
    "z": 0,
    "properties": [
      {
        "id": "kora_1",
        "name": "東京ドームシティ遊園",
        "category": "観光",
        "price": 32000,
        "rate": 0.06
      },
      {
        "id": "kora_2",
        "name": "小石川後楽園茶屋",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "kora_3",
        "name": "文京区出版印刷センター",
        "category": "商業",
        "price": 28000,
        "rate": 0.06
      },
      {
        "id": "kora_4",
        "name": "丸ノ内線地下ターミナル",
        "category": "鉄道",
        "price": 36000,
        "rate": 0.05
      }
    ]
  },
  {
    "id": "akihabara",
    "name": "秋葉原",
    "type": "property",
    "region": "kanto",
    "gx": 20,
    "gz": 0,
    "x": 72,
    "z": 0,
    "properties": [
      {
        "id": "akiba_1",
        "name": "レトロゲームショップ",
        "category": "商業",
        "price": 2000,
        "rate": 0.35
      },
      {
        "id": "akiba_2",
        "name": "電子パーツ専門店街",
        "category": "工業",
        "price": 5000,
        "rate": 0.18
      },
      {
        "id": "akiba_3",
        "name": "アニメ・フィギュア館",
        "category": "商業",
        "price": 12000,
        "rate": 0.1
      },
      {
        "id": "akiba_4",
        "name": "電気街メガ量販店",
        "category": "商業",
        "price": 32000,
        "rate": 0.06
      }
    ]
  },
  {
    "id": "ueno",
    "name": "上野",
    "type": "property",
    "region": "kanto",
    "gx": 20,
    "gz": -4,
    "x": 72,
    "z": -14.4,
    "properties": [
      {
        "id": "ueno_1",
        "name": "アメ横おでん屋台",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      },
      {
        "id": "ueno_2",
        "name": "アメ横海産物問屋",
        "category": "水産",
        "price": 3000,
        "rate": 0.25
      },
      {
        "id": "ueno_3",
        "name": "パンダ記念グッズ店",
        "category": "商業",
        "price": 6000,
        "rate": 0.15
      },
      {
        "id": "ueno_4",
        "name": "上野国立美術館",
        "category": "観光",
        "price": 22000,
        "rate": 0.06
      }
    ]
  },
  {
    "id": "asakusa",
    "name": "浅草",
    "type": "property",
    "region": "kanto",
    "gx": 24,
    "gz": -4,
    "x": 86.4,
    "z": -14.4,
    "properties": [
      {
        "id": "asakusa_1",
        "name": "雷門揚げまんじゅう屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "asakusa_2",
        "name": "仲見世せんべい老舗",
        "category": "食品",
        "price": 3000,
        "rate": 0.3
      },
      {
        "id": "asakusa_3",
        "name": "隅田川水上バス",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "asakusa_4",
        "name": "東京スカイタワー展望",
        "category": "観光",
        "price": 45000,
        "rate": 0.05
      }
    ]
  },
  {
    "id": "saitama",
    "name": "さいたま",
    "type": "property",
    "region": "kanto",
    "gx": 14,
    "gz": -4,
    "x": 50.4,
    "z": -14.4,
    "properties": [
      {
        "id": "saitama_1",
        "name": "氷川参道だんご屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.55
      },
      {
        "id": "saitama_2",
        "name": "鉄道博物館シアター",
        "category": "観光",
        "price": 5000,
        "rate": 0.15
      },
      {
        "id": "saitama_3",
        "name": "大宮盆栽美術館",
        "category": "観光",
        "price": 8000,
        "rate": 0.1
      },
      {
        "id": "saitama_4",
        "name": "さいたま新都心アリーナ",
        "category": "商業",
        "price": 28000,
        "rate": 0.06
      }
    ]
  },
  {
    "id": "kumagaya",
    "name": "熊谷",
    "type": "property",
    "region": "kanto",
    "gx": 10,
    "gz": -8,
    "x": 36,
    "z": -28.8,
    "properties": [
      {
        "id": "kuma_k1",
        "name": "雪くまかき氷名店",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "kuma_k2",
        "name": "荒川桜堤公園",
        "category": "観光",
        "price": 5000,
        "rate": 0.18
      },
      {
        "id": "kuma_k3",
        "name": "秩父鉄道連絡貨物駅",
        "category": "鉄道",
        "price": 16000,
        "rate": 0.09
      },
      {
        "id": "kuma_k4",
        "name": "武蔵野精密金属工場",
        "category": "工業",
        "price": 22000,
        "rate": 0.07
      }
    ]
  },
  {
    "id": "fukaya",
    "name": "深谷",
    "type": "blue",
    "region": "kanto",
    "gx": 4,
    "gz": -8,
    "x": 14.4,
    "z": -28.8
  },
  {
    "id": "chichibu",
    "name": "秩父",
    "type": "property",
    "region": "kanto",
    "gx": 4,
    "gz": -4,
    "x": 14.4,
    "z": -14.4,
    "properties": [
      {
        "id": "chichibu_1",
        "name": "わらじカツ丼屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      },
      {
        "id": "chichibu_2",
        "name": "秩父銘仙織物工房",
        "category": "工業",
        "price": 3000,
        "rate": 0.2
      },
      {
        "id": "chichibu_3",
        "name": "長瀞ライン下り",
        "category": "観光",
        "price": 5000,
        "rate": 0.15
      },
      {
        "id": "chichibu_4",
        "name": "秩父温泉旅館",
        "category": "観光",
        "price": 10000,
        "rate": 0.1
      }
    ]
  },
  {
    "id": "hachioji",
    "name": "八王子",
    "type": "card",
    "region": "kanto",
    "gx": 4,
    "gz": 4,
    "x": 14.4,
    "z": 14.4
  },
  {
    "id": "fujiyoshida",
    "name": "富士吉田",
    "type": "property",
    "region": "chubu",
    "gx": -2,
    "gz": 8,
    "x": -7.2,
    "z": 28.8,
    "properties": [
      {
        "id": "fujiy_1",
        "name": "吉田うどん食堂",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "fujiy_2",
        "name": "富士急絶叫コースター",
        "category": "観光",
        "price": 12000,
        "rate": 0.1
      },
      {
        "id": "fujiy_3",
        "name": "富士五湖リゾート",
        "category": "観光",
        "price": 20000,
        "rate": 0.07
      },
      {
        "id": "fujiyoshida_4",
        "name": "富士急ハイランド",
        "category": "観光",
        "price": 38000,
        "rate": 0.05
      },
      {
        "id": "fujiyoshida_5",
        "name": "吉田のうどん店",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      }
    ]
  },
  {
    "id": "kofu",
    "name": "甲府",
    "type": "property",
    "region": "chubu",
    "gx": -2,
    "gz": 4,
    "x": -7.2,
    "z": 14.4,
    "properties": [
      {
        "id": "kofu_1",
        "name": "ほうとう名物店",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "kofu_2",
        "name": "勝沼ぶどう園",
        "category": "農林",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "kofu_3",
        "name": "甲州ワイン醸造所",
        "category": "食品",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "kofu_4",
        "name": "昇仙峡ジュエリー館",
        "category": "工業",
        "price": 15000,
        "rate": 0.08
      }
    ]
  },
  {
    "id": "kobuchizawa",
    "name": "小淵沢",
    "type": "blue",
    "region": "chubu",
    "gx": -2,
    "gz": 0,
    "x": -7.2,
    "z": 0
  },
  {
    "id": "karuizawa",
    "name": "軽井沢",
    "type": "property",
    "region": "chubu",
    "gx": -2,
    "gz": -8,
    "x": -7.2,
    "z": -28.8,
    "properties": [
      {
        "id": "karuizawa_1",
        "name": "高原ジャム工房",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "karuizawa_2",
        "name": "旧軽井沢パン屋",
        "category": "食品",
        "price": 3000,
        "rate": 0.25
      },
      {
        "id": "karuizawa_3",
        "name": "アウトレットモール",
        "category": "商業",
        "price": 18000,
        "rate": 0.08
      },
      {
        "id": "karuizawa_4",
        "name": "森のクラシックホテル",
        "category": "観光",
        "price": 25000,
        "rate": 0.06
      }
    ]
  },
  {
    "id": "ueda",
    "name": "上田",
    "type": "property",
    "region": "chubu",
    "gx": -6,
    "gz": -8,
    "x": -21.6,
    "z": -28.8,
    "properties": [
      {
        "id": "ueda_1",
        "name": "信州そば名店",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      },
      {
        "id": "ueda_2",
        "name": "別所温泉旅館",
        "category": "観光",
        "price": 6000,
        "rate": 0.14
      },
      {
        "id": "ueda_3",
        "name": "上田城跡歴史館",
        "category": "観光",
        "price": 9000,
        "rate": 0.1
      }
    ]
  },
  {
    "id": "haneda_airport",
    "name": "羽田空港",
    "type": "airport",
    "region": "kanto",
    "gx": 22,
    "gz": 8,
    "x": 79.2,
    "z": 28.8
  },
  {
    "id": "yokohama",
    "name": "横浜",
    "type": "property",
    "region": "kanto",
    "gx": 14,
    "gz": 10,
    "x": 50.4,
    "z": 36,
    "properties": [
      {
        "id": "yoko_1",
        "name": "中華街シュウマイ店",
        "category": "食品",
        "price": 2000,
        "rate": 0.4
      },
      {
        "id": "yoko_2",
        "name": "赤レンガ倉庫ショップ",
        "category": "商業",
        "price": 9000,
        "rate": 0.12
      },
      {
        "id": "yoko_3",
        "name": "みなとみらい観覧車",
        "category": "観光",
        "price": 20000,
        "rate": 0.07
      },
      {
        "id": "yoko_4",
        "name": "横浜ランドマークタワー",
        "category": "商業",
        "price": 48000,
        "rate": 0.05
      },
      {
        "id": "yoko_rail",
        "name": "みなと臨海鉄道",
        "category": "鉄道",
        "price": 12000,
        "rate": 0.12,
        "isRailway": true
      }
    ]
  },
  {
    "id": "yokosuka",
    "name": "横須賀",
    "type": "property",
    "region": "kanto",
    "gx": 20,
    "gz": 10,
    "x": 72,
    "z": 36,
    "properties": [
      {
        "id": "yokosuka_1",
        "name": "海軍カレー食堂",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "yokosuka_2",
        "name": "三笠記念公園艦",
        "category": "観光",
        "price": 6000,
        "rate": 0.15
      },
      {
        "id": "yokosuka_3",
        "name": "東京湾フェリー埠頭",
        "category": "商業",
        "price": 10000,
        "rate": 0.1
      },
      {
        "id": "yokosuka_4",
        "name": "よこすか海軍カレー",
        "category": "食品",
        "price": 2000,
        "rate": 0.35
      },
      {
        "id": "yokosuka_5",
        "name": "猿島無人島観光",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      }
    ]
  },
  {
    "id": "kamakura",
    "name": "鎌倉",
    "type": "property",
    "region": "kanto",
    "gx": 14,
    "gz": 14,
    "x": 50.4,
    "z": 50.4,
    "properties": [
      {
        "id": "kama_1",
        "name": "鳩サブレー本舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "kama_2",
        "name": "江ノ電海沿いカフェ",
        "category": "観光",
        "price": 4000,
        "rate": 0.2
      },
      {
        "id": "kama_3",
        "name": "鎌倉大仏観光園",
        "category": "観光",
        "price": 12000,
        "rate": 0.09
      },
      {
        "id": "kamakura_4",
        "name": "長谷寺あじさい路",
        "category": "観光",
        "price": 9000,
        "rate": 0.11
      },
      {
        "id": "kamakura_5",
        "name": "小町通り食べ歩き街",
        "category": "商業",
        "price": 14000,
        "rate": 0.09
      }
    ]
  },
  {
    "id": "machida",
    "name": "町田",
    "type": "red",
    "region": "kanto",
    "gx": 14,
    "gz": 8,
    "x": 50.4,
    "z": 28.8
  },
  {
    "id": "atsugi",
    "name": "厚木",
    "type": "card_shop",
    "region": "kanto",
    "gx": 10,
    "gz": 10,
    "x": 36,
    "z": 36
  },
  {
    "id": "gotemba",
    "name": "御殿場",
    "type": "property",
    "region": "chubu",
    "gx": 4,
    "gz": 8,
    "x": 14.4,
    "z": 28.8,
    "properties": [
      {
        "id": "gote_1",
        "name": "富士山眺望アウトレット",
        "category": "商業",
        "price": 38000,
        "rate": 0.05
      },
      {
        "id": "gote_2",
        "name": "御殿場高原ビール園",
        "category": "食品",
        "price": 9000,
        "rate": 0.13
      },
      {
        "id": "gote_3",
        "name": "御殿場ハム燻製工房",
        "category": "食品",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "gote_4",
        "name": "富士山登山連絡バス",
        "category": "観光",
        "price": 12000,
        "rate": 0.1
      }
    ]
  },
  {
    "id": "odawara",
    "name": "小田原",
    "type": "property",
    "region": "kanto",
    "gx": 4,
    "gz": 10,
    "x": 14.4,
    "z": 36,
    "properties": [
      {
        "id": "oda_1",
        "name": "小田原かまぼこ本店",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "oda_2",
        "name": "小田原漁港干物市場",
        "category": "水産",
        "price": 4000,
        "rate": 0.25
      },
      {
        "id": "oda_3",
        "name": "箱根湯本温泉宿",
        "category": "観光",
        "price": 14000,
        "rate": 0.09
      },
      {
        "id": "oda_4",
        "name": "芦ノ湖海賊船",
        "category": "観光",
        "price": 18000,
        "rate": 0.07
      }
    ]
  },
  {
    "id": "atami",
    "name": "熱海",
    "type": "property",
    "region": "chubu",
    "gx": 4,
    "gz": 14,
    "x": 14.4,
    "z": 50.4,
    "properties": [
      {
        "id": "atami_1",
        "name": "温泉まんじゅう店",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      },
      {
        "id": "atami_2",
        "name": "熱海海浜ホテル",
        "category": "観光",
        "price": 12000,
        "rate": 0.1
      },
      {
        "id": "atami_3",
        "name": "伊豆シャボテン公園",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "atami_4",
        "name": "熱海海上花火大会",
        "category": "観光",
        "price": 14000,
        "rate": 0.08
      },
      {
        "id": "atami_5",
        "name": "熱海干物商店街",
        "category": "水産",
        "price": 5000,
        "rate": 0.16
      }
    ]
  },
  {
    "id": "shimoda",
    "name": "下田",
    "type": "card_shop",
    "region": "chubu",
    "gx": 4,
    "gz": 16,
    "x": 14.4,
    "z": 57.6
  },
  {
    "id": "kawagoe",
    "name": "川越",
    "type": "property",
    "region": "kanto",
    "gx": 10,
    "gz": -4,
    "x": 36,
    "z": -14.4,
    "properties": [
      {
        "id": "kawagoe_1",
        "name": "さつまいも菓子店",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "kawagoe_2",
        "name": "小江戸蔵造り商店街",
        "category": "商業",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "kawagoe_3",
        "name": "時の鐘観光広場",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "kawagoe_4",
        "name": "時の鐘商店街",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "kawagoe_5",
        "name": "川越いも菓子本舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.32
      }
    ]
  },
  {
    "id": "makuhari",
    "name": "幕張",
    "type": "blue",
    "region": "kanto",
    "gx": 24,
    "gz": 4,
    "x": 86.4,
    "z": 14.4
  },
  {
    "id": "chiba",
    "name": "千葉",
    "type": "property",
    "region": "kanto",
    "gx": 28,
    "gz": 4,
    "x": 100.8,
    "z": 14.4,
    "properties": [
      {
        "id": "chiba_1",
        "name": "落花生おみやげ店",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "chiba_2",
        "name": "九十九里浜水産工場",
        "category": "水産",
        "price": 4000,
        "rate": 0.2
      },
      {
        "id": "chiba_3",
        "name": "幕張メッセ展示場",
        "category": "商業",
        "price": 22000,
        "rate": 0.07
      },
      {
        "id": "chiba_4",
        "name": "千葉港コンテナ埠頭",
        "category": "工業",
        "price": 30000,
        "rate": 0.05
      }
    ]
  },
  {
    "id": "narita",
    "name": "成田",
    "type": "property",
    "region": "kanto",
    "gx": 32,
    "gz": 4,
    "x": 115.2,
    "z": 14.4,
    "properties": [
      {
        "id": "nari_1",
        "name": "成田山うなぎ老舗",
        "category": "食品",
        "price": 4000,
        "rate": 0.24
      },
      {
        "id": "nari_2",
        "name": "成田山新勝寺門前街",
        "category": "観光",
        "price": 14000,
        "rate": 0.11
      },
      {
        "id": "nari_3",
        "name": "国際空港アクセス鉄道",
        "category": "鉄道",
        "price": 48000,
        "rate": 0.05
      },
      {
        "id": "nari_4",
        "name": "北総ピーナッツ問屋",
        "category": "農林",
        "price": 3000,
        "rate": 0.3
      }
    ]
  },
  {
    "id": "sawara",
    "name": "佐原",
    "type": "blue",
    "region": "kanto",
    "gx": 32,
    "gz": 0,
    "x": 115.2,
    "z": 0
  },
  {
    "id": "choshi",
    "name": "銚子",
    "type": "property",
    "region": "kanto",
    "gx": 36,
    "gz": 4,
    "x": 129.6,
    "z": 14.4,
    "properties": [
      {
        "id": "choshi_1",
        "name": "ぬれ煎餅本舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "choshi_2",
        "name": "銚子醤油醸造蔵",
        "category": "食品",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "choshi_3",
        "name": "犬吠埼マグロ漁船",
        "category": "水産",
        "price": 9000,
        "rate": 0.12
      },
      {
        "id": "choshi_4",
        "name": "銚子電鉄ぬれ煎餅",
        "category": "食品",
        "price": 2000,
        "rate": 0.35
      },
      {
        "id": "choshi_5",
        "name": "犬吠埼灯台観光",
        "category": "観光",
        "price": 6000,
        "rate": 0.14
      }
    ],
    "isPort": true
  },
  {
    "id": "mobara",
    "name": "茂原",
    "type": "red",
    "region": "kanto",
    "gx": 28,
    "gz": 8,
    "x": 100.8,
    "z": 28.8
  },
  {
    "id": "katsuura",
    "name": "勝浦",
    "type": "property",
    "region": "kanto",
    "gx": 28,
    "gz": 10,
    "x": 100.8,
    "z": 36,
    "properties": [
      {
        "id": "katsu_1",
        "name": "勝浦タンタンメン屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "katsu_2",
        "name": "朝市カツオ直売所",
        "category": "水産",
        "price": 4000,
        "rate": 0.2
      },
      {
        "id": "katsu_3",
        "name": "鴨川イルカ水族館",
        "category": "観光",
        "price": 12000,
        "rate": 0.1
      },
      {
        "id": "katsuura_4",
        "name": "勝浦タンタンメン屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      },
      {
        "id": "katsuura_5",
        "name": "勝浦朝市商店街",
        "category": "商業",
        "price": 4000,
        "rate": 0.18
      }
    ]
  },
  {
    "id": "kisarazu",
    "name": "木更津",
    "type": "red",
    "region": "kanto",
    "gx": 26,
    "gz": 10,
    "x": 93.6,
    "z": 36
  },
  {
    "id": "tateyama",
    "name": "館山",
    "type": "nice_card",
    "region": "kanto",
    "gx": 26,
    "gz": 14,
    "x": 93.6,
    "z": 50.4,
    "isPort": true
  },
  {
    "id": "kashiwa",
    "name": "柏",
    "type": "property",
    "region": "kanto",
    "gx": 24,
    "gz": 0,
    "x": 86.4,
    "z": 0,
    "properties": [
      {
        "id": "kashi_1",
        "name": "柏駅前大型百貨店",
        "category": "商業",
        "price": 24000,
        "rate": 0.07
      },
      {
        "id": "kashi_2",
        "name": "手賀沼観光遊歩道",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "kashi_3",
        "name": "常磐線直通快速拠点",
        "category": "鉄道",
        "price": 20000,
        "rate": 0.08
      },
      {
        "id": "kashi_4",
        "name": "ご当地カレー専門街",
        "category": "食品",
        "price": 2000,
        "rate": 0.45
      }
    ]
  },
  {
    "id": "tsukuba",
    "name": "つくば",
    "type": "card_shop",
    "region": "kanto",
    "gx": 28,
    "gz": -4,
    "x": 100.8,
    "z": -14.4
  },
  {
    "id": "kashima",
    "name": "鹿嶋",
    "type": "blue",
    "region": "kanto",
    "gx": 32,
    "gz": -4,
    "x": 115.2,
    "z": -14.4
  },
  {
    "id": "mito",
    "name": "水戸",
    "type": "property",
    "region": "kanto",
    "gx": 28,
    "gz": -8,
    "x": 100.8,
    "z": -28.8,
    "properties": [
      {
        "id": "mito_1",
        "name": "水戸納豆老舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.75
      },
      {
        "id": "mito_2",
        "name": "偕楽園梅まつり",
        "category": "観光",
        "price": 5000,
        "rate": 0.16
      },
      {
        "id": "mito_3",
        "name": "あんこう鍋料亭",
        "category": "水産",
        "price": 7000,
        "rate": 0.14
      },
      {
        "id": "mito_4",
        "name": "茨城県北半導体工場",
        "category": "工業",
        "price": 26000,
        "rate": 0.06
      }
    ]
  },
  {
    "id": "hitachi",
    "name": "日立",
    "type": "red",
    "region": "kanto",
    "gx": 28,
    "gz": -12,
    "x": 100.8,
    "z": -43.2
  },
  {
    "id": "koga",
    "name": "古河",
    "type": "blue",
    "region": "kanto",
    "gx": 14,
    "gz": -8,
    "x": 50.4,
    "z": -28.8
  },
  {
    "id": "utsunomiya",
    "name": "宇都宮",
    "type": "property",
    "region": "kanto",
    "gx": 20,
    "gz": -12,
    "x": 72,
    "z": -43.2,
    "properties": [
      {
        "id": "utsu_1",
        "name": "宇都宮ぎょうざ屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.8
      },
      {
        "id": "utsu_2",
        "name": "とちおとめ苺農園",
        "category": "農林",
        "price": 4000,
        "rate": 0.25
      },
      {
        "id": "utsu_3",
        "name": "大谷石資料館",
        "category": "観光",
        "price": 6000,
        "rate": 0.14
      },
      {
        "id": "utsu_4",
        "name": "北関東自動車工場",
        "category": "工業",
        "price": 32000,
        "rate": 0.05
      }
    ]
  },
  {
    "id": "mashiko",
    "name": "益子バンク",
    "type": "card_bank_station",
    "region": "kanto",
    "gx": 24,
    "gz": -12,
    "x": 86.4,
    "z": -43.2
  },
  {
    "id": "nikko",
    "name": "日光",
    "type": "property",
    "region": "kanto",
    "gx": 14,
    "gz": -12,
    "x": 50.4,
    "z": -43.2,
    "properties": [
      {
        "id": "nikko_1",
        "name": "日光ゆば料理店",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "nikko_2",
        "name": "いろは坂観光バス",
        "category": "観光",
        "price": 5000,
        "rate": 0.16
      },
      {
        "id": "nikko_3",
        "name": "鬼怒川温泉ホテル",
        "category": "観光",
        "price": 15000,
        "rate": 0.08
      },
      {
        "id": "nikko_4",
        "name": "華厳の滝エレベーター",
        "category": "観光",
        "price": 12000,
        "rate": 0.09
      },
      {
        "id": "nikko_5",
        "name": "日光ゆば料理店",
        "category": "食品",
        "price": 4000,
        "rate": 0.2
      }
    ]
  },
  {
    "id": "nasu",
    "name": "那須",
    "type": "blue",
    "region": "kanto",
    "gx": 20,
    "gz": -14,
    "x": 72,
    "z": -50.4
  },
  {
    "id": "takasaki",
    "name": "高崎",
    "type": "property",
    "region": "kanto",
    "gx": 4,
    "gz": -12,
    "x": 14.4,
    "z": -43.2,
    "properties": [
      {
        "id": "taka_1",
        "name": "高崎だるま工房",
        "category": "工業",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "taka_2",
        "name": "焼まんじゅう屋",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "taka_3",
        "name": "こんにゃくパーク",
        "category": "食品",
        "price": 5000,
        "rate": 0.18
      },
      {
        "id": "taka_4",
        "name": "北関東精密機器工場",
        "category": "工業",
        "price": 20000,
        "rate": 0.07
      }
    ]
  },
  {
    "id": "kusatsu",
    "name": "草津",
    "type": "property",
    "region": "kanto",
    "gx": -2,
    "gz": -12,
    "x": -7.2,
    "z": -43.2,
    "properties": [
      {
        "id": "kusa_1",
        "name": "湯畑温泉まんじゅう",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      },
      {
        "id": "kusa_2",
        "name": "草津白根スキー場",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "kusa_3",
        "name": "湯もみ伝統旅館",
        "category": "観光",
        "price": 14000,
        "rate": 0.09
      },
      {
        "id": "kusatsu_4",
        "name": "湯畑湯もみ体験",
        "category": "観光",
        "price": 10000,
        "rate": 0.1
      },
      {
        "id": "kusatsu_5",
        "name": "温泉まんじゅう本舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      }
    ]
  },
  {
    "id": "maebashi",
    "name": "前橋",
    "type": "property",
    "region": "kanto",
    "gx": 10,
    "gz": -12,
    "x": 36,
    "z": -43.2,
    "properties": [
      {
        "id": "maebashi_1",
        "name": "ソース豚めし食堂",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "maebashi_2",
        "name": "赤城山ミルク牧場",
        "category": "農林",
        "price": 5000,
        "rate": 0.22
      },
      {
        "id": "maebashi_3",
        "name": "群馬県庁展望タワー",
        "category": "商業",
        "price": 12000,
        "rate": 0.1
      },
      {
        "id": "maebashi_4",
        "name": "赤城山大沼観光",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "maebashi_5",
        "name": "群馬県庁展望ホール",
        "category": "観光",
        "price": 12000,
        "rate": 0.09
      }
    ]
  },
  {
    "id": "minakami",
    "name": "水上ヘリポート",
    "type": "heliport",
    "region": "kanto",
    "gx": 10,
    "gz": -14,
    "x": 36,
    "z": -50.4
  },
  {
    "id": "shirakawa",
    "name": "白河",
    "type": "red",
    "region": "tohoku",
    "gx": 20,
    "gz": -18,
    "x": 72,
    "z": -64.8
  },
  {
    "id": "sukagawa",
    "name": "須賀川",
    "type": "blue",
    "region": "tohoku",
    "gx": 16,
    "gz": -18,
    "x": 57.6,
    "z": -64.8
  },
  {
    "id": "koriyama",
    "name": "郡山",
    "type": "property",
    "region": "tohoku",
    "gx": 20,
    "gz": -20,
    "x": 72,
    "z": -72,
    "properties": [
      {
        "id": "kori_1",
        "name": "ままどおる製菓",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      },
      {
        "id": "kori_2",
        "name": "磐梯熱海温泉",
        "category": "観光",
        "price": 6000,
        "rate": 0.14
      },
      {
        "id": "kori_3",
        "name": "郡山精密電子工場",
        "category": "工業",
        "price": 18000,
        "rate": 0.08
      },
      {
        "id": "koriyama_4",
        "name": "ままどおる本舗",
        "category": "食品",
        "price": 3000,
        "rate": 0.25
      },
      {
        "id": "koriyama_5",
        "name": "郡山ビックパレット",
        "category": "商業",
        "price": 18000,
        "rate": 0.07
      }
    ]
  },
  {
    "id": "inawashiro",
    "name": "猪苗代",
    "type": "blue",
    "region": "tohoku",
    "gx": 16,
    "gz": -20,
    "x": 57.6,
    "z": -72
  },
  {
    "id": "aizu",
    "name": "会津若松",
    "type": "property",
    "region": "tohoku",
    "gx": 12,
    "gz": -20,
    "x": 43.2,
    "z": -72,
    "properties": [
      {
        "id": "aizu_1",
        "name": "喜多方ラーメン屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.75
      },
      {
        "id": "aizu_2",
        "name": "会津塗漆器工房",
        "category": "工業",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "aizu_3",
        "name": "鶴ヶ城観光会館",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "aizu_4",
        "name": "鶴ヶ城観光",
        "category": "観光",
        "price": 14000,
        "rate": 0.08
      },
      {
        "id": "aizu_5",
        "name": "喜多方会津塗り工房",
        "category": "商業",
        "price": 6000,
        "rate": 0.14
      }
    ]
  },
  {
    "id": "fukushima_city",
    "name": "福島",
    "type": "property",
    "region": "tohoku",
    "gx": 20,
    "gz": -24,
    "x": 72,
    "z": -86.4,
    "properties": [
      {
        "id": "fksm_1",
        "name": "円盤ぎょうざ店",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "fksm_2",
        "name": "あかつき桃農園",
        "category": "農林",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "fksm_3",
        "name": "飯坂温泉旅館",
        "category": "観光",
        "price": 9000,
        "rate": 0.12
      },
      {
        "id": "fukushima_4",
        "name": "福島桃源郷農園",
        "category": "農林",
        "price": 5000,
        "rate": 0.18
      },
      {
        "id": "fukushima_5",
        "name": "飯坂温泉街",
        "category": "観光",
        "price": 10000,
        "rate": 0.1
      }
    ]
  },
  {
    "id": "iwaki",
    "name": "いわき",
    "type": "property",
    "region": "tohoku",
    "gx": 28,
    "gz": -14,
    "x": 100.8,
    "z": -50.4,
    "properties": [
      {
        "id": "iwaki_1",
        "name": "メヒカリ唐揚げ店",
        "category": "水産",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "iwaki_2",
        "name": "スパリゾート南国園",
        "category": "観光",
        "price": 12000,
        "rate": 0.1
      },
      {
        "id": "iwaki_3",
        "name": "小名浜港市場",
        "category": "水産",
        "price": 6000,
        "rate": 0.15
      },
      {
        "id": "iwaki_4",
        "name": "スパリゾートハワイアンズ",
        "category": "観光",
        "price": 26000,
        "rate": 0.06
      },
      {
        "id": "iwaki_5",
        "name": "いわき炭鉱遺産館",
        "category": "観光",
        "price": 6000,
        "rate": 0.13
      }
    ]
  },
  {
    "id": "namie",
    "name": "浪江",
    "type": "card",
    "region": "tohoku",
    "gx": 28,
    "gz": -18,
    "x": 100.8,
    "z": -64.8
  },
  {
    "id": "soma",
    "name": "相馬",
    "type": "blue",
    "region": "tohoku",
    "gx": 28,
    "gz": -20,
    "x": 100.8,
    "z": -72
  },
  {
    "id": "sendai",
    "name": "仙台",
    "type": "property",
    "region": "tohoku",
    "gx": 24,
    "gz": -24,
    "x": 86.4,
    "z": -86.4,
    "properties": [
      {
        "id": "sendai_1",
        "name": "牛タン炭火焼店",
        "category": "食品",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "sendai_2",
        "name": "ずんだ餅老舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "sendai_3",
        "name": "笹かまぼこ工場",
        "category": "水産",
        "price": 5000,
        "rate": 0.18
      },
      {
        "id": "sendai_4",
        "name": "杜の都プロ野球場",
        "category": "観光",
        "price": 24000,
        "rate": 0.07
      },
      {
        "id": "sendai_5",
        "name": "東北ビジネスセンター",
        "category": "商業",
        "price": 38000,
        "rate": 0.05
      },
      {
        "id": "sendai_rail",
        "name": "みちのく東北観光鉄道",
        "category": "鉄道",
        "price": 10000,
        "rate": 0.13,
        "isRailway": true
      },
      {
        "id": "sendai_7",
        "name": "青葉城本丸会館",
        "category": "観光",
        "price": 15000,
        "rate": 0.08
      }
    ]
  },
  {
    "id": "matsushima",
    "name": "松島",
    "type": "property",
    "region": "tohoku",
    "gx": 28,
    "gz": -26,
    "x": 100.8,
    "z": -93.6,
    "properties": [
      {
        "id": "matu_s1",
        "name": "松島焼き牡蠣小屋",
        "category": "水産",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "matu_s2",
        "name": "瑞巌寺観光案内所",
        "category": "観光",
        "price": 9000,
        "rate": 0.13
      },
      {
        "id": "matu_s3",
        "name": "松島湾島巡り観光船",
        "category": "観光",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "matu_s4",
        "name": "ずんだ餅本舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      }
    ]
  },
  {
    "id": "ishinomaki",
    "name": "石巻",
    "type": "property",
    "region": "tohoku",
    "gx": 32,
    "gz": -26,
    "x": 115.2,
    "z": -93.6,
    "properties": [
      {
        "id": "ishi_m1",
        "name": "石巻焼きそば店",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "ishi_m2",
        "name": "金華サバ缶詰工場",
        "category": "水産",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "ishi_m3",
        "name": "マンガ記念ミュージアム",
        "category": "観光",
        "price": 7000,
        "rate": 0.14
      }
    ]
  },
  {
    "id": "yonezawa",
    "name": "米沢",
    "type": "property",
    "region": "tohoku",
    "gx": 12,
    "gz": -24,
    "x": 43.2,
    "z": -86.4,
    "properties": [
      {
        "id": "yone_1",
        "name": "米沢牛すき焼き名店",
        "category": "食品",
        "price": 6000,
        "rate": 0.18
      },
      {
        "id": "yone_2",
        "name": "上杉神社歴史資料館",
        "category": "観光",
        "price": 7000,
        "rate": 0.15
      },
      {
        "id": "yone_3",
        "name": "米沢織物伝統工房",
        "category": "工業",
        "price": 5000,
        "rate": 0.19
      },
      {
        "id": "yone_4",
        "name": "山形新幹線米沢駅ビル",
        "category": "鉄道",
        "price": 18000,
        "rate": 0.09
      }
    ]
  },
  {
    "id": "yamagata",
    "name": "山形",
    "type": "property",
    "region": "tohoku",
    "gx": 16,
    "gz": -26,
    "x": 57.6,
    "z": -93.6,
    "properties": [
      {
        "id": "yama_1",
        "name": "さくらんぼ農園",
        "category": "農林",
        "price": 2000,
        "rate": 0.4
      },
      {
        "id": "yama_2",
        "name": "米沢牛すき焼き店",
        "category": "食品",
        "price": 5000,
        "rate": 0.2
      },
      {
        "id": "yama_3",
        "name": "蔵王樹氷ロープウェイ",
        "category": "観光",
        "price": 11000,
        "rate": 0.1
      },
      {
        "id": "yamagata_4",
        "name": "蔵王樹氷ロープウェイ",
        "category": "観光",
        "price": 14000,
        "rate": 0.09
      },
      {
        "id": "yamagata_5",
        "name": "山形芋煮会館",
        "category": "食品",
        "price": 2000,
        "rate": 0.35
      }
    ]
  },
  {
    "id": "tendo",
    "name": "天童",
    "type": "property",
    "region": "tohoku",
    "gx": 20,
    "gz": -26,
    "x": 72,
    "z": -93.6,
    "properties": [
      {
        "id": "tendo_1",
        "name": "将棋駒伝統工芸館",
        "category": "工業",
        "price": 5000,
        "rate": 0.2
      },
      {
        "id": "tendo_2",
        "name": "さくらんぼ大観光農園",
        "category": "農林",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "tendo_3",
        "name": "天童温泉老舗ホテル",
        "category": "観光",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "tendo_4",
        "name": "ラ・フランス果実直売",
        "category": "農林",
        "price": 3000,
        "rate": 0.3
      }
    ]
  },
  {
    "id": "shinjo",
    "name": "新庄",
    "type": "card",
    "region": "tohoku",
    "gx": 16,
    "gz": -30,
    "x": 57.6,
    "z": -108
  },
  {
    "id": "tsuruoka",
    "name": "鶴岡",
    "type": "property",
    "region": "tohoku",
    "gx": 12,
    "gz": -26,
    "x": 43.2,
    "z": -93.6,
    "properties": [
      {
        "id": "tsuru_1",
        "name": "だだちゃ豆農園",
        "category": "農林",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "tsuru_2",
        "name": "クラゲ大水族館",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "tsuru_3",
        "name": "出羽三山観光宿",
        "category": "観光",
        "price": 7000,
        "rate": 0.14
      },
      {
        "id": "tsuruoka_4",
        "name": "加茂水族館クラゲ館",
        "category": "観光",
        "price": 12000,
        "rate": 0.09
      },
      {
        "id": "tsuruoka_5",
        "name": "だだちゃ豆農園",
        "category": "農林",
        "price": 3000,
        "rate": 0.24
      }
    ]
  },
  {
    "id": "sakata",
    "name": "酒田",
    "type": "blue",
    "region": "tohoku",
    "gx": 12,
    "gz": -30,
    "x": 43.2,
    "z": -108
  },
  {
    "id": "furukawa",
    "name": "古川",
    "type": "red",
    "region": "tohoku",
    "gx": 24,
    "gz": -26,
    "x": 86.4,
    "z": -93.6
  },
  {
    "id": "ichinoseki",
    "name": "一関",
    "type": "property",
    "region": "tohoku",
    "gx": 24,
    "gz": -30,
    "x": 86.4,
    "z": -108,
    "properties": [
      {
        "id": "ichi_t1",
        "name": "厳美渓かっこうだんご",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "ichi_t2",
        "name": "もち御膳料理処",
        "category": "食品",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "ichi_t3",
        "name": "猊鼻渓舟下り観光",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "ichi_t4",
        "name": "大船渡線観光鉄道",
        "category": "鉄道",
        "price": 12000,
        "rate": 0.1
      }
    ]
  },
  {
    "id": "rikuzentakata",
    "name": "陸前高田",
    "type": "blue",
    "region": "tohoku",
    "gx": 28,
    "gz": -30,
    "x": 100.8,
    "z": -108
  },
  {
    "id": "kesennuma",
    "name": "気仙沼",
    "type": "property",
    "region": "tohoku",
    "gx": 32,
    "gz": -30,
    "x": 115.2,
    "z": -108,
    "properties": [
      {
        "id": "kese_1",
        "name": "フカヒレ専門店",
        "category": "食品",
        "price": 2000,
        "rate": 0.4
      },
      {
        "id": "kese_2",
        "name": "気仙沼カツオ船団",
        "category": "水産",
        "price": 7000,
        "rate": 0.15
      },
      {
        "id": "kese_3",
        "name": "三陸復興港マーケット",
        "category": "商業",
        "price": 5000,
        "rate": 0.18
      }
    ]
  },
  {
    "id": "kamaishi",
    "name": "釜石",
    "type": "property",
    "region": "tohoku",
    "gx": 32,
    "gz": -32,
    "x": 115.2,
    "z": -115.2,
    "properties": [
      {
        "id": "kama_t1",
        "name": "釜石ラーメン商店街",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "kama_t2",
        "name": "橋野鉄鉱山世界遺産",
        "category": "観光",
        "price": 10000,
        "rate": 0.12
      },
      {
        "id": "kama_t3",
        "name": "三陸鉄道リアス線",
        "category": "鉄道",
        "price": 15000,
        "rate": 0.09
      },
      {
        "id": "kama_t4",
        "name": "釜石製鉄技術館",
        "category": "工業",
        "price": 22000,
        "rate": 0.07
      }
    ]
  },
  {
    "id": "hanamaki",
    "name": "花巻",
    "type": "card_shop",
    "region": "tohoku",
    "gx": 24,
    "gz": -32,
    "x": 86.4,
    "z": -115.2
  },
  {
    "id": "yokote",
    "name": "横手",
    "type": "property",
    "region": "tohoku",
    "gx": 16,
    "gz": -32,
    "x": 57.6,
    "z": -115.2,
    "properties": [
      {
        "id": "yoko_t1",
        "name": "横手やきそば屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "yoko_t2",
        "name": "かまくら雪まつり園",
        "category": "観光",
        "price": 5000,
        "rate": 0.16
      },
      {
        "id": "yoko_t3",
        "name": "秋田りんご果樹園",
        "category": "農林",
        "price": 4000,
        "rate": 0.2
      }
    ]
  },
  {
    "id": "kakunodate",
    "name": "角館ダビング",
    "type": "dubbing_station",
    "region": "tohoku",
    "gx": 20,
    "gz": -32,
    "x": 72,
    "z": -115.2
  },
  {
    "id": "morioka",
    "name": "盛岡",
    "type": "property",
    "region": "tohoku",
    "gx": 24,
    "gz": -36,
    "x": 86.4,
    "z": -129.6,
    "properties": [
      {
        "id": "mori_1",
        "name": "わんこそば本家",
        "category": "食品",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "mori_2",
        "name": "盛岡冷麺館",
        "category": "食品",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "mori_3",
        "name": "南部鉄器工房",
        "category": "工業",
        "price": 5000,
        "rate": 0.18
      },
      {
        "id": "mori_4",
        "name": "小岩井牧場リゾート",
        "category": "農林",
        "price": 14000,
        "rate": 0.09
      }
    ]
  },
  {
    "id": "miyako",
    "name": "宮古",
    "type": "nice_card",
    "region": "tohoku",
    "gx": 32,
    "gz": -36,
    "x": 115.2,
    "z": -129.6
  },
  {
    "id": "akita",
    "name": "秋田",
    "type": "property",
    "region": "tohoku",
    "gx": 12,
    "gz": -32,
    "x": 43.2,
    "z": -115.2,
    "properties": [
      {
        "id": "akita_1",
        "name": "きりたんぽ鍋店",
        "category": "食品",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "akita_2",
        "name": "稲庭うどん老舗",
        "category": "食品",
        "price": 3000,
        "rate": 0.35
      },
      {
        "id": "akita_3",
        "name": "あきたこまち米蔵",
        "category": "農林",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "akita_4",
        "name": "男鹿なまはげ館",
        "category": "観光",
        "price": 6000,
        "rate": 0.15
      }
    ]
  },
  {
    "id": "noshiro",
    "name": "能代",
    "type": "red",
    "region": "tohoku",
    "gx": 12,
    "gz": -36,
    "x": 43.2,
    "z": -129.6
  },
  {
    "id": "ajigasawa",
    "name": "鰺ヶ沢",
    "type": "blue",
    "region": "tohoku",
    "gx": 12,
    "gz": -38,
    "x": 43.2,
    "z": -136.8
  },
  {
    "id": "odate",
    "name": "大館",
    "type": "blue",
    "region": "tohoku",
    "gx": 16,
    "gz": -36,
    "x": 57.6,
    "z": -129.6
  },
  {
    "id": "hirosaki",
    "name": "弘前",
    "type": "property",
    "region": "tohoku",
    "gx": 20,
    "gz": -38,
    "x": 72,
    "z": -136.8,
    "properties": [
      {
        "id": "hiro_1",
        "name": "津軽りんご農園",
        "category": "農林",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "hiro_2",
        "name": "アップルパイ工房",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "hiro_3",
        "name": "弘前さくら城園",
        "category": "観光",
        "price": 10000,
        "rate": 0.12
      },
      {
        "id": "hiro_4",
        "name": "津軽塗工芸館",
        "category": "工業",
        "price": 5000,
        "rate": 0.16
      }
    ]
  },
  {
    "id": "goshogawara",
    "name": "五所川原",
    "type": "card_shop",
    "region": "tohoku",
    "gx": 16,
    "gz": -38,
    "x": 57.6,
    "z": -136.8
  },
  {
    "id": "towada",
    "name": "十和田",
    "type": "blue",
    "region": "tohoku",
    "gx": 24,
    "gz": -38,
    "x": 86.4,
    "z": -136.8
  },
  {
    "id": "hachinohe",
    "name": "八戸",
    "type": "property",
    "region": "tohoku",
    "gx": 32,
    "gz": -38,
    "x": 115.2,
    "z": -136.8,
    "properties": [
      {
        "id": "hachi_1",
        "name": "せんべい汁屋台",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "hachi_2",
        "name": "八戸イカ釣り船団",
        "category": "水産",
        "price": 5000,
        "rate": 0.18
      },
      {
        "id": "hachi_3",
        "name": "八食センター",
        "category": "商業",
        "price": 9000,
        "rate": 0.12
      },
      {
        "id": "hachinohe_4",
        "name": "八食センター市場",
        "category": "水産",
        "price": 9000,
        "rate": 0.12
      },
      {
        "id": "hachinohe_5",
        "name": "館鼻岸壁朝市",
        "category": "商業",
        "price": 4000,
        "rate": 0.2
      }
    ]
  },
  {
    "id": "mutsu",
    "name": "むつ",
    "type": "red",
    "region": "tohoku",
    "gx": 32,
    "gz": -42,
    "x": 115.2,
    "z": -151.2
  },
  {
    "id": "aomori",
    "name": "青森",
    "type": "property",
    "region": "tohoku",
    "gx": 24,
    "gz": -42,
    "x": 86.4,
    "z": -151.2,
    "properties": [
      {
        "id": "aomori_1",
        "name": "ほたて焼き屋台",
        "category": "水産",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "aomori_2",
        "name": "ねぶた祭ミュージアム",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "aomori_3",
        "name": "大間マグロ直売所",
        "category": "水産",
        "price": 12000,
        "rate": 0.1
      },
      {
        "id": "aomori_4",
        "name": "青函連絡船記念港",
        "category": "観光",
        "price": 7000,
        "rate": 0.12
      }
    ]
  },
  {
    "id": "oma",
    "name": "大間",
    "type": "nice_card",
    "region": "tohoku",
    "gx": 28,
    "gz": -42,
    "x": 100.8,
    "z": -151.2,
    "isPort": true
  },
  {
    "id": "seikan",
    "name": "竜飛・青函",
    "type": "card",
    "region": "tohoku",
    "gx": 24,
    "gz": -44,
    "x": 86.4,
    "z": -158.4
  },
  {
    "id": "kikonai",
    "name": "木古内",
    "type": "blue",
    "region": "hokkaido",
    "gx": 24,
    "gz": -48,
    "x": 86.4,
    "z": -172.8
  },
  {
    "id": "hakodate",
    "name": "函館",
    "type": "property",
    "region": "hokkaido",
    "gx": 28,
    "gz": -48,
    "x": 100.8,
    "z": -172.8,
    "isPort": true,
    "properties": [
      {
        "id": "hako_1",
        "name": "函館塩ラーメン屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "hako_2",
        "name": "朝市イカ丼食堂",
        "category": "水産",
        "price": 3000,
        "rate": 0.3
      },
      {
        "id": "hako_3",
        "name": "五稜郭タワー",
        "category": "観光",
        "price": 10000,
        "rate": 0.11
      },
      {
        "id": "hako_4",
        "name": "函館山夜景ロープウェイ",
        "category": "観光",
        "price": 15000,
        "rate": 0.08
      },
      {
        "id": "hakodate_5",
        "name": "ハセガワやきとり弁当",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      }
    ]
  },
  {
    "id": "mori_hokkaido",
    "name": "森",
    "type": "blue",
    "region": "hokkaido",
    "gx": 24,
    "gz": -50,
    "x": 86.4,
    "z": -180
  },
  {
    "id": "oshiamanbe",
    "name": "長万部",
    "type": "red",
    "region": "hokkaido",
    "gx": 20,
    "gz": -50,
    "x": 72,
    "z": -180
  },
  {
    "id": "niseko",
    "name": "ニセコ",
    "type": "property",
    "region": "hokkaido",
    "gx": 20,
    "gz": -54,
    "x": 72,
    "z": -194.4,
    "properties": [
      {
        "id": "nise_1",
        "name": "パウダースノー温泉宿",
        "category": "観光",
        "price": 22000,
        "rate": 0.08
      },
      {
        "id": "nise_2",
        "name": "羊蹄山湧水そば処",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "nise_3",
        "name": "ニセコスキーゴンドラ",
        "category": "観光",
        "price": 32000,
        "rate": 0.06
      },
      {
        "id": "nise_4",
        "name": "高原ミルク牧場",
        "category": "農林",
        "price": 5000,
        "rate": 0.2
      }
    ]
  },
  {
    "id": "muroran",
    "name": "室蘭",
    "type": "property",
    "region": "hokkaido",
    "gx": 28,
    "gz": -50,
    "x": 100.8,
    "z": -180,
    "properties": [
      {
        "id": "muro_1",
        "name": "室蘭やきとり店",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "muro_2",
        "name": "地球岬観光展望",
        "category": "観光",
        "price": 5000,
        "rate": 0.16
      },
      {
        "id": "muro_3",
        "name": "室蘭製鉄コンビナート",
        "category": "工業",
        "price": 22000,
        "rate": 0.07
      },
      {
        "id": "muroran_4",
        "name": "地球岬展望台",
        "category": "観光",
        "price": 5000,
        "rate": 0.14
      },
      {
        "id": "muroran_5",
        "name": "室蘭製鉄所",
        "category": "工業",
        "price": 45000,
        "rate": 0.05
      }
    ]
  },
  {
    "id": "noboribetsu",
    "name": "登別",
    "type": "property",
    "region": "hokkaido",
    "gx": 32,
    "gz": -50,
    "x": 115.2,
    "z": -180,
    "properties": [
      {
        "id": "nobo_1",
        "name": "地獄谷温泉老舗旅館",
        "category": "観光",
        "price": 14000,
        "rate": 0.11
      },
      {
        "id": "nobo_2",
        "name": "のぼりべつクマ牧場",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "nobo_3",
        "name": "鬼の湯温泉まんじゅう",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "nobo_4",
        "name": "登別酪農チーズ工房",
        "category": "農林",
        "price": 4000,
        "rate": 0.22
      }
    ]
  },
  {
    "id": "tomakomai",
    "name": "苫小牧",
    "type": "property",
    "region": "hokkaido",
    "gx": 36,
    "gz": -50,
    "x": 129.6,
    "z": -180,
    "properties": [
      {
        "id": "toma_1",
        "name": "ホッキ貝カレー食堂",
        "category": "水産",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "toma_2",
        "name": "苫小牧製紙大工場",
        "category": "工業",
        "price": 26000,
        "rate": 0.06
      },
      {
        "id": "toma_3",
        "name": "太平洋フェリー埠頭",
        "category": "商業",
        "price": 14000,
        "rate": 0.1
      },
      {
        "id": "toma_4",
        "name": "日高貨物連絡鉄道",
        "category": "鉄道",
        "price": 18000,
        "rate": 0.08
      }
    ]
  },
  {
    "id": "otaru",
    "name": "小樽",
    "type": "property",
    "region": "hokkaido",
    "gx": 24,
    "gz": -54,
    "x": 86.4,
    "z": -194.4,
    "properties": [
      {
        "id": "otaru_1",
        "name": "小樽運河オルゴール館",
        "category": "観光",
        "price": 5000,
        "rate": 0.16
      },
      {
        "id": "otaru_2",
        "name": "北一ガラス工房",
        "category": "工業",
        "price": 4000,
        "rate": 0.2
      },
      {
        "id": "otaru_3",
        "name": "おたる寿司通り",
        "category": "水産",
        "price": 6000,
        "rate": 0.15
      },
      {
        "id": "otaru_4",
        "name": "小樽オルゴール堂",
        "category": "商業",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "otaru_5",
        "name": "ルタオ洋菓子本店",
        "category": "食品",
        "price": 10000,
        "rate": 0.1
      }
    ]
  },
  {
    "id": "sapporo",
    "name": "札幌",
    "type": "property",
    "region": "hokkaido",
    "gx": 28,
    "gz": -54,
    "x": 100.8,
    "z": -194.4,
    "properties": [
      {
        "id": "sapporo_1",
        "name": "味噌ラーメン横丁",
        "category": "食品",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "sapporo_2",
        "name": "ジンギスカン専門店",
        "category": "食品",
        "price": 4000,
        "rate": 0.25
      },
      {
        "id": "sapporo_3",
        "name": "時計台チョコレート工場",
        "category": "食品",
        "price": 14000,
        "rate": 0.1
      },
      {
        "id": "sapporo_4",
        "name": "さっぽろ雪まつり会館",
        "category": "観光",
        "price": 22000,
        "rate": 0.07
      },
      {
        "id": "sapporo_5",
        "name": "大通テレビタワー",
        "category": "商業",
        "price": 36000,
        "rate": 0.05
      },
      {
        "id": "sapp_rail",
        "name": "北海道新幹線延伸線",
        "category": "鉄道",
        "price": 25000,
        "rate": 0.1,
        "isRailway": true
      },
      {
        "id": "sapporo_7",
        "name": "さっぽろ羊ヶ丘展望台",
        "category": "観光",
        "price": 14000,
        "rate": 0.08
      }
    ]
  },
  {
    "id": "chitose_airport",
    "name": "新千歳空港",
    "type": "airport",
    "region": "hokkaido",
    "gx": 36,
    "gz": -48,
    "x": 129.6,
    "z": -172.8
  },
  {
    "id": "yubari",
    "name": "夕張",
    "type": "property",
    "region": "hokkaido",
    "gx": 36,
    "gz": -56,
    "x": 129.6,
    "z": -201.6,
    "properties": [
      {
        "id": "yubari_1",
        "name": "夕張メロン直売所",
        "category": "農林",
        "price": 3000,
        "rate": 0.35
      },
      {
        "id": "yubari_2",
        "name": "炭鉱歴史ミュージアム",
        "category": "観光",
        "price": 4000,
        "rate": 0.18
      },
      {
        "id": "yubari_3",
        "name": "夕張シネマプラザ",
        "category": "商業",
        "price": 6000,
        "rate": 0.12
      }
    ]
  },
  {
    "id": "iwamizawa",
    "name": "岩見沢",
    "type": "blue",
    "region": "hokkaido",
    "gx": 28,
    "gz": -56,
    "x": 100.8,
    "z": -201.6
  },
  {
    "id": "takikawa",
    "name": "滝川",
    "type": "red",
    "region": "hokkaido",
    "gx": 28,
    "gz": -60,
    "x": 100.8,
    "z": -216
  },
  {
    "id": "rumoi",
    "name": "留萌",
    "type": "blue",
    "region": "hokkaido",
    "gx": 24,
    "gz": -60,
    "x": 86.4,
    "z": -216
  },
  {
    "id": "haboro",
    "name": "羽幌",
    "type": "card",
    "region": "hokkaido",
    "gx": 24,
    "gz": -62,
    "x": 86.4,
    "z": -223.2
  },
  {
    "id": "asahikawa",
    "name": "旭川",
    "type": "property",
    "region": "hokkaido",
    "gx": 36,
    "gz": -60,
    "x": 129.6,
    "z": -216,
    "properties": [
      {
        "id": "asahi_1",
        "name": "醤油ラーメン本店",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "asahi_2",
        "name": "旭山ペンギン動物園",
        "category": "観光",
        "price": 12000,
        "rate": 0.1
      },
      {
        "id": "asahi_3",
        "name": "大雪山木材製材所",
        "category": "農林",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "asahikawa_4",
        "name": "旭山動物園観光",
        "category": "観光",
        "price": 16000,
        "rate": 0.08
      },
      {
        "id": "asahikawa_5",
        "name": "男山酒造蔵",
        "category": "食品",
        "price": 7000,
        "rate": 0.12
      }
    ]
  },
  {
    "id": "biei",
    "name": "美瑛",
    "type": "property",
    "region": "hokkaido",
    "gx": 40,
    "gz": -60,
    "x": 144,
    "z": -216,
    "properties": [
      {
        "id": "biei_1",
        "name": "パッチワークの丘農園",
        "category": "農林",
        "price": 6000,
        "rate": 0.18
      },
      {
        "id": "biei_2",
        "name": "青い池観光展望園",
        "category": "観光",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "biei_3",
        "name": "美瑛産じゃがいも蔵",
        "category": "農林",
        "price": 3000,
        "rate": 0.3
      },
      {
        "id": "biei_4",
        "name": "丘の小麦ベーカリー",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      }
    ]
  },
  {
    "id": "nayoro",
    "name": "名寄",
    "type": "card_shop",
    "region": "hokkaido",
    "gx": 36,
    "gz": -62,
    "x": 129.6,
    "z": -223.2
  },
  {
    "id": "horonobe",
    "name": "幌延",
    "type": "red",
    "region": "hokkaido",
    "gx": 28,
    "gz": -66,
    "x": 100.8,
    "z": -237.6
  },
  {
    "id": "wakkanai",
    "name": "稚内",
    "type": "property",
    "region": "hokkaido",
    "gx": 28,
    "gz": -68,
    "x": 100.8,
    "z": -244.8,
    "properties": [
      {
        "id": "wakka_1",
        "name": "宗谷岬ウニ丼屋",
        "category": "水産",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "wakka_2",
        "name": "オホーツクタラバガニ船",
        "category": "水産",
        "price": 7000,
        "rate": 0.15
      },
      {
        "id": "wakka_3",
        "name": "最北端風力発電所",
        "category": "工業",
        "price": 15000,
        "rate": 0.09
      },
      {
        "id": "wakkanai_4",
        "name": "宗谷岬観光記念碑",
        "category": "観光",
        "price": 7000,
        "rate": 0.13
      },
      {
        "id": "wakkanai_5",
        "name": "宗谷黒牛牧場",
        "category": "農林",
        "price": 10000,
        "rate": 0.1
      }
    ],
    "isPort": true
  },
  {
    "id": "furano",
    "name": "富良野",
    "type": "property",
    "region": "hokkaido",
    "gx": 40,
    "gz": -56,
    "x": 144,
    "z": -201.6,
    "properties": [
      {
        "id": "furano_1",
        "name": "ラベンダーファーム",
        "category": "農林",
        "price": 3000,
        "rate": 0.28
      },
      {
        "id": "furano_2",
        "name": "富良野チーズ工房",
        "category": "食品",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "furano_3",
        "name": "北のスキージャンプ台",
        "category": "観光",
        "price": 10000,
        "rate": 0.11
      },
      {
        "id": "furano_4",
        "name": "富良野メロン農園",
        "category": "農林",
        "price": 6000,
        "rate": 0.15
      },
      {
        "id": "furano_5",
        "name": "富良野チーズ工房",
        "category": "食品",
        "price": 5000,
        "rate": 0.16
      }
    ]
  },
  {
    "id": "shintoku",
    "name": "新得",
    "type": "blue",
    "region": "hokkaido",
    "gx": 40,
    "gz": -54,
    "x": 144,
    "z": -194.4
  },
  {
    "id": "obihiro",
    "name": "帯広",
    "type": "property",
    "region": "hokkaido",
    "gx": 44,
    "gz": -54,
    "x": 158.4,
    "z": -194.4,
    "properties": [
      {
        "id": "obi_1",
        "name": "十勝豚丼名店",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "obi_2",
        "name": "十勝スイーツ工場",
        "category": "食品",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "obi_3",
        "name": "広大じゃがいも畑",
        "category": "農林",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "obi_4",
        "name": "ばんえい十勝競馬場",
        "category": "観光",
        "price": 12000,
        "rate": 0.1
      }
    ]
  },
  {
    "id": "hidaka",
    "name": "日高",
    "type": "blue",
    "region": "hokkaido",
    "gx": 40,
    "gz": -50,
    "x": 144,
    "z": -180
  },
  {
    "id": "erimo",
    "name": "襟裳",
    "type": "red",
    "region": "hokkaido",
    "gx": 44,
    "gz": -50,
    "x": 158.4,
    "z": -180
  },
  {
    "id": "ikeda",
    "name": "池田",
    "type": "card",
    "region": "hokkaido",
    "gx": 48,
    "gz": -54,
    "x": 172.8,
    "z": -194.4
  },
  {
    "id": "kushiro",
    "name": "釧路",
    "type": "property",
    "region": "hokkaido",
    "gx": 52,
    "gz": -54,
    "x": 187.2,
    "z": -194.4,
    "properties": [
      {
        "id": "kushiro_1",
        "name": "炉ばた焼き海鮮屋",
        "category": "食品",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "kushiro_2",
        "name": "釧路湿原タンチョウ園",
        "category": "観光",
        "price": 9000,
        "rate": 0.12
      },
      {
        "id": "kushiro_3",
        "name": "サンマ水揚げ漁港",
        "category": "水産",
        "price": 7000,
        "rate": 0.15
      },
      {
        "id": "kushiro_4",
        "name": "阿寒湖まりも館",
        "category": "観光",
        "price": 6000,
        "rate": 0.15
      }
    ]
  },
  {
    "id": "akkeshi",
    "name": "厚岸",
    "type": "red",
    "region": "hokkaido",
    "gx": 56,
    "gz": -54,
    "x": 201.6,
    "z": -194.4
  },
  {
    "id": "nemuro",
    "name": "根室",
    "type": "property",
    "region": "hokkaido",
    "gx": 58,
    "gz": -54,
    "x": 208.8,
    "z": -194.4,
    "properties": [
      {
        "id": "nemu_1",
        "name": "花咲ガニ直売市場",
        "category": "水産",
        "price": 4000,
        "rate": 0.24
      },
      {
        "id": "nemu_2",
        "name": "秋刀魚水揚げ漁港",
        "category": "水産",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "nemu_3",
        "name": "納沙布岬展望タワー",
        "category": "観光",
        "price": 7000,
        "rate": 0.14
      },
      {
        "id": "nemu_4",
        "name": "花咲線ローカル鉄道",
        "category": "鉄道",
        "price": 9000,
        "rate": 0.12
      }
    ]
  },
  {
    "id": "akanko",
    "name": "阿寒",
    "type": "card_shop",
    "region": "hokkaido",
    "gx": 48,
    "gz": -56,
    "x": 172.8,
    "z": -201.6
  },
  {
    "id": "rubeshibe",
    "name": "留辺蘂",
    "type": "red",
    "region": "hokkaido",
    "gx": 48,
    "gz": -62,
    "x": 172.8,
    "z": -223.2
  },
  {
    "id": "kitami",
    "name": "北見",
    "type": "property",
    "region": "hokkaido",
    "gx": 48,
    "gz": -60,
    "x": 172.8,
    "z": -216,
    "properties": [
      {
        "id": "kitami_1",
        "name": "北見焼肉ホルモン店",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "kitami_2",
        "name": "ハッカ記念館",
        "category": "工業",
        "price": 4000,
        "rate": 0.2
      },
      {
        "id": "kitami_3",
        "name": "広大玉ねぎ農園",
        "category": "農林",
        "price": 7000,
        "rate": 0.14
      },
      {
        "id": "kitami_4",
        "name": "北見ハッカ記念館",
        "category": "観光",
        "price": 4000,
        "rate": 0.18
      },
      {
        "id": "kitami_5",
        "name": "北見玉ねぎ農協",
        "category": "農林",
        "price": 8000,
        "rate": 0.12
      }
    ]
  },
  {
    "id": "monbetsu",
    "name": "紋別",
    "type": "property",
    "region": "hokkaido",
    "gx": 40,
    "gz": -62,
    "x": 144,
    "z": -223.2,
    "properties": [
      {
        "id": "mon_1",
        "name": "流氷砕氷船ガリンコ号",
        "category": "観光",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "mon_2",
        "name": "オホーツク帆立加工工場",
        "category": "水産",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "mon_3",
        "name": "紋別ズワイガニ加工場",
        "category": "水産",
        "price": 5000,
        "rate": 0.2
      },
      {
        "id": "mon_4",
        "name": "とっかりアザラシ館",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      }
    ]
  },
  {
    "id": "abashiri",
    "name": "網走",
    "type": "property",
    "region": "hokkaido",
    "gx": 52,
    "gz": -60,
    "x": 187.2,
    "z": -216,
    "properties": [
      {
        "id": "aba_1",
        "name": "流氷観光砕氷船",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "aba_2",
        "name": "網走監獄歴史館",
        "category": "観光",
        "price": 6000,
        "rate": 0.15
      },
      {
        "id": "aba_3",
        "name": "オホーツク帆立漁業",
        "category": "水産",
        "price": 7000,
        "rate": 0.14
      },
      {
        "id": "abashiri_4",
        "name": "流氷観光砕氷船",
        "category": "観光",
        "price": 14000,
        "rate": 0.08
      },
      {
        "id": "abashiri_5",
        "name": "オホーツク網走監獄館",
        "category": "観光",
        "price": 9000,
        "rate": 0.11
      }
    ]
  },
  {
    "id": "shari",
    "name": "斜里",
    "type": "blue",
    "region": "hokkaido",
    "gx": 52,
    "gz": -62,
    "x": 187.2,
    "z": -223.2
  },
  {
    "id": "shiretoko",
    "name": "知床S駅",
    "type": "super_card",
    "region": "hokkaido",
    "gx": 58,
    "gz": -60,
    "x": 208.8,
    "z": -216
  },
  {
    "id": "nakashibetsu",
    "name": "中標津",
    "type": "blue",
    "region": "hokkaido",
    "gx": 58,
    "gz": -56,
    "x": 208.8,
    "z": -201.6
  },
  {
    "id": "niigata",
    "name": "新潟",
    "type": "property",
    "region": "chubu",
    "gx": 8,
    "gz": -20,
    "x": 28.8,
    "z": -72,
    "isPort": true,
    "properties": [
      {
        "id": "niigata_1",
        "name": "へぎそば老舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "niigata_2",
        "name": "越後銘酒酒蔵",
        "category": "食品",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "niigata_3",
        "name": "コシヒカリ大米蔵",
        "category": "農林",
        "price": 12000,
        "rate": 0.1
      },
      {
        "id": "niigata_4",
        "name": "新潟せんべい王国",
        "category": "商業",
        "price": 8000,
        "rate": 0.12
      }
    ]
  },
  {
    "id": "murakami",
    "name": "村上",
    "type": "blue",
    "region": "chubu",
    "gx": 8,
    "gz": -26,
    "x": 28.8,
    "z": -93.6
  },
  {
    "id": "sado",
    "name": "佐渡",
    "type": "property",
    "region": "chubu",
    "gx": -2,
    "gz": -20,
    "x": -7.2,
    "z": -72,
    "isPort": true,
    "properties": [
      {
        "id": "sado_1",
        "name": "たらい舟観光船",
        "category": "観光",
        "price": 2000,
        "rate": 0.4
      },
      {
        "id": "sado_2",
        "name": "佐渡トキ保護公園",
        "category": "観光",
        "price": 6000,
        "rate": 0.15
      },
      {
        "id": "sado_3",
        "name": "佐渡金山歴史館",
        "category": "工業",
        "price": 15000,
        "rate": 0.1
      }
    ]
  },
  {
    "id": "tsubame",
    "name": "燕三条",
    "type": "property",
    "region": "chubu",
    "gx": 8,
    "gz": -18,
    "x": 28.8,
    "z": -64.8,
    "properties": [
      {
        "id": "tsubame_1",
        "name": "背脂ラーメン店",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "tsubame_2",
        "name": "洋食器ステンレス工房",
        "category": "工業",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "tsubame_3",
        "name": "刃物鍛冶ミュージアム",
        "category": "工業",
        "price": 6000,
        "rate": 0.15
      }
    ]
  },
  {
    "id": "nagaoka",
    "name": "長岡",
    "type": "blue",
    "region": "chubu",
    "gx": 6,
    "gz": -18,
    "x": 21.6,
    "z": -64.8
  },
  {
    "id": "uonuma",
    "name": "魚沼",
    "type": "card",
    "region": "chubu",
    "gx": 12,
    "gz": -18,
    "x": 43.2,
    "z": -64.8
  },
  {
    "id": "yuzawa",
    "name": "湯沢",
    "type": "property",
    "region": "chubu",
    "gx": 6,
    "gz": -14,
    "x": 21.6,
    "z": -50.4,
    "properties": [
      {
        "id": "yuzawa_1",
        "name": "爆弾おにぎり屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "yuzawa_2",
        "name": "越後酒風呂温泉宿",
        "category": "観光",
        "price": 9000,
        "rate": 0.13
      },
      {
        "id": "yuzawa_3",
        "name": "苗場スキーリゾート",
        "category": "観光",
        "price": 18000,
        "rate": 0.09
      }
    ]
  },
  {
    "id": "kashiwazaki",
    "name": "柏崎",
    "type": "red",
    "region": "chubu",
    "gx": 2,
    "gz": -18,
    "x": 7.2,
    "z": -64.8
  },
  {
    "id": "joetsu",
    "name": "上越",
    "type": "property",
    "region": "chubu",
    "gx": 2,
    "gz": -14,
    "x": 7.2,
    "z": -50.4,
    "properties": [
      {
        "id": "joetsu_1",
        "name": "謙信笹だんご店",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "joetsu_2",
        "name": "高田城桜公園",
        "category": "観光",
        "price": 7000,
        "rate": 0.15
      },
      {
        "id": "joetsu_3",
        "name": "上越海の幸市場",
        "category": "水産",
        "price": 5000,
        "rate": 0.18
      }
    ]
  },
  {
    "id": "iiyama",
    "name": "飯山",
    "type": "blue",
    "region": "chubu",
    "gx": -2,
    "gz": -14,
    "x": -7.2,
    "z": -50.4
  },
  {
    "id": "nagano",
    "name": "長野",
    "type": "property",
    "region": "chubu",
    "gx": -6,
    "gz": -14,
    "x": -21.6,
    "z": -50.4,
    "properties": [
      {
        "id": "nagano_1",
        "name": "善光寺門前おやき店",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "nagano_2",
        "name": "信州りんご果樹園",
        "category": "農林",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "nagano_3",
        "name": "戸隠そば名店",
        "category": "食品",
        "price": 3000,
        "rate": 0.3
      },
      {
        "id": "nagano_4",
        "name": "地獄谷温泉スノーモンキー",
        "category": "観光",
        "price": 10000,
        "rate": 0.11
      }
    ]
  },
  {
    "id": "matsumoto",
    "name": "松本",
    "type": "property",
    "region": "chubu",
    "gx": -6,
    "gz": -4,
    "x": -21.6,
    "z": -14.4,
    "properties": [
      {
        "id": "matsu_1",
        "name": "松本山賊焼き店",
        "category": "食品",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "matsu_2",
        "name": "安曇野わさび農場",
        "category": "農林",
        "price": 5000,
        "rate": 0.18
      },
      {
        "id": "matsu_3",
        "name": "国宝松本城",
        "category": "観光",
        "price": 15000,
        "rate": 0.08
      },
      {
        "id": "matsumoto_4",
        "name": "松本城天守観光",
        "category": "観光",
        "price": 16000,
        "rate": 0.08
      },
      {
        "id": "matsumoto_5",
        "name": "信州山賊焼き店",
        "category": "食品",
        "price": 2000,
        "rate": 0.35
      }
    ]
  },
  {
    "id": "suwa",
    "name": "諏訪",
    "type": "blue",
    "region": "chubu",
    "gx": -6,
    "gz": 0,
    "x": -21.6,
    "z": 0
  },
  {
    "id": "kiso",
    "name": "木曽福島",
    "type": "property",
    "region": "chubu",
    "gx": -10,
    "gz": 0,
    "x": -36,
    "z": 0,
    "properties": [
      {
        "id": "kiso_1",
        "name": "五平餅茶屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "kiso_2",
        "name": "木曽ヒノキ林業",
        "category": "農林",
        "price": 6000,
        "rate": 0.15
      },
      {
        "id": "kiso_3",
        "name": "奈良井宿旅籠",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      }
    ]
  },
  {
    "id": "ina",
    "name": "伊那",
    "type": "blue",
    "region": "chubu",
    "gx": -6,
    "gz": 4,
    "x": -21.6,
    "z": 14.4
  },
  {
    "id": "iida",
    "name": "飯田",
    "type": "red",
    "region": "chubu",
    "gx": -6,
    "gz": 8,
    "x": -21.6,
    "z": 28.8
  },
  {
    "id": "tajimi",
    "name": "多治見",
    "type": "property",
    "region": "chubu",
    "gx": -10,
    "gz": 4,
    "x": -36,
    "z": 14.4,
    "properties": [
      {
        "id": "taji_1",
        "name": "美濃焼陶磁器窯元",
        "category": "工業",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "taji_2",
        "name": "多治見うなぎ老舗",
        "category": "食品",
        "price": 3000,
        "rate": 0.3
      },
      {
        "id": "taji_3",
        "name": "モザイクタイル美術館",
        "category": "観光",
        "price": 6000,
        "rate": 0.17
      },
      {
        "id": "taji_4",
        "name": "中央線東濃特急駅",
        "category": "鉄道",
        "price": 16000,
        "rate": 0.09
      }
    ]
  },
  {
    "id": "itoigawa",
    "name": "糸魚川",
    "type": "property",
    "region": "chubu",
    "gx": -2,
    "gz": -18,
    "x": -7.2,
    "z": -64.8,
    "isPort": true,
    "properties": [
      {
        "id": "itoi_1",
        "name": "翡翠海岸ヒスイ博物館",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "itoi_2",
        "name": "ブラック焼きそば食堂",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "itoi_3",
        "name": "フォッサマグナ地質館",
        "category": "観光",
        "price": 7000,
        "rate": 0.15
      },
      {
        "id": "itoi_4",
        "name": "北陸新幹線えちご線",
        "category": "鉄道",
        "price": 22000,
        "rate": 0.07
      }
    ]
  },
  {
    "id": "kurobe",
    "name": "黒部",
    "type": "card",
    "region": "chubu",
    "gx": -6,
    "gz": -18,
    "x": -21.6,
    "z": -64.8
  },
  {
    "id": "tateyama_mt",
    "name": "立山",
    "type": "nice_card",
    "region": "chubu",
    "gx": -10,
    "gz": -14,
    "x": -36,
    "z": -50.4
  },
  {
    "id": "toyama",
    "name": "富山",
    "type": "property",
    "region": "chubu",
    "gx": -10,
    "gz": -18,
    "x": -36,
    "z": -64.8,
    "properties": [
      {
        "id": "toyama_1",
        "name": "ます寿司老舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.4
      },
      {
        "id": "toyama_2",
        "name": "ホタルイカ水産工場",
        "category": "水産",
        "price": 5000,
        "rate": 0.18
      },
      {
        "id": "toyama_3",
        "name": "黒部ダム観光船",
        "category": "観光",
        "price": 18000,
        "rate": 0.08
      },
      {
        "id": "toyama_4",
        "name": "富山ブラックラーメン",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      },
      {
        "id": "toyama_5",
        "name": "富岩運河環水公園",
        "category": "観光",
        "price": 10000,
        "rate": 0.1
      }
    ]
  },
  {
    "id": "nanao",
    "name": "七尾",
    "type": "property",
    "region": "chubu",
    "gx": -14,
    "gz": -18,
    "x": -50.4,
    "z": -64.8,
    "properties": [
      {
        "id": "nana_1",
        "name": "和倉温泉高級老舗宿",
        "category": "観光",
        "price": 26000,
        "rate": 0.07
      },
      {
        "id": "nana_2",
        "name": "能登食祭市場海鮮館",
        "category": "水産",
        "price": 6000,
        "rate": 0.17
      },
      {
        "id": "nana_3",
        "name": "のと鉄道観光列車",
        "category": "鉄道",
        "price": 11000,
        "rate": 0.11
      },
      {
        "id": "nana_4",
        "name": "青柏祭でか山会館",
        "category": "観光",
        "price": 5000,
        "rate": 0.18
      }
    ]
  },
  {
    "id": "wajima",
    "name": "輪島S駅",
    "type": "super_card",
    "region": "chubu",
    "gx": -14,
    "gz": -22,
    "x": -50.4,
    "z": -79.2,
    "isPort": true
  },
  {
    "id": "kanazawa",
    "name": "金沢",
    "type": "property",
    "region": "chubu",
    "gx": -14,
    "gz": -10,
    "x": -50.4,
    "z": -36,
    "properties": [
      {
        "id": "kana_1",
        "name": "金箔ソフトクリーム店",
        "category": "食品",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "kana_2",
        "name": "近江町海鮮市場",
        "category": "水産",
        "price": 7000,
        "rate": 0.15
      },
      {
        "id": "kana_3",
        "name": "兼六園伝統茶屋",
        "category": "観光",
        "price": 12000,
        "rate": 0.1
      },
      {
        "id": "kana_4",
        "name": "加賀友禅工芸館",
        "category": "工業",
        "price": 16000,
        "rate": 0.08
      }
    ]
  },
  {
    "id": "komatsu",
    "name": "小松",
    "type": "property",
    "region": "chubu",
    "gx": -18,
    "gz": -10,
    "x": -64.8,
    "z": -36,
    "properties": [
      {
        "id": "komatsu_1",
        "name": "小松うどん老舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "komatsu_2",
        "name": "建設機械メガ工場",
        "category": "工業",
        "price": 28000,
        "rate": 0.06
      },
      {
        "id": "komatsu_3",
        "name": "九谷焼陶芸館",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      }
    ]
  },
  {
    "id": "shirakawa_go",
    "name": "白川郷",
    "type": "property",
    "region": "chubu",
    "gx": -10,
    "gz": -10,
    "x": -36,
    "z": -36,
    "properties": [
      {
        "id": "shira_g1",
        "name": "世界遺産合掌造り集落",
        "category": "観光",
        "price": 18000,
        "rate": 0.09
      },
      {
        "id": "shira_g2",
        "name": "飛騨どぶろく祭茶屋",
        "category": "食品",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "shira_g3",
        "name": "白川郷杉工芸工房",
        "category": "農林",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "shira_g4",
        "name": "展望台シャトル観光社",
        "category": "観光",
        "price": 7000,
        "rate": 0.15
      }
    ]
  },
  {
    "id": "takayama",
    "name": "高山",
    "type": "property",
    "region": "chubu",
    "gx": -10,
    "gz": -6,
    "x": -36,
    "z": -21.6,
    "properties": [
      {
        "id": "takay_1",
        "name": "飛騨牛にぎり店",
        "category": "食品",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "takay_2",
        "name": "古い町並み酒蔵",
        "category": "食品",
        "price": 5000,
        "rate": 0.18
      },
      {
        "id": "takay_3",
        "name": "合掌造り民芸館",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "takayama_4",
        "name": "飛騨高山古い町並み",
        "category": "観光",
        "price": 12000,
        "rate": 0.09
      },
      {
        "id": "takayama_5",
        "name": "飛騨牛にぎり寿し",
        "category": "食品",
        "price": 3000,
        "rate": 0.25
      }
    ]
  },
  {
    "id": "gero",
    "name": "下呂",
    "type": "property",
    "region": "chubu",
    "gx": -10,
    "gz": -4,
    "x": -36,
    "z": -14.4,
    "properties": [
      {
        "id": "gero_1",
        "name": "下呂温泉日本三名泉宿",
        "category": "観光",
        "price": 18000,
        "rate": 0.09
      },
      {
        "id": "gero_2",
        "name": "飛騨けいちゃん焼き店",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "gero_3",
        "name": "温泉プリン専門店",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "gero_4",
        "name": "合掌村足湯リゾート",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      }
    ]
  },
  {
    "id": "gujo",
    "name": "郡上",
    "type": "property",
    "region": "chubu",
    "gx": -14,
    "gz": -4,
    "x": -50.4,
    "z": -14.4,
    "properties": [
      {
        "id": "gujo_1",
        "name": "郡上おどり会館",
        "category": "観光",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "gujo_2",
        "name": "食品サンプル工房",
        "category": "工業",
        "price": 4000,
        "rate": 0.28
      },
      {
        "id": "gujo_3",
        "name": "清流あゆ塩焼き屋",
        "category": "水産",
        "price": 2000,
        "rate": 0.55
      }
    ]
  },
  {
    "id": "fukui",
    "name": "福井",
    "type": "property",
    "region": "chubu",
    "gx": -18,
    "gz": -8,
    "x": -64.8,
    "z": -28.8,
    "properties": [
      {
        "id": "fukui_1",
        "name": "越前おろしそば店",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "fukui_2",
        "name": "越前ガニ直売港",
        "category": "水産",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "fukui_3",
        "name": "恐竜博物館",
        "category": "観光",
        "price": 12000,
        "rate": 0.1
      },
      {
        "id": "fukui_4",
        "name": "鯖江めがね工場",
        "category": "工業",
        "price": 9000,
        "rate": 0.12
      }
    ]
  },
  {
    "id": "echizen",
    "name": "武生",
    "type": "blue",
    "region": "chubu",
    "gx": -18,
    "gz": -4,
    "x": -64.8,
    "z": -14.4
  },
  {
    "id": "tsuruga",
    "name": "敦賀",
    "type": "property",
    "region": "chubu",
    "gx": -18,
    "gz": 0,
    "x": -64.8,
    "z": 0,
    "properties": [
      {
        "id": "tsuruga_1",
        "name": "ソースカツ丼屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "tsuruga_2",
        "name": "おぼろ昆布加工所",
        "category": "水産",
        "price": 3000,
        "rate": 0.3
      },
      {
        "id": "tsuruga_3",
        "name": "日本海さかな街",
        "category": "商業",
        "price": 8000,
        "rate": 0.14
      }
    ]
  },
  {
    "id": "gifu",
    "name": "岐阜",
    "type": "property",
    "region": "chubu",
    "gx": -14,
    "gz": 4,
    "x": -50.4,
    "z": 14.4,
    "properties": [
      {
        "id": "gifu_1",
        "name": "鮎菓子本舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      },
      {
        "id": "gifu_2",
        "name": "長良川鵜飼遊覧船",
        "category": "観光",
        "price": 6000,
        "rate": 0.15
      },
      {
        "id": "gifu_3",
        "name": "美濃和紙工房",
        "category": "工業",
        "price": 4000,
        "rate": 0.2
      },
      {
        "id": "gifu_4",
        "name": "長良川鵜飼観覧船",
        "category": "観光",
        "price": 11000,
        "rate": 0.1
      },
      {
        "id": "gifu_5",
        "name": "岐阜城ロープウェイ",
        "category": "観光",
        "price": 9000,
        "rate": 0.11
      }
    ]
  },
  {
    "id": "nagoya",
    "name": "名古屋",
    "type": "property",
    "region": "chubu",
    "gx": -14,
    "gz": 8,
    "x": -50.4,
    "z": 28.8,
    "properties": [
      {
        "id": "nagoya_1",
        "name": "みそかつ老舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "nagoya_2",
        "name": "ひつまぶし名店",
        "category": "食品",
        "price": 4000,
        "rate": 0.28
      },
      {
        "id": "nagoya_3",
        "name": "名古屋テレビ塔商業館",
        "category": "商業",
        "price": 18000,
        "rate": 0.08
      },
      {
        "id": "nagoya_4",
        "name": "名駅ツインタワー",
        "category": "商業",
        "price": 45000,
        "rate": 0.05
      },
      {
        "id": "nagoya_5",
        "name": "中部自動車巨大工場",
        "category": "工業",
        "price": 70000,
        "rate": 0.04
      },
      {
        "id": "nago_rail",
        "name": "東海リニア開通記念線",
        "category": "鉄道",
        "price": 35000,
        "rate": 0.09,
        "isRailway": true
      },
      {
        "id": "nagoya_7",
        "name": "ジブリパーク大倉庫",
        "category": "観光",
        "price": 42000,
        "rate": 0.05
      }
    ]
  },
  {
    "id": "chubu_airport",
    "name": "中部国際空港",
    "type": "airport",
    "region": "chubu",
    "gx": -14,
    "gz": 12,
    "x": -50.4,
    "z": 43.2
  },
  {
    "id": "okazaki",
    "name": "岡崎",
    "type": "property",
    "region": "chubu",
    "gx": -10,
    "gz": 8,
    "x": -36,
    "z": 28.8,
    "properties": [
      {
        "id": "oka_z1",
        "name": "八丁味噌蔵元",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "oka_z2",
        "name": "岡崎城歴史公園",
        "category": "観光",
        "price": 6000,
        "rate": 0.15
      },
      {
        "id": "oka_z3",
        "name": "自動車部品工場",
        "category": "工業",
        "price": 22000,
        "rate": 0.07
      },
      {
        "id": "okazaki_4",
        "name": "八丁味噌蔵元",
        "category": "食品",
        "price": 7000,
        "rate": 0.14
      },
      {
        "id": "okazaki_5",
        "name": "岡崎城家康館",
        "category": "観光",
        "price": 12000,
        "rate": 0.09
      }
    ]
  },
  {
    "id": "toyohashi",
    "name": "豊橋",
    "type": "property",
    "region": "chubu",
    "gx": -10,
    "gz": 12,
    "x": -36,
    "z": 43.2,
    "properties": [
      {
        "id": "toyo_h1",
        "name": "豊橋カレーうどん店",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "toyo_h2",
        "name": "ちくわ老舗工場",
        "category": "食品",
        "price": 5000,
        "rate": 0.18
      },
      {
        "id": "toyo_h3",
        "name": "豊橋路面電車線",
        "category": "鉄道",
        "price": 16000,
        "rate": 0.09
      },
      {
        "id": "toyo_h4",
        "name": "三河港自動車輸出基地",
        "category": "工業",
        "price": 44000,
        "rate": 0.05
      }
    ]
  },
  {
    "id": "hamamatsu",
    "name": "浜松",
    "type": "property",
    "region": "chubu",
    "gx": -6,
    "gz": 12,
    "x": -21.6,
    "z": 43.2,
    "properties": [
      {
        "id": "hama_1",
        "name": "浜松ぎょうざ屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "hama_2",
        "name": "浜名湖うなぎ養殖場",
        "category": "水産",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "hama_3",
        "name": "楽器製造スタジオ",
        "category": "工業",
        "price": 22000,
        "rate": 0.07
      },
      {
        "id": "hama_4",
        "name": "軽自動車テスト工場",
        "category": "工業",
        "price": 35000,
        "rate": 0.05
      }
    ]
  },
  {
    "id": "kakegawa",
    "name": "掛川",
    "type": "card",
    "region": "chubu",
    "gx": -2,
    "gz": 12,
    "x": -7.2,
    "z": 43.2
  },
  {
    "id": "shizuoka",
    "name": "静岡",
    "type": "property",
    "region": "chubu",
    "gx": 0,
    "gz": 12,
    "x": 0,
    "z": 43.2,
    "properties": [
      {
        "id": "shizu_1",
        "name": "静岡おでん横丁",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "shizu_2",
        "name": "牧之原緑茶農園",
        "category": "農林",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "shizu_3",
        "name": "清水港まぐろ市場",
        "category": "水産",
        "price": 7000,
        "rate": 0.14
      },
      {
        "id": "shizu_4",
        "name": "プラモデルホビー工場",
        "category": "工業",
        "price": 15000,
        "rate": 0.09
      }
    ]
  },
  {
    "id": "kameyama",
    "name": "亀山",
    "type": "blue",
    "region": "kansai",
    "gx": -18,
    "gz": 14,
    "x": -64.8,
    "z": 50.4
  },
  {
    "id": "matsusaka",
    "name": "松阪",
    "type": "property",
    "region": "kansai",
    "gx": -18,
    "gz": 16,
    "x": -64.8,
    "z": 57.6,
    "properties": [
      {
        "id": "matsus_1",
        "name": "松阪牛すき焼き店",
        "category": "食品",
        "price": 4000,
        "rate": 0.3
      },
      {
        "id": "matsus_2",
        "name": "松阪もめん工房",
        "category": "工業",
        "price": 3000,
        "rate": 0.25
      },
      {
        "id": "matsus_3",
        "name": "伊勢茶直売園",
        "category": "農林",
        "price": 5000,
        "rate": 0.18
      }
    ]
  },
  {
    "id": "ise",
    "name": "伊勢",
    "type": "property",
    "region": "kansai",
    "gx": -18,
    "gz": 20,
    "x": -64.8,
    "z": 72,
    "properties": [
      {
        "id": "ise_1",
        "name": "赤福餅茶屋",
        "category": "食品",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "ise_2",
        "name": "伊勢えび海産物店",
        "category": "水産",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "ise_3",
        "name": "鳥羽パール館",
        "category": "観光",
        "price": 12000,
        "rate": 0.1
      },
      {
        "id": "ise_4",
        "name": "おかげ横丁赤福本店",
        "category": "食品",
        "price": 8000,
        "rate": 0.15
      },
      {
        "id": "ise_5",
        "name": "伊勢志摩スカイライン",
        "category": "観光",
        "price": 12000,
        "rate": 0.09
      }
    ]
  },
  {
    "id": "owase",
    "name": "尾鷲",
    "type": "card_shop",
    "region": "kansai",
    "gx": -18,
    "gz": 22,
    "x": -64.8,
    "z": 79.2
  },
  {
    "id": "shingu",
    "name": "新宮",
    "type": "property",
    "region": "kansai",
    "gx": -22,
    "gz": 22,
    "x": -79.2,
    "z": 79.2,
    "properties": [
      {
        "id": "shingu_1",
        "name": "めはり寿司屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "shingu_2",
        "name": "熊野古道杉林",
        "category": "農林",
        "price": 4000,
        "rate": 0.18
      },
      {
        "id": "shingu_3",
        "name": "那智の滝観光園",
        "category": "観光",
        "price": 9000,
        "rate": 0.12
      }
    ]
  },
  {
    "id": "kushimoto",
    "name": "串本S駅",
    "type": "super_card",
    "region": "kansai",
    "gx": -26,
    "gz": 22,
    "x": -93.6,
    "z": 79.2
  },
  {
    "id": "tanabe",
    "name": "田辺",
    "type": "card",
    "region": "kansai",
    "gx": -26,
    "gz": 20,
    "x": -93.6,
    "z": 72
  },
  {
    "id": "shirahama",
    "name": "白浜",
    "type": "blue",
    "region": "kansai",
    "gx": -26,
    "gz": 16,
    "x": -93.6,
    "z": 57.6
  },
  {
    "id": "wakayama",
    "name": "和歌山",
    "type": "property",
    "region": "kansai",
    "gx": -26,
    "gz": 14,
    "x": -93.6,
    "z": 50.4,
    "properties": [
      {
        "id": "waka_1",
        "name": "和歌山ラーメン屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "waka_2",
        "name": "有田みかん農園",
        "category": "農林",
        "price": 4000,
        "rate": 0.25
      },
      {
        "id": "waka_3",
        "name": "アドベンチャー動物園",
        "category": "観光",
        "price": 14000,
        "rate": 0.09
      },
      {
        "id": "wakayama_4",
        "name": "和歌山マリーナシティ",
        "category": "観光",
        "price": 14000,
        "rate": 0.08
      },
      {
        "id": "wakayama_5",
        "name": "紀州南高梅本舗",
        "category": "農林",
        "price": 6000,
        "rate": 0.15
      }
    ]
  },
  {
    "id": "hashimoto",
    "name": "橋本",
    "type": "red",
    "region": "kansai",
    "gx": -22,
    "gz": 16,
    "x": -79.2,
    "z": 57.6
  },
  {
    "id": "yoshino",
    "name": "吉野",
    "type": "property",
    "region": "kansai",
    "gx": -22,
    "gz": 20,
    "x": -79.2,
    "z": 72,
    "properties": [
      {
        "id": "yosh_1",
        "name": "吉野千本桜ケーブル",
        "category": "鉄道",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "yosh_2",
        "name": "吉野本葛菓子老舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "yosh_3",
        "name": "吉野杉高級銘木林",
        "category": "農林",
        "price": 16000,
        "rate": 0.09
      },
      {
        "id": "yosh_4",
        "name": "金峯山寺歴史観光",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      }
    ]
  },
  {
    "id": "sakurai",
    "name": "桜井",
    "type": "blue",
    "region": "kansai",
    "gx": -22,
    "gz": 14,
    "x": -79.2,
    "z": 50.4
  },
  {
    "id": "nara",
    "name": "奈良",
    "type": "property",
    "region": "kansai",
    "gx": -22,
    "gz": 10,
    "x": -79.2,
    "z": 36,
    "properties": [
      {
        "id": "nara_1",
        "name": "柿の葉ずし老舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "nara_2",
        "name": "奈良公園鹿せんべい屋",
        "category": "商業",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "nara_3",
        "name": "法隆寺門前茶屋",
        "category": "観光",
        "price": 9000,
        "rate": 0.12
      },
      {
        "id": "nara_4",
        "name": "奈良公園鹿せんべい",
        "category": "観光",
        "price": 2000,
        "rate": 0.4
      },
      {
        "id": "nara_5",
        "name": "春日大社参道茶屋",
        "category": "商業",
        "price": 9000,
        "rate": 0.11
      }
    ]
  },
  {
    "id": "iga",
    "name": "伊賀",
    "type": "card",
    "region": "kansai",
    "gx": -18,
    "gz": 10,
    "x": -64.8,
    "z": 36
  },
  {
    "id": "uji",
    "name": "宇治",
    "type": "property",
    "region": "kansai",
    "gx": -22,
    "gz": 8,
    "x": -79.2,
    "z": 28.8,
    "properties": [
      {
        "id": "uji_1",
        "name": "宇治抹茶アイスパフェ",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "uji_2",
        "name": "伝統茶葉農園",
        "category": "農林",
        "price": 5000,
        "rate": 0.18
      },
      {
        "id": "uji_3",
        "name": "平等院門前街",
        "category": "観光",
        "price": 10000,
        "rate": 0.11
      },
      {
        "id": "uji_4",
        "name": "平等院鳳凰堂観光",
        "category": "観光",
        "price": 18000,
        "rate": 0.07
      },
      {
        "id": "uji_5",
        "name": "宇治抹茶パフェ茶屋",
        "category": "食品",
        "price": 3000,
        "rate": 0.25
      }
    ]
  },
  {
    "id": "otsu",
    "name": "大津",
    "type": "property",
    "region": "kansai",
    "gx": -22,
    "gz": 4,
    "x": -79.2,
    "z": 14.4,
    "properties": [
      {
        "id": "otsu_1",
        "name": "琵琶湖ミシガン観光船",
        "category": "観光",
        "price": 14000,
        "rate": 0.1
      },
      {
        "id": "otsu_2",
        "name": "三井寺力餅本舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "otsu_3",
        "name": "比叡山延暦寺ケーブル",
        "category": "鉄道",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "otsu_4",
        "name": "近江牛すき焼き老舗",
        "category": "食品",
        "price": 6000,
        "rate": 0.17
      }
    ]
  },
  {
    "id": "hikone",
    "name": "彦根",
    "type": "red",
    "region": "kansai",
    "gx": -18,
    "gz": 8,
    "x": -64.8,
    "z": 28.8
  },
  {
    "id": "maibara",
    "name": "米原バンク",
    "type": "card_bank_station",
    "region": "kansai",
    "gx": -18,
    "gz": 4,
    "x": -64.8,
    "z": 14.4
  },
  {
    "id": "kyoto",
    "name": "京都",
    "type": "property",
    "region": "kansai",
    "gx": -26,
    "gz": 4,
    "x": -93.6,
    "z": 14.4,
    "properties": [
      {
        "id": "kyoto_1",
        "name": "抹茶パフェ茶寮",
        "category": "食品",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "kyoto_2",
        "name": "湯豆腐老舗料亭",
        "category": "食品",
        "price": 5000,
        "rate": 0.2
      },
      {
        "id": "kyoto_3",
        "name": "西陣織高級呉服店",
        "category": "工業",
        "price": 18000,
        "rate": 0.08
      },
      {
        "id": "kyoto_4",
        "name": "嵐山竹林観光列車",
        "category": "観光",
        "price": 22000,
        "rate": 0.07
      },
      {
        "id": "kyoto_5",
        "name": "任天堂系ゲーム本社",
        "category": "工業",
        "price": 60000,
        "rate": 0.05
      },
      {
        "id": "kyoto_rail",
        "name": "京都嵐山観光鉄道",
        "category": "鉄道",
        "price": 15000,
        "rate": 0.12,
        "isRailway": true
      },
      {
        "id": "kyoto_7",
        "name": "京都伏見稲荷門前",
        "category": "観光",
        "price": 30000,
        "rate": 0.06
      }
    ]
  },
  {
    "id": "fukuchiyama",
    "name": "福知山",
    "type": "blue",
    "region": "kansai",
    "gx": -26,
    "gz": 0,
    "x": -93.6,
    "z": 0
  },
  {
    "id": "maizuru",
    "name": "舞鶴",
    "type": "property",
    "region": "kansai",
    "gx": -22,
    "gz": 0,
    "x": -79.2,
    "z": 0,
    "properties": [
      {
        "id": "maizuru_1",
        "name": "海軍肉じゃが本舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "maizuru_2",
        "name": "万願寺甘とう農園",
        "category": "農林",
        "price": 4000,
        "rate": 0.25
      },
      {
        "id": "maizuru_3",
        "name": "赤れんがパーク",
        "category": "観光",
        "price": 9000,
        "rate": 0.13
      }
    ]
  },
  {
    "id": "amanohashidate",
    "name": "天橋立",
    "type": "property",
    "region": "kansai",
    "gx": -26,
    "gz": -4,
    "x": -93.6,
    "z": -14.4,
    "properties": [
      {
        "id": "ama_h1",
        "name": "日本三景股のぞき展望",
        "category": "観光",
        "price": 14000,
        "rate": 0.1
      },
      {
        "id": "ama_h2",
        "name": "知恵の餅門前茶屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "ama_h3",
        "name": "京都丹後あかまつ列車",
        "category": "鉄道",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "ama_h4",
        "name": "宮津湾寒ぶり漁協",
        "category": "水産",
        "price": 5000,
        "rate": 0.19
      }
    ]
  },
  {
    "id": "osaka",
    "name": "大阪",
    "type": "property",
    "region": "kansai",
    "gx": -26,
    "gz": 8,
    "x": -93.6,
    "z": 28.8,
    "properties": [
      {
        "id": "osaka_1",
        "name": "道頓堀たこ焼き屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.8
      },
      {
        "id": "osaka_2",
        "name": "新世界串カツ店",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "osaka_3",
        "name": "お笑い劇場シアター",
        "category": "観光",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "osaka_4",
        "name": "大阪映画テーマパーク",
        "category": "観光",
        "price": 40000,
        "rate": 0.06
      },
      {
        "id": "osaka_5",
        "name": "梅田グランフロント",
        "category": "商業",
        "price": 65000,
        "rate": 0.04
      },
      {
        "id": "osaka_rail",
        "name": "なにわ大阪環状ライナー",
        "category": "鉄道",
        "price": 45000,
        "rate": 0.08,
        "isRailway": true
      },
      {
        "id": "osaka_7",
        "name": "あべのハルカス展望",
        "category": "商業",
        "price": 60000,
        "rate": 0.05
      }
    ]
  },
  {
    "id": "kix_airport",
    "name": "関西空港",
    "type": "airport",
    "region": "kansai",
    "gx": -26,
    "gz": 10,
    "x": -93.6,
    "z": 36
  },
  {
    "id": "takarazuka",
    "name": "宝塚",
    "type": "property",
    "region": "kansai",
    "gx": -30,
    "gz": 4,
    "x": -108,
    "z": 14.4,
    "properties": [
      {
        "id": "takara_1",
        "name": "炭酸せんべい本舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      },
      {
        "id": "takara_2",
        "name": "手塚マンガ記念館",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "takara_3",
        "name": "花のみち歌劇シアター",
        "category": "観光",
        "price": 24000,
        "rate": 0.07
      }
    ]
  },
  {
    "id": "kobe",
    "name": "神戸",
    "type": "property",
    "region": "kansai",
    "gx": -30,
    "gz": 8,
    "x": -108,
    "z": 28.8,
    "properties": [
      {
        "id": "kobe_1",
        "name": "神戸スイーツ洋菓子店",
        "category": "食品",
        "price": 2000,
        "rate": 0.4
      },
      {
        "id": "kobe_2",
        "name": "神戸ビーフ鉄板焼",
        "category": "食品",
        "price": 8000,
        "rate": 0.15
      },
      {
        "id": "kobe_3",
        "name": "ハーバーランド塔",
        "category": "観光",
        "price": 16000,
        "rate": 0.09
      },
      {
        "id": "kobe_4",
        "name": "神戸港造船ドック",
        "category": "工業",
        "price": 34000,
        "rate": 0.05
      }
    ]
  },
  {
    "id": "akashi",
    "name": "明石",
    "type": "property",
    "region": "kansai",
    "gx": -34,
    "gz": 8,
    "x": -122.4,
    "z": 28.8,
    "properties": [
      {
        "id": "akashi_1",
        "name": "明石焼き玉子焼店",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "akashi_2",
        "name": "明石鯛漁業市場",
        "category": "水産",
        "price": 5000,
        "rate": 0.18
      },
      {
        "id": "akashi_3",
        "name": "海峡天文科学館",
        "category": "観光",
        "price": 9000,
        "rate": 0.12
      },
      {
        "id": "akashi_4",
        "name": "明石海峡大橋展望",
        "category": "観光",
        "price": 20000,
        "rate": 0.07
      },
      {
        "id": "akashi_5",
        "name": "明石焼玉子焼屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      }
    ]
  },
  {
    "id": "awaji",
    "name": "淡路島",
    "type": "card",
    "region": "kansai",
    "gx": -34,
    "gz": 10,
    "x": -122.4,
    "z": 36
  },
  {
    "id": "himeji",
    "name": "姫路",
    "type": "property",
    "region": "kansai",
    "gx": -34,
    "gz": 4,
    "x": -122.4,
    "z": 14.4,
    "properties": [
      {
        "id": "hime_1",
        "name": "えきそば屋台",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "hime_2",
        "name": "揖保乃糸そうめん蔵",
        "category": "食品",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "hime_3",
        "name": "国宝姫路白鷺城",
        "category": "観光",
        "price": 18000,
        "rate": 0.08
      },
      {
        "id": "himeji_4",
        "name": "姫路城大天守観光",
        "category": "観光",
        "price": 24000,
        "rate": 0.07
      },
      {
        "id": "himeji_5",
        "name": "姫路おでん屋",
        "category": "食品",
        "price": 2000,
        "rate": 0.3
      }
    ]
  },
  {
    "id": "toyooka",
    "name": "豊岡",
    "type": "blue",
    "region": "kansai",
    "gx": -30,
    "gz": -4,
    "x": -108,
    "z": -14.4,
    "isPort": true
  },
  {
    "id": "kinosaki",
    "name": "城崎",
    "type": "red",
    "region": "kansai",
    "gx": -34,
    "gz": -4,
    "x": -122.4,
    "z": -14.4
  },
  {
    "id": "tottori",
    "name": "鳥取",
    "type": "property",
    "region": "chugoku",
    "gx": -38,
    "gz": -4,
    "x": -136.8,
    "z": -14.4,
    "properties": [
      {
        "id": "tottori_1",
        "name": "二十世紀梨農園",
        "category": "農林",
        "price": 2000,
        "rate": 0.35
      },
      {
        "id": "tottori_2",
        "name": "松葉ガニ市場",
        "category": "水産",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "tottori_3",
        "name": "鳥取砂丘らくだ園",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "tottori_4",
        "name": "鳥取砂丘砂の美術館",
        "category": "観光",
        "price": 10000,
        "rate": 0.1
      },
      {
        "id": "tottori_5",
        "name": "二十世紀梨農園",
        "category": "農林",
        "price": 4000,
        "rate": 0.2
      }
    ]
  },
  {
    "id": "kurayoshi",
    "name": "倉吉",
    "type": "property",
    "region": "chugoku",
    "gx": -42,
    "gz": -4,
    "x": -151.2,
    "z": -14.4,
    "properties": [
      {
        "id": "kurayo_1",
        "name": "白壁土蔵群カフェ街",
        "category": "観光",
        "price": 6000,
        "rate": 0.17
      },
      {
        "id": "kurayo_2",
        "name": "牛骨ラーメン老舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "kurayo_3",
        "name": "二十世紀梨大農園",
        "category": "農林",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "kurayo_4",
        "name": "打吹公園だんご店",
        "category": "食品",
        "price": 2000,
        "rate": 0.45
      }
    ]
  },
  {
    "id": "yonago",
    "name": "米子",
    "type": "property",
    "region": "chugoku",
    "gx": -46,
    "gz": -4,
    "x": -165.6,
    "z": -14.4,
    "properties": [
      {
        "id": "yona_1",
        "name": "皆生温泉海辺リゾート",
        "category": "観光",
        "price": 14000,
        "rate": 0.1
      },
      {
        "id": "yona_2",
        "name": "妖怪通り観光商店街",
        "category": "商業",
        "price": 9000,
        "rate": 0.13
      },
      {
        "id": "yona_3",
        "name": "境線鬼太郎ラッピング線",
        "category": "鉄道",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "yona_4",
        "name": "大山ミルクアイス工場",
        "category": "食品",
        "price": 4000,
        "rate": 0.22
      }
    ]
  },
  {
    "id": "sakaiminato",
    "name": "境港",
    "type": "nice_card",
    "region": "chugoku",
    "gx": -46,
    "gz": -8,
    "x": -165.6,
    "z": -28.8
  },
  {
    "id": "matsue",
    "name": "松江",
    "type": "property",
    "region": "chugoku",
    "gx": -50,
    "gz": -4,
    "x": -180,
    "z": -14.4,
    "properties": [
      {
        "id": "mats_e1",
        "name": "国宝松江城堀川遊覧",
        "category": "観光",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "mats_e2",
        "name": "宍道湖しじみ漁業",
        "category": "水産",
        "price": 4000,
        "rate": 0.24
      },
      {
        "id": "mats_e3",
        "name": "松江伝統和菓子舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "mats_e4",
        "name": "一畑電車宍道湖線",
        "category": "鉄道",
        "price": 14000,
        "rate": 0.1
      }
    ]
  },
  {
    "id": "izumo",
    "name": "出雲",
    "type": "property",
    "region": "chugoku",
    "gx": -54,
    "gz": -4,
    "x": -194.4,
    "z": -14.4,
    "properties": [
      {
        "id": "izumo_1",
        "name": "出雲割子そば老舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "izumo_2",
        "name": "しじみ汁本舗",
        "category": "水産",
        "price": 3000,
        "rate": 0.35
      },
      {
        "id": "izumo_3",
        "name": "縁結び大社門前街",
        "category": "観光",
        "price": 14000,
        "rate": 0.1
      },
      {
        "id": "izumo_4",
        "name": "出雲大社門前神門通り",
        "category": "観光",
        "price": 18000,
        "rate": 0.08
      },
      {
        "id": "izumo_5",
        "name": "出雲そば老舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.32
      }
    ],
    "isPort": true
  },
  {
    "id": "oda_iwami",
    "name": "大田",
    "type": "blue",
    "region": "chugoku",
    "gx": -54,
    "gz": 0,
    "x": -194.4,
    "z": 0
  },
  {
    "id": "masuda",
    "name": "石見ヘリポート",
    "type": "heliport",
    "region": "chugoku",
    "gx": -54,
    "gz": 4,
    "x": -194.4,
    "z": 14.4
  },
  {
    "id": "hagi",
    "name": "萩",
    "type": "red",
    "region": "chugoku",
    "gx": -58,
    "gz": 4,
    "x": -208.8,
    "z": 14.4
  },
  {
    "id": "tsuwano",
    "name": "津和野",
    "type": "card_shop",
    "region": "chugoku",
    "gx": -54,
    "gz": 8,
    "x": -194.4,
    "z": 28.8
  },
  {
    "id": "niimi",
    "name": "新見",
    "type": "card",
    "region": "chugoku",
    "gx": -42,
    "gz": 0,
    "x": -151.2,
    "z": 0
  },
  {
    "id": "okayama",
    "name": "岡山",
    "type": "property",
    "region": "chugoku",
    "gx": -38,
    "gz": 4,
    "x": -136.8,
    "z": 14.4,
    "properties": [
      {
        "id": "oka_1",
        "name": "きびだんご本舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "oka_2",
        "name": "清水白桃果樹園",
        "category": "農林",
        "price": 4000,
        "rate": 0.24
      },
      {
        "id": "oka_3",
        "name": "倉敷デニム工房",
        "category": "工業",
        "price": 6000,
        "rate": 0.15
      },
      {
        "id": "oka_4",
        "name": "後楽園・烏城公園",
        "category": "観光",
        "price": 12000,
        "rate": 0.1
      },
      {
        "id": "oka_5",
        "name": "桃太郎ランド",
        "category": "観光",
        "price": 1000000,
        "rate": 0.05,
        "isMomotaroLand": true
      },
      {
        "id": "oka_rail",
        "name": "瀬戸大橋マリン鉄道",
        "category": "鉄道",
        "price": 12000,
        "rate": 0.12,
        "isRailway": true
      }
    ]
  },
  {
    "id": "kurashiki",
    "name": "倉敷",
    "type": "property",
    "region": "chugoku",
    "gx": -42,
    "gz": 4,
    "x": -151.2,
    "z": 14.4,
    "properties": [
      {
        "id": "kura_1",
        "name": "むらすずめ和菓子",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      },
      {
        "id": "kura_2",
        "name": "美観地区蔵美術館",
        "category": "観光",
        "price": 10000,
        "rate": 0.11
      },
      {
        "id": "kura_3",
        "name": "瀬戸内製鉄工場",
        "category": "工業",
        "price": 24000,
        "rate": 0.06
      },
      {
        "id": "kurashiki_4",
        "name": "大原美術館",
        "category": "観光",
        "price": 14000,
        "rate": 0.08
      },
      {
        "id": "kurashiki_5",
        "name": "倉敷帆布工房",
        "category": "商業",
        "price": 5000,
        "rate": 0.16
      }
    ]
  },
  {
    "id": "kojima",
    "name": "児島",
    "type": "blue",
    "region": "chugoku",
    "gx": -38,
    "gz": 8,
    "x": -136.8,
    "z": 28.8
  },
  {
    "id": "fukuyama",
    "name": "福山",
    "type": "property",
    "region": "chugoku",
    "gx": -46,
    "gz": 4,
    "x": -165.6,
    "z": 14.4,
    "properties": [
      {
        "id": "fuku_y1",
        "name": "福山ばら公園観光館",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "fuku_y2",
        "name": "鞆の浦保命酒老舗",
        "category": "食品",
        "price": 3000,
        "rate": 0.3
      },
      {
        "id": "fuku_y3",
        "name": "備後デニム繊維工場",
        "category": "工業",
        "price": 14000,
        "rate": 0.1
      },
      {
        "id": "fuku_y4",
        "name": "瀬戸内臨海製鉄所",
        "category": "工業",
        "price": 46000,
        "rate": 0.04
      }
    ]
  },
  {
    "id": "onomichi",
    "name": "尾道",
    "type": "property",
    "region": "chugoku",
    "gx": -46,
    "gz": 8,
    "x": -165.6,
    "z": 28.8,
    "properties": [
      {
        "id": "ono_1",
        "name": "尾道ラーメン名店",
        "category": "食品",
        "price": 1000,
        "rate": 0.75
      },
      {
        "id": "ono_2",
        "name": "しまなみ海道レンタサイクル",
        "category": "観光",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "ono_3",
        "name": "レトロ坂道ロープウェイ",
        "category": "観光",
        "price": 6000,
        "rate": 0.15
      },
      {
        "id": "onomichi_4",
        "name": "しまなみ海道レンタサイクル",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "onomichi_5",
        "name": "尾道ラーメン老舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      }
    ]
  },
  {
    "id": "miyoshi",
    "name": "三次",
    "type": "blue",
    "region": "chugoku",
    "gx": -46,
    "gz": 0,
    "x": -165.6,
    "z": 0
  },
  {
    "id": "saijo",
    "name": "西条",
    "type": "blue",
    "region": "chugoku",
    "gx": -50,
    "gz": 4,
    "x": -180,
    "z": 14.4
  },
  {
    "id": "hiroshima",
    "name": "広島",
    "type": "property",
    "region": "chugoku",
    "gx": -50,
    "gz": 8,
    "x": -180,
    "z": 28.8,
    "properties": [
      {
        "id": "hirosh_1",
        "name": "広島お好み焼き店",
        "category": "食品",
        "price": 2000,
        "rate": 0.6
      },
      {
        "id": "hirosh_2",
        "name": "もみじ饅頭工房",
        "category": "食品",
        "price": 3000,
        "rate": 0.35
      },
      {
        "id": "hirosh_3",
        "name": "宮島かき養殖場",
        "category": "水産",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "hirosh_4",
        "name": "プロ野球マツダ球場",
        "category": "観光",
        "price": 22000,
        "rate": 0.07
      },
      {
        "id": "hirosh_5",
        "name": "広島自動車工場",
        "category": "工業",
        "price": 36000,
        "rate": 0.05
      }
    ]
  },
  {
    "id": "kure",
    "name": "呉",
    "type": "property",
    "region": "chugoku",
    "gx": -50,
    "gz": 12,
    "x": -180,
    "z": 43.2,
    "isPort": true,
    "properties": [
      {
        "id": "kure_1",
        "name": "海自肉じゃが食堂",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "kure_2",
        "name": "戦艦大和ミュージアム",
        "category": "観光",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "kure_3",
        "name": "瀬戸内造船所",
        "category": "工業",
        "price": 24000,
        "rate": 0.06
      },
      {
        "id": "kure_4",
        "name": "大和ミュージアム",
        "category": "観光",
        "price": 16000,
        "rate": 0.08
      },
      {
        "id": "kure_5",
        "name": "呉海自カレー店",
        "category": "食品",
        "price": 2000,
        "rate": 0.3
      }
    ]
  },
  {
    "id": "iwakuni",
    "name": "岩国",
    "type": "red",
    "region": "chugoku",
    "gx": -54,
    "gz": 12,
    "x": -194.4,
    "z": 43.2
  },
  {
    "id": "yamaguchi",
    "name": "山口",
    "type": "property",
    "region": "chugoku",
    "gx": -58,
    "gz": 8,
    "x": -208.8,
    "z": 28.8,
    "properties": [
      {
        "id": "yamag_1",
        "name": "瓦そば名店",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "yamag_2",
        "name": "秋芳洞ジオパーク",
        "category": "観光",
        "price": 7000,
        "rate": 0.14
      },
      {
        "id": "yamag_3",
        "name": "湯田温泉ホテル",
        "category": "観光",
        "price": 9000,
        "rate": 0.11
      }
    ]
  },
  {
    "id": "ube",
    "name": "宇部",
    "type": "red",
    "region": "chugoku",
    "gx": -58,
    "gz": 12,
    "x": -208.8,
    "z": 43.2
  },
  {
    "id": "shimonoseki",
    "name": "下関",
    "type": "property",
    "region": "chugoku",
    "gx": -60,
    "gz": 12,
    "x": -216,
    "z": 43.2,
    "properties": [
      {
        "id": "shimo_1",
        "name": "下関ふぐ料理料亭",
        "category": "水産",
        "price": 5000,
        "rate": 0.22
      },
      {
        "id": "shimo_2",
        "name": "唐戸市場海鮮屋台",
        "category": "水産",
        "price": 3000,
        "rate": 0.3
      },
      {
        "id": "shimo_3",
        "name": "関門海峡展望台",
        "category": "観光",
        "price": 8000,
        "rate": 0.13
      },
      {
        "id": "shimonoseki_4",
        "name": "唐戸市場ふぐ直売",
        "category": "水産",
        "price": 12000,
        "rate": 0.1
      },
      {
        "id": "shimonoseki_5",
        "name": "関門トンネル人道",
        "category": "観光",
        "price": 7000,
        "rate": 0.12
      }
    ]
  },
  {
    "id": "naruto",
    "name": "鳴門",
    "type": "blue",
    "region": "shikoku",
    "gx": -34,
    "gz": 14,
    "x": -122.4,
    "z": 50.4
  },
  {
    "id": "tokushima",
    "name": "徳島",
    "type": "property",
    "region": "shikoku",
    "gx": -34,
    "gz": 16,
    "x": -122.4,
    "z": 57.6,
    "properties": [
      {
        "id": "toku_1",
        "name": "徳島ラーメン屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "toku_2",
        "name": "阿波おどり会館",
        "category": "観光",
        "price": 6000,
        "rate": 0.15
      },
      {
        "id": "toku_3",
        "name": "鳴門わかめ・うず潮船",
        "category": "水産",
        "price": 7000,
        "rate": 0.14
      },
      {
        "id": "tokushima_4",
        "name": "阿波おどり会館",
        "category": "観光",
        "price": 12000,
        "rate": 0.09
      },
      {
        "id": "tokushima_5",
        "name": "徳島ラーメン店",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      }
    ]
  },
  {
    "id": "takamatsu",
    "name": "高松",
    "type": "property",
    "region": "shikoku",
    "gx": -38,
    "gz": 14,
    "x": -136.8,
    "z": 50.4,
    "properties": [
      {
        "id": "taka_u1",
        "name": "讃岐うどん製麺所",
        "category": "食品",
        "price": 1000,
        "rate": 0.8
      },
      {
        "id": "taka_u2",
        "name": "骨付鳥専門店",
        "category": "食品",
        "price": 3000,
        "rate": 0.35
      },
      {
        "id": "taka_u3",
        "name": "栗林公園庭園",
        "category": "観光",
        "price": 9000,
        "rate": 0.12
      },
      {
        "id": "takamatsu_4",
        "name": "栗林公園観光",
        "category": "観光",
        "price": 14000,
        "rate": 0.08
      },
      {
        "id": "takamatsu_5",
        "name": "讃岐うどん製麺所",
        "category": "食品",
        "price": 2000,
        "rate": 0.38
      }
    ]
  },
  {
    "id": "kotohira",
    "name": "琴平",
    "type": "property",
    "region": "shikoku",
    "gx": -42,
    "gz": 14,
    "x": -151.2,
    "z": 50.4,
    "properties": [
      {
        "id": "koto_1",
        "name": "こんぴらさん石段参道",
        "category": "観光",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "koto_2",
        "name": "讃岐釜玉うどん本店",
        "category": "食品",
        "price": 1000,
        "rate": 0.75
      },
      {
        "id": "koto_3",
        "name": "琴電レトロ電車線",
        "category": "鉄道",
        "price": 10000,
        "rate": 0.12
      },
      {
        "id": "koto_4",
        "name": "和三盆糖菓子工房",
        "category": "食品",
        "price": 3000,
        "rate": 0.3
      }
    ]
  },
  {
    "id": "awa_ikeda",
    "name": "阿波池田",
    "type": "card_shop",
    "region": "shikoku",
    "gx": -38,
    "gz": 16,
    "x": -136.8,
    "z": 57.6
  },
  {
    "id": "omishima",
    "name": "大三島",
    "type": "nice_card",
    "region": "shikoku",
    "gx": -46,
    "gz": 12,
    "x": -165.6,
    "z": 43.2
  },
  {
    "id": "imabari",
    "name": "今治",
    "type": "property",
    "region": "shikoku",
    "gx": -46,
    "gz": 16,
    "x": -165.6,
    "z": 57.6,
    "properties": [
      {
        "id": "ima_1",
        "name": "焼豚玉子飯食堂",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "ima_2",
        "name": "今治タオル工場",
        "category": "工業",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "ima_3",
        "name": "来島海峡サイクリング",
        "category": "観光",
        "price": 8000,
        "rate": 0.13
      },
      {
        "id": "imabari_4",
        "name": "今治造船ドック",
        "category": "工業",
        "price": 46000,
        "rate": 0.05
      },
      {
        "id": "imabari_5",
        "name": "今治タオル本店",
        "category": "商業",
        "price": 8000,
        "rate": 0.12
      }
    ]
  },
  {
    "id": "matsuyama",
    "name": "松山",
    "type": "property",
    "region": "shikoku",
    "gx": -50,
    "gz": 16,
    "x": -180,
    "z": 57.6,
    "isPort": true,
    "properties": [
      {
        "id": "matsuy_1",
        "name": "みかんジュース蛇口店",
        "category": "農林",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "matsuy_2",
        "name": "鯛めし老舗",
        "category": "水産",
        "price": 4000,
        "rate": 0.25
      },
      {
        "id": "matsuy_3",
        "name": "道後温泉本館",
        "category": "観光",
        "price": 14000,
        "rate": 0.1
      },
      {
        "id": "matsuy_4",
        "name": "松山城ロープウェイ",
        "category": "観光",
        "price": 10000,
        "rate": 0.12
      }
    ]
  },
  {
    "id": "uwajima",
    "name": "宇和島",
    "type": "property",
    "region": "shikoku",
    "gx": -50,
    "gz": 20,
    "x": -180,
    "z": 72,
    "isPort": true,
    "properties": [
      {
        "id": "uwaj_1",
        "name": "宇和島鯛めし名店",
        "category": "水産",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "uwaj_2",
        "name": "真珠養殖宇和海いかだ",
        "category": "水産",
        "price": 16000,
        "rate": 0.09
      },
      {
        "id": "uwaj_3",
        "name": "宇和島闘牛ドーム",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "uwaj_4",
        "name": "みかん段々畑農園",
        "category": "農林",
        "price": 5000,
        "rate": 0.2
      }
    ]
  },
  {
    "id": "shimanto",
    "name": "四万十",
    "type": "blue",
    "region": "shikoku",
    "gx": -42,
    "gz": 20,
    "x": -151.2,
    "z": 72
  },
  {
    "id": "kochi",
    "name": "高知",
    "type": "property",
    "region": "shikoku",
    "gx": -38,
    "gz": 20,
    "x": -136.8,
    "z": 72,
    "properties": [
      {
        "id": "kochi_1",
        "name": "かつおタタキ屋台",
        "category": "水産",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "kochi_2",
        "name": "ゆずポン酢工房",
        "category": "食品",
        "price": 3000,
        "rate": 0.28
      },
      {
        "id": "kochi_3",
        "name": "桂浜龍馬記念館",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "kochi_4",
        "name": "四万十川カヌー観光",
        "category": "観光",
        "price": 6000,
        "rate": 0.15
      }
    ],
    "isPort": true
  },
  {
    "id": "muroto",
    "name": "室戸",
    "type": "nice_card",
    "region": "shikoku",
    "gx": -34,
    "gz": 20,
    "x": -122.4,
    "z": 72
  },
  {
    "id": "kitakyushu",
    "name": "北九州",
    "type": "blue",
    "region": "kyushu",
    "gx": -60,
    "gz": 14,
    "x": -216,
    "z": 50.4
  },
  {
    "id": "fukuoka",
    "name": "福岡",
    "type": "property",
    "region": "kyushu",
    "gx": -64,
    "gz": 14,
    "x": -230.4,
    "z": 50.4,
    "properties": [
      {
        "id": "fuku_1",
        "name": "博多とんこつ屋台",
        "category": "食品",
        "price": 1000,
        "rate": 0.75
      },
      {
        "id": "fuku_2",
        "name": "辛子明太子本店",
        "category": "食品",
        "price": 3000,
        "rate": 0.3
      },
      {
        "id": "fuku_3",
        "name": "博多もつ鍋名店",
        "category": "食品",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "fuku_4",
        "name": "天神ショッピング街",
        "category": "商業",
        "price": 22000,
        "rate": 0.07
      },
      {
        "id": "fuku_5",
        "name": "福岡ドーム球場",
        "category": "観光",
        "price": 34000,
        "rate": 0.05
      },
      {
        "id": "fuku_rail",
        "name": "博多九州つばめ電鉄",
        "category": "鉄道",
        "price": 18000,
        "rate": 0.11,
        "isRailway": true
      },
      {
        "id": "fukuoka_7",
        "name": "天神地下街モール",
        "category": "商業",
        "price": 52000,
        "rate": 0.05
      }
    ]
  },
  {
    "id": "fukuoka_airport",
    "name": "福岡空港",
    "type": "airport",
    "region": "kyushu",
    "gx": -64,
    "gz": 12,
    "x": -230.4,
    "z": 43.2
  },
  {
    "id": "nogata",
    "name": "直方",
    "type": "red",
    "region": "kyushu",
    "gx": -60,
    "gz": 18,
    "x": -216,
    "z": 64.8
  },
  {
    "id": "hita",
    "name": "日田",
    "type": "blue",
    "region": "kyushu",
    "gx": -60,
    "gz": 20,
    "x": -216,
    "z": 72
  },
  {
    "id": "karatsu",
    "name": "唐津",
    "type": "property",
    "region": "kyushu",
    "gx": -68,
    "gz": 14,
    "x": -244.8,
    "z": 50.4,
    "properties": [
      {
        "id": "kara_1",
        "name": "呼子イカ活き造り店",
        "category": "水産",
        "price": 3000,
        "rate": 0.32
      },
      {
        "id": "kara_2",
        "name": "唐津焼伝統窯元",
        "category": "工業",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "kara_3",
        "name": "唐津曳山展示場",
        "category": "観光",
        "price": 7000,
        "rate": 0.15
      },
      {
        "id": "kara_4",
        "name": "筑肥線玄界灘ルート",
        "category": "鉄道",
        "price": 14000,
        "rate": 0.1
      }
    ],
    "isPort": true
  },
  {
    "id": "kurume",
    "name": "久留米",
    "type": "property",
    "region": "kyushu",
    "gx": -64,
    "gz": 20,
    "x": -230.4,
    "z": 72,
    "properties": [
      {
        "id": "kuru_1",
        "name": "久留米ラーメン老舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "kuru_2",
        "name": "久留米絣織物工房",
        "category": "工業",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "kuru_3",
        "name": "筑後川フルーツ農園",
        "category": "農林",
        "price": 6000,
        "rate": 0.15
      },
      {
        "id": "kurume_4",
        "name": "久留米ラーメン本店",
        "category": "食品",
        "price": 2000,
        "rate": 0.35
      },
      {
        "id": "kurume_5",
        "name": "久留米焼鳥ストリート",
        "category": "食品",
        "price": 4000,
        "rate": 0.2
      }
    ]
  },
  {
    "id": "saga",
    "name": "佐賀",
    "type": "red",
    "region": "kyushu",
    "gx": -68,
    "gz": 18,
    "x": -244.8,
    "z": 64.8
  },
  {
    "id": "arita",
    "name": "有田",
    "type": "card",
    "region": "kyushu",
    "gx": -72,
    "gz": 18,
    "x": -259.2,
    "z": 64.8
  },
  {
    "id": "sasebo",
    "name": "佐世保",
    "type": "property",
    "region": "kyushu",
    "gx": -72,
    "gz": 20,
    "x": -259.2,
    "z": 72,
    "properties": [
      {
        "id": "sase_1",
        "name": "佐世保バーガー店",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "sase_2",
        "name": "九十九島遊覧船",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "sase_3",
        "name": "西海パールシー館",
        "category": "水産",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "sasebo_4",
        "name": "ハウステンボス",
        "category": "観光",
        "price": 35000,
        "rate": 0.06
      },
      {
        "id": "sasebo_5",
        "name": "佐世保バーガー店",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      }
    ]
  },
  {
    "id": "nagasaki",
    "name": "長崎",
    "type": "property",
    "region": "kyushu",
    "gx": -72,
    "gz": 24,
    "x": -259.2,
    "z": 86.4,
    "isPort": true,
    "properties": [
      {
        "id": "naga_1",
        "name": "長崎ちゃんぽん店",
        "category": "食品",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "naga_2",
        "name": "カステラ本舗",
        "category": "食品",
        "price": 3000,
        "rate": 0.35
      },
      {
        "id": "naga_3",
        "name": "ハウステンボス風車園",
        "category": "観光",
        "price": 18000,
        "rate": 0.08
      },
      {
        "id": "naga_4",
        "name": "長崎造船メガドック",
        "category": "工業",
        "price": 28000,
        "rate": 0.06
      }
    ]
  },
  {
    "id": "nakatsu",
    "name": "中津",
    "type": "card_shop",
    "region": "kyushu",
    "gx": -56,
    "gz": 18,
    "x": -201.6,
    "z": 64.8
  },
  {
    "id": "beppu",
    "name": "別府",
    "type": "property",
    "region": "kyushu",
    "gx": -56,
    "gz": 20,
    "x": -201.6,
    "z": 72,
    "properties": [
      {
        "id": "beppu_1",
        "name": "とり天専門店",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "beppu_2",
        "name": "別府地獄めぐり温泉",
        "category": "観光",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "beppu_3",
        "name": "湯布院高級旅館",
        "category": "観光",
        "price": 18000,
        "rate": 0.08
      },
      {
        "id": "beppu_4",
        "name": "別府地獄めぐり",
        "category": "観光",
        "price": 14000,
        "rate": 0.09
      },
      {
        "id": "beppu_5",
        "name": "とり天定食屋",
        "category": "食品",
        "price": 2000,
        "rate": 0.32
      }
    ],
    "isPort": true
  },
  {
    "id": "yufuin",
    "name": "由布院",
    "type": "property",
    "region": "kyushu",
    "gx": -56,
    "gz": 24,
    "x": -201.6,
    "z": 86.4,
    "properties": [
      {
        "id": "yufu_1",
        "name": "由布院高級離れ温泉宿",
        "category": "観光",
        "price": 28000,
        "rate": 0.07
      },
      {
        "id": "yufu_2",
        "name": "金鱗湖朝霧カフェ",
        "category": "食品",
        "price": 3000,
        "rate": 0.3
      },
      {
        "id": "yufu_3",
        "name": "ゆふいんの森観光列車",
        "category": "鉄道",
        "price": 20000,
        "rate": 0.08
      },
      {
        "id": "yufu_4",
        "name": "湯の坪街道ロール菓子",
        "category": "食品",
        "price": 2000,
        "rate": 0.45
      }
    ]
  },
  {
    "id": "oita",
    "name": "大分",
    "type": "property",
    "region": "kyushu",
    "gx": -54,
    "gz": 24,
    "x": -194.4,
    "z": 86.4,
    "properties": [
      {
        "id": "oita_1",
        "name": "関サバ・関アジ漁港",
        "category": "水産",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "oita_2",
        "name": "かぼす特産工房",
        "category": "農林",
        "price": 3000,
        "rate": 0.25
      },
      {
        "id": "oita_3",
        "name": "大分製鉄臨海工場",
        "category": "工業",
        "price": 26000,
        "rate": 0.06
      },
      {
        "id": "oita_4",
        "name": "高崎山自然動物園",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "oita_5",
        "name": "大分関さば漁協",
        "category": "水産",
        "price": 10000,
        "rate": 0.1
      }
    ]
  },
  {
    "id": "saiki",
    "name": "佐伯",
    "type": "blue",
    "region": "kyushu",
    "gx": -54,
    "gz": 26,
    "x": -194.4,
    "z": 93.6
  },
  {
    "id": "aso",
    "name": "阿蘇",
    "type": "property",
    "region": "kyushu",
    "gx": -60,
    "gz": 24,
    "x": -216,
    "z": 86.4,
    "properties": [
      {
        "id": "aso_1",
        "name": "阿蘇草千里大草原牧場",
        "category": "農林",
        "price": 10000,
        "rate": 0.12
      },
      {
        "id": "aso_2",
        "name": "カルデラ火口ロープウェイ",
        "category": "観光",
        "price": 14000,
        "rate": 0.1
      },
      {
        "id": "aso_3",
        "name": "阿蘇高菜漬け本舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "aso_4",
        "name": "豊肥本線スイッチバック",
        "category": "鉄道",
        "price": 12000,
        "rate": 0.11
      }
    ]
  },
  {
    "id": "kumamoto",
    "name": "熊本",
    "type": "property",
    "region": "kyushu",
    "gx": -64,
    "gz": 24,
    "x": -230.4,
    "z": 86.4,
    "properties": [
      {
        "id": "kuma_1",
        "name": "熊本馬刺し専門店",
        "category": "食品",
        "price": 3000,
        "rate": 0.35
      },
      {
        "id": "kuma_2",
        "name": "いきなり団子屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      },
      {
        "id": "kuma_3",
        "name": "阿蘇カルデラ牧場",
        "category": "農林",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "kuma_4",
        "name": "復興熊本城",
        "category": "観光",
        "price": 18000,
        "rate": 0.08
      }
    ]
  },
  {
    "id": "amakusa",
    "name": "天草",
    "type": "blue",
    "region": "kyushu",
    "gx": -68,
    "gz": 24,
    "x": -244.8,
    "z": 86.4,
    "isPort": true
  },
  {
    "id": "yatsushiro",
    "name": "八代",
    "type": "red",
    "region": "kyushu",
    "gx": -64,
    "gz": 26,
    "x": -230.4,
    "z": 93.6
  },
  {
    "id": "hitoyoshi",
    "name": "人吉",
    "type": "card",
    "region": "kyushu",
    "gx": -60,
    "gz": 26,
    "x": -216,
    "z": 93.6
  },
  {
    "id": "takahachi",
    "name": "高千穂",
    "type": "card_shop",
    "region": "kyushu",
    "gx": -56,
    "gz": 26,
    "x": -201.6,
    "z": 93.6
  },
  {
    "id": "nobeoka",
    "name": "延岡",
    "type": "red",
    "region": "kyushu",
    "gx": -54,
    "gz": 30,
    "x": -194.4,
    "z": 108
  },
  {
    "id": "miyazaki",
    "name": "宮崎",
    "type": "property",
    "region": "kyushu",
    "gx": -54,
    "gz": 32,
    "x": -194.4,
    "z": 115.2,
    "properties": [
      {
        "id": "miya_1",
        "name": "チキン南蛮本家",
        "category": "食品",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "miya_2",
        "name": "完熟マンゴー農園",
        "category": "農林",
        "price": 5000,
        "rate": 0.2
      },
      {
        "id": "miya_3",
        "name": "プロ野球キャンプ地",
        "category": "観光",
        "price": 12000,
        "rate": 0.1
      },
      {
        "id": "miyazaki_4",
        "name": "チキン南蛮老舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.35
      },
      {
        "id": "miyazaki_5",
        "name": "完熟マンゴー太陽農園",
        "category": "農林",
        "price": 8000,
        "rate": 0.13
      }
    ]
  },
  {
    "id": "miyakonojo",
    "name": "都城",
    "type": "red",
    "region": "kyushu",
    "gx": -56,
    "gz": 32,
    "x": -201.6,
    "z": 115.2
  },
  {
    "id": "kirishima",
    "name": "霧島",
    "type": "blue",
    "region": "kyushu",
    "gx": -60,
    "gz": 30,
    "x": -216,
    "z": 108
  },
  {
    "id": "sendai_kago",
    "name": "川内周遊",
    "type": "shuyu_station",
    "region": "kyushu",
    "gx": -64,
    "gz": 30,
    "x": -230.4,
    "z": 108,
    "isPort": true
  },
  {
    "id": "kagoshima",
    "name": "鹿児島",
    "type": "property",
    "region": "kyushu",
    "gx": -60,
    "gz": 32,
    "x": -216,
    "z": 115.2,
    "properties": [
      {
        "id": "kago_1",
        "name": "黒豚とんかつ老舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "kago_2",
        "name": "さつま揚げ本舗",
        "category": "水産",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "kago_3",
        "name": "本格芋焼酎蔵元",
        "category": "食品",
        "price": 7000,
        "rate": 0.16
      },
      {
        "id": "kago_4",
        "name": "桜島温泉リゾート",
        "category": "観光",
        "price": 15000,
        "rate": 0.09
      }
    ]
  },
  {
    "id": "ibusuki",
    "name": "指宿",
    "type": "property",
    "region": "kyushu",
    "gx": -60,
    "gz": 36,
    "x": -216,
    "z": 129.6,
    "isPort": true,
    "properties": [
      {
        "id": "ibu_1",
        "name": "かつお節削り工房",
        "category": "水産",
        "price": 2000,
        "rate": 0.4
      },
      {
        "id": "ibu_2",
        "name": "そら豆・オクラ農園",
        "category": "農林",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "ibu_3",
        "name": "天然砂むし温泉",
        "category": "観光",
        "price": 10000,
        "rate": 0.12
      },
      {
        "id": "ibusuki_4",
        "name": "指宿砂むし温泉",
        "category": "観光",
        "price": 10000,
        "rate": 0.1
      },
      {
        "id": "ibusuki_5",
        "name": "知覧茶・開聞岳観光",
        "category": "観光",
        "price": 6000,
        "rate": 0.14
      }
    ]
  },
  {
    "id": "makurazaki",
    "name": "枕崎S駅",
    "type": "super_card",
    "region": "kyushu",
    "gx": -64,
    "gz": 32,
    "x": -230.4,
    "z": 115.2
  },
  {
    "id": "amami",
    "name": "奄美大島",
    "type": "property",
    "region": "okinawa",
    "gx": -60,
    "gz": 40,
    "x": -216,
    "z": 144,
    "isPort": true,
    "properties": [
      {
        "id": "amami_1",
        "name": "鶏飯名物店",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "amami_2",
        "name": "大島紬織物工房",
        "category": "工業",
        "price": 5000,
        "rate": 0.18
      },
      {
        "id": "amami_3",
        "name": "マングローブカヌー",
        "category": "観光",
        "price": 6000,
        "rate": 0.15
      },
      {
        "id": "amami_4",
        "name": "奄美黒糖焼酎蔵",
        "category": "食品",
        "price": 5000,
        "rate": 0.16
      },
      {
        "id": "amami_5",
        "name": "マングローブカヌー",
        "category": "観光",
        "price": 6000,
        "rate": 0.14
      }
    ]
  },
  {
    "id": "nago",
    "name": "名護",
    "type": "property",
    "region": "okinawa",
    "gx": -64,
    "gz": 46,
    "x": -230.4,
    "z": 165.6,
    "isPort": true,
    "properties": [
      {
        "id": "nago_1",
        "name": "美ら海水族館ジンベイ",
        "category": "観光",
        "price": 24000,
        "rate": 0.07
      },
      {
        "id": "nago_2",
        "name": "名護パイナップルパーク",
        "category": "農林",
        "price": 7000,
        "rate": 0.15
      },
      {
        "id": "nago_3",
        "name": "沖縄そば元祖食堂",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "nago_4",
        "name": "やんばるリゾートホテル",
        "category": "観光",
        "price": 20000,
        "rate": 0.08
      }
    ]
  },
  {
    "id": "naha",
    "name": "那覇",
    "type": "property",
    "region": "okinawa",
    "gx": -64,
    "gz": 48,
    "x": -230.4,
    "z": 172.8,
    "properties": [
      {
        "id": "naha_1",
        "name": "沖縄ソーキそば屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "naha_2",
        "name": "国際通りちんすこう店",
        "category": "食品",
        "price": 2000,
        "rate": 0.4
      },
      {
        "id": "naha_3",
        "name": "美ら海大水族館",
        "category": "観光",
        "price": 18000,
        "rate": 0.09
      },
      {
        "id": "naha_4",
        "name": "首里城復興公園",
        "category": "観光",
        "price": 14000,
        "rate": 0.1
      }
    ]
  },
  {
    "id": "naha_airport",
    "name": "那覇空港",
    "type": "airport",
    "region": "okinawa",
    "gx": -68,
    "gz": 48,
    "x": -244.8,
    "z": 172.8,
    "isPort": true
  },
  {
    "id": "itoman",
    "name": "糸満",
    "type": "red",
    "region": "okinawa",
    "gx": -64,
    "gz": 52,
    "x": -230.4,
    "z": 187.2
  },
  {
    "id": "miyako_okinawa",
    "name": "宮古島",
    "type": "card_shop",
    "region": "okinawa",
    "gx": -70,
    "gz": 54,
    "x": -252,
    "z": 194.4,
    "isPort": true
  },
  {
    "id": "ishigaki",
    "name": "石垣島",
    "type": "property",
    "region": "okinawa",
    "gx": -74,
    "gz": 54,
    "x": -266.4,
    "z": 194.4,
    "isPort": true,
    "properties": [
      {
        "id": "ishi_1",
        "name": "石垣牛ステーキ店",
        "category": "食品",
        "price": 3000,
        "rate": 0.3
      },
      {
        "id": "ishi_2",
        "name": "黒糖・泡盛蒸留所",
        "category": "食品",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "ishi_3",
        "name": "川平湾グラスボート",
        "category": "観光",
        "price": 9000,
        "rate": 0.13
      },
      {
        "id": "ishigaki_4",
        "name": "石垣牛焼肉店",
        "category": "食品",
        "price": 8000,
        "rate": 0.13
      },
      {
        "id": "ishigaki_5",
        "name": "川平湾グラスボート",
        "category": "観光",
        "price": 10000,
        "rate": 0.1
      }
    ]
  },
  {
    "id": "sendai_airport",
    "name": "仙台空港",
    "type": "airport",
    "region": "tohoku",
    "gx": 28,
    "gz": -24,
    "x": 100.8,
    "z": -86.4
  },
  {
    "id": "air_chitose_sendai_1",
    "name": "三陸沖空路北",
    "type": "blue",
    "region": "hokkaido",
    "gx": 36,
    "gz": -42,
    "x": 129.6,
    "z": -151.2,
    "isAirRoute": true,
    "airStep": 1
  },
  {
    "id": "air_chitose_sendai_2",
    "name": "三陸沖空路中",
    "type": "card",
    "region": "tohoku",
    "gx": 36,
    "gz": -36,
    "x": 129.6,
    "z": -129.6,
    "isAirRoute": true,
    "airStep": 2
  },
  {
    "id": "air_chitose_sendai_3",
    "name": "金華山沖空路",
    "type": "blue",
    "region": "tohoku",
    "gx": 36,
    "gz": -24,
    "x": 129.6,
    "z": -86.4,
    "isAirRoute": true,
    "airStep": 2
  },
  {
    "id": "air_sendai_haneda_1",
    "name": "常磐沖空路",
    "type": "blue",
    "region": "tohoku",
    "gx": 42,
    "gz": -24,
    "x": 151.2,
    "z": -86.4,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_sendai_haneda_2",
    "name": "鹿島灘空路",
    "type": "card",
    "region": "kanto",
    "gx": 42,
    "gz": -2,
    "x": 151.2,
    "z": -7.2,
    "isAirRoute": true,
    "airStep": 4
  },
  {
    "id": "air_sendai_haneda_3",
    "name": "房総沖空路",
    "type": "red",
    "region": "kanto",
    "gx": 42,
    "gz": 20,
    "x": 151.2,
    "z": 72,
    "isAirRoute": true,
    "airStep": 4
  },
  {
    "id": "air_sendai_haneda_4",
    "name": "房総南沖空路",
    "type": "blue",
    "region": "kanto",
    "gx": 32,
    "gz": 20,
    "x": 115.2,
    "z": 72,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_haneda_chubu_1",
    "name": "駿河沖空路",
    "type": "blue",
    "region": "chubu",
    "gx": 10,
    "gz": 20,
    "x": 36,
    "z": 72,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_haneda_chubu_2",
    "name": "遠州灘空路",
    "type": "card",
    "region": "chubu",
    "gx": -6,
    "gz": 20,
    "x": -21.6,
    "z": 72,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_haneda_chubu_3",
    "name": "伊良湖沖空路",
    "type": "blue",
    "region": "chubu",
    "gx": -14,
    "gz": 20,
    "x": -50.4,
    "z": 72,
    "isAirRoute": true,
    "airStep": 2
  },
  {
    "id": "air_haneda_kansai_1",
    "name": "伊豆諸島空路",
    "type": "blue",
    "region": "kanto",
    "gx": 22,
    "gz": 26,
    "x": 79.2,
    "z": 93.6,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_haneda_kansai_2",
    "name": "黒潮東空路",
    "type": "card",
    "region": "chubu",
    "gx": 6,
    "gz": 26,
    "x": 21.6,
    "z": 93.6,
    "isAirRoute": true,
    "airStep": 4
  },
  {
    "id": "air_haneda_kansai_3",
    "name": "熊野灘空路",
    "type": "red",
    "region": "kansai",
    "gx": -14,
    "gz": 26,
    "x": -50.4,
    "z": 93.6,
    "isAirRoute": true,
    "airStep": 4
  },
  {
    "id": "air_haneda_kansai_4",
    "name": "紀伊水道空路",
    "type": "blue",
    "region": "kansai",
    "gx": -30,
    "gz": 26,
    "x": -108,
    "z": 93.6,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_kansai_naha_1",
    "name": "土佐沖空路",
    "type": "blue",
    "region": "shikoku",
    "gx": -30,
    "gz": 38,
    "x": -108,
    "z": 136.8,
    "isAirRoute": true,
    "airStep": 4
  },
  {
    "id": "air_kansai_naha_2",
    "name": "日向灘沖空路",
    "type": "card",
    "region": "kyushu",
    "gx": -50,
    "gz": 38,
    "x": -180,
    "z": 136.8,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_kansai_naha_3",
    "name": "黒潮南西空路",
    "type": "red",
    "region": "okinawa",
    "gx": -50,
    "gz": 56,
    "x": -180,
    "z": 201.6,
    "isAirRoute": true,
    "airStep": 2
  },
  {
    "id": "air_kansai_naha_4",
    "name": "南西諸島空路",
    "type": "blue",
    "region": "okinawa",
    "gx": -68,
    "gz": 56,
    "x": -244.8,
    "z": 201.6,
    "isAirRoute": true,
    "airStep": 1
  },
  {
    "id": "air_fukuoka_naha_1",
    "name": "玄界灘空路",
    "type": "blue",
    "region": "kyushu",
    "gx": -70,
    "gz": 12,
    "x": -252,
    "z": 43.2,
    "isAirRoute": true,
    "airStep": 1
  },
  {
    "id": "air_fukuoka_naha_2",
    "name": "対馬海峡空路",
    "type": "card",
    "region": "kyushu",
    "gx": -76,
    "gz": 12,
    "x": -273.6,
    "z": 43.2,
    "isAirRoute": true,
    "airStep": 2
  },
  {
    "id": "air_fukuoka_naha_3",
    "name": "五島沖空路",
    "type": "red",
    "region": "kyushu",
    "gx": -76,
    "gz": 26,
    "x": -273.6,
    "z": 93.6,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fukuoka_naha_4",
    "name": "東シナ海空路",
    "type": "card",
    "region": "okinawa",
    "gx": -76,
    "gz": 44,
    "x": -273.6,
    "z": 158.4,
    "isAirRoute": true,
    "airStep": 2
  },
  {
    "id": "nihonbashi",
    "name": "日本橋",
    "type": "property",
    "region": "kanto",
    "gx": 20,
    "gz": 2,
    "x": 72,
    "z": 7.2,
    "properties": [
      {
        "id": "nihon_1",
        "name": "老舗かつお節問屋",
        "category": "食品",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "nihon_2",
        "name": "日本銀行記念館",
        "category": "商業",
        "price": 18000,
        "rate": 0.09
      },
      {
        "id": "nihon_3",
        "name": "三越デパート本店",
        "category": "商業",
        "price": 42000,
        "rate": 0.05
      },
      {
        "id": "nihonbashi_4",
        "name": "日本橋コレド室町",
        "category": "商業",
        "price": 38000,
        "rate": 0.05
      },
      {
        "id": "nihonbashi_5",
        "name": "老舗かつお節本店",
        "category": "食品",
        "price": 6000,
        "rate": 0.14
      }
    ]
  },
  {
    "id": "ginza",
    "name": "銀座",
    "type": "property",
    "region": "kanto",
    "gx": 20,
    "gz": 6,
    "x": 72,
    "z": 21.6,
    "properties": [
      {
        "id": "ginza_1",
        "name": "銀座高級寿司店",
        "category": "食品",
        "price": 6000,
        "rate": 0.22
      },
      {
        "id": "ginza_2",
        "name": "和光時計台ビル",
        "category": "商業",
        "price": 35000,
        "rate": 0.06
      },
      {
        "id": "ginza_3",
        "name": "銀座シックス百貨",
        "category": "商業",
        "price": 68000,
        "rate": 0.04
      },
      {
        "id": "ginza_4",
        "name": "銀座歌舞伎座",
        "category": "観光",
        "price": 48000,
        "rate": 0.05
      },
      {
        "id": "ginza_5",
        "name": "銀座和光時計台",
        "category": "商業",
        "price": 70000,
        "rate": 0.04
      }
    ]
  },
  {
    "id": "yoyogi",
    "name": "代々木",
    "type": "blue",
    "region": "kanto",
    "gx": 10,
    "gz": 6,
    "x": 36,
    "z": 21.6
  },
  {
    "id": "roppongi",
    "name": "六本木",
    "type": "property",
    "region": "kanto",
    "gx": 12,
    "gz": 8,
    "x": 43.2,
    "z": 28.8,
    "properties": [
      {
        "id": "roppongi_1",
        "name": "ミッドタウン雑貨",
        "category": "商業",
        "price": 10000,
        "rate": 0.14
      },
      {
        "id": "roppongi_2",
        "name": "六本木森タワー",
        "category": "商業",
        "price": 52000,
        "rate": 0.05
      },
      {
        "id": "roppongi_3",
        "name": "現代アート美術館",
        "category": "観光",
        "price": 22000,
        "rate": 0.08
      },
      {
        "id": "roppongi_4",
        "name": "六本木ヒルズ展望台",
        "category": "観光",
        "price": 55000,
        "rate": 0.05
      },
      {
        "id": "roppongi_5",
        "name": "国立新美術館",
        "category": "観光",
        "price": 28000,
        "rate": 0.06
      }
    ]
  },
  {
    "id": "ebisu",
    "name": "恵比寿",
    "type": "property",
    "region": "kanto",
    "gx": 18,
    "gz": 8,
    "x": 64.8,
    "z": 28.8,
    "properties": [
      {
        "id": "ebisu_1",
        "name": "恵比寿ラーメン店",
        "category": "食品",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "ebisu_2",
        "name": "麦酒記念ビール園",
        "category": "食品",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "ebisu_3",
        "name": "ガーデンプレイス",
        "category": "商業",
        "price": 32000,
        "rate": 0.06
      },
      {
        "id": "ebisu_4",
        "name": "恵比寿ガーデンプレイス",
        "category": "商業",
        "price": 44000,
        "rate": 0.05
      },
      {
        "id": "ebisu_5",
        "name": "恵比寿麦酒記念館",
        "category": "食品",
        "price": 12000,
        "rate": 0.09
      }
    ]
  },
  {
    "id": "funabashi",
    "name": "船橋",
    "type": "property",
    "region": "kanto",
    "gx": 22,
    "gz": 4,
    "x": 79.2,
    "z": 14.4,
    "properties": [
      {
        "id": "funa_1",
        "name": "船橋ソースラーメン",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "funa_2",
        "name": "ふなっしー梨農園",
        "category": "農林",
        "price": 4000,
        "rate": 0.25
      },
      {
        "id": "funa_3",
        "name": "ららぽーと大型モール",
        "category": "商業",
        "price": 24000,
        "rate": 0.07
      }
    ]
  },
  {
    "id": "sakura_chiba",
    "name": "佐倉",
    "type": "red",
    "region": "kanto",
    "gx": 30,
    "gz": 4,
    "x": 108,
    "z": 14.4
  },
  {
    "id": "yokaichiba",
    "name": "匝瑳",
    "type": "blue",
    "region": "kanto",
    "gx": 34,
    "gz": 4,
    "x": 122.4,
    "z": 14.4
  },
  {
    "id": "otsuki",
    "name": "大月",
    "type": "card_shop",
    "region": "chubu",
    "gx": 0,
    "gz": 4,
    "x": 0,
    "z": 14.4
  },
  {
    "id": "tachikawa",
    "name": "立川",
    "type": "property",
    "region": "kanto",
    "gx": 6,
    "gz": 4,
    "x": 21.6,
    "z": 14.4,
    "properties": [
      {
        "id": "tachi_1",
        "name": "おでん・焼き鳥横丁",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "tachi_2",
        "name": "昭和記念公園",
        "category": "観光",
        "price": 8000,
        "rate": 0.13
      },
      {
        "id": "tachi_3",
        "name": "多摩モノレール商業館",
        "category": "商業",
        "price": 18000,
        "rate": 0.08
      }
    ]
  },
  {
    "id": "ome",
    "name": "青梅",
    "type": "blue",
    "region": "kanto",
    "gx": 4,
    "gz": 0,
    "x": 14.4,
    "z": 0
  },
  {
    "id": "hanno",
    "name": "飯能",
    "type": "card",
    "region": "kanto",
    "gx": 4,
    "gz": -2,
    "x": 14.4,
    "z": -7.2
  },
  {
    "id": "urawa",
    "name": "浦和",
    "type": "blue",
    "region": "kanto",
    "gx": 12,
    "gz": -4,
    "x": 43.2,
    "z": -14.4
  },
  {
    "id": "kitasenju",
    "name": "北千住",
    "type": "blue",
    "region": "kanto",
    "gx": 22,
    "gz": -4,
    "x": 79.2,
    "z": -14.4
  },
  {
    "id": "kasukabe",
    "name": "春日部",
    "type": "property",
    "region": "kanto",
    "gx": 12,
    "gz": -8,
    "x": 43.2,
    "z": -28.8,
    "properties": [
      {
        "id": "kasu_1",
        "name": "クレヨンお煎餅店",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "kasu_2",
        "name": "大凧あげ歴史館",
        "category": "観光",
        "price": 4000,
        "rate": 0.2
      },
      {
        "id": "kasu_3",
        "name": "地下神殿見学ツアー",
        "category": "観光",
        "price": 10000,
        "rate": 0.12
      }
    ]
  },
  {
    "id": "takara_kanto",
    "name": "宝くじ駅",
    "type": "takara",
    "region": "kanto",
    "gx": 12,
    "gz": -12,
    "x": 43.2,
    "z": -43.2
  },
  {
    "id": "ikaho",
    "name": "伊香保",
    "type": "property",
    "region": "kanto",
    "gx": 0,
    "gz": -12,
    "x": 0,
    "z": -43.2,
    "properties": [
      {
        "id": "ikaho_1",
        "name": "水沢うどん名店",
        "category": "食品",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "ikaho_2",
        "name": "湯の花まんじゅう",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "ikaho_3",
        "name": "石段街温泉旅館",
        "category": "観光",
        "price": 12000,
        "rate": 0.11
      }
    ]
  },
  {
    "id": "kasama",
    "name": "笠間",
    "type": "property",
    "region": "kanto",
    "gx": 30,
    "gz": -4,
    "x": 108,
    "z": -14.4,
    "properties": [
      {
        "id": "kasama_1",
        "name": "栗スイーツ工房",
        "category": "食品",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "kasama_2",
        "name": "笠間焼陶器市",
        "category": "工業",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "kasama_3",
        "name": "いなり門前通り",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      }
    ]
  },
  {
    "id": "takara_tokyo_south",
    "name": "宝くじ駅",
    "type": "takara",
    "region": "kanto",
    "gx": 6,
    "gz": 10,
    "x": 21.6,
    "z": 36
  },
  {
    "id": "shiroishi",
    "name": "白石",
    "type": "blue",
    "region": "tohoku",
    "gx": 22,
    "gz": -24,
    "x": 79.2,
    "z": -86.4
  },
  {
    "id": "zao",
    "name": "蔵王",
    "type": "property",
    "region": "tohoku",
    "gx": 18,
    "gz": -26,
    "x": 64.8,
    "z": -93.6,
    "properties": [
      {
        "id": "zao_1",
        "name": "ジンギスカン山荘",
        "category": "食品",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "zao_2",
        "name": "お釜・樹氷ゴンドラ",
        "category": "観光",
        "price": 10000,
        "rate": 0.12
      },
      {
        "id": "zao_3",
        "name": "硫黄温泉老舗宿",
        "category": "観光",
        "price": 12000,
        "rate": 0.11
      }
    ]
  },
  {
    "id": "shiogama",
    "name": "塩竈",
    "type": "property",
    "region": "tohoku",
    "gx": 26,
    "gz": -24,
    "x": 93.6,
    "z": -86.4,
    "properties": [
      {
        "id": "shio_1",
        "name": "本塩竈マグロ寿司",
        "category": "水産",
        "price": 3000,
        "rate": 0.4
      },
      {
        "id": "shio_2",
        "name": "藻塩スイーツ工房",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "shio_3",
        "name": "浦戸諸島遊覧船",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      }
    ]
  },
  {
    "id": "onagawa",
    "name": "女川",
    "type": "red",
    "region": "tohoku",
    "gx": 30,
    "gz": -26,
    "x": 108,
    "z": -93.6
  },
  {
    "id": "hiraizumi",
    "name": "平泉",
    "type": "property",
    "region": "tohoku",
    "gx": 26,
    "gz": -30,
    "x": 93.6,
    "z": -108,
    "properties": [
      {
        "id": "hira_1",
        "name": "弁慶もち本舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "hira_2",
        "name": "毛越寺庭園",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "hira_3",
        "name": "金色堂黄金文化館",
        "category": "観光",
        "price": 15000,
        "rate": 0.1
      }
    ]
  },
  {
    "id": "shizukuishi",
    "name": "岩泉",
    "type": "blue",
    "region": "tohoku",
    "gx": 26,
    "gz": -36,
    "x": 93.6,
    "z": -129.6
  },
  {
    "id": "takara_tohoku",
    "name": "宝くじ駅",
    "type": "takara",
    "region": "tohoku",
    "gx": 30,
    "gz": -36,
    "x": 108,
    "z": -129.6
  },
  {
    "id": "misawa",
    "name": "三沢",
    "type": "property",
    "region": "tohoku",
    "gx": 26,
    "gz": -38,
    "x": 93.6,
    "z": -136.8,
    "properties": [
      {
        "id": "misawa_1",
        "name": "北寄貝ほっき丼店",
        "category": "水産",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "misawa_2",
        "name": "航空科学館",
        "category": "観光",
        "price": 9000,
        "rate": 0.13
      },
      {
        "id": "misawa_3",
        "name": "ごぼう特産農園",
        "category": "農林",
        "price": 4000,
        "rate": 0.22
      }
    ]
  },
  {
    "id": "noheji",
    "name": "野辺地",
    "type": "red",
    "region": "tohoku",
    "gx": 30,
    "gz": -38,
    "x": 108,
    "z": -136.8
  },
  {
    "id": "kuroishi",
    "name": "黒石",
    "type": "property",
    "region": "tohoku",
    "gx": 22,
    "gz": -38,
    "x": 79.2,
    "z": -136.8,
    "properties": [
      {
        "id": "kuro_1",
        "name": "つゆ焼きそば発祥店",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "kuro_2",
        "name": "中町こみせ通り酒蔵",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "kuro_3",
        "name": "津軽こけし館",
        "category": "観光",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "kuro_4",
        "name": "津軽ブランドりんご園",
        "category": "農林",
        "price": 8000,
        "rate": 0.14
      }
    ]
  },
  {
    "id": "tsugaru",
    "name": "つがる",
    "type": "card",
    "region": "tohoku",
    "gx": 18,
    "gz": -38,
    "x": 64.8,
    "z": -136.8
  },
  {
    "id": "omagarib",
    "name": "大曲",
    "type": "blue",
    "region": "tohoku",
    "gx": 18,
    "gz": -32,
    "x": 64.8,
    "z": -115.2
  },
  {
    "id": "tazawako",
    "name": "田沢湖",
    "type": "red",
    "region": "tohoku",
    "gx": 22,
    "gz": -32,
    "x": 79.2,
    "z": -115.2
  },
  {
    "id": "esashi",
    "name": "江差",
    "type": "property",
    "region": "hokkaido",
    "gx": 26,
    "gz": -48,
    "x": 93.6,
    "z": -172.8,
    "properties": [
      {
        "id": "esashi_1",
        "name": "にしんそば本舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "esashi_2",
        "name": "追分文化会館",
        "category": "観光",
        "price": 4000,
        "rate": 0.2
      },
      {
        "id": "esashi_3",
        "name": "開陽丸記念船",
        "category": "観光",
        "price": 7000,
        "rate": 0.14
      }
    ]
  },
  {
    "id": "toyako",
    "name": "洞爺湖",
    "type": "property",
    "region": "hokkaido",
    "gx": 26,
    "gz": -50,
    "x": 93.6,
    "z": -180,
    "properties": [
      {
        "id": "toya_1",
        "name": "わかさいも本舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "toya_2",
        "name": "洞爺湖温泉リゾート",
        "category": "観光",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "toya_3",
        "name": "有珠山ロープウェイ",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      }
    ]
  },
  {
    "id": "shiraoi",
    "name": "白老",
    "type": "blue",
    "region": "hokkaido",
    "gx": 30,
    "gz": -50,
    "x": 108,
    "z": -180
  },
  {
    "id": "shizunai",
    "name": "静内",
    "type": "property",
    "region": "hokkaido",
    "gx": 42,
    "gz": -50,
    "x": 151.2,
    "z": -180,
    "properties": [
      {
        "id": "shizu_n1",
        "name": "日高昆布加工場",
        "category": "水産",
        "price": 3000,
        "rate": 0.3
      },
      {
        "id": "shizu_n2",
        "name": "サラブレッド牧場",
        "category": "農林",
        "price": 14000,
        "rate": 0.1
      },
      {
        "id": "shizu_n3",
        "name": "二十間道路桜並木",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      }
    ]
  },
  {
    "id": "teine",
    "name": "手稲",
    "type": "blue",
    "region": "hokkaido",
    "gx": 26,
    "gz": -54,
    "x": 93.6,
    "z": -194.4
  },
  {
    "id": "takara_hokkaido",
    "name": "宝くじ駅",
    "type": "takara",
    "region": "hokkaido",
    "gx": 32,
    "gz": -56,
    "x": 115.2,
    "z": -201.6
  },
  {
    "id": "kuriyama",
    "name": "栗山",
    "type": "red",
    "region": "hokkaido",
    "gx": 34,
    "gz": -56,
    "x": 122.4,
    "z": -201.6
  },
  {
    "id": "otofuke",
    "name": "音更",
    "type": "blue",
    "region": "hokkaido",
    "gx": 46,
    "gz": -54,
    "x": 165.6,
    "z": -194.4
  },
  {
    "id": "kamui",
    "name": "神居古潭",
    "type": "red",
    "region": "hokkaido",
    "gx": 32,
    "gz": -60,
    "x": 115.2,
    "z": -216
  },
  {
    "id": "asahikawa_w",
    "name": "上川ヘリポート",
    "type": "heliport",
    "region": "hokkaido",
    "gx": 34,
    "gz": -60,
    "x": 122.4,
    "z": -216
  },
  {
    "id": "otowi",
    "name": "音威子府",
    "type": "card_shop",
    "region": "hokkaido",
    "gx": 28,
    "gz": -62,
    "x": 100.8,
    "z": -223.2
  },
  {
    "id": "yubetsu",
    "name": "湧別",
    "type": "red",
    "region": "hokkaido",
    "gx": 42,
    "gz": -62,
    "x": 151.2,
    "z": -223.2
  },
  {
    "id": "saroma",
    "name": "サロマ湖",
    "type": "property",
    "region": "hokkaido",
    "gx": 46,
    "gz": -62,
    "x": 165.6,
    "z": -223.2,
    "properties": [
      {
        "id": "saroma_1",
        "name": "サロマホタテ養殖場",
        "category": "水産",
        "price": 5000,
        "rate": 0.2
      },
      {
        "id": "saroma_2",
        "name": "オホーツク夕陽岬",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "saroma_3",
        "name": "牡蠣小屋食堂",
        "category": "食品",
        "price": 2000,
        "rate": 0.55
      }
    ]
  },
  {
    "id": "bihoro",
    "name": "美幌",
    "type": "blue",
    "region": "hokkaido",
    "gx": 50,
    "gz": -60,
    "x": 180,
    "z": -216
  },
  {
    "id": "kawakami_shari",
    "name": "知床斜里",
    "type": "red",
    "region": "hokkaido",
    "gx": 54,
    "gz": -60,
    "x": 194.4,
    "z": -216
  },
  {
    "id": "utoro",
    "name": "ウトロ",
    "type": "nice_card",
    "region": "hokkaido",
    "gx": 56,
    "gz": -60,
    "x": 201.6,
    "z": -216
  },
  {
    "id": "shibata",
    "name": "新発田",
    "type": "blue",
    "region": "chubu",
    "gx": 8,
    "gz": -24,
    "x": 28.8,
    "z": -86.4
  },
  {
    "id": "kamo",
    "name": "加茂",
    "type": "blue",
    "region": "chubu",
    "gx": 10,
    "gz": -18,
    "x": 36,
    "z": -64.8
  },
  {
    "id": "izumozaki",
    "name": "出雲崎",
    "type": "card",
    "region": "chubu",
    "gx": 4,
    "gz": -18,
    "x": 14.4,
    "z": -64.8
  },
  {
    "id": "naoetsu",
    "name": "直江津",
    "type": "blue",
    "region": "chubu",
    "gx": 0,
    "gz": -18,
    "x": 0,
    "z": -64.8
  },
  {
    "id": "tokamachi",
    "name": "十日町",
    "type": "property",
    "region": "chubu",
    "gx": 4,
    "gz": -14,
    "x": 14.4,
    "z": -50.4,
    "properties": [
      {
        "id": "toka_1",
        "name": "へぎそば名店",
        "category": "食品",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "toka_2",
        "name": "美人林ブナの森",
        "category": "観光",
        "price": 5000,
        "rate": 0.18
      },
      {
        "id": "toka_3",
        "name": "星峠の棚田米",
        "category": "農林",
        "price": 6000,
        "rate": 0.16
      }
    ]
  },
  {
    "id": "doai",
    "name": "土合",
    "type": "card",
    "region": "kanto",
    "gx": 8,
    "gz": -14,
    "x": 28.8,
    "z": -50.4
  },
  {
    "id": "myoko",
    "name": "妙高高原",
    "type": "blue",
    "region": "chubu",
    "gx": 0,
    "gz": -14,
    "x": 0,
    "z": -50.4
  },
  {
    "id": "nakano_nagano",
    "name": "信州中野",
    "type": "red",
    "region": "chubu",
    "gx": -4,
    "gz": -14,
    "x": -14.4,
    "z": -50.4
  },
  {
    "id": "hakuba",
    "name": "白馬",
    "type": "property",
    "region": "chubu",
    "gx": -8,
    "gz": -14,
    "x": -28.8,
    "z": -50.4,
    "properties": [
      {
        "id": "hakuba_1",
        "name": "北アルプス山小屋",
        "category": "観光",
        "price": 4000,
        "rate": 0.24
      },
      {
        "id": "hakuba_2",
        "name": "白馬八方スキー場",
        "category": "観光",
        "price": 14000,
        "rate": 0.1
      },
      {
        "id": "hakuba_3",
        "name": "信州ブルーベリー園",
        "category": "農林",
        "price": 3000,
        "rate": 0.28
      }
    ]
  },
  {
    "id": "chikuma",
    "name": "千曲",
    "type": "property",
    "region": "chubu",
    "gx": -6,
    "gz": -12,
    "x": -21.6,
    "z": -43.2,
    "properties": [
      {
        "id": "chikuma_1",
        "name": "あんずの里菓子店",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "chikuma_2",
        "name": "戸倉上山田温泉",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "chikuma_3",
        "name": "姨捨の棚田米蔵",
        "category": "農林",
        "price": 5000,
        "rate": 0.18
      }
    ]
  },
  {
    "id": "komoro",
    "name": "小諸",
    "type": "blue",
    "region": "chubu",
    "gx": -4,
    "gz": -8,
    "x": -14.4,
    "z": -28.8
  },
  {
    "id": "azumino",
    "name": "安曇野",
    "type": "blue",
    "region": "chubu",
    "gx": -6,
    "gz": -6,
    "x": -21.6,
    "z": -21.6
  },
  {
    "id": "shiojiri",
    "name": "塩尻",
    "type": "red",
    "region": "chubu",
    "gx": -6,
    "gz": -2,
    "x": -21.6,
    "z": -7.2
  },
  {
    "id": "chino",
    "name": "茅野",
    "type": "blue",
    "region": "chubu",
    "gx": -6,
    "gz": 2,
    "x": -21.6,
    "z": 7.2
  },
  {
    "id": "komagane",
    "name": "駒ヶ根",
    "type": "property",
    "region": "chubu",
    "gx": -6,
    "gz": 6,
    "x": -21.6,
    "z": 21.6,
    "properties": [
      {
        "id": "koma_1",
        "name": "ソースかつ丼老舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "koma_2",
        "name": "千畳敷ロープウェイ",
        "category": "観光",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "koma_3",
        "name": "高原マルス蒸留所",
        "category": "食品",
        "price": 6000,
        "rate": 0.16
      }
    ]
  },
  {
    "id": "tenryu",
    "name": "天竜",
    "type": "card",
    "region": "chubu",
    "gx": -6,
    "gz": 10,
    "x": -21.6,
    "z": 36
  },
  {
    "id": "narai",
    "name": "奈良井宿",
    "type": "red",
    "region": "chubu",
    "gx": -8,
    "gz": 0,
    "x": -28.8,
    "z": 0
  },
  {
    "id": "nakatsugawa",
    "name": "中津川",
    "type": "property",
    "region": "chubu",
    "gx": -10,
    "gz": 2,
    "x": -36,
    "z": 7.2,
    "properties": [
      {
        "id": "naka_g1",
        "name": "栗きんとん老舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.6
      },
      {
        "id": "naka_g2",
        "name": "馬籠宿茶屋",
        "category": "観光",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "naka_g3",
        "name": "木曽路ヒノキ製材",
        "category": "農林",
        "price": 7000,
        "rate": 0.15
      }
    ]
  },
  {
    "id": "toyota",
    "name": "豊田",
    "type": "property",
    "region": "chubu",
    "gx": -10,
    "gz": 6,
    "x": -36,
    "z": 21.6,
    "properties": [
      {
        "id": "toyota_1",
        "name": "自動車テストコース",
        "category": "工業",
        "price": 24000,
        "rate": 0.07
      },
      {
        "id": "toyota_2",
        "name": "世界最大自動車工場",
        "category": "工業",
        "price": 72000,
        "rate": 0.04
      },
      {
        "id": "toyota_3",
        "name": "香嵐渓もみじ茶屋",
        "category": "観光",
        "price": 4000,
        "rate": 0.22
      }
    ]
  },
  {
    "id": "inuyama",
    "name": "犬山",
    "type": "property",
    "region": "chubu",
    "gx": -12,
    "gz": 4,
    "x": -43.2,
    "z": 14.4,
    "properties": [
      {
        "id": "inuyama_1",
        "name": "国宝犬山城下町",
        "category": "観光",
        "price": 9000,
        "rate": 0.13
      },
      {
        "id": "inuyama_2",
        "name": "明治村博物館",
        "category": "観光",
        "price": 11000,
        "rate": 0.11
      },
      {
        "id": "inuyama_3",
        "name": "げんこつ飴本舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      }
    ]
  },
  {
    "id": "ichinomiya",
    "name": "一宮",
    "type": "blue",
    "region": "chubu",
    "gx": -14,
    "gz": 6,
    "x": -50.4,
    "z": 21.6
  },
  {
    "id": "tokoname",
    "name": "常滑",
    "type": "red",
    "region": "chubu",
    "gx": -14,
    "gz": 10,
    "x": -50.4,
    "z": 36
  },
  {
    "id": "gamagori",
    "name": "蒲郡",
    "type": "property",
    "region": "chubu",
    "gx": -12,
    "gz": 12,
    "x": -43.2,
    "z": 43.2,
    "properties": [
      {
        "id": "gama_1",
        "name": "蒲郡みかん農園",
        "category": "農林",
        "price": 3000,
        "rate": 0.28
      },
      {
        "id": "gama_2",
        "name": "ラグーナ海辺パーク",
        "category": "観光",
        "price": 11000,
        "rate": 0.11
      },
      {
        "id": "gama_3",
        "name": "あさりうどん食堂",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      }
    ]
  },
  {
    "id": "hamanako",
    "name": "浜名湖周遊",
    "type": "shuyu_station",
    "region": "chubu",
    "gx": -8,
    "gz": 12,
    "x": -28.8,
    "z": 43.2
  },
  {
    "id": "iwata",
    "name": "磐田",
    "type": "blue",
    "region": "chubu",
    "gx": -4,
    "gz": 12,
    "x": -14.4,
    "z": 43.2
  },
  {
    "id": "minobu",
    "name": "身延",
    "type": "red",
    "region": "chubu",
    "gx": -2,
    "gz": 10,
    "x": -7.2,
    "z": 36
  },
  {
    "id": "unazuki",
    "name": "宇奈月",
    "type": "property",
    "region": "chubu",
    "gx": -4,
    "gz": -18,
    "x": -14.4,
    "z": -64.8,
    "properties": [
      {
        "id": "una_1",
        "name": "黒部峡谷トロッコ",
        "category": "観光",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "una_2",
        "name": "宇奈月温泉ホテル",
        "category": "観光",
        "price": 10000,
        "rate": 0.12
      },
      {
        "id": "una_3",
        "name": "名水地ビール館",
        "category": "食品",
        "price": 3000,
        "rate": 0.28
      }
    ]
  },
  {
    "id": "uozu",
    "name": "魚津",
    "type": "blue",
    "region": "chubu",
    "gx": -8,
    "gz": -18,
    "x": -28.8,
    "z": -64.8
  },
  {
    "id": "himi",
    "name": "氷見",
    "type": "property",
    "region": "chubu",
    "gx": -12,
    "gz": -18,
    "x": -43.2,
    "z": -64.8,
    "properties": [
      {
        "id": "himi_1",
        "name": "ひみ寒ぶり漁港",
        "category": "水産",
        "price": 6000,
        "rate": 0.18
      },
      {
        "id": "himi_2",
        "name": "氷見うどん製麺所",
        "category": "食品",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "himi_3",
        "name": "藤子まんがギャラリー",
        "category": "観光",
        "price": 7000,
        "rate": 0.15
      }
    ]
  },
  {
    "id": "noto_ana",
    "name": "穴水",
    "type": "card_shop",
    "region": "chubu",
    "gx": -14,
    "gz": -20,
    "x": -50.4,
    "z": -72
  },
  {
    "id": "hakui",
    "name": "羽咋",
    "type": "blue",
    "region": "chubu",
    "gx": -14,
    "gz": -16,
    "x": -50.4,
    "z": -57.6
  },
  {
    "id": "chayagai",
    "name": "茶屋街",
    "type": "property",
    "region": "chubu",
    "gx": -14,
    "gz": -12,
    "x": -50.4,
    "z": -43.2,
    "properties": [
      {
        "id": "chaya_1",
        "name": "ひがし茶屋街甘味処",
        "category": "食品",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "chaya_2",
        "name": "金箔工芸ギャラリー",
        "category": "工業",
        "price": 5000,
        "rate": 0.2
      },
      {
        "id": "chaya_3",
        "name": "古都和傘工房",
        "category": "観光",
        "price": 7000,
        "rate": 0.15
      }
    ]
  },
  {
    "id": "kaga_onsen",
    "name": "加賀温泉",
    "type": "property",
    "region": "chubu",
    "gx": -16,
    "gz": -10,
    "x": -57.6,
    "z": -36,
    "properties": [
      {
        "id": "kaga_1",
        "name": "山代温泉旅館",
        "category": "観光",
        "price": 10000,
        "rate": 0.12
      },
      {
        "id": "kaga_2",
        "name": "九谷焼絵付け堂",
        "category": "工業",
        "price": 4000,
        "rate": 0.25
      },
      {
        "id": "kaga_3",
        "name": "カニ鍋割烹店",
        "category": "水産",
        "price": 4000,
        "rate": 0.22
      }
    ]
  },
  {
    "id": "gokayama",
    "name": "五箇山",
    "type": "blue",
    "region": "chubu",
    "gx": -10,
    "gz": -12,
    "x": -36,
    "z": -43.2
  },
  {
    "id": "takara_chubu",
    "name": "宝くじ駅",
    "type": "takara",
    "region": "chubu",
    "gx": -10,
    "gz": -8,
    "x": -36,
    "z": -28.8
  },
  {
    "id": "seki",
    "name": "関",
    "type": "card",
    "region": "chubu",
    "gx": -14,
    "gz": -2,
    "x": -50.4,
    "z": -7.2
  },
  {
    "id": "mino",
    "name": "美濃",
    "type": "blue",
    "region": "chubu",
    "gx": -14,
    "gz": 2,
    "x": -50.4,
    "z": 7.2
  },
  {
    "id": "obama",
    "name": "小浜",
    "type": "property",
    "region": "chubu",
    "gx": -20,
    "gz": 0,
    "x": -72,
    "z": 0,
    "properties": [
      {
        "id": "obama_1",
        "name": "焼き鯖寿司本舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "obama_2",
        "name": "若狭塗箸工房",
        "category": "工業",
        "price": 4000,
        "rate": 0.25
      },
      {
        "id": "obama_3",
        "name": "蘇洞門遊覧船",
        "category": "観光",
        "price": 7000,
        "rate": 0.14
      }
    ]
  },
  {
    "id": "nagahama",
    "name": "長浜",
    "type": "property",
    "region": "kansai",
    "gx": -18,
    "gz": 2,
    "x": -64.8,
    "z": 7.2,
    "properties": [
      {
        "id": "naga_h1",
        "name": "黒壁ガラス館",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "naga_h2",
        "name": "焼鯖そうめん店",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "naga_h3",
        "name": "琵琶湖汽船埠頭",
        "category": "観光",
        "price": 9000,
        "rate": 0.13
      }
    ]
  },
  {
    "id": "azuchi",
    "name": "近江八幡",
    "type": "blue",
    "region": "kansai",
    "gx": -18,
    "gz": 6,
    "x": -64.8,
    "z": 21.6
  },
  {
    "id": "ogaki",
    "name": "大垣",
    "type": "red",
    "region": "chubu",
    "gx": -16,
    "gz": 4,
    "x": -57.6,
    "z": 14.4
  },
  {
    "id": "kusatsu_shiga",
    "name": "草津(滋)",
    "type": "blue",
    "region": "kansai",
    "gx": -20,
    "gz": 4,
    "x": -72,
    "z": 14.4
  },
  {
    "id": "suita",
    "name": "吹田",
    "type": "property",
    "region": "kansai",
    "gx": -26,
    "gz": 6,
    "x": -93.6,
    "z": 21.6,
    "properties": [
      {
        "id": "suita_1",
        "name": "太陽の塔記念公園",
        "category": "観光",
        "price": 14000,
        "rate": 0.1
      },
      {
        "id": "suita_2",
        "name": "市立サッカー球場",
        "category": "観光",
        "price": 18000,
        "rate": 0.08
      },
      {
        "id": "suita_3",
        "name": "北摂クラフトビール",
        "category": "食品",
        "price": 4000,
        "rate": 0.22
      }
    ]
  },
  {
    "id": "kadoma",
    "name": "門真",
    "type": "property",
    "region": "kansai",
    "gx": -24,
    "gz": 8,
    "x": -86.4,
    "z": 28.8,
    "properties": [
      {
        "id": "kadoma_1",
        "name": "パナソニック電器工場",
        "category": "工業",
        "price": 55000,
        "rate": 0.05
      },
      {
        "id": "kadoma_2",
        "name": "れんこん名物食堂",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "kadoma_3",
        "name": "門真アウトレット",
        "category": "商業",
        "price": 18000,
        "rate": 0.08
      }
    ]
  },
  {
    "id": "sakai",
    "name": "堺",
    "type": "property",
    "region": "kansai",
    "gx": -24,
    "gz": 10,
    "x": -86.4,
    "z": 36,
    "properties": [
      {
        "id": "sakai_1",
        "name": "堺打刃物工房",
        "category": "工業",
        "price": 5000,
        "rate": 0.2
      },
      {
        "id": "sakai_2",
        "name": "百舌鳥古墳展望館",
        "category": "観光",
        "price": 9000,
        "rate": 0.13
      },
      {
        "id": "sakai_3",
        "name": "くるみ餅老舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      }
    ]
  },
  {
    "id": "takara_kansai",
    "name": "宝くじ駅",
    "type": "takara",
    "region": "kansai",
    "gx": -20,
    "gz": 10,
    "x": -72,
    "z": 36
  },
  {
    "id": "koka",
    "name": "甲賀",
    "type": "property",
    "region": "kansai",
    "gx": -20,
    "gz": 8,
    "x": -72,
    "z": 28.8,
    "properties": [
      {
        "id": "koka_1",
        "name": "甲賀忍者からくり屋敷",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "koka_2",
        "name": "信楽焼たぬき工房",
        "category": "工業",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "koka_3",
        "name": "土山銘茶園",
        "category": "農林",
        "price": 4000,
        "rate": 0.24
      }
    ]
  },
  {
    "id": "arashiyama",
    "name": "嵐山",
    "type": "property",
    "region": "kansai",
    "gx": -28,
    "gz": 4,
    "x": -100.8,
    "z": 14.4,
    "properties": [
      {
        "id": "ara_1",
        "name": "渡月橋湯豆腐店",
        "category": "食品",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "ara_2",
        "name": "嵯峨野トロッコ列車",
        "category": "観光",
        "price": 9000,
        "rate": 0.13
      },
      {
        "id": "ara_3",
        "name": "竹林人力車案内所",
        "category": "観光",
        "price": 5000,
        "rate": 0.18
      }
    ]
  },
  {
    "id": "arima",
    "name": "有馬温泉",
    "type": "property",
    "region": "kansai",
    "gx": -30,
    "gz": 6,
    "x": -108,
    "z": 21.6,
    "properties": [
      {
        "id": "arima_1",
        "name": "炭酸煎餅本舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "arima_2",
        "name": "金泉・銀泉老舗旅館",
        "category": "観光",
        "price": 18000,
        "rate": 0.09
      },
      {
        "id": "arima_3",
        "name": "六甲ロープウェイ",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      }
    ]
  },
  {
    "id": "sasayama",
    "name": "篠山",
    "type": "blue",
    "region": "kansai",
    "gx": -30,
    "gz": -2,
    "x": -108,
    "z": -7.2
  },
  {
    "id": "sandacity",
    "name": "三田",
    "type": "red",
    "region": "kansai",
    "gx": -30,
    "gz": 2,
    "x": -108,
    "z": 7.2
  },
  {
    "id": "kumano",
    "name": "熊野本宮",
    "type": "property",
    "region": "kansai",
    "gx": -24,
    "gz": 22,
    "x": -86.4,
    "z": 79.2,
    "properties": [
      {
        "id": "kuma_n1",
        "name": "めはり高菜店",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "kuma_n2",
        "name": "熊野杉木材林",
        "category": "農林",
        "price": 5000,
        "rate": 0.18
      },
      {
        "id": "kuma_n3",
        "name": "川湯温泉千人風呂",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      }
    ]
  },
  {
    "id": "daisen",
    "name": "大山",
    "type": "card",
    "region": "chugoku",
    "gx": -44,
    "gz": -4,
    "x": -158.4,
    "z": -14.4
  },
  {
    "id": "iwami_ginzan",
    "name": "石見銀山",
    "type": "property",
    "region": "chugoku",
    "gx": -54,
    "gz": -2,
    "x": -194.4,
    "z": -7.2,
    "properties": [
      {
        "id": "ginzan_1",
        "name": "世界遺産銀山坑道",
        "category": "観光",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "ginzan_2",
        "name": "大森町レトロカフェ",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "ginzan_3",
        "name": "山陰和紙工房",
        "category": "工業",
        "price": 4000,
        "rate": 0.24
      }
    ]
  },
  {
    "id": "uno",
    "name": "宇野",
    "type": "blue",
    "region": "chugoku",
    "gx": -38,
    "gz": 6,
    "x": -136.8,
    "z": 21.6
  },
  {
    "id": "mihara",
    "name": "三原",
    "type": "property",
    "region": "chugoku",
    "gx": -46,
    "gz": 6,
    "x": -165.6,
    "z": 21.6,
    "properties": [
      {
        "id": "mihara_1",
        "name": "三原タコ天ぷら店",
        "category": "水産",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "mihara_2",
        "name": "くりーむパン本舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "mihara_3",
        "name": "瀬戸内交通空港線",
        "category": "商業",
        "price": 11000,
        "rate": 0.11
      }
    ]
  },
  {
    "id": "takara_chugoku",
    "name": "宝くじ駅",
    "type": "takara",
    "region": "chugoku",
    "gx": -50,
    "gz": 6,
    "x": -180,
    "z": 21.6
  },
  {
    "id": "miyajima",
    "name": "宮島",
    "type": "property",
    "region": "chugoku",
    "gx": -52,
    "gz": 12,
    "x": -187.2,
    "z": 43.2,
    "properties": [
      {
        "id": "miya_j1",
        "name": "焼きがき屋台",
        "category": "水産",
        "price": 2000,
        "rate": 0.6
      },
      {
        "id": "miya_j2",
        "name": "あなごめし老舗",
        "category": "食品",
        "price": 3000,
        "rate": 0.4
      },
      {
        "id": "miya_j3",
        "name": "弥山ロープウェイ",
        "category": "観光",
        "price": 9000,
        "rate": 0.13
      }
    ]
  },
  {
    "id": "shunan",
    "name": "周南",
    "type": "property",
    "region": "chugoku",
    "gx": -56,
    "gz": 12,
    "x": -201.6,
    "z": 43.2,
    "properties": [
      {
        "id": "shunan_1",
        "name": "ふぐ雑炊食堂",
        "category": "水産",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "shunan_2",
        "name": "瀬戸内石油化学工場",
        "category": "工業",
        "price": 34000,
        "rate": 0.05
      },
      {
        "id": "shunan_3",
        "name": "徳山動物園",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      }
    ]
  },
  {
    "id": "seto_ohashi",
    "name": "瀬戸大橋",
    "type": "blue",
    "region": "shikoku",
    "gx": -38,
    "gz": 10,
    "x": -136.8,
    "z": 36
  },
  {
    "id": "marugame",
    "name": "丸亀",
    "type": "red",
    "region": "shikoku",
    "gx": -40,
    "gz": 14,
    "x": -144,
    "z": 50.4
  },
  {
    "id": "oboke",
    "name": "大歩危ダビング",
    "type": "dubbing_station",
    "region": "shikoku",
    "gx": -42,
    "gz": 16,
    "x": -151.2,
    "z": 57.6
  },
  {
    "id": "takara_shikoku",
    "name": "宝くじ駅",
    "type": "takara",
    "region": "shikoku",
    "gx": -42,
    "gz": 18,
    "x": -151.2,
    "z": 64.8
  },
  {
    "id": "iyo_ozu",
    "name": "大洲",
    "type": "property",
    "region": "shikoku",
    "gx": -50,
    "gz": 18,
    "x": -180,
    "z": 64.8,
    "properties": [
      {
        "id": "ozu_1",
        "name": "大洲いもたき屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "ozu_2",
        "name": "肱川うかい遊覧船",
        "category": "観光",
        "price": 5000,
        "rate": 0.18
      },
      {
        "id": "ozu_3",
        "name": "臥龍山荘庭園",
        "category": "観光",
        "price": 7000,
        "rate": 0.14
      }
    ]
  },
  {
    "id": "sukumo",
    "name": "宿毛",
    "type": "blue",
    "region": "shikoku",
    "gx": -46,
    "gz": 20,
    "x": -165.6,
    "z": 72
  },
  {
    "id": "ashizuri",
    "name": "足摺岬",
    "type": "property",
    "region": "shikoku",
    "gx": -44,
    "gz": 20,
    "x": -158.4,
    "z": 72,
    "properties": [
      {
        "id": "ashi_1",
        "name": "清水さば刺身店",
        "category": "水産",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "ashi_2",
        "name": "ジョン万次郎記念館",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "ashi_3",
        "name": "竜串海中展望塔",
        "category": "観光",
        "price": 8000,
        "rate": 0.13
      }
    ]
  },
  {
    "id": "munakata",
    "name": "宗像",
    "type": "blue",
    "region": "kyushu",
    "gx": -62,
    "gz": 14,
    "x": -223.2,
    "z": 50.4
  },
  {
    "id": "dazaifu",
    "name": "太宰府",
    "type": "property",
    "region": "kyushu",
    "gx": -64,
    "gz": 18,
    "x": -230.4,
    "z": 64.8,
    "properties": [
      {
        "id": "dazai_1",
        "name": "梅ヶ枝餅参道店",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "dazai_2",
        "name": "九州国立博物館",
        "category": "観光",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "dazai_3",
        "name": "天満宮門前茶屋",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      }
    ]
  },
  {
    "id": "minami_aso",
    "name": "南阿蘇",
    "type": "property",
    "region": "kyushu",
    "gx": -62,
    "gz": 24,
    "x": -223.2,
    "z": 86.4,
    "properties": [
      {
        "id": "maso_1",
        "name": "あか牛丼専門店",
        "category": "食品",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "maso_2",
        "name": "トロッコ南阿蘇鉄道",
        "category": "観光",
        "price": 7000,
        "rate": 0.15
      },
      {
        "id": "maso_3",
        "name": "白川水源ミネラル水",
        "category": "食品",
        "price": 5000,
        "rate": 0.18
      }
    ]
  },
  {
    "id": "misumi",
    "name": "三角",
    "type": "blue",
    "region": "kyushu",
    "gx": -66,
    "gz": 24,
    "x": -237.6,
    "z": 86.4
  },
  {
    "id": "takara_kyushu",
    "name": "宝くじ駅",
    "type": "takara",
    "region": "kyushu",
    "gx": -62,
    "gz": 26,
    "x": -223.2,
    "z": 93.6
  },
  {
    "id": "chiran",
    "name": "知覧",
    "type": "property",
    "region": "kyushu",
    "gx": -62,
    "gz": 32,
    "x": -223.2,
    "z": 115.2,
    "properties": [
      {
        "id": "chiran_1",
        "name": "知覧茶直売園",
        "category": "農林",
        "price": 4000,
        "rate": 0.25
      },
      {
        "id": "chiran_2",
        "name": "武家屋敷庭園",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "chiran_3",
        "name": "黒さつま鶏料理店",
        "category": "食品",
        "price": 2000,
        "rate": 0.55
      }
    ]
  },
  {
    "id": "tojinbo",
    "name": "東尋坊",
    "type": "property",
    "region": "chubu",
    "gx": -20,
    "gz": -8,
    "x": -72,
    "z": -28.8,
    "properties": [
      {
        "id": "tojin_1",
        "name": "越前甘えび丼屋",
        "category": "水産",
        "price": 2000,
        "rate": 0.45
      },
      {
        "id": "tojin_2",
        "name": "東尋坊遊覧船",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "tojin_3",
        "name": "崖っぷち展望タワー",
        "category": "観光",
        "price": 8000,
        "rate": 0.13
      }
    ]
  },
  {
    "id": "sabae",
    "name": "鯖江",
    "type": "property",
    "region": "chubu",
    "gx": -20,
    "gz": -4,
    "x": -72,
    "z": -14.4,
    "properties": [
      {
        "id": "sabae_1",
        "name": "めがねミュージアム",
        "category": "工業",
        "price": 6000,
        "rate": 0.18
      },
      {
        "id": "sabae_2",
        "name": "眼鏡フレームメガ工場",
        "category": "工業",
        "price": 18000,
        "rate": 0.08
      },
      {
        "id": "sabae_3",
        "name": "越前漆器工房",
        "category": "工業",
        "price": 4000,
        "rate": 0.22
      }
    ]
  },
  {
    "id": "daiba",
    "name": "お台場",
    "type": "property",
    "region": "kanto",
    "gx": 22,
    "gz": 6,
    "x": 79.2,
    "z": 21.6,
    "properties": [
      {
        "id": "daiba_1",
        "name": "レインボー展望台",
        "category": "観光",
        "price": 10000,
        "rate": 0.12
      },
      {
        "id": "daiba_2",
        "name": "臨海テレビ局本社",
        "category": "商業",
        "price": 45000,
        "rate": 0.05
      },
      {
        "id": "daiba_3",
        "name": "海浜公園観覧車",
        "category": "観光",
        "price": 16000,
        "rate": 0.09
      }
    ]
  },
  {
    "id": "oga",
    "name": "男鹿",
    "type": "property",
    "region": "tohoku",
    "gx": 10,
    "gz": -32,
    "x": 36,
    "z": -115.2,
    "properties": [
      {
        "id": "oga_1",
        "name": "なまはげ伝承館",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "oga_2",
        "name": "男鹿しょっつる鍋",
        "category": "水産",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "oga_3",
        "name": "ゴジラ岩海岸公園",
        "category": "観光",
        "price": 4000,
        "rate": 0.2
      }
    ],
    "isPort": true
  },
  {
    "id": "kitakata",
    "name": "喜多方",
    "type": "property",
    "region": "tohoku",
    "gx": 16,
    "gz": -24,
    "x": 57.6,
    "z": -86.4,
    "properties": [
      {
        "id": "kita_1",
        "name": "朝ラー喜多方ラーメン",
        "category": "食品",
        "price": 1000,
        "rate": 0.8
      },
      {
        "id": "kita_2",
        "name": "蔵のまち味噌蔵",
        "category": "食品",
        "price": 4000,
        "rate": 0.24
      },
      {
        "id": "kita_3",
        "name": "飯豊山そば処",
        "category": "農林",
        "price": 4000,
        "rate": 0.2
      }
    ]
  },
  {
    "id": "towadako",
    "name": "十和田湖",
    "type": "property",
    "region": "tohoku",
    "gx": 22,
    "gz": -36,
    "x": 79.2,
    "z": -129.6,
    "properties": [
      {
        "id": "towa_1",
        "name": "ひめます刺身定食",
        "category": "水産",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "towa_2",
        "name": "奥入瀬渓流遊歩道",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "towa_3",
        "name": "乙女の像記念公園",
        "category": "観光",
        "price": 5000,
        "rate": 0.18
      }
    ]
  },
  {
    "id": "shakotan",
    "name": "積丹",
    "type": "property",
    "region": "hokkaido",
    "gx": 20,
    "gz": -56,
    "x": 72,
    "z": -201.6,
    "properties": [
      {
        "id": "shako_1",
        "name": "生ウニ丼専門店",
        "category": "水産",
        "price": 3000,
        "rate": 0.45
      },
      {
        "id": "shako_2",
        "name": "積丹ブルー海中船",
        "category": "観光",
        "price": 7000,
        "rate": 0.15
      },
      {
        "id": "shako_3",
        "name": "神威岬灯台園",
        "category": "観光",
        "price": 5000,
        "rate": 0.18
      }
    ],
    "isPort": true
  },
  {
    "id": "mashu",
    "name": "摩周湖",
    "type": "property",
    "region": "hokkaido",
    "gx": 52,
    "gz": -56,
    "x": 187.2,
    "z": -201.6,
    "properties": [
      {
        "id": "mashu_1",
        "name": "霧の摩周湖展望台",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "mashu_2",
        "name": "弟子屈ラーメン店",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "mashu_3",
        "name": "硫黄山温泉宿",
        "category": "観光",
        "price": 7000,
        "rate": 0.15
      }
    ]
  },
  {
    "id": "takara_hokkaido_n",
    "name": "豊富",
    "type": "blue",
    "region": "hokkaido",
    "gx": 32,
    "gz": -66,
    "x": 115.2,
    "z": -237.6
  },
  {
    "id": "numazu",
    "name": "沼津",
    "type": "property",
    "region": "chubu",
    "gx": 0,
    "gz": 14,
    "x": 0,
    "z": 50.4,
    "properties": [
      {
        "id": "numazu_1",
        "name": "沼津港深海魚館",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "numazu_2",
        "name": "干物・あじ寿司店",
        "category": "水産",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "numazu_3",
        "name": "千本浜リゾート",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      }
    ],
    "isPort": true
  },
  {
    "id": "shuzenji",
    "name": "修善寺",
    "type": "property",
    "region": "chubu",
    "gx": 0,
    "gz": 16,
    "x": 0,
    "z": 57.6,
    "properties": [
      {
        "id": "shuz_1",
        "name": "修善寺温泉竹林宿",
        "category": "観光",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "shuz_2",
        "name": "天城わさび田農園",
        "category": "農林",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "shuz_3",
        "name": "虹の郷テーマ園",
        "category": "観光",
        "price": 7000,
        "rate": 0.14
      }
    ]
  },
  {
    "id": "yaizu",
    "name": "焼津",
    "type": "property",
    "region": "chubu",
    "gx": -2,
    "gz": 14,
    "x": -7.2,
    "z": 50.4,
    "properties": [
      {
        "id": "yaizu_1",
        "name": "焼津かつお節工場",
        "category": "水産",
        "price": 4000,
        "rate": 0.24
      },
      {
        "id": "yaizu_2",
        "name": "マグロ遠洋漁業船",
        "category": "水産",
        "price": 14000,
        "rate": 0.1
      },
      {
        "id": "yaizu_3",
        "name": "黒はんぺん老舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      }
    ],
    "isPort": true
  },
  {
    "id": "hida_furukawa",
    "name": "飛騨古川",
    "type": "property",
    "region": "chubu",
    "gx": -12,
    "gz": -14,
    "x": -43.2,
    "z": -50.4,
    "properties": [
      {
        "id": "hida_1",
        "name": "古川白壁の酒蔵",
        "category": "食品",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "hida_2",
        "name": "飛騨の山菜そば屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "hida_3",
        "name": "飛騨木工工芸館",
        "category": "工業",
        "price": 6000,
        "rate": 0.16
      }
    ]
  },
  {
    "id": "koka_shop",
    "name": "伊賀上野売場",
    "type": "card_shop",
    "region": "kansai",
    "gx": -16,
    "gz": 10,
    "x": -57.6,
    "z": 36
  },
  {
    "id": "fukui_shop",
    "name": "越前カード売場",
    "type": "card_shop",
    "region": "chubu",
    "gx": -16,
    "gz": -8,
    "x": -57.6,
    "z": -28.8
  },
  {
    "id": "tsuyama",
    "name": "津山",
    "type": "property",
    "region": "chugoku",
    "gx": -38,
    "gz": 0,
    "x": -136.8,
    "z": 0,
    "properties": [
      {
        "id": "tsuyama_1",
        "name": "津山ホルモンうどん",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "tsuyama_2",
        "name": "扇形鉄道機関庫",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "tsuyama_3",
        "name": "鶴山桜公園",
        "category": "観光",
        "price": 5000,
        "rate": 0.18
      }
    ]
  },
  {
    "id": "takahashi_ch",
    "name": "備中高梁",
    "type": "property",
    "region": "chugoku",
    "gx": -44,
    "gz": 0,
    "x": -158.4,
    "z": 0,
    "properties": [
      {
        "id": "taka_ch1",
        "name": "備中松山天空城",
        "category": "観光",
        "price": 10000,
        "rate": 0.12
      },
      {
        "id": "taka_ch2",
        "name": "ゆず柚餅子老舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "taka_ch3",
        "name": "吹屋ベンガラ村",
        "category": "観光",
        "price": 5000,
        "rate": 0.18
      }
    ]
  },
  {
    "id": "shodoshima",
    "name": "小豆島",
    "type": "property",
    "region": "shikoku",
    "gx": -36,
    "gz": 10,
    "x": -129.6,
    "z": 36,
    "properties": [
      {
        "id": "shodo_1",
        "name": "オリーブ農園",
        "category": "農林",
        "price": 5000,
        "rate": 0.22
      },
      {
        "id": "shodo_2",
        "name": "手延べそうめん蔵",
        "category": "食品",
        "price": 3000,
        "rate": 0.28
      },
      {
        "id": "shodo_3",
        "name": "エンジェルロード浜",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      }
    ],
    "isPort": true
  },
  {
    "id": "moji",
    "name": "門司港",
    "type": "property",
    "region": "kyushu",
    "gx": -58,
    "gz": 14,
    "x": -208.8,
    "z": 50.4,
    "properties": [
      {
        "id": "moji_1",
        "name": "門司焼きカレー店",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "moji_2",
        "name": "レトロ海峡プラザ",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "moji_3",
        "name": "関門連絡船埠頭",
        "category": "商業",
        "price": 6000,
        "rate": 0.16
      }
    ]
  },
  {
    "id": "yanagawa",
    "name": "柳川",
    "type": "property",
    "region": "kyushu",
    "gx": -66,
    "gz": 20,
    "x": -237.6,
    "z": 72,
    "properties": [
      {
        "id": "yana_1",
        "name": "うなぎせいろ蒸し",
        "category": "食品",
        "price": 3000,
        "rate": 0.42
      },
      {
        "id": "yana_2",
        "name": "川下りどんこ舟",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "yana_3",
        "name": "有明海苔養殖場",
        "category": "水産",
        "price": 5000,
        "rate": 0.2
      }
    ]
  },
  {
    "id": "imari",
    "name": "伊万里",
    "type": "property",
    "region": "kyushu",
    "gx": -72,
    "gz": 14,
    "x": -259.2,
    "z": 50.4,
    "properties": [
      {
        "id": "imari_1",
        "name": "伊万里焼磁器窯元",
        "category": "工業",
        "price": 7000,
        "rate": 0.16
      },
      {
        "id": "imari_2",
        "name": "伊万里牛ステーキ店",
        "category": "食品",
        "price": 4000,
        "rate": 0.26
      },
      {
        "id": "imari_3",
        "name": "大川内山陶芸村",
        "category": "観光",
        "price": 5000,
        "rate": 0.18
      }
    ]
  },
  {
    "id": "usuki",
    "name": "臼杵",
    "type": "property",
    "region": "kyushu",
    "gx": -52,
    "gz": 24,
    "x": -187.2,
    "z": 86.4,
    "properties": [
      {
        "id": "usuki_1",
        "name": "臼杵ふぐ料理店",
        "category": "水産",
        "price": 4000,
        "rate": 0.26
      },
      {
        "id": "usuki_2",
        "name": "国宝臼杵石仏園",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "usuki_3",
        "name": "伝統味噌醤油蔵",
        "category": "食品",
        "price": 3000,
        "rate": 0.28
      }
    ]
  },
  {
    "id": "nichinan",
    "name": "日南",
    "type": "property",
    "region": "kyushu",
    "gx": -52,
    "gz": 32,
    "x": -187.2,
    "z": 115.2,
    "properties": [
      {
        "id": "nichi_1",
        "name": "伊勢えび海岸食堂",
        "category": "水産",
        "price": 3000,
        "rate": 0.3
      },
      {
        "id": "nichi_2",
        "name": "サンメッセ巨石園",
        "category": "観光",
        "price": 7000,
        "rate": 0.15
      },
      {
        "id": "nichi_3",
        "name": "飫肥城下町公園",
        "category": "観光",
        "price": 5000,
        "rate": 0.18
      }
    ],
    "isPort": true
  },
  {
    "id": "kumejima",
    "name": "久米島",
    "type": "property",
    "region": "okinawa",
    "gx": -70,
    "gz": 48,
    "x": -252,
    "z": 172.8,
    "properties": [
      {
        "id": "kume_1",
        "name": "はての浜グラス船",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "kume_2",
        "name": "久米仙泡盛酒造",
        "category": "食品",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "kume_3",
        "name": "車えび養殖センター",
        "category": "水産",
        "price": 5000,
        "rate": 0.19
      }
    ],
    "isPort": true
  },
  {
    "id": "takara_okinawa",
    "name": "宝くじ駅",
    "type": "takara",
    "region": "okinawa",
    "gx": -64,
    "gz": 44,
    "x": -230.4,
    "z": 158.4
  },
  {
    "id": "extra_otsu_uji",
    "name": "石山",
    "type": "blue",
    "region": "kansai",
    "gx": -22,
    "gz": 6,
    "x": -79.2,
    "z": 21.6
  },
  {
    "id": "bizen",
    "name": "備前",
    "type": "blue",
    "region": "chugoku",
    "gx": -36,
    "gz": 4,
    "x": -129.6,
    "z": 14.4,
    "isPort": true
  },
  {
    "id": "sanuki",
    "name": "さぬき",
    "type": "blue",
    "region": "shikoku",
    "gx": -36,
    "gz": 14,
    "x": -129.6,
    "z": 50.4,
    "isPort": true
  },
  {
    "id": "koshiki",
    "name": "甑島",
    "type": "blue",
    "region": "kyushu",
    "gx": -68,
    "gz": 30,
    "x": -244.8,
    "z": 108,
    "isPort": true
  },
  {
    "id": "yoron",
    "name": "与論島",
    "type": "blue",
    "region": "okinawa",
    "gx": -60,
    "gz": 46,
    "x": -216,
    "z": 165.6,
    "isPort": true
  },
  {
    "id": "air_chitose_cruise",
    "name": "宮古沖空路",
    "type": "red",
    "region": "tohoku",
    "gx": 36,
    "gz": -30,
    "x": 129.6,
    "z": -108,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_sendai_gate",
    "name": "仙台湾空路",
    "type": "blue",
    "region": "tohoku",
    "gx": 32,
    "gz": -24,
    "x": 115.2,
    "z": -86.4,
    "isAirRoute": true,
    "airStep": 1
  },
  {
    "id": "air_haneda_exit",
    "name": "羽田離陸空路",
    "type": "blue",
    "region": "kanto",
    "gx": 22,
    "gz": 14,
    "x": 79.2,
    "z": 50.4,
    "isAirRoute": true,
    "airStep": 1
  },
  {
    "id": "air_haneda_south",
    "name": "相模沖空路",
    "type": "card",
    "region": "kanto",
    "gx": 22,
    "gz": 20,
    "x": 79.2,
    "z": 72,
    "isAirRoute": true,
    "airStep": 2
  },
  {
    "id": "air_chubu_gate",
    "name": "伊勢湾口空路",
    "type": "blue",
    "region": "chubu",
    "gx": -14,
    "gz": 16,
    "x": -50.4,
    "z": 57.6,
    "isAirRoute": true,
    "airStep": 1
  },
  {
    "id": "air_kix_gate",
    "name": "大阪湾空路",
    "type": "blue",
    "region": "kansai",
    "gx": -30,
    "gz": 10,
    "x": -108,
    "z": 36,
    "isAirRoute": true,
    "airStep": 1
  },
  {
    "id": "air_kix_channel",
    "name": "紀淡海峡空路",
    "type": "card",
    "region": "kansai",
    "gx": -30,
    "gz": 18,
    "x": -108,
    "z": 64.8,
    "isAirRoute": true,
    "airStep": 2
  },
  {
    "id": "air_naha_north",
    "name": "沖縄北海空路",
    "type": "blue",
    "region": "okinawa",
    "gx": -68,
    "gz": 44,
    "x": -244.8,
    "z": 158.4,
    "isAirRoute": true,
    "airStep": 1
  },
  {
    "id": "railway_ministry",
    "name": "鉄道省駅",
    "type": "railway_ministry",
    "region": "kanto",
    "gx": 18,
    "gz": 4,
    "x": 64.8,
    "z": 14.4
  },
  {
    "id": "pacific_air_1",
    "name": "太平洋上空",
    "type": "blue",
    "region": "overseas",
    "isAirRoute": true,
    "gx": 56,
    "gz": 20,
    "x": 201.6,
    "z": 72
  },
  {
    "id": "pacific_air_2",
    "name": "ハワイ手前空路",
    "type": "nice_card",
    "region": "overseas",
    "isAirRoute": true,
    "gx": 56,
    "gz": 26,
    "x": 201.6,
    "z": 93.6
  },
  {
    "id": "pacific_air_south",
    "name": "南洋国際空路",
    "type": "red",
    "region": "overseas",
    "isAirRoute": true,
    "gx": 40,
    "gz": 26,
    "x": 144,
    "z": 93.6
  },
  {
    "id": "honolulu",
    "name": "ホノルル",
    "type": "property",
    "region": "overseas",
    "gx": 56,
    "gz": 34,
    "x": 201.6,
    "z": 122.4,
    "isDoubleGoal": true,
    "properties": [
      {
        "id": "hnl_1",
        "name": "コナコーヒー農園",
        "category": "農林",
        "price": 8000,
        "rate": 0.2
      },
      {
        "id": "hnl_2",
        "name": "パイナップル工場",
        "category": "食品",
        "price": 15000,
        "rate": 0.16
      },
      {
        "id": "hnl_3",
        "name": "ワイキキ海岸ホテル",
        "category": "観光",
        "price": 60000,
        "rate": 0.08
      },
      {
        "id": "hnl_4",
        "name": "アラモアナ大商業館",
        "category": "商業",
        "price": 90000,
        "rate": 0.07
      },
      {
        "id": "hnl_5",
        "name": "ホノルルスカイ電鉄",
        "category": "鉄道",
        "price": 40000,
        "rate": 0.1,
        "isRailway": true
      }
    ]
  },
  {
    "id": "rail_fill_1",
    "name": "",
    "type": "blue",
    "region": "kanto",
    "gx": 12,
    "gz": 4,
    "x": 43.2,
    "z": 14.4
  },
  {
    "id": "rail_fill_2",
    "name": "",
    "type": "blue",
    "region": "kanto",
    "gx": 16,
    "gz": 4,
    "x": 57.6,
    "z": 14.4
  },
  {
    "id": "rail_fill_3",
    "name": "",
    "type": "card",
    "region": "chubu",
    "gx": -2,
    "gz": 2,
    "x": -7.2,
    "z": 7.2
  },
  {
    "id": "rail_fill_4",
    "name": "",
    "type": "red",
    "region": "kanto",
    "gx": 10,
    "gz": 2,
    "x": 36,
    "z": 7.2
  },
  {
    "id": "rail_fill_5",
    "name": "",
    "type": "blue",
    "region": "kanto",
    "gx": 12,
    "gz": 0,
    "x": 43.2,
    "z": 0
  },
  {
    "id": "rail_fill_6",
    "name": "",
    "type": "card",
    "region": "kanto",
    "gx": 14,
    "gz": 2,
    "x": 50.4,
    "z": 7.2
  },
  {
    "id": "rail_fill_7",
    "name": "",
    "type": "nice_card",
    "region": "kanto",
    "gx": 20,
    "gz": -2,
    "x": 72,
    "z": -7.2
  },
  {
    "id": "rail_fill_8",
    "name": "",
    "type": "red",
    "region": "kanto",
    "gx": 24,
    "gz": -2,
    "x": 86.4,
    "z": -7.2
  },
  {
    "id": "rail_fill_9",
    "name": "",
    "type": "blue",
    "region": "kanto",
    "gx": 24,
    "gz": 2,
    "x": 86.4,
    "z": 7.2
  },
  {
    "id": "rail_fill_10",
    "name": "",
    "type": "blue",
    "region": "kanto",
    "gx": 32,
    "gz": 2,
    "x": 115.2,
    "z": 7.2
  },
  {
    "id": "rail_fill_11",
    "name": "",
    "type": "card",
    "region": "kanto",
    "gx": 32,
    "gz": -2,
    "x": 115.2,
    "z": -7.2
  },
  {
    "id": "rail_fill_12",
    "name": "",
    "type": "red",
    "region": "kanto",
    "gx": 16,
    "gz": -4,
    "x": 57.6,
    "z": -14.4
  },
  {
    "id": "rail_fill_13",
    "name": "",
    "type": "blue",
    "region": "kanto",
    "gx": 18,
    "gz": -4,
    "x": 64.8,
    "z": -14.4
  },
  {
    "id": "rail_fill_14",
    "name": "",
    "type": "card",
    "region": "kanto",
    "gx": 4,
    "gz": -6,
    "x": 14.4,
    "z": -21.6
  },
  {
    "id": "rail_fill_15",
    "name": "",
    "type": "nice_card",
    "region": "kanto",
    "gx": 10,
    "gz": -6,
    "x": 36,
    "z": -21.6
  },
  {
    "id": "rail_fill_16",
    "name": "",
    "type": "red",
    "region": "kanto",
    "gx": 28,
    "gz": -6,
    "x": 100.8,
    "z": -21.6
  },
  {
    "id": "rail_fill_17",
    "name": "",
    "type": "blue",
    "region": "chubu",
    "gx": -2,
    "gz": -10,
    "x": -7.2,
    "z": -36
  },
  {
    "id": "rail_fill_18",
    "name": "",
    "type": "blue",
    "region": "kanto",
    "gx": 6,
    "gz": -12,
    "x": 21.6,
    "z": -43.2
  },
  {
    "id": "rail_fill_19",
    "name": "",
    "type": "card",
    "region": "kanto",
    "gx": 8,
    "gz": -12,
    "x": 28.8,
    "z": -43.2
  },
  {
    "id": "rail_fill_20",
    "name": "",
    "type": "red",
    "region": "kanto",
    "gx": 22,
    "gz": -12,
    "x": 79.2,
    "z": -43.2
  },
  {
    "id": "rail_fill_21",
    "name": "",
    "type": "blue",
    "region": "kanto",
    "gx": 26,
    "gz": -12,
    "x": 93.6,
    "z": -43.2
  },
  {
    "id": "rail_fill_22",
    "name": "",
    "type": "card",
    "region": "kanto",
    "gx": 4,
    "gz": -10,
    "x": 14.4,
    "z": -36
  },
  {
    "id": "rail_fill_23",
    "name": "",
    "type": "nice_card",
    "region": "kanto",
    "gx": 28,
    "gz": -10,
    "x": 100.8,
    "z": -36
  },
  {
    "id": "rail_fill_24",
    "name": "",
    "type": "red",
    "region": "chubu",
    "gx": 0,
    "gz": 8,
    "x": 0,
    "z": 28.8
  },
  {
    "id": "rail_fill_25",
    "name": "",
    "type": "blue",
    "region": "chubu",
    "gx": 2,
    "gz": 8,
    "x": 7.2,
    "z": 28.8
  },
  {
    "id": "rail_fill_26",
    "name": "",
    "type": "blue",
    "region": "kanto",
    "gx": 12,
    "gz": 10,
    "x": 43.2,
    "z": 36
  },
  {
    "id": "rail_fill_27",
    "name": "",
    "type": "card",
    "region": "kanto",
    "gx": 16,
    "gz": 10,
    "x": 57.6,
    "z": 36
  },
  {
    "id": "rail_fill_28",
    "name": "",
    "type": "red",
    "region": "kanto",
    "gx": 18,
    "gz": 10,
    "x": 64.8,
    "z": 36
  },
  {
    "id": "rail_fill_29",
    "name": "",
    "type": "blue",
    "region": "kanto",
    "gx": 28,
    "gz": 6,
    "x": 100.8,
    "z": 21.6
  },
  {
    "id": "rail_fill_30",
    "name": "",
    "type": "card",
    "region": "kanto",
    "gx": 26,
    "gz": 12,
    "x": 93.6,
    "z": 43.2
  },
  {
    "id": "rail_fill_31",
    "name": "",
    "type": "nice_card",
    "region": "kanto",
    "gx": 4,
    "gz": 12,
    "x": 14.4,
    "z": 43.2
  },
  {
    "id": "rail_fill_32",
    "name": "",
    "type": "red",
    "region": "kanto",
    "gx": 14,
    "gz": 12,
    "x": 50.4,
    "z": 43.2
  },
  {
    "id": "rail_fill_33",
    "name": "",
    "type": "blue",
    "region": "tohoku",
    "gx": 28,
    "gz": -16,
    "x": 100.8,
    "z": -57.6
  },
  {
    "id": "rail_fill_34",
    "name": "",
    "type": "blue",
    "region": "tohoku",
    "gx": 28,
    "gz": -22,
    "x": 100.8,
    "z": -79.2
  },
  {
    "id": "rail_fill_35",
    "name": "",
    "type": "card",
    "region": "tohoku",
    "gx": 18,
    "gz": -18,
    "x": 64.8,
    "z": -64.8
  },
  {
    "id": "rail_fill_36",
    "name": "",
    "type": "red",
    "region": "tohoku",
    "gx": 20,
    "gz": -22,
    "x": 72,
    "z": -79.2
  },
  {
    "id": "rail_fill_37",
    "name": "",
    "type": "blue",
    "region": "tohoku",
    "gx": 12,
    "gz": -22,
    "x": 43.2,
    "z": -79.2
  },
  {
    "id": "rail_fill_38",
    "name": "",
    "type": "card",
    "region": "tohoku",
    "gx": 12,
    "gz": -28,
    "x": 43.2,
    "z": -100.8
  },
  {
    "id": "rail_fill_39",
    "name": "",
    "type": "nice_card",
    "region": "tohoku",
    "gx": 12,
    "gz": -34,
    "x": 43.2,
    "z": -122.4
  },
  {
    "id": "rail_fill_40",
    "name": "",
    "type": "red",
    "region": "tohoku",
    "gx": 14,
    "gz": -38,
    "x": 50.4,
    "z": -136.8
  },
  {
    "id": "rail_fill_41",
    "name": "",
    "type": "blue",
    "region": "tohoku",
    "gx": 32,
    "gz": -28,
    "x": 115.2,
    "z": -100.8
  },
  {
    "id": "rail_fill_42",
    "name": "",
    "type": "blue",
    "region": "tohoku",
    "gx": 30,
    "gz": -30,
    "x": 108,
    "z": -108
  },
  {
    "id": "rail_fill_43",
    "name": "",
    "type": "card",
    "region": "tohoku",
    "gx": 32,
    "gz": -34,
    "x": 115.2,
    "z": -122.4
  },
  {
    "id": "rail_fill_44",
    "name": "",
    "type": "red",
    "region": "tohoku",
    "gx": 24,
    "gz": -28,
    "x": 86.4,
    "z": -100.8
  },
  {
    "id": "rail_fill_45",
    "name": "",
    "type": "blue",
    "region": "tohoku",
    "gx": 16,
    "gz": -28,
    "x": 57.6,
    "z": -100.8
  },
  {
    "id": "rail_fill_46",
    "name": "",
    "type": "card",
    "region": "tohoku",
    "gx": 16,
    "gz": -34,
    "x": 57.6,
    "z": -122.4
  },
  {
    "id": "rail_fill_47",
    "name": "",
    "type": "nice_card",
    "region": "tohoku",
    "gx": 26,
    "gz": -42,
    "x": 93.6,
    "z": -151.2
  },
  {
    "id": "rail_fill_48",
    "name": "",
    "type": "red",
    "region": "tohoku",
    "gx": 30,
    "gz": -42,
    "x": 108,
    "z": -151.2
  },
  {
    "id": "rail_fill_49",
    "name": "",
    "type": "blue",
    "region": "tohoku",
    "gx": 32,
    "gz": -40,
    "x": 115.2,
    "z": -144
  },
  {
    "id": "rail_fill_50",
    "name": "",
    "type": "blue",
    "region": "tohoku",
    "gx": 24,
    "gz": -46,
    "x": 86.4,
    "z": -165.6
  },
  {
    "id": "rail_fill_51",
    "name": "",
    "type": "card",
    "region": "hokkaido",
    "gx": 22,
    "gz": -50,
    "x": 79.2,
    "z": -180
  },
  {
    "id": "rail_fill_52",
    "name": "",
    "type": "red",
    "region": "hokkaido",
    "gx": 34,
    "gz": -50,
    "x": 122.4,
    "z": -180
  },
  {
    "id": "rail_fill_53",
    "name": "",
    "type": "blue",
    "region": "hokkaido",
    "gx": 20,
    "gz": -52,
    "x": 72,
    "z": -187.2
  },
  {
    "id": "rail_fill_54",
    "name": "",
    "type": "card",
    "region": "hokkaido",
    "gx": 22,
    "gz": -54,
    "x": 79.2,
    "z": -194.4
  },
  {
    "id": "rail_fill_55",
    "name": "",
    "type": "nice_card",
    "region": "hokkaido",
    "gx": 38,
    "gz": -56,
    "x": 136.8,
    "z": -201.6
  },
  {
    "id": "rail_fill_56",
    "name": "",
    "type": "red",
    "region": "hokkaido",
    "gx": 40,
    "gz": -52,
    "x": 144,
    "z": -187.2
  },
  {
    "id": "rail_fill_57",
    "name": "",
    "type": "blue",
    "region": "hokkaido",
    "gx": 44,
    "gz": -52,
    "x": 158.4,
    "z": -187.2
  },
  {
    "id": "rail_fill_58",
    "name": "",
    "type": "blue",
    "region": "hokkaido",
    "gx": 54,
    "gz": -54,
    "x": 194.4,
    "z": -194.4
  },
  {
    "id": "rail_fill_59",
    "name": "",
    "type": "card",
    "region": "hokkaido",
    "gx": 26,
    "gz": -60,
    "x": 93.6,
    "z": -216
  },
  {
    "id": "rail_fill_60",
    "name": "",
    "type": "red",
    "region": "hokkaido",
    "gx": 38,
    "gz": -60,
    "x": 136.8,
    "z": -216
  },
  {
    "id": "rail_fill_61",
    "name": "",
    "type": "blue",
    "region": "hokkaido",
    "gx": 40,
    "gz": -58,
    "x": 144,
    "z": -208.8
  },
  {
    "id": "rail_fill_62",
    "name": "",
    "type": "card",
    "region": "hokkaido",
    "gx": 38,
    "gz": -62,
    "x": 136.8,
    "z": -223.2
  },
  {
    "id": "rail_fill_63",
    "name": "",
    "type": "nice_card",
    "region": "hokkaido",
    "gx": 50,
    "gz": -62,
    "x": 180,
    "z": -223.2
  },
  {
    "id": "rail_fill_64",
    "name": "",
    "type": "red",
    "region": "hokkaido",
    "gx": 58,
    "gz": -58,
    "x": 208.8,
    "z": -208.8
  },
  {
    "id": "rail_fill_65",
    "name": "",
    "type": "blue",
    "region": "chubu",
    "gx": 10,
    "gz": -26,
    "x": 36,
    "z": -93.6
  },
  {
    "id": "rail_fill_66",
    "name": "",
    "type": "blue",
    "region": "chubu",
    "gx": -12,
    "gz": 8,
    "x": -43.2,
    "z": 28.8
  },
  {
    "id": "rail_fill_67",
    "name": "",
    "type": "card",
    "region": "chubu",
    "gx": -12,
    "gz": -10,
    "x": -43.2,
    "z": -36
  },
  {
    "id": "rail_fill_68",
    "name": "",
    "type": "red",
    "region": "chubu",
    "gx": -18,
    "gz": -2,
    "x": -64.8,
    "z": -7.2
  },
  {
    "id": "rail_fill_69",
    "name": "",
    "type": "blue",
    "region": "chubu",
    "gx": -12,
    "gz": -4,
    "x": -43.2,
    "z": -14.4
  },
  {
    "id": "rail_fill_70",
    "name": "",
    "type": "card",
    "region": "kansai",
    "gx": -20,
    "gz": 22,
    "x": -72,
    "z": 79.2
  },
  {
    "id": "rail_fill_71",
    "name": "",
    "type": "nice_card",
    "region": "kansai",
    "gx": -26,
    "gz": 18,
    "x": -93.6,
    "z": 64.8
  },
  {
    "id": "rail_fill_72",
    "name": "",
    "type": "red",
    "region": "kansai",
    "gx": -26,
    "gz": 12,
    "x": -93.6,
    "z": 43.2
  },
  {
    "id": "rail_fill_73",
    "name": "",
    "type": "blue",
    "region": "kansai",
    "gx": -24,
    "gz": 4,
    "x": -86.4,
    "z": 14.4
  },
  {
    "id": "rail_fill_74",
    "name": "",
    "type": "blue",
    "region": "kansai",
    "gx": -24,
    "gz": 0,
    "x": -86.4,
    "z": 0
  },
  {
    "id": "rail_fill_75",
    "name": "",
    "type": "card",
    "region": "kansai",
    "gx": -20,
    "gz": 14,
    "x": -72,
    "z": 50.4
  },
  {
    "id": "rail_fill_76",
    "name": "",
    "type": "red",
    "region": "kansai",
    "gx": -20,
    "gz": 16,
    "x": -72,
    "z": 57.6
  },
  {
    "id": "rail_fill_77",
    "name": "",
    "type": "blue",
    "region": "kansai",
    "gx": -20,
    "gz": 20,
    "x": -72,
    "z": 72
  },
  {
    "id": "rail_fill_78",
    "name": "",
    "type": "card",
    "region": "kansai",
    "gx": -24,
    "gz": 16,
    "x": -86.4,
    "z": 57.6
  },
  {
    "id": "rail_fill_79",
    "name": "",
    "type": "nice_card",
    "region": "kansai",
    "gx": -24,
    "gz": 20,
    "x": -86.4,
    "z": 72
  },
  {
    "id": "rail_fill_80",
    "name": "",
    "type": "red",
    "region": "kansai",
    "gx": -24,
    "gz": 14,
    "x": -86.4,
    "z": 50.4
  },
  {
    "id": "rail_fill_81",
    "name": "",
    "type": "blue",
    "region": "kansai",
    "gx": -28,
    "gz": 8,
    "x": -100.8,
    "z": 28.8
  },
  {
    "id": "rail_fill_82",
    "name": "",
    "type": "blue",
    "region": "kansai",
    "gx": -26,
    "gz": 2,
    "x": -93.6,
    "z": 7.2
  },
  {
    "id": "rail_fill_83",
    "name": "",
    "type": "card",
    "region": "kansai",
    "gx": -26,
    "gz": -2,
    "x": -93.6,
    "z": -7.2
  },
  {
    "id": "rail_fill_84",
    "name": "",
    "type": "red",
    "region": "kansai",
    "gx": -28,
    "gz": -4,
    "x": -100.8,
    "z": -14.4
  },
  {
    "id": "rail_fill_85",
    "name": "",
    "type": "blue",
    "region": "kansai",
    "gx": -32,
    "gz": -4,
    "x": -115.2,
    "z": -14.4
  },
  {
    "id": "rail_fill_86",
    "name": "",
    "type": "card",
    "region": "kansai",
    "gx": -32,
    "gz": 8,
    "x": -115.2,
    "z": 28.8
  },
  {
    "id": "rail_fill_87",
    "name": "",
    "type": "nice_card",
    "region": "kansai",
    "gx": -34,
    "gz": 6,
    "x": -122.4,
    "z": 21.6
  },
  {
    "id": "rail_fill_88",
    "name": "",
    "type": "red",
    "region": "kansai",
    "gx": -36,
    "gz": -4,
    "x": -129.6,
    "z": -14.4
  },
  {
    "id": "rail_fill_89",
    "name": "",
    "type": "blue",
    "region": "chugoku",
    "gx": -40,
    "gz": -4,
    "x": -144,
    "z": -14.4
  },
  {
    "id": "rail_fill_90",
    "name": "",
    "type": "blue",
    "region": "chugoku",
    "gx": -46,
    "gz": -6,
    "x": -165.6,
    "z": -21.6
  },
  {
    "id": "rail_fill_91",
    "name": "",
    "type": "card",
    "region": "chugoku",
    "gx": -48,
    "gz": -4,
    "x": -172.8,
    "z": -14.4
  },
  {
    "id": "rail_fill_92",
    "name": "",
    "type": "red",
    "region": "chugoku",
    "gx": -52,
    "gz": -4,
    "x": -187.2,
    "z": -14.4
  },
  {
    "id": "rail_fill_93",
    "name": "",
    "type": "blue",
    "region": "chugoku",
    "gx": -54,
    "gz": 2,
    "x": -194.4,
    "z": 7.2
  },
  {
    "id": "rail_fill_94",
    "name": "",
    "type": "card",
    "region": "chugoku",
    "gx": -56,
    "gz": 4,
    "x": -201.6,
    "z": 14.4
  },
  {
    "id": "rail_fill_95",
    "name": "",
    "type": "nice_card",
    "region": "chugoku",
    "gx": -40,
    "gz": 4,
    "x": -144,
    "z": 14.4
  },
  {
    "id": "rail_fill_96",
    "name": "",
    "type": "red",
    "region": "chugoku",
    "gx": -44,
    "gz": 4,
    "x": -158.4,
    "z": 14.4
  },
  {
    "id": "rail_fill_97",
    "name": "",
    "type": "blue",
    "region": "chugoku",
    "gx": -42,
    "gz": 2,
    "x": -151.2,
    "z": 7.2
  },
  {
    "id": "rail_fill_98",
    "name": "",
    "type": "blue",
    "region": "chugoku",
    "gx": -46,
    "gz": 2,
    "x": -165.6,
    "z": 7.2
  },
  {
    "id": "rail_fill_99",
    "name": "",
    "type": "card",
    "region": "chugoku",
    "gx": -48,
    "gz": 8,
    "x": -172.8,
    "z": 28.8
  },
  {
    "id": "rail_fill_100",
    "name": "",
    "type": "red",
    "region": "chugoku",
    "gx": -50,
    "gz": 10,
    "x": -180,
    "z": 36
  },
  {
    "id": "rail_fill_101",
    "name": "",
    "type": "blue",
    "region": "chugoku",
    "gx": -52,
    "gz": 4,
    "x": -187.2,
    "z": 14.4
  },
  {
    "id": "rail_fill_102",
    "name": "",
    "type": "card",
    "region": "chugoku",
    "gx": -52,
    "gz": 8,
    "x": -187.2,
    "z": 28.8
  },
  {
    "id": "rail_fill_103",
    "name": "",
    "type": "nice_card",
    "region": "chugoku",
    "gx": -56,
    "gz": 8,
    "x": -201.6,
    "z": 28.8
  },
  {
    "id": "rail_fill_104",
    "name": "",
    "type": "red",
    "region": "chugoku",
    "gx": -58,
    "gz": 10,
    "x": -208.8,
    "z": 36
  },
  {
    "id": "rail_fill_105",
    "name": "",
    "type": "blue",
    "region": "chugoku",
    "gx": -58,
    "gz": 6,
    "x": -208.8,
    "z": 21.6
  },
  {
    "id": "rail_fill_106",
    "name": "",
    "type": "blue",
    "region": "chugoku",
    "gx": -46,
    "gz": 10,
    "x": -165.6,
    "z": 36
  },
  {
    "id": "rail_fill_107",
    "name": "",
    "type": "card",
    "region": "shikoku",
    "gx": -46,
    "gz": 14,
    "x": -165.6,
    "z": 50.4
  },
  {
    "id": "rail_fill_108",
    "name": "",
    "type": "red",
    "region": "kansai",
    "gx": -34,
    "gz": 12,
    "x": -122.4,
    "z": 43.2
  },
  {
    "id": "rail_fill_109",
    "name": "",
    "type": "blue",
    "region": "shikoku",
    "gx": -34,
    "gz": 18,
    "x": -122.4,
    "z": 64.8
  },
  {
    "id": "rail_fill_110",
    "name": "",
    "type": "card",
    "region": "shikoku",
    "gx": -36,
    "gz": 16,
    "x": -129.6,
    "z": 57.6
  },
  {
    "id": "rail_fill_111",
    "name": "",
    "type": "nice_card",
    "region": "shikoku",
    "gx": -38,
    "gz": 18,
    "x": -136.8,
    "z": 64.8
  },
  {
    "id": "rail_fill_112",
    "name": "",
    "type": "red",
    "region": "shikoku",
    "gx": -48,
    "gz": 16,
    "x": -172.8,
    "z": 57.6
  },
  {
    "id": "rail_fill_113",
    "name": "",
    "type": "blue",
    "region": "shikoku",
    "gx": -40,
    "gz": 20,
    "x": -144,
    "z": 72
  },
  {
    "id": "rail_fill_114",
    "name": "",
    "type": "blue",
    "region": "shikoku",
    "gx": -36,
    "gz": 20,
    "x": -129.6,
    "z": 72
  },
  {
    "id": "rail_fill_115",
    "name": "",
    "type": "card",
    "region": "kyushu",
    "gx": -58,
    "gz": 18,
    "x": -208.8,
    "z": 64.8
  },
  {
    "id": "rail_fill_116",
    "name": "",
    "type": "red",
    "region": "kyushu",
    "gx": -56,
    "gz": 22,
    "x": -201.6,
    "z": 79.2
  },
  {
    "id": "rail_fill_117",
    "name": "",
    "type": "blue",
    "region": "kyushu",
    "gx": -62,
    "gz": 20,
    "x": -223.2,
    "z": 72
  },
  {
    "id": "rail_fill_118",
    "name": "",
    "type": "card",
    "region": "kyushu",
    "gx": -68,
    "gz": 16,
    "x": -244.8,
    "z": 57.6
  },
  {
    "id": "rail_fill_119",
    "name": "",
    "type": "nice_card",
    "region": "kyushu",
    "gx": -70,
    "gz": 18,
    "x": -252,
    "z": 64.8
  },
  {
    "id": "rail_fill_120",
    "name": "",
    "type": "red",
    "region": "kyushu",
    "gx": -72,
    "gz": 22,
    "x": -259.2,
    "z": 79.2
  },
  {
    "id": "rail_fill_121",
    "name": "",
    "type": "blue",
    "region": "kyushu",
    "gx": -58,
    "gz": 20,
    "x": -208.8,
    "z": 72
  },
  {
    "id": "rail_fill_122",
    "name": "",
    "type": "blue",
    "region": "kyushu",
    "gx": -58,
    "gz": 24,
    "x": -208.8,
    "z": 86.4
  },
  {
    "id": "rail_fill_123",
    "name": "",
    "type": "card",
    "region": "kyushu",
    "gx": -54,
    "gz": 28,
    "x": -194.4,
    "z": 100.8
  },
  {
    "id": "rail_fill_124",
    "name": "",
    "type": "red",
    "region": "kyushu",
    "gx": -58,
    "gz": 26,
    "x": -208.8,
    "z": 93.6
  },
  {
    "id": "rail_fill_125",
    "name": "",
    "type": "blue",
    "region": "kyushu",
    "gx": -64,
    "gz": 28,
    "x": -230.4,
    "z": 100.8
  },
  {
    "id": "rail_fill_126",
    "name": "",
    "type": "card",
    "region": "kyushu",
    "gx": -60,
    "gz": 28,
    "x": -216,
    "z": 100.8
  },
  {
    "id": "rail_fill_127",
    "name": "",
    "type": "nice_card",
    "region": "kyushu",
    "gx": -58,
    "gz": 32,
    "x": -208.8,
    "z": 115.2
  },
  {
    "id": "rail_fill_128",
    "name": "",
    "type": "red",
    "region": "okinawa",
    "gx": -66,
    "gz": 48,
    "x": -237.6,
    "z": 172.8
  },
  {
    "id": "rail_fill_129",
    "name": "",
    "type": "blue",
    "region": "okinawa",
    "gx": -64,
    "gz": 50,
    "x": -230.4,
    "z": 180
  },
  {
    "id": "rail_fill_130",
    "name": "",
    "type": "blue",
    "region": "kanto",
    "gx": 16,
    "gz": 8,
    "x": 57.6,
    "z": 28.8
  },
  {
    "id": "rail_fill_131",
    "name": "",
    "type": "card",
    "region": "chubu",
    "gx": 2,
    "gz": 4,
    "x": 7.2,
    "z": 14.4
  },
  {
    "id": "rail_fill_132",
    "name": "",
    "type": "red",
    "region": "kanto",
    "gx": 8,
    "gz": 4,
    "x": 28.8,
    "z": 14.4
  },
  {
    "id": "rail_fill_133",
    "name": "",
    "type": "blue",
    "region": "kanto",
    "gx": 4,
    "gz": 2,
    "x": 14.4,
    "z": 7.2
  },
  {
    "id": "rail_fill_134",
    "name": "",
    "type": "card",
    "region": "kanto",
    "gx": 14,
    "gz": -10,
    "x": 50.4,
    "z": -36
  },
  {
    "id": "rail_fill_135",
    "name": "",
    "type": "nice_card",
    "region": "kanto",
    "gx": 2,
    "gz": -12,
    "x": 7.2,
    "z": -43.2
  },
  {
    "id": "rail_fill_136",
    "name": "",
    "type": "red",
    "region": "kanto",
    "gx": 8,
    "gz": 10,
    "x": 28.8,
    "z": 36
  },
  {
    "id": "rail_fill_137",
    "name": "",
    "type": "blue",
    "region": "tohoku",
    "gx": 28,
    "gz": -36,
    "x": 100.8,
    "z": -129.6
  },
  {
    "id": "rail_fill_138",
    "name": "",
    "type": "blue",
    "region": "tohoku",
    "gx": 28,
    "gz": -38,
    "x": 100.8,
    "z": -136.8
  },
  {
    "id": "rail_fill_139",
    "name": "",
    "type": "card",
    "region": "hokkaido",
    "gx": 30,
    "gz": -56,
    "x": 108,
    "z": -201.6
  },
  {
    "id": "rail_fill_140",
    "name": "",
    "type": "red",
    "region": "hokkaido",
    "gx": 30,
    "gz": -60,
    "x": 108,
    "z": -216
  },
  {
    "id": "rail_fill_141",
    "name": "",
    "type": "blue",
    "region": "hokkaido",
    "gx": 28,
    "gz": -64,
    "x": 100.8,
    "z": -230.4
  },
  {
    "id": "rail_fill_142",
    "name": "",
    "type": "card",
    "region": "hokkaido",
    "gx": 44,
    "gz": -62,
    "x": 158.4,
    "z": -223.2
  },
  {
    "id": "rail_fill_143",
    "name": "",
    "type": "nice_card",
    "region": "chubu",
    "gx": 8,
    "gz": -22,
    "x": 28.8,
    "z": -79.2
  },
  {
    "id": "rail_fill_144",
    "name": "",
    "type": "red",
    "region": "chubu",
    "gx": -6,
    "gz": -10,
    "x": -21.6,
    "z": -36
  },
  {
    "id": "rail_fill_145",
    "name": "",
    "type": "blue",
    "region": "chubu",
    "gx": -14,
    "gz": -14,
    "x": -50.4,
    "z": -50.4
  },
  {
    "id": "rail_fill_146",
    "name": "",
    "type": "blue",
    "region": "chubu",
    "gx": -14,
    "gz": 0,
    "x": -50.4,
    "z": 0
  },
  {
    "id": "rail_fill_147",
    "name": "",
    "type": "card",
    "region": "kansai",
    "gx": -30,
    "gz": 0,
    "x": -108,
    "z": 0
  },
  {
    "id": "rail_fill_148",
    "name": "",
    "type": "red",
    "region": "shikoku",
    "gx": -38,
    "gz": 12,
    "x": -136.8,
    "z": 43.2
  },
  {
    "id": "rail_fill_149",
    "name": "",
    "type": "blue",
    "region": "shikoku",
    "gx": -48,
    "gz": 20,
    "x": -172.8,
    "z": 72
  },
  {
    "id": "rail_fill_150",
    "name": "",
    "type": "card",
    "region": "kyushu",
    "gx": -64,
    "gz": 16,
    "x": -230.4,
    "z": 57.6
  },
  {
    "id": "rail_fill_151",
    "name": "",
    "type": "nice_card",
    "region": "chubu",
    "gx": -20,
    "gz": -6,
    "x": -72,
    "z": -21.6
  },
  {
    "id": "rail_fill_152",
    "name": "",
    "type": "red",
    "region": "chubu",
    "gx": -20,
    "gz": -2,
    "x": -72,
    "z": -7.2
  },
  {
    "id": "rail_fill_153",
    "name": "",
    "type": "blue",
    "region": "tohoku",
    "gx": 16,
    "gz": -22,
    "x": 57.6,
    "z": -79.2
  },
  {
    "id": "rail_fill_154",
    "name": "",
    "type": "blue",
    "region": "hokkaido",
    "gx": 50,
    "gz": -56,
    "x": 180,
    "z": -201.6
  },
  {
    "id": "rail_fill_155",
    "name": "",
    "type": "card",
    "region": "hokkaido",
    "gx": 30,
    "gz": -66,
    "x": 108,
    "z": -237.6
  },
  {
    "id": "rail_fill_156",
    "name": "",
    "type": "red",
    "region": "chubu",
    "gx": 2,
    "gz": 16,
    "x": 7.2,
    "z": 57.6
  },
  {
    "id": "rail_fill_157",
    "name": "",
    "type": "blue",
    "region": "chugoku",
    "gx": -40,
    "gz": 0,
    "x": -144,
    "z": 0
  },
  {
    "id": "rail_fill_158",
    "name": "",
    "type": "card",
    "region": "chugoku",
    "gx": -38,
    "gz": 2,
    "x": -136.8,
    "z": 7.2
  },
  {
    "id": "rail_fill_159",
    "name": "",
    "type": "nice_card",
    "region": "chugoku",
    "gx": -38,
    "gz": -2,
    "x": -136.8,
    "z": -7.2
  },
  {
    "id": "rail_fill_160",
    "name": "",
    "type": "red",
    "region": "kyushu",
    "gx": -70,
    "gz": 14,
    "x": -252,
    "z": 50.4
  },
  {
    "id": "rail_fill_161",
    "name": "",
    "type": "blue",
    "region": "kyushu",
    "gx": -72,
    "gz": 16,
    "x": -259.2,
    "z": 57.6
  },
  {
    "id": "air_fill_1",
    "name": "常磐沖空路",
    "type": "blue",
    "region": "air",
    "gx": 42,
    "gz": -18.5,
    "x": 151.2,
    "z": -66.6,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_2",
    "name": "常磐沖空路",
    "type": "card",
    "region": "air",
    "gx": 42,
    "gz": -13,
    "x": 151.2,
    "z": -46.8,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_3",
    "name": "常磐沖空路",
    "type": "red",
    "region": "air",
    "gx": 42,
    "gz": -7.5,
    "x": 151.2,
    "z": -27,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_4",
    "name": "鹿島灘空路",
    "type": "nice_card",
    "region": "air",
    "gx": 42,
    "gz": 3.5,
    "x": 151.2,
    "z": 12.6,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_5",
    "name": "鹿島灘空路",
    "type": "blue",
    "region": "air",
    "gx": 42,
    "gz": 9,
    "x": 151.2,
    "z": 32.4,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_6",
    "name": "鹿島灘空路",
    "type": "card",
    "region": "air",
    "gx": 42,
    "gz": 14.5,
    "x": 151.2,
    "z": 52.2,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_7",
    "name": "房総沖空路",
    "type": "red",
    "region": "air",
    "gx": 37,
    "gz": 20,
    "x": 133.2,
    "z": 72,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_8",
    "name": "房総南沖空路",
    "type": "nice_card",
    "region": "air",
    "gx": 27,
    "gz": 20,
    "x": 97.2,
    "z": 72,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_9",
    "name": "相模沖空路",
    "type": "blue",
    "region": "air",
    "gx": 16,
    "gz": 20,
    "x": 57.6,
    "z": 72,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_10",
    "name": "駿河沖空路",
    "type": "card",
    "region": "air",
    "gx": 4.67,
    "gz": 20,
    "x": 16.81,
    "z": 72,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_11",
    "name": "駿河沖空路",
    "type": "red",
    "region": "air",
    "gx": -0.67,
    "gz": 20,
    "x": -2.41,
    "z": 72,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_12",
    "name": "遠州灘空路",
    "type": "nice_card",
    "region": "air",
    "gx": -10,
    "gz": 20,
    "x": -36,
    "z": 72,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_13",
    "name": "伊豆諸島空路",
    "type": "blue",
    "region": "air",
    "gx": 16.67,
    "gz": 26,
    "x": 60.01,
    "z": 93.6,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_14",
    "name": "伊豆諸島空路",
    "type": "card",
    "region": "air",
    "gx": 11.33,
    "gz": 26,
    "x": 40.79,
    "z": 93.6,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_15",
    "name": "黒潮東空路",
    "type": "red",
    "region": "air",
    "gx": 1,
    "gz": 26,
    "x": 3.6,
    "z": 93.6,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_16",
    "name": "黒潮東空路",
    "type": "nice_card",
    "region": "air",
    "gx": -4,
    "gz": 26,
    "x": -14.4,
    "z": 93.6,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_17",
    "name": "黒潮東空路",
    "type": "blue",
    "region": "air",
    "gx": -9,
    "gz": 26,
    "x": -32.4,
    "z": 93.6,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_18",
    "name": "熊野灘空路",
    "type": "card",
    "region": "air",
    "gx": -19.33,
    "gz": 26,
    "x": -69.59,
    "z": 93.6,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_19",
    "name": "熊野灘空路",
    "type": "red",
    "region": "air",
    "gx": -24.67,
    "gz": 26,
    "x": -88.81,
    "z": 93.6,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_20",
    "name": "紀伊水道空路",
    "type": "nice_card",
    "region": "air",
    "gx": -30,
    "gz": 22,
    "x": -108,
    "z": 79.2,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_21",
    "name": "紀淡海峡空路",
    "type": "blue",
    "region": "air",
    "gx": -30,
    "gz": 14,
    "x": -108,
    "z": 50.4,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_22",
    "name": "紀伊水道空路",
    "type": "card",
    "region": "air",
    "gx": -30,
    "gz": 32,
    "x": -108,
    "z": 115.2,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_23",
    "name": "土佐沖空路",
    "type": "red",
    "region": "air",
    "gx": -35,
    "gz": 38,
    "x": -126,
    "z": 136.8,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_24",
    "name": "土佐沖空路",
    "type": "nice_card",
    "region": "air",
    "gx": -40,
    "gz": 38,
    "x": -144,
    "z": 136.8,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_25",
    "name": "土佐沖空路",
    "type": "blue",
    "region": "air",
    "gx": -45,
    "gz": 38,
    "x": -162,
    "z": 136.8,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_26",
    "name": "日向灘沖空路",
    "type": "card",
    "region": "air",
    "gx": -50,
    "gz": 44,
    "x": -180,
    "z": 158.4,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_27",
    "name": "日向灘沖空路",
    "type": "red",
    "region": "air",
    "gx": -50,
    "gz": 50,
    "x": -180,
    "z": 180,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_28",
    "name": "黒潮南西空路",
    "type": "nice_card",
    "region": "air",
    "gx": -56,
    "gz": 56,
    "x": -201.6,
    "z": 201.6,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_29",
    "name": "黒潮南西空路",
    "type": "blue",
    "region": "air",
    "gx": -62,
    "gz": 56,
    "x": -223.2,
    "z": 201.6,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_30",
    "name": "南西諸島空路",
    "type": "card",
    "region": "air",
    "gx": -68,
    "gz": 52,
    "x": -244.8,
    "z": 187.2,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_31",
    "name": "対馬海峡空路",
    "type": "red",
    "region": "air",
    "gx": -76,
    "gz": 16.67,
    "x": -273.6,
    "z": 60.01,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_32",
    "name": "対馬海峡空路",
    "type": "nice_card",
    "region": "air",
    "gx": -76,
    "gz": 21.33,
    "x": -273.6,
    "z": 76.79,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_33",
    "name": "五島沖空路",
    "type": "blue",
    "region": "air",
    "gx": -76,
    "gz": 32,
    "x": -273.6,
    "z": 115.2,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_34",
    "name": "五島沖空路",
    "type": "card",
    "region": "air",
    "gx": -76,
    "gz": 38,
    "x": -273.6,
    "z": 136.8,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_35",
    "name": "東シナ海空路",
    "type": "red",
    "region": "air",
    "gx": -72,
    "gz": 44,
    "x": -259.2,
    "z": 158.4,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_36",
    "name": "房総沖空路",
    "type": "nice_card",
    "region": "air",
    "gx": 46.67,
    "gz": 20,
    "x": 168.01,
    "z": 72,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_37",
    "name": "房総沖空路",
    "type": "blue",
    "region": "air",
    "gx": 51.33,
    "gz": 20,
    "x": 184.79,
    "z": 72,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_38",
    "name": "ハワイ手前空路",
    "type": "card",
    "region": "air",
    "gx": 56,
    "gz": 30,
    "x": 201.6,
    "z": 108,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_39",
    "name": "伊豆諸島空路",
    "type": "red",
    "region": "air",
    "gx": 28,
    "gz": 26,
    "x": 100.8,
    "z": 93.6,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_40",
    "name": "伊豆諸島空路",
    "type": "nice_card",
    "region": "air",
    "gx": 34,
    "gz": 26,
    "x": 122.4,
    "z": 93.6,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_41",
    "name": "南洋国際空路",
    "type": "blue",
    "region": "air",
    "gx": 45.33,
    "gz": 26,
    "x": 163.19,
    "z": 93.6,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "air_fill_42",
    "name": "南洋国際空路",
    "type": "card",
    "region": "air",
    "gx": 50.67,
    "gz": 26,
    "x": 182.41,
    "z": 93.6,
    "isAirRoute": true,
    "airStep": 3
  },
  {
    "id": "marunouchi",
    "name": "丸の内",
    "type": "property",
    "region": "kanto",
    "gx": 18,
    "gz": 6,
    "x": 64.8,
    "z": 21.6,
    "properties": [
      {
        "id": "maru_1",
        "name": "仲通りオープンカフェ",
        "category": "食品",
        "price": 3000,
        "rate": 0.3
      },
      {
        "id": "maru_2",
        "name": "東京駅赤レンガ資料館",
        "category": "観光",
        "price": 12000,
        "rate": 0.1
      },
      {
        "id": "maru_3",
        "name": "丸の内中央鉄道本社",
        "category": "鉄道",
        "price": 50000,
        "rate": 0.05
      },
      {
        "id": "maru_4",
        "name": "三菱一号館商業棟",
        "category": "商業",
        "price": 42000,
        "rate": 0.05
      }
    ]
  },
  {
    "id": "omotesando",
    "name": "表参道",
    "type": "property",
    "region": "kanto",
    "gx": 12,
    "gz": 6,
    "x": 43.2,
    "z": 21.6,
    "properties": [
      {
        "id": "omote_1",
        "name": "原宿クレープ路面店",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "omote_2",
        "name": "青山表参道セレクト館",
        "category": "商業",
        "price": 32000,
        "rate": 0.06
      },
      {
        "id": "omote_3",
        "name": "明治神宮の森観光社",
        "category": "観光",
        "price": 14000,
        "rate": 0.1
      },
      {
        "id": "omote_4",
        "name": "青山ブランド旗艦店",
        "category": "商業",
        "price": 48000,
        "rate": 0.05
      }
    ]
  },
  {
    "id": "asakusabashi",
    "name": "浅草橋",
    "type": "blue",
    "region": "kanto",
    "gx": 22,
    "gz": 0,
    "x": 79.2,
    "z": 0
  },
  {
    "id": "ryogoku",
    "name": "両国",
    "type": "property",
    "region": "kanto",
    "gx": 22,
    "gz": 2,
    "x": 79.2,
    "z": 7.2,
    "properties": [
      {
        "id": "ryo_1",
        "name": "大相撲ちゃんこ鍋屋",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "ryo_2",
        "name": "江戸東京博物館",
        "category": "観光",
        "price": 10000,
        "rate": 0.12
      },
      {
        "id": "ryo_3",
        "name": "国技館イベント事業",
        "category": "商業",
        "price": 26000,
        "rate": 0.07
      },
      {
        "id": "ryo_4",
        "name": "総武線隅田川鉄橋",
        "category": "鉄道",
        "price": 18000,
        "rate": 0.09
      }
    ]
  },
  {
    "id": "minatomirai",
    "name": "みなとみらい",
    "type": "property",
    "region": "kanto",
    "gx": 16,
    "gz": 12,
    "x": 57.6,
    "z": 43.2,
    "properties": [
      {
        "id": "mm_1",
        "name": "山下公園カフェ街",
        "category": "食品",
        "price": 3000,
        "rate": 0.35
      },
      {
        "id": "mm_2",
        "name": "氷川丸海洋ミュージアム",
        "category": "観光",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "mm_3",
        "name": "ベイブリッジ港湾物流",
        "category": "商業",
        "price": 36000,
        "rate": 0.06
      },
      {
        "id": "mm_4",
        "name": "みなとみらい地下鉄道",
        "category": "鉄道",
        "price": 28000,
        "rate": 0.07
      }
    ]
  },
  {
    "id": "takatsuki",
    "name": "高槻",
    "type": "property",
    "region": "kansai",
    "gx": -24,
    "gz": 6,
    "x": -86.4,
    "z": 21.6,
    "properties": [
      {
        "id": "takat_1",
        "name": "富田老舗地酒蔵",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "takat_2",
        "name": "摂津峡自然公園",
        "category": "観光",
        "price": 7000,
        "rate": 0.15
      },
      {
        "id": "takat_3",
        "name": "淀川食品加工センター",
        "category": "工業",
        "price": 16000,
        "rate": 0.09
      },
      {
        "id": "takat_4",
        "name": "京阪急行連絡線",
        "category": "鉄道",
        "price": 22000,
        "rate": 0.08
      }
    ]
  },
  {
    "id": "seta",
    "name": "瀬田",
    "type": "property",
    "region": "kansai",
    "gx": -20,
    "gz": 6,
    "x": -72,
    "z": 21.6,
    "properties": [
      {
        "id": "seta_1",
        "name": "瀬田しじみ汁名店",
        "category": "水産",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "seta_2",
        "name": "石山寺門前茶屋",
        "category": "観光",
        "price": 6000,
        "rate": 0.16
      },
      {
        "id": "seta_3",
        "name": "湖西精密機器工場",
        "category": "工業",
        "price": 24000,
        "rate": 0.07
      },
      {
        "id": "seta_4",
        "name": "琵琶湖観光遊覧船",
        "category": "観光",
        "price": 11000,
        "rate": 0.11
      }
    ]
  },
  {
    "id": "sakae_ng",
    "name": "栄",
    "type": "property",
    "region": "chubu",
    "gx": -12,
    "gz": 6,
    "x": -43.2,
    "z": 21.6,
    "properties": [
      {
        "id": "sakae_1",
        "name": "手羽先発祥居酒屋",
        "category": "食品",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "sakae_2",
        "name": "オアシス地下街モール",
        "category": "商業",
        "price": 24000,
        "rate": 0.07
      },
      {
        "id": "sakae_3",
        "name": "名古屋テレビ塔展望台",
        "category": "観光",
        "price": 15000,
        "rate": 0.09
      },
      {
        "id": "sakae_4",
        "name": "名城環状地下鉄",
        "category": "鉄道",
        "price": 32000,
        "rate": 0.06
      }
    ]
  },
  {
    "id": "kanayama",
    "name": "金山",
    "type": "property",
    "region": "chubu",
    "gx": -12,
    "gz": 10,
    "x": -43.2,
    "z": 36,
    "properties": [
      {
        "id": "kana_ng1",
        "name": "きしめん立ち食い本店",
        "category": "食品",
        "price": 1000,
        "rate": 0.7
      },
      {
        "id": "kana_ng2",
        "name": "熱田神宮観光参道",
        "category": "観光",
        "price": 9000,
        "rate": 0.13
      },
      {
        "id": "kana_ng3",
        "name": "金山総合ターミナル駅",
        "category": "鉄道",
        "price": 30000,
        "rate": 0.06
      },
      {
        "id": "kana_ng4",
        "name": "中部航空機部品工場",
        "category": "工業",
        "price": 28000,
        "rate": 0.06
      }
    ]
  },
  {
    "id": "hakata_nakasu",
    "name": "中洲",
    "type": "property",
    "region": "kyushu",
    "gx": -62,
    "gz": 16,
    "x": -223.2,
    "z": 57.6,
    "properties": [
      {
        "id": "naka_1",
        "name": "博多ラーメン屋台街",
        "category": "食品",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "naka_2",
        "name": "中洲川端エンタメ街",
        "category": "商業",
        "price": 18000,
        "rate": 0.09
      },
      {
        "id": "naka_3",
        "name": "博多祇園山笠展示館",
        "category": "観光",
        "price": 8000,
        "rate": 0.14
      },
      {
        "id": "naka_4",
        "name": "九州新幹線博多基地",
        "category": "鉄道",
        "price": 36000,
        "rate": 0.05
      }
    ]
  },
  {
    "id": "susukino",
    "name": "すすきの",
    "type": "property",
    "region": "hokkaido",
    "gx": 26,
    "gz": -56,
    "x": 93.6,
    "z": -201.6,
    "properties": [
      {
        "id": "susu_1",
        "name": "札幌スープカレー本店",
        "category": "食品",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "susu_2",
        "name": "北海道海鮮居酒屋ビル",
        "category": "水産",
        "price": 16000,
        "rate": 0.09
      },
      {
        "id": "susu_3",
        "name": "大観覧車商業ビル",
        "category": "商業",
        "price": 22000,
        "rate": 0.08
      },
      {
        "id": "susu_4",
        "name": "札幌市電ループ線",
        "category": "鉄道",
        "price": 14000,
        "rate": 0.1
      }
    ]
  },
  {
    "id": "rifu_sendai",
    "name": "利府",
    "type": "property",
    "region": "tohoku",
    "gx": 26,
    "gz": -26,
    "x": 93.6,
    "z": -93.6,
    "properties": [
      {
        "id": "rifu_1",
        "name": "利府特産梨農園",
        "category": "農林",
        "price": 3000,
        "rate": 0.3
      },
      {
        "id": "rifu_2",
        "name": "松島湾展望リゾート",
        "category": "観光",
        "price": 12000,
        "rate": 0.11
      },
      {
        "id": "rifu_3",
        "name": "宮城スタジアム施設",
        "category": "観光",
        "price": 18000,
        "rate": 0.08
      },
      {
        "id": "rifu_4",
        "name": "新幹線総合車両基地",
        "category": "鉄道",
        "price": 34000,
        "rate": 0.06
      }
    ]
  },
  {
    "id": "hondori",
    "name": "本通",
    "type": "property",
    "region": "chugoku",
    "gx": -48,
    "gz": 6,
    "x": -172.8,
    "z": 21.6,
    "properties": [
      {
        "id": "hon_1",
        "name": "広島風お好み焼き村",
        "category": "食品",
        "price": 2000,
        "rate": 0.55
      },
      {
        "id": "hon_2",
        "name": "本通商店街アーケード",
        "category": "商業",
        "price": 16000,
        "rate": 0.09
      },
      {
        "id": "hon_3",
        "name": "ひろしま路面電車網",
        "category": "鉄道",
        "price": 20000,
        "rate": 0.08
      },
      {
        "id": "hon_4",
        "name": "瀬戸内レモン菓子工房",
        "category": "食品",
        "price": 4000,
        "rate": 0.25
      }
    ]
  },
  {
    "id": "sannomiya",
    "name": "三宮",
    "type": "property",
    "region": "kansai",
    "gx": -28,
    "gz": 6,
    "x": -100.8,
    "z": 21.6,
    "properties": [
      {
        "id": "san_1",
        "name": "神戸中華街小籠包店",
        "category": "食品",
        "price": 2000,
        "rate": 0.5
      },
      {
        "id": "san_2",
        "name": "異人館北野坂カフェ",
        "category": "観光",
        "price": 11000,
        "rate": 0.11
      },
      {
        "id": "san_3",
        "name": "三宮地下ショッピング",
        "category": "商業",
        "price": 28000,
        "rate": 0.06
      },
      {
        "id": "san_4",
        "name": "阪神神戸連絡特急線",
        "category": "鉄道",
        "price": 34000,
        "rate": 0.05
      }
    ]
  },
  {
    "id": "sea_bungo",
    "name": "豊後水道海路",
    "type": "sea_blue",
    "region": "shikoku",
    "gx": -52,
    "gz": 20,
    "x": -187.2,
    "z": 72,
    "isSea": true
  },
  {
    "id": "sea_amakusa_s",
    "name": "天草灘海路",
    "type": "sea_card",
    "region": "kyushu",
    "gx": -68,
    "gz": 28,
    "x": -244.8,
    "z": 100.8,
    "isSea": true
  },
  {
    "id": "sea_amami_s",
    "name": "奄美大海原海路",
    "type": "sea_blue",
    "region": "okinawa",
    "gx": -60,
    "gz": 44,
    "x": -216,
    "z": 158.4,
    "isSea": true
  },
  {
    "id": "sea_kume_s",
    "name": "慶良間諸島海路",
    "type": "sea_red",
    "region": "okinawa",
    "gx": -70,
    "gz": 52,
    "x": -252,
    "z": 187.2,
    "isSea": true
  },
  {
    "id": "sea_niigata_e",
    "name": "佐渡海峡東海路",
    "type": "sea_blue",
    "region": "chubu",
    "gx": 4,
    "gz": -20,
    "x": 14.4,
    "z": -72,
    "isSea": true
  },
  {
    "id": "sea_sado_e",
    "name": "佐渡東湾海路",
    "type": "sea_card",
    "region": "chubu",
    "gx": 2,
    "gz": -20,
    "x": 7.2,
    "z": -72,
    "isSea": true
  },
  {
    "id": "sea_sado_n",
    "name": "佐渡北沖海路",
    "type": "sea_blue",
    "region": "chubu",
    "gx": -2,
    "gz": -24,
    "x": -7.2,
    "z": -86.4,
    "isSea": true
  },
  {
    "id": "sea_japan_mid",
    "name": "日本海中央航路",
    "type": "sea_card",
    "region": "tohoku",
    "gx": -2,
    "gz": -28,
    "x": -7.2,
    "z": -100.8,
    "isSea": true
  },
  {
    "id": "sea_akita_w",
    "name": "秋田沖西海路",
    "type": "sea_red",
    "region": "tohoku",
    "gx": -2,
    "gz": -32,
    "x": -7.2,
    "z": -115.2,
    "isSea": true
  },
  {
    "id": "sea_akita_c",
    "name": "男鹿西海路",
    "type": "sea_blue",
    "region": "tohoku",
    "gx": 4,
    "gz": -32,
    "x": 14.4,
    "z": -115.2,
    "isSea": true
  },
  {
    "id": "sea_akita_bay",
    "name": "男鹿港沖海路",
    "type": "sea_card",
    "region": "tohoku",
    "gx": 8,
    "gz": -32,
    "x": 28.8,
    "z": -115.2,
    "isSea": true
  },
  {
    "id": "sea_tsugaru_w",
    "name": "津軽西沖海路",
    "type": "sea_blue",
    "region": "tohoku",
    "gx": -2,
    "gz": -42,
    "x": -7.2,
    "z": -151.2,
    "isSea": true
  },
  {
    "id": "sea_okushiri_w",
    "name": "日本海北海路",
    "type": "sea_red",
    "region": "hokkaido",
    "gx": -2,
    "gz": -56,
    "x": -7.2,
    "z": -201.6,
    "isSea": true
  },
  {
    "id": "okushiri_port",
    "name": "奥尻島港",
    "type": "port",
    "region": "hokkaido",
    "gx": 14,
    "gz": -56,
    "x": 50.4,
    "z": -201.6,
    "isSea": true,
    "isPort": true
  },
  {
    "id": "sea_rumoi_w",
    "name": "留萌沖海路",
    "type": "sea_blue",
    "region": "hokkaido",
    "gx": 14,
    "gz": -62,
    "x": 50.4,
    "z": -223.2,
    "isSea": true
  },
  {
    "id": "sea_soya_w",
    "name": "利尻水道海路",
    "type": "sea_card",
    "region": "hokkaido",
    "gx": 14,
    "gz": -68,
    "x": 50.4,
    "z": -244.8,
    "isSea": true
  },
  {
    "id": "rishiri_port",
    "name": "利尻・礼文港",
    "type": "port",
    "region": "hokkaido",
    "gx": 22,
    "gz": -68,
    "x": 79.2,
    "z": -244.8,
    "isSea": true,
    "isPort": true
  },
  {
    "id": "sea_noto_n",
    "name": "能登北沖海路",
    "type": "sea_blue",
    "region": "chubu",
    "gx": -14,
    "gz": -26,
    "x": -50.4,
    "z": -93.6,
    "isSea": true
  },
  {
    "id": "sea_wakasa_n",
    "name": "若狭北沖海路",
    "type": "sea_card",
    "region": "kansai",
    "gx": -30,
    "gz": -26,
    "x": -108,
    "z": -93.6,
    "isSea": true
  },
  {
    "id": "sea_sanin_w",
    "name": "山陰遠洋海路",
    "type": "sea_red",
    "region": "chugoku",
    "gx": -54,
    "gz": -26,
    "x": -194.4,
    "z": -93.6,
    "isSea": true
  },
  {
    "id": "oki_port",
    "name": "隠岐諸島港",
    "type": "port",
    "region": "chugoku",
    "gx": -54,
    "gz": -14,
    "x": -194.4,
    "z": -50.4,
    "isSea": true,
    "isPort": true
  },
  {
    "id": "sea_izumo_n",
    "name": "出雲北沖海路",
    "type": "sea_blue",
    "region": "chugoku",
    "gx": -54,
    "gz": -8,
    "x": -194.4,
    "z": -28.8,
    "isSea": true
  },
  {
    "id": "sea_tottori_n",
    "name": "山陰中央海路",
    "type": "sea_card",
    "region": "chugoku",
    "gx": -38,
    "gz": -14,
    "x": -136.8,
    "z": -50.4,
    "isSea": true
  },
  {
    "id": "sea_toyooka_n",
    "name": "但馬北沖海路",
    "type": "sea_blue",
    "region": "kansai",
    "gx": -30,
    "gz": -14,
    "x": -108,
    "z": -50.4,
    "isSea": true
  },
  {
    "id": "sea_genkai_n",
    "name": "対馬海峡北航路",
    "type": "sea_blue",
    "region": "kyushu",
    "gx": -68,
    "gz": -14,
    "x": -244.8,
    "z": -50.4,
    "isSea": true
  },
  {
    "id": "tsushima_port",
    "name": "対馬厳原港",
    "type": "port",
    "region": "kyushu",
    "gx": -68,
    "gz": 6,
    "x": -244.8,
    "z": 21.6,
    "isSea": true,
    "isPort": true
  },
  {
    "id": "sea_karatsu_n",
    "name": "玄界灘南航路",
    "type": "sea_red",
    "region": "kyushu",
    "gx": -68,
    "gz": 10,
    "x": -244.8,
    "z": 36,
    "isSea": true
  },
  {
    "id": "sea_kujukuri",
    "name": "九十九里海路",
    "type": "sea_blue",
    "region": "kanto",
    "gx": 36,
    "gz": 10,
    "x": 129.6,
    "z": 36,
    "isSea": true
  },
  {
    "id": "sea_boso_se",
    "name": "犬吠房総海路",
    "type": "sea_card",
    "region": "kanto",
    "gx": 36,
    "gz": 14,
    "x": 129.6,
    "z": 50.4,
    "isSea": true
  },
  {
    "id": "sea_sotobo",
    "name": "外房南沖海路",
    "type": "sea_red",
    "region": "kanto",
    "gx": 30,
    "gz": 14,
    "x": 108,
    "z": 50.4,
    "isSea": true
  },
  {
    "id": "sea_tosa_n",
    "name": "土佐湾沖海路",
    "type": "sea_blue",
    "region": "shikoku",
    "gx": -38,
    "gz": 24,
    "x": -136.8,
    "z": 86.4,
    "isSea": true
  },
  {
    "id": "sea_tosa_s",
    "name": "太平洋南海路",
    "type": "sea_card",
    "region": "shikoku",
    "gx": -38,
    "gz": 28,
    "x": -136.8,
    "z": 100.8,
    "isSea": true
  },
  {
    "id": "sea_hyuga_e",
    "name": "日向灘東海路",
    "type": "sea_red",
    "region": "kyushu",
    "gx": -44,
    "gz": 28,
    "x": -158.4,
    "z": 100.8,
    "isSea": true
  },
  {
    "id": "sea_hyuga_w",
    "name": "日向灘西海路",
    "type": "sea_blue",
    "region": "kyushu",
    "gx": -48,
    "gz": 28,
    "x": -172.8,
    "z": 100.8,
    "isSea": true
  },
  {
    "id": "sea_nichinan_port",
    "name": "日南油津港",
    "type": "port",
    "region": "kyushu",
    "gx": -48,
    "gz": 32,
    "x": -172.8,
    "z": 115.2,
    "isSea": true,
    "isPort": true
  },
  {
    "id": "galaxy_1",
    "name": "銀河入口駅",
    "type": "galaxy_blue",
    "region": "galaxy",
    "gx": -22,
    "gz": -78,
    "x": -79.2,
    "z": -280.8
  },
  {
    "id": "galaxy_2",
    "name": "アンドロメダ駅",
    "type": "galaxy_blue",
    "region": "galaxy",
    "gx": -16,
    "gz": -78,
    "x": -57.6,
    "z": -280.8
  },
  {
    "id": "galaxy_3",
    "name": "ペガサス駅",
    "type": "galaxy_blue",
    "region": "galaxy",
    "gx": -10,
    "gz": -78,
    "x": -36,
    "z": -280.8
  },
  {
    "id": "galaxy_4",
    "name": "オリオン駅",
    "type": "galaxy_blue",
    "region": "galaxy",
    "gx": -4,
    "gz": -78,
    "x": -14.4,
    "z": -280.8
  },
  {
    "id": "galaxy_5",
    "name": "シリウス駅",
    "type": "galaxy_blue",
    "region": "galaxy",
    "gx": 2,
    "gz": -78,
    "x": 7.2,
    "z": -280.8
  },
  {
    "id": "galaxy_6",
    "name": "プロキオン駅",
    "type": "galaxy_blue",
    "region": "galaxy",
    "gx": 8,
    "gz": -78,
    "x": 28.8,
    "z": -280.8
  },
  {
    "id": "galaxy_7",
    "name": "ベテルギウス駅",
    "type": "galaxy_blue",
    "region": "galaxy",
    "gx": 8,
    "gz": -84,
    "x": 28.8,
    "z": -302.4
  },
  {
    "id": "galaxy_8",
    "name": "プレアデス駅",
    "type": "galaxy_blue",
    "region": "galaxy",
    "gx": 8,
    "gz": -90,
    "x": 28.8,
    "z": -324
  },
  {
    "id": "galaxy_9",
    "name": "こと座ベガ駅",
    "type": "galaxy_blue",
    "region": "galaxy",
    "gx": 8,
    "gz": -96,
    "x": 28.8,
    "z": -345.6
  },
  {
    "id": "galaxy_10",
    "name": "アルタイル駅",
    "type": "galaxy_blue",
    "region": "galaxy",
    "gx": 8,
    "gz": -102,
    "x": 28.8,
    "z": -367.2
  },
  {
    "id": "galaxy_11",
    "name": "はくちょう座駅",
    "type": "galaxy_blue",
    "region": "galaxy",
    "gx": 2,
    "gz": -102,
    "x": 7.2,
    "z": -367.2
  },
  {
    "id": "galaxy_12",
    "name": "天の川中央駅",
    "type": "galaxy_blue",
    "region": "galaxy",
    "gx": -4,
    "gz": -102,
    "x": -14.4,
    "z": -367.2
  },
  {
    "id": "galaxy_13",
    "name": "さそり座駅",
    "type": "galaxy_blue",
    "region": "galaxy",
    "gx": -10,
    "gz": -102,
    "x": -36,
    "z": -367.2
  },
  {
    "id": "galaxy_14",
    "name": "アンタレス駅",
    "type": "galaxy_blue",
    "region": "galaxy",
    "gx": -16,
    "gz": -102,
    "x": -57.6,
    "z": -367.2
  },
  {
    "id": "galaxy_15",
    "name": "いて座星雲駅",
    "type": "galaxy_blue",
    "region": "galaxy",
    "gx": -16,
    "gz": -96,
    "x": -57.6,
    "z": -345.6
  },
  {
    "id": "galaxy_16",
    "name": "カシオペア駅",
    "type": "galaxy_blue",
    "region": "galaxy",
    "gx": -16,
    "gz": -90,
    "x": -57.6,
    "z": -324
  },
  {
    "id": "galaxy_17",
    "name": "木星衛星駅",
    "type": "galaxy_blue",
    "region": "galaxy",
    "gx": -16,
    "gz": -84,
    "x": -57.6,
    "z": -302.4
  },
  {
    "id": "galaxy_18",
    "name": "土星リング駅",
    "type": "galaxy_blue",
    "region": "galaxy",
    "gx": -10,
    "gz": -84,
    "x": -36,
    "z": -302.4
  },
  {
    "id": "galaxy_19",
    "name": "火星キャナル駅",
    "type": "galaxy_blue",
    "region": "galaxy",
    "gx": -4,
    "gz": -84,
    "x": -14.4,
    "z": -302.4
  },
  {
    "id": "galaxy_20",
    "name": "月の都駅",
    "type": "galaxy_blue",
    "region": "galaxy",
    "gx": 2,
    "gz": -84,
    "x": 7.2,
    "z": -302.4
  },
  {
    "id": "galaxy_21",
    "name": "太陽終着駅",
    "type": "galaxy_goal",
    "region": "galaxy",
    "gx": 2,
    "gz": -92,
    "x": 7.2,
    "z": -331.2
  },
  {
    "id": "bombiras_1",
    "name": "ボンビラス着陸点",
    "type": "bombiras_red",
    "region": "bombiras",
    "gx": 37,
    "gz": 57,
    "x": 133.2,
    "z": 205.2
  },
  {
    "id": "bombiras_2",
    "name": "借金地獄谷",
    "type": "bombiras_red",
    "region": "bombiras",
    "gx": 40,
    "gz": 57,
    "x": 144,
    "z": 205.2
  },
  {
    "id": "bombiras_3",
    "name": "暗黒クレーター",
    "type": "bombiras_red",
    "region": "bombiras",
    "gx": 43,
    "gz": 57,
    "x": 154.8,
    "z": 205.2
  },
  {
    "id": "bombiras_4",
    "name": "運命の分岐路",
    "type": "bombiras_red",
    "region": "bombiras",
    "gx": 46,
    "gz": 57,
    "x": 165.6,
    "z": 205.2
  },
  {
    "id": "bombiras_a1",
    "name": "灼熱溶岩道",
    "type": "bombiras_red",
    "region": "bombiras",
    "gx": 46,
    "gz": 52,
    "x": 165.6,
    "z": 187.2
  },
  {
    "id": "bombiras_a2",
    "name": "赤字マグマ海",
    "type": "bombiras_red",
    "region": "bombiras",
    "gx": 49,
    "gz": 52,
    "x": 176.4,
    "z": 187.2
  },
  {
    "id": "bombiras_a3",
    "name": "貧乏大火山",
    "type": "bombiras_red",
    "region": "bombiras",
    "gx": 52,
    "gz": 52,
    "x": 187.2,
    "z": 187.2
  },
  {
    "id": "bombiras_a4",
    "name": "炎の試練門",
    "type": "bombiras_red",
    "region": "bombiras",
    "gx": 55,
    "gz": 52,
    "x": 198,
    "z": 187.2
  },
  {
    "id": "bombiras_door_0",
    "name": "運命の扉A",
    "type": "bombiras_escape",
    "region": "bombiras",
    "gx": 57,
    "gz": 52,
    "x": 205.2,
    "z": 187.2
  },
  {
    "id": "bombiras_b1",
    "name": "絶望の荒野",
    "type": "bombiras_red",
    "region": "bombiras",
    "gx": 49,
    "gz": 57,
    "x": 176.4,
    "z": 205.2
  },
  {
    "id": "bombiras_b2",
    "name": "借金地獄橋",
    "type": "bombiras_red",
    "region": "bombiras",
    "gx": 51,
    "gz": 57,
    "x": 183.6,
    "z": 205.2
  },
  {
    "id": "bombiras_b3",
    "name": "嵐の魔境",
    "type": "bombiras_red",
    "region": "bombiras",
    "gx": 53,
    "gz": 57,
    "x": 190.8,
    "z": 205.2
  },
  {
    "id": "bombiras_b4",
    "name": "虚無の回廊",
    "type": "bombiras_red",
    "region": "bombiras",
    "gx": 55,
    "gz": 57,
    "x": 198,
    "z": 205.2
  },
  {
    "id": "bombiras_door_1",
    "name": "運命の扉B",
    "type": "bombiras_escape",
    "region": "bombiras",
    "gx": 57,
    "gz": 57,
    "x": 205.2,
    "z": 205.2
  },
  {
    "id": "bombiras_c1",
    "name": "極寒氷河道",
    "type": "bombiras_red",
    "region": "bombiras",
    "gx": 46,
    "gz": 62,
    "x": 165.6,
    "z": 223.2
  },
  {
    "id": "bombiras_c2",
    "name": "氷結クレバス",
    "type": "bombiras_red",
    "region": "bombiras",
    "gx": 49,
    "gz": 62,
    "x": 176.4,
    "z": 223.2
  },
  {
    "id": "bombiras_c3",
    "name": "涙の氷壁",
    "type": "bombiras_red",
    "region": "bombiras",
    "gx": 52,
    "gz": 62,
    "x": 187.2,
    "z": 223.2
  },
  {
    "id": "bombiras_c4",
    "name": "氷の試練門",
    "type": "bombiras_red",
    "region": "bombiras",
    "gx": 55,
    "gz": 62,
    "x": 198,
    "z": 223.2
  },
  {
    "id": "bombiras_door_2",
    "name": "運命の扉C",
    "type": "bombiras_escape",
    "region": "bombiras",
    "gx": 57,
    "gz": 62,
    "x": 205.2,
    "z": 223.2
  },
  {
    "id": "sea_aomori_w",
    "name": "津軽沖西",
    "type": "sea_blue",
    "region": "tohoku",
    "gx": -2,
    "gz": -38,
    "x": -7.2,
    "z": -136.8
  },
  {
    "id": "sea_matsumae_w",
    "name": "松前沖",
    "type": "sea_card",
    "region": "hokkaido",
    "gx": -2,
    "gz": -48,
    "x": -7.2,
    "z": -172.8
  },
  {
    "id": "sea_esashi_w",
    "name": "江差沖",
    "type": "sea_blue",
    "region": "hokkaido",
    "gx": -2,
    "gz": -52,
    "x": -7.2,
    "z": -187.2
  },
  {
    "id": "sea_hokkaido_sw1",
    "name": "日本海北路1",
    "type": "sea_blue",
    "region": "hokkaido",
    "gx": 2,
    "gz": -56,
    "x": 7.2,
    "z": -201.6
  },
  {
    "id": "sea_hokkaido_sw2",
    "name": "日本海北路2",
    "type": "sea_card",
    "region": "hokkaido",
    "gx": 6,
    "gz": -56,
    "x": 21.6,
    "z": -201.6
  },
  {
    "id": "sea_hokkaido_sw3",
    "name": "奥尻海峡",
    "type": "sea_red",
    "region": "hokkaido",
    "gx": 10,
    "gz": -56,
    "x": 36,
    "z": -201.6
  },
  {
    "id": "sea_rebun_w",
    "name": "礼文沖",
    "type": "sea_blue",
    "region": "hokkaido",
    "gx": 18,
    "gz": -68,
    "x": 64.8,
    "z": -244.8
  },
  {
    "id": "sea_echizen_n",
    "name": "越前沖",
    "type": "sea_blue",
    "region": "chubu",
    "gx": -18,
    "gz": -26,
    "x": -64.8,
    "z": -93.6
  },
  {
    "id": "sea_tsuruga_n",
    "name": "敦賀沖",
    "type": "sea_card",
    "region": "chubu",
    "gx": -22,
    "gz": -26,
    "x": -79.2,
    "z": -93.6
  },
  {
    "id": "sea_maizuru_n",
    "name": "舞鶴沖",
    "type": "sea_red",
    "region": "kansai",
    "gx": -26,
    "gz": -26,
    "x": -93.6,
    "z": -93.6
  },
  {
    "id": "sea_tango_n",
    "name": "丹後沖",
    "type": "sea_blue",
    "region": "kansai",
    "gx": -36,
    "gz": -26,
    "x": -129.6,
    "z": -93.6
  },
  {
    "id": "sea_inaba_n",
    "name": "因幡沖",
    "type": "sea_card",
    "region": "chugoku",
    "gx": -42,
    "gz": -26,
    "x": -151.2,
    "z": -93.6
  },
  {
    "id": "sea_oki_nw",
    "name": "隠岐北西沖",
    "type": "sea_blue",
    "region": "chugoku",
    "gx": -48,
    "gz": -26,
    "x": -172.8,
    "z": -93.6
  },
  {
    "id": "sea_oki_n",
    "name": "隠岐北沖",
    "type": "sea_blue",
    "region": "chugoku",
    "gx": -54,
    "gz": -22,
    "x": -194.4,
    "z": -79.2
  },
  {
    "id": "sea_oki_mid",
    "name": "隠岐海峡",
    "type": "sea_card",
    "region": "chugoku",
    "gx": -54,
    "gz": -18,
    "x": -194.4,
    "z": -64.8
  },
  {
    "id": "sea_shimane_n",
    "name": "島根半島沖",
    "type": "sea_blue",
    "region": "chugoku",
    "gx": -50,
    "gz": -14,
    "x": -180,
    "z": -50.4
  },
  {
    "id": "sea_yonago_n",
    "name": "弓ヶ浜沖",
    "type": "sea_red",
    "region": "chugoku",
    "gx": -44,
    "gz": -14,
    "x": -158.4,
    "z": -50.4
  },
  {
    "id": "sea_tajima_n",
    "name": "但馬沖",
    "type": "sea_blue",
    "region": "kansai",
    "gx": -34,
    "gz": -14,
    "x": -122.4,
    "z": -50.4
  },
  {
    "id": "sea_kasumi_n",
    "name": "香住沖",
    "type": "sea_card",
    "region": "kansai",
    "gx": -30,
    "gz": -8,
    "x": -108,
    "z": -28.8
  },
  {
    "id": "sea_hagi_n",
    "name": "萩沖",
    "type": "sea_blue",
    "region": "chugoku",
    "gx": -60,
    "gz": -14,
    "x": -216,
    "z": -50.4
  },
  {
    "id": "sea_shimonoseki_n",
    "name": "響灘",
    "type": "sea_card",
    "region": "chugoku",
    "gx": -64,
    "gz": -14,
    "x": -230.4,
    "z": -50.4
  },
  {
    "id": "sea_tsushima_nw",
    "name": "朝鮮海峡東",
    "type": "sea_blue",
    "region": "kyushu",
    "gx": -68,
    "gz": -8,
    "x": -244.8,
    "z": -28.8
  },
  {
    "id": "sea_tsushima_n",
    "name": "対馬北沖",
    "type": "sea_red",
    "region": "kyushu",
    "gx": -68,
    "gz": -2,
    "x": -244.8,
    "z": -7.2
  },
  {
    "id": "sea_tsushima_c",
    "name": "対馬海峡",
    "type": "sea_blue",
    "region": "kyushu",
    "gx": -68,
    "gz": 2,
    "x": -244.8,
    "z": 7.2
  },
  {
    "id": "numata_h",
    "name": "沼田",
    "type": "blue",
    "region": "hokkaido",
    "gx": 26,
    "gz": -64,
    "x": 93.6,
    "z": -230.4
  },
  {
    "id": "horokanai",
    "name": "幌加内",
    "type": "card",
    "region": "hokkaido",
    "gx": 30,
    "gz": -64,
    "x": 108,
    "z": -230.4
  },
  {
    "id": "kenbuchi",
    "name": "剣淵",
    "type": "blue",
    "region": "hokkaido",
    "gx": 32,
    "gz": -64,
    "x": 115.2,
    "z": -230.4
  },
  {
    "id": "shibetsu_h",
    "name": "士別",
    "type": "property",
    "region": "hokkaido",
    "gx": 34,
    "gz": -64,
    "x": 122.4,
    "z": -230.4,
    "properties": [
      {
        "id": "shibetsu_h_1",
        "name": "士別サフォーク牧場",
        "category": "農林",
        "price": 2000,
        "rate": 0.25
      },
      {
        "id": "shibetsu_h_2",
        "name": "羊と雲の丘展望台",
        "category": "観光",
        "price": 5000,
        "rate": 0.12
      },
      {
        "id": "shibetsu_h_3",
        "name": "天塩川米粉パン屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.5
      },
      {
        "id": "shibetsu_h_4",
        "name": "士別自動車試験場",
        "category": "工業",
        "price": 18000,
        "rate": 0.06
      }
    ]
  },
  {
    "id": "furen",
    "name": "風連",
    "type": "red",
    "region": "hokkaido",
    "gx": 36,
    "gz": -64,
    "x": 129.6,
    "z": -230.4
  },
  {
    "id": "shimokawa",
    "name": "下川",
    "type": "blue",
    "region": "hokkaido",
    "gx": 38,
    "gz": -64,
    "x": 136.8,
    "z": -230.4
  },
  {
    "id": "okoppe",
    "name": "興部",
    "type": "property",
    "region": "hokkaido",
    "gx": 42,
    "gz": -64,
    "x": 151.2,
    "z": -230.4,
    "properties": [
      {
        "id": "okoppe_1",
        "name": "興部アイス工房",
        "category": "食品",
        "price": 1000,
        "rate": 0.55
      },
      {
        "id": "okoppe_2",
        "name": "オホーツク酪農牧場",
        "category": "農林",
        "price": 4000,
        "rate": 0.18
      },
      {
        "id": "okoppe_3",
        "name": "毛ガニ加工工場",
        "category": "水産",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "okoppe_4",
        "name": "ノースプレインファーム",
        "category": "商業",
        "price": 12000,
        "rate": 0.08
      }
    ]
  },
  {
    "id": "takara_dohoku",
    "name": "北見滝ノ上",
    "type": "nice_card",
    "region": "hokkaido",
    "gx": 44,
    "gz": -64,
    "x": 158.4,
    "z": -230.4
  },
  {
    "id": "yubetsu_n",
    "name": "湧別",
    "type": "blue",
    "region": "hokkaido",
    "gx": 46,
    "gz": -64,
    "x": 165.6,
    "z": -230.4
  },
  {
    "id": "takara_h_mid",
    "name": "羽幌南",
    "type": "red",
    "region": "hokkaido",
    "gx": 24,
    "gz": -64,
    "x": 86.4,
    "z": -230.4
  },
  {
    "id": "yoichi",
    "name": "余市",
    "type": "property",
    "region": "hokkaido",
    "gx": 22,
    "gz": -56,
    "x": 79.2,
    "z": -201.6,
    "properties": [
      {
        "id": "yoichi_1",
        "name": "余市ウイスキー蒸溜所",
        "category": "食品",
        "price": 15000,
        "rate": 0.08
      },
      {
        "id": "yoichi_2",
        "name": "積丹アップル園",
        "category": "農林",
        "price": 2000,
        "rate": 0.3
      },
      {
        "id": "yoichi_3",
        "name": "ニッカ記念館",
        "category": "観光",
        "price": 6000,
        "rate": 0.14
      },
      {
        "id": "yoichi_4",
        "name": "余市海鮮市場",
        "category": "水産",
        "price": 4000,
        "rate": 0.18
      }
    ]
  },
  {
    "id": "kyogoku",
    "name": "京極",
    "type": "blue",
    "region": "hokkaido",
    "gx": 22,
    "gz": -52,
    "x": 79.2,
    "z": -187.2
  },
  {
    "id": "kimobetsu",
    "name": "喜茂別",
    "type": "red",
    "region": "hokkaido",
    "gx": 24,
    "gz": -52,
    "x": 86.4,
    "z": -187.2
  },
  {
    "id": "jozankei",
    "name": "定山渓",
    "type": "property",
    "region": "hokkaido",
    "gx": 26,
    "gz": -52,
    "x": 93.6,
    "z": -187.2,
    "properties": [
      {
        "id": "jozankei_1",
        "name": "定山渓温泉街",
        "category": "観光",
        "price": 12000,
        "rate": 0.09
      },
      {
        "id": "jozankei_2",
        "name": "かっぱ家族の湯",
        "category": "観光",
        "price": 5000,
        "rate": 0.15
      },
      {
        "id": "jozankei_3",
        "name": "温泉まんじゅう本舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      },
      {
        "id": "jozankei_4",
        "name": "豊平峡ダム観光",
        "category": "商業",
        "price": 16000,
        "rate": 0.06
      }
    ]
  },
  {
    "id": "enniva",
    "name": "恵庭",
    "type": "card",
    "region": "hokkaido",
    "gx": 30,
    "gz": -52,
    "x": 108,
    "z": -187.2
  },
  {
    "id": "chitose_city",
    "name": "千歳",
    "type": "property",
    "region": "hokkaido",
    "gx": 34,
    "gz": -52,
    "x": 122.4,
    "z": -187.2,
    "properties": [
      {
        "id": "chitose_city_1",
        "name": "サーモンパーク",
        "category": "観光",
        "price": 6000,
        "rate": 0.14
      },
      {
        "id": "chitose_city_2",
        "name": "支笏湖遊覧船",
        "category": "観光",
        "price": 10000,
        "rate": 0.1
      },
      {
        "id": "chitose_city_3",
        "name": "北海道銘菓工場",
        "category": "食品",
        "price": 14000,
        "rate": 0.08
      },
      {
        "id": "chitose_city_4",
        "name": "半導体先端拠点",
        "category": "工業",
        "price": 45000,
        "rate": 0.05
      }
    ]
  },
  {
    "id": "bibai",
    "name": "美唄",
    "type": "blue",
    "region": "hokkaido",
    "gx": 24,
    "gz": -58,
    "x": 86.4,
    "z": -208.8
  },
  {
    "id": "sunagawa",
    "name": "砂川",
    "type": "card_shop",
    "region": "hokkaido",
    "gx": 26,
    "gz": -58,
    "x": 93.6,
    "z": -208.8
  },
  {
    "id": "ashibetsu",
    "name": "芦別",
    "type": "red",
    "region": "hokkaido",
    "gx": 30,
    "gz": -58,
    "x": 108,
    "z": -208.8
  },
  {
    "id": "akabira",
    "name": "赤平",
    "type": "blue",
    "region": "hokkaido",
    "gx": 32,
    "gz": -58,
    "x": 115.2,
    "z": -208.8
  },
  {
    "id": "biei_s",
    "name": "上富良野",
    "type": "nice_card",
    "region": "hokkaido",
    "gx": 42,
    "gz": -58,
    "x": 151.2,
    "z": -208.8
  },
  {
    "id": "minami_furano",
    "name": "南富良野",
    "type": "blue",
    "region": "hokkaido",
    "gx": 42,
    "gz": -56,
    "x": 151.2,
    "z": -201.6
  },
  {
    "id": "shihoro",
    "name": "士幌",
    "type": "blue",
    "region": "hokkaido",
    "gx": 44,
    "gz": -56,
    "x": 158.4,
    "z": -201.6
  },
  {
    "id": "kamishihoro",
    "name": "上士幌",
    "type": "card",
    "region": "hokkaido",
    "gx": 44,
    "gz": -58,
    "x": 158.4,
    "z": -208.8
  },
  {
    "id": "oketo",
    "name": "置戸",
    "type": "red",
    "region": "hokkaido",
    "gx": 44,
    "gz": -60,
    "x": 158.4,
    "z": -216
  },
  {
    "id": "kunneppu",
    "name": "訓子府",
    "type": "blue",
    "region": "hokkaido",
    "gx": 46,
    "gz": -60,
    "x": 165.6,
    "z": -216
  },
  {
    "id": "makubetsu",
    "name": "幕別",
    "type": "property",
    "region": "hokkaido",
    "gx": 46,
    "gz": -56,
    "x": 165.6,
    "z": -201.6,
    "properties": [
      {
        "id": "makubetsu_1",
        "name": "十勝パークゴルフ場",
        "category": "観光",
        "price": 4000,
        "rate": 0.16
      },
      {
        "id": "makubetsu_2",
        "name": "十勝小麦製粉所",
        "category": "食品",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "makubetsu_3",
        "name": "モール温泉ホテル",
        "category": "観光",
        "price": 12000,
        "rate": 0.09
      },
      {
        "id": "makubetsu_4",
        "name": "十勝牛牧場",
        "category": "農林",
        "price": 16000,
        "rate": 0.07
      }
    ]
  },
  {
    "id": "ashoro",
    "name": "足寄",
    "type": "property",
    "region": "hokkaido",
    "gx": 46,
    "gz": -58,
    "x": 165.6,
    "z": -208.8,
    "properties": [
      {
        "id": "ashoro_1",
        "name": "ラワンブキ農園",
        "category": "農林",
        "price": 2000,
        "rate": 0.3
      },
      {
        "id": "ashoro_2",
        "name": "オンネトー展望台",
        "category": "観光",
        "price": 5000,
        "rate": 0.14
      },
      {
        "id": "ashoro_3",
        "name": "あしょろチーズ工房",
        "category": "食品",
        "price": 4000,
        "rate": 0.2
      },
      {
        "id": "ashoro_4",
        "name": "十勝木材加工所",
        "category": "農林",
        "price": 9000,
        "rate": 0.1
      }
    ]
  },
  {
    "id": "rikubetsu",
    "name": "陸別",
    "type": "blue",
    "region": "hokkaido",
    "gx": 48,
    "gz": -58,
    "x": 172.8,
    "z": -208.8
  },
  {
    "id": "hiroo",
    "name": "広尾",
    "type": "property",
    "region": "hokkaido",
    "gx": 46,
    "gz": -50,
    "x": 165.6,
    "z": -180,
    "properties": [
      {
        "id": "hiroo_1",
        "name": "サンタランド公園",
        "category": "観光",
        "price": 4000,
        "rate": 0.16
      },
      {
        "id": "hiroo_2",
        "name": "広尾ししゃも漁港",
        "category": "水産",
        "price": 5000,
        "rate": 0.15
      },
      {
        "id": "hiroo_3",
        "name": "十勝港物流拠点",
        "category": "商業",
        "price": 12000,
        "rate": 0.08
      },
      {
        "id": "hiroo_4",
        "name": "えりも昆布加工場",
        "category": "水産",
        "price": 7000,
        "rate": 0.12
      }
    ]
  },
  {
    "id": "taiki_h",
    "name": "大樹",
    "type": "card",
    "region": "hokkaido",
    "gx": 46,
    "gz": -52,
    "x": 165.6,
    "z": -187.2
  },
  {
    "id": "urakawa",
    "name": "浦河",
    "type": "blue",
    "region": "hokkaido",
    "gx": 42,
    "gz": -52,
    "x": 151.2,
    "z": -187.2
  },
  {
    "id": "shiranuka",
    "name": "白糠",
    "type": "red",
    "region": "hokkaido",
    "gx": 50,
    "gz": -54,
    "x": 180,
    "z": -194.4
  },
  {
    "id": "teshikaga",
    "name": "弟子屈",
    "type": "nice_card",
    "region": "hokkaido",
    "gx": 52,
    "gz": -58,
    "x": 187.2,
    "z": -208.8
  },
  {
    "id": "tsubetsu",
    "name": "津別",
    "type": "blue",
    "region": "hokkaido",
    "gx": 50,
    "gz": -58,
    "x": 180,
    "z": -208.8
  },
  {
    "id": "koshimizu",
    "name": "小清水",
    "type": "blue",
    "region": "hokkaido",
    "gx": 54,
    "gz": -58,
    "x": 194.4,
    "z": -208.8
  },
  {
    "id": "shibetsu_e",
    "name": "標津",
    "type": "property",
    "region": "hokkaido",
    "gx": 56,
    "gz": -58,
    "x": 201.6,
    "z": -208.8,
    "properties": [
      {
        "id": "shibetsu_e_1",
        "name": "標津サーモン科学館",
        "category": "観光",
        "price": 5000,
        "rate": 0.15
      },
      {
        "id": "shibetsu_e_2",
        "name": "秋鮭定置網漁業",
        "category": "水産",
        "price": 9000,
        "rate": 0.12
      },
      {
        "id": "shibetsu_e_3",
        "name": "野付半島トドワラ",
        "category": "観光",
        "price": 4000,
        "rate": 0.18
      },
      {
        "id": "shibetsu_e_4",
        "name": "いくら醤油漬工房",
        "category": "食品",
        "price": 6000,
        "rate": 0.14
      }
    ]
  },
  {
    "id": "betsukai",
    "name": "別海",
    "type": "property",
    "region": "hokkaido",
    "gx": 56,
    "gz": -56,
    "x": 201.6,
    "z": -201.6,
    "properties": [
      {
        "id": "betsukai_1",
        "name": "別海ジャンボホタテ",
        "category": "水産",
        "price": 5000,
        "rate": 0.16
      },
      {
        "id": "betsukai_2",
        "name": "根釧台地メガ牧場",
        "category": "農林",
        "price": 18000,
        "rate": 0.07
      },
      {
        "id": "betsukai_3",
        "name": "別海ミルク工場",
        "category": "食品",
        "price": 12000,
        "rate": 0.09
      },
      {
        "id": "betsukai_4",
        "name": "風蓮湖野鳥公園",
        "category": "観光",
        "price": 4000,
        "rate": 0.18
      }
    ]
  },
  {
    "id": "kushiro_n",
    "name": "釧路湿原",
    "type": "blue",
    "region": "hokkaido",
    "gx": 54,
    "gz": -56,
    "x": 194.4,
    "z": -201.6
  },
  {
    "id": "tsugaru_kanagi",
    "name": "二ツ井",
    "type": "blue",
    "region": "tohoku",
    "gx": 14,
    "gz": -34,
    "x": 50.4,
    "z": -122.4
  },
  {
    "id": "tappi_s",
    "name": "蟹田",
    "type": "card",
    "region": "tohoku",
    "gx": 18,
    "gz": -34,
    "x": 64.8,
    "z": -122.4
  },
  {
    "id": "mutsu_bay",
    "name": "浅虫温泉",
    "type": "property",
    "region": "tohoku",
    "gx": 26,
    "gz": -40,
    "x": 93.6,
    "z": -144,
    "properties": [
      {
        "id": "asamushi_1",
        "name": "浅虫水族館",
        "category": "観光",
        "price": 6000,
        "rate": 0.13
      },
      {
        "id": "asamushi_2",
        "name": "浅虫温泉旅館",
        "category": "観光",
        "price": 10000,
        "rate": 0.1
      },
      {
        "id": "asamushi_3",
        "name": "陸奥湾ホタテ養殖",
        "category": "水産",
        "price": 5000,
        "rate": 0.16
      },
      {
        "id": "asamushi_4",
        "name": "久慈良餅本舗",
        "category": "食品",
        "price": 1000,
        "rate": 0.5
      }
    ]
  },
  {
    "id": "shichinohe",
    "name": "七戸十和田",
    "type": "blue",
    "region": "tohoku",
    "gx": 28,
    "gz": -40,
    "x": 100.8,
    "z": -144
  },
  {
    "id": "kuji",
    "name": "久慈",
    "type": "property",
    "region": "tohoku",
    "gx": 30,
    "gz": -34,
    "x": 108,
    "z": -122.4,
    "properties": [
      {
        "id": "kuji_1",
        "name": "久慈琥珀博物館",
        "category": "観光",
        "price": 5000,
        "rate": 0.14
      },
      {
        "id": "kuji_2",
        "name": "北限の海女さん漁",
        "category": "水産",
        "price": 4000,
        "rate": 0.18
      },
      {
        "id": "kuji_3",
        "name": "まめぶ汁食堂",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      },
      {
        "id": "kuji_4",
        "name": "小袖海岸展望台",
        "category": "観光",
        "price": 6000,
        "rate": 0.12
      }
    ]
  },
  {
    "id": "kazuno",
    "name": "鹿角花輪",
    "type": "blue",
    "region": "tohoku",
    "gx": 18,
    "gz": -36,
    "x": 64.8,
    "z": -129.6
  },
  {
    "id": "takanosu",
    "name": "鷹巣",
    "type": "red",
    "region": "tohoku",
    "gx": 14,
    "gz": -36,
    "x": 50.4,
    "z": -129.6
  },
  {
    "id": "hachimantai",
    "name": "八幡平",
    "type": "card",
    "region": "tohoku",
    "gx": 22,
    "gz": -34,
    "x": 79.2,
    "z": -122.4
  },
  {
    "id": "morioka_w",
    "name": "雫石西",
    "type": "blue",
    "region": "tohoku",
    "gx": 20,
    "gz": -34,
    "x": 72,
    "z": -122.4
  },
  {
    "id": "kitakami_e",
    "name": "遠野",
    "type": "property",
    "region": "tohoku",
    "gx": 28,
    "gz": -32,
    "x": 100.8,
    "z": -115.2,
    "properties": [
      {
        "id": "tono_1",
        "name": "カッパ淵観光",
        "category": "観光",
        "price": 4000,
        "rate": 0.18
      },
      {
        "id": "tono_2",
        "name": "遠野ジンギスカン",
        "category": "食品",
        "price": 3000,
        "rate": 0.22
      },
      {
        "id": "tono_3",
        "name": "遠野物語記念館",
        "category": "観光",
        "price": 7000,
        "rate": 0.12
      },
      {
        "id": "tono_4",
        "name": "遠野ホップ農園",
        "category": "農林",
        "price": 5000,
        "rate": 0.15
      }
    ]
  },
  {
    "id": "otsuchi",
    "name": "大槌",
    "type": "red",
    "region": "tohoku",
    "gx": 30,
    "gz": -32,
    "x": 108,
    "z": -115.2
  },
  {
    "id": "kitakami_city",
    "name": "北上",
    "type": "property",
    "region": "tohoku",
    "gx": 26,
    "gz": -32,
    "x": 93.6,
    "z": -115.2,
    "properties": [
      {
        "id": "kitakami_1",
        "name": "展勝地桜並木",
        "category": "観光",
        "price": 5000,
        "rate": 0.15
      },
      {
        "id": "kitakami_2",
        "name": "北上工業団地",
        "category": "工業",
        "price": 26000,
        "rate": 0.06
      },
      {
        "id": "kitakami_3",
        "name": "二子さといも農園",
        "category": "農林",
        "price": 3000,
        "rate": 0.24
      },
      {
        "id": "kitakami_4",
        "name": "鬼剣舞伝承館",
        "category": "観光",
        "price": 4000,
        "rate": 0.16
      }
    ]
  },
  {
    "id": "yurihonjo",
    "name": "由利本荘",
    "type": "property",
    "region": "tohoku",
    "gx": 14,
    "gz": -32,
    "x": 50.4,
    "z": -115.2,
    "properties": [
      {
        "id": "yurihonjo_1",
        "name": "鳥海山麓牧場",
        "category": "農林",
        "price": 6000,
        "rate": 0.14
      },
      {
        "id": "yurihonjo_2",
        "name": "本荘うどん屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.55
      },
      {
        "id": "yurihonjo_3",
        "name": "秋田電子部品工場",
        "category": "工業",
        "price": 18000,
        "rate": 0.07
      },
      {
        "id": "yurihonjo_4",
        "name": "本荘マリーナ",
        "category": "観光",
        "price": 8000,
        "rate": 0.11
      }
    ]
  },
  {
    "id": "yuzawa_akita",
    "name": "西和賀",
    "type": "blue",
    "region": "tohoku",
    "gx": 20,
    "gz": -30,
    "x": 72,
    "z": -108
  },
  {
    "id": "nikaho",
    "name": "にかほ",
    "type": "nice_card",
    "region": "tohoku",
    "gx": 14,
    "gz": -30,
    "x": 50.4,
    "z": -108
  },
  {
    "id": "yonezawa_n",
    "name": "南陽",
    "type": "blue",
    "region": "tohoku",
    "gx": 14,
    "gz": -26,
    "x": 50.4,
    "z": -93.6
  },
  {
    "id": "sagae",
    "name": "寒河江",
    "type": "property",
    "region": "tohoku",
    "gx": 14,
    "gz": -28,
    "x": 50.4,
    "z": -100.8,
    "properties": [
      {
        "id": "sagae_1",
        "name": "寒河江さくらんぼ園",
        "category": "農林",
        "price": 4000,
        "rate": 0.2
      },
      {
        "id": "sagae_2",
        "name": "慈恩寺観光案内",
        "category": "観光",
        "price": 6000,
        "rate": 0.13
      },
      {
        "id": "sagae_3",
        "name": "冷たい肉そば店",
        "category": "食品",
        "price": 1000,
        "rate": 0.55
      },
      {
        "id": "sagae_4",
        "name": "チェリーランド道の駅",
        "category": "商業",
        "price": 9000,
        "rate": 0.1
      }
    ]
  },
  {
    "id": "murayama",
    "name": "村山",
    "type": "blue",
    "region": "tohoku",
    "gx": 18,
    "gz": -28,
    "x": 64.8,
    "z": -100.8
  },
  {
    "id": "obanazawa",
    "name": "尾花沢",
    "type": "card",
    "region": "tohoku",
    "gx": 20,
    "gz": -28,
    "x": 72,
    "z": -100.8
  },
  {
    "id": "naruko",
    "name": "鳴子温泉",
    "type": "property",
    "region": "tohoku",
    "gx": 22,
    "gz": -28,
    "x": 79.2,
    "z": -100.8,
    "properties": [
      {
        "id": "naruko_1",
        "name": "鳴子こけし工房",
        "category": "商業",
        "price": 3000,
        "rate": 0.22
      },
      {
        "id": "naruko_2",
        "name": "鳴子峡紅葉展望",
        "category": "観光",
        "price": 6000,
        "rate": 0.14
      },
      {
        "id": "naruko_3",
        "name": "鳴子温泉郷旅館",
        "category": "観光",
        "price": 14000,
        "rate": 0.08
      },
      {
        "id": "naruko_4",
        "name": "栗だんご茶屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      }
    ]
  },
  {
    "id": "kurihara",
    "name": "栗原",
    "type": "blue",
    "region": "tohoku",
    "gx": 22,
    "gz": -30,
    "x": 79.2,
    "z": -108
  },
  {
    "id": "tome",
    "name": "登米",
    "type": "red",
    "region": "tohoku",
    "gx": 28,
    "gz": -28,
    "x": 100.8,
    "z": -100.8
  },
  {
    "id": "natori",
    "name": "名取",
    "type": "blue",
    "region": "tohoku",
    "gx": 26,
    "gz": -22,
    "x": 93.6,
    "z": -79.2
  },
  {
    "id": "watari",
    "name": "亘理",
    "type": "card",
    "region": "tohoku",
    "gx": 26,
    "gz": -20,
    "x": 93.6,
    "z": -72
  },
  {
    "id": "marumori",
    "name": "丸森",
    "type": "blue",
    "region": "tohoku",
    "gx": 24,
    "gz": -20,
    "x": 86.4,
    "z": -72
  },
  {
    "id": "nihonmatsu",
    "name": "二本松",
    "type": "card_shop",
    "region": "tohoku",
    "gx": 22,
    "gz": -20,
    "x": 79.2,
    "z": -72
  },
  {
    "id": "miharu",
    "name": "三春",
    "type": "nice_card",
    "region": "tohoku",
    "gx": 24,
    "gz": -18,
    "x": 86.4,
    "z": -64.8
  },
  {
    "id": "tamura",
    "name": "田村",
    "type": "red",
    "region": "tohoku",
    "gx": 26,
    "gz": -18,
    "x": 93.6,
    "z": -64.8
  },
  {
    "id": "onahama",
    "name": "小名浜",
    "type": "property",
    "region": "tohoku",
    "gx": 26,
    "gz": -16,
    "x": 93.6,
    "z": -57.6,
    "properties": [
      {
        "id": "onahama_1",
        "name": "アクアマリンふくしま",
        "category": "観光",
        "price": 12000,
        "rate": 0.09
      },
      {
        "id": "onahama_2",
        "name": "小名浜漁港水産市場",
        "category": "水産",
        "price": 7000,
        "rate": 0.14
      },
      {
        "id": "onahama_3",
        "name": "ら・ら・ミュウ",
        "category": "商業",
        "price": 10000,
        "rate": 0.1
      },
      {
        "id": "onahama_4",
        "name": "いわきさんまみりん",
        "category": "食品",
        "price": 2000,
        "rate": 0.3
      }
    ]
  },
  {
    "id": "shirakawa_e",
    "name": "棚倉",
    "type": "blue",
    "region": "tohoku",
    "gx": 24,
    "gz": -16,
    "x": 86.4,
    "z": -57.6
  },
  {
    "id": "sukagawa_s",
    "name": "矢吹",
    "type": "blue",
    "region": "tohoku",
    "gx": 22,
    "gz": -16,
    "x": 79.2,
    "z": -57.6
  },
  {
    "id": "minamiaizu",
    "name": "南会津",
    "type": "property",
    "region": "tohoku",
    "gx": 14,
    "gz": -18,
    "x": 50.4,
    "z": -64.8,
    "properties": [
      {
        "id": "minamiaizu_1",
        "name": "大内宿茅葺き茶屋",
        "category": "観光",
        "price": 5000,
        "rate": 0.16
      },
      {
        "id": "minamiaizu_2",
        "name": "会津田島アスパラ",
        "category": "農林",
        "price": 3000,
        "rate": 0.24
      },
      {
        "id": "minamiaizu_3",
        "name": "塔のへつり観光",
        "category": "観光",
        "price": 6000,
        "rate": 0.13
      },
      {
        "id": "minamiaizu_4",
        "name": "南会津地酒蔵",
        "category": "食品",
        "price": 8000,
        "rate": 0.11
      }
    ]
  },
  {
    "id": "tomioka",
    "name": "富岡",
    "type": "property",
    "region": "kanto",
    "gx": 0,
    "gz": -10,
    "x": 0,
    "z": -36,
    "properties": [
      {
        "id": "tomioka_1",
        "name": "富岡製糸場観光",
        "category": "観光",
        "price": 12000,
        "rate": 0.09
      },
      {
        "id": "tomioka_2",
        "name": "下仁田こんにゃく園",
        "category": "農林",
        "price": 3000,
        "rate": 0.22
      },
      {
        "id": "tomioka_3",
        "name": "上州絹織物工房",
        "category": "商業",
        "price": 6000,
        "rate": 0.14
      },
      {
        "id": "tomioka_4",
        "name": "妙義山展望レストラン",
        "category": "食品",
        "price": 4000,
        "rate": 0.18
      }
    ]
  },
  {
    "id": "annaka",
    "name": "安中",
    "type": "blue",
    "region": "kanto",
    "gx": 2,
    "gz": -10,
    "x": 7.2,
    "z": -36
  },
  {
    "id": "fujioka_g",
    "name": "藤岡",
    "type": "red",
    "region": "kanto",
    "gx": 2,
    "gz": -8,
    "x": 7.2,
    "z": -28.8
  },
  {
    "id": "isesaki",
    "name": "伊勢崎",
    "type": "property",
    "region": "kanto",
    "gx": 8,
    "gz": -10,
    "x": 28.8,
    "z": -36,
    "properties": [
      {
        "id": "isesaki_1",
        "name": "伊勢崎オートレース場",
        "category": "商業",
        "price": 15000,
        "rate": 0.08
      },
      {
        "id": "isesaki_2",
        "name": "上州もんじゃ屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.55
      },
      {
        "id": "isesaki_3",
        "name": "伊勢崎銘仙工房",
        "category": "商業",
        "price": 5000,
        "rate": 0.14
      },
      {
        "id": "isesaki_4",
        "name": "北関東物流センター",
        "category": "商業",
        "price": 22000,
        "rate": 0.06
      }
    ]
  },
  {
    "id": "kiryu",
    "name": "桐生",
    "type": "blue",
    "region": "kanto",
    "gx": 6,
    "gz": -10,
    "x": 21.6,
    "z": -36
  },
  {
    "id": "ota_gunma",
    "name": "太田",
    "type": "property",
    "region": "kanto",
    "gx": 6,
    "gz": -8,
    "x": 21.6,
    "z": -28.8,
    "properties": [
      {
        "id": "ota_gunma_1",
        "name": "太田自動車工場",
        "category": "工業",
        "price": 48000,
        "rate": 0.05
      },
      {
        "id": "ota_gunma_2",
        "name": "太田焼きそば店",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      },
      {
        "id": "ota_gunma_3",
        "name": "金山城跡公園",
        "category": "観光",
        "price": 5000,
        "rate": 0.14
      },
      {
        "id": "ota_gunma_4",
        "name": "スバルビジターセンター",
        "category": "観光",
        "price": 14000,
        "rate": 0.08
      }
    ]
  },
  {
    "id": "ashikaga",
    "name": "足利",
    "type": "card",
    "region": "kanto",
    "gx": 8,
    "gz": -8,
    "x": 28.8,
    "z": -28.8
  },
  {
    "id": "sano",
    "name": "佐野",
    "type": "nice_card",
    "region": "kanto",
    "gx": 12,
    "gz": -10,
    "x": 43.2,
    "z": -36
  },
  {
    "id": "tochigi_city",
    "name": "栃木",
    "type": "property",
    "region": "kanto",
    "gx": 16,
    "gz": -10,
    "x": 57.6,
    "z": -36,
    "properties": [
      {
        "id": "tochigi_1",
        "name": "蔵の街遊覧船",
        "category": "観光",
        "price": 6000,
        "rate": 0.14
      },
      {
        "id": "tochigi_2",
        "name": "とちおとめ苺農園",
        "category": "農林",
        "price": 5000,
        "rate": 0.18
      },
      {
        "id": "tochigi_3",
        "name": "じゃがいも入り焼きそば",
        "category": "食品",
        "price": 1000,
        "rate": 0.55
      },
      {
        "id": "tochigi_4",
        "name": "岩下の新生姜ミュージアム",
        "category": "観光",
        "price": 9000,
        "rate": 0.11
      }
    ]
  },
  {
    "id": "oyama",
    "name": "小山",
    "type": "property",
    "region": "kanto",
    "gx": 16,
    "gz": -8,
    "x": 57.6,
    "z": -28.8,
    "properties": [
      {
        "id": "oyama_1",
        "name": "小山新幹線車両基地",
        "category": "鉄道",
        "price": 35000,
        "rate": 0.06,
        "isRailway": true
      },
      {
        "id": "oyama_2",
        "name": "おやまゆうえんハーヴェスト",
        "category": "商業",
        "price": 16000,
        "rate": 0.08
      },
      {
        "id": "oyama_3",
        "name": "思川温泉施設",
        "category": "観光",
        "price": 7000,
        "rate": 0.12
      },
      {
        "id": "oyama_4",
        "name": "小山うどん本舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.3
      }
    ]
  },
  {
    "id": "moka",
    "name": "真岡",
    "type": "blue",
    "region": "kanto",
    "gx": 20,
    "gz": -10,
    "x": 72,
    "z": -36
  },
  {
    "id": "shimodate",
    "name": "筑西",
    "type": "red",
    "region": "kanto",
    "gx": 20,
    "gz": -8,
    "x": 72,
    "z": -28.8
  },
  {
    "id": "koga_s",
    "name": "結城",
    "type": "blue",
    "region": "kanto",
    "gx": 16,
    "gz": -6,
    "x": 57.6,
    "z": -21.6
  },
  {
    "id": "shimotsuma",
    "name": "下妻",
    "type": "card",
    "region": "kanto",
    "gx": 20,
    "gz": -6,
    "x": 72,
    "z": -21.6
  },
  {
    "id": "ishioka",
    "name": "石岡",
    "type": "blue",
    "region": "kanto",
    "gx": 26,
    "gz": -8,
    "x": 93.6,
    "z": -28.8
  },
  {
    "id": "tsuchiura",
    "name": "土浦",
    "type": "property",
    "region": "kanto",
    "gx": 26,
    "gz": -6,
    "x": 93.6,
    "z": -21.6,
    "properties": [
      {
        "id": "tsuchiura_1",
        "name": "霞ヶ浦サイクリング拠点",
        "category": "観光",
        "price": 6000,
        "rate": 0.14
      },
      {
        "id": "tsuchiura_2",
        "name": "日本一レンコン農園",
        "category": "農林",
        "price": 4000,
        "rate": 0.18
      },
      {
        "id": "tsuchiura_3",
        "name": "土浦全国花火大会",
        "category": "観光",
        "price": 15000,
        "rate": 0.08
      },
      {
        "id": "tsuchiura_4",
        "name": "駅ビルプレイアトレ",
        "category": "商業",
        "price": 12000,
        "rate": 0.09
      }
    ]
  },
  {
    "id": "hitachinaka",
    "name": "ひたちなか",
    "type": "property",
    "region": "kanto",
    "gx": 30,
    "gz": -8,
    "x": 108,
    "z": -28.8,
    "properties": [
      {
        "id": "hitachinaka_1",
        "name": "ネモフィラの海浜公園",
        "category": "観光",
        "price": 16000,
        "rate": 0.08
      },
      {
        "id": "hitachinaka_2",
        "name": "那珂湊おさかな市場",
        "category": "水産",
        "price": 9000,
        "rate": 0.12
      },
      {
        "id": "hitachinaka_3",
        "name": "干しいも加工工場",
        "category": "食品",
        "price": 3000,
        "rate": 0.24
      },
      {
        "id": "hitachinaka_4",
        "name": "常陸那珂港ターミナル",
        "category": "商業",
        "price": 24000,
        "rate": 0.06
      }
    ]
  },
  {
    "id": "oarai",
    "name": "大洗",
    "type": "blue",
    "region": "kanto",
    "gx": 30,
    "gz": -6,
    "x": 108,
    "z": -21.6
  },
  {
    "id": "hokota",
    "name": "鉾田",
    "type": "red",
    "region": "kanto",
    "gx": 32,
    "gz": -6,
    "x": 115.2,
    "z": -21.6
  },
  {
    "id": "tokorozawa",
    "name": "所沢",
    "type": "property",
    "region": "kanto",
    "gx": 6,
    "gz": -4,
    "x": 21.6,
    "z": -14.4,
    "properties": [
      {
        "id": "tokorozawa_1",
        "name": "狭山茶製茶工場",
        "category": "農林",
        "price": 5000,
        "rate": 0.16
      },
      {
        "id": "tokorozawa_2",
        "name": "ところざわサクラタウン",
        "category": "商業",
        "price": 18000,
        "rate": 0.07
      },
      {
        "id": "tokorozawa_3",
        "name": "ベルーナ球場",
        "category": "観光",
        "price": 32000,
        "rate": 0.06
      },
      {
        "id": "tokorozawa_4",
        "name": "西武園ゆうえんち",
        "category": "観光",
        "price": 14000,
        "rate": 0.08
      }
    ]
  },
  {
    "id": "sayama",
    "name": "狭山",
    "type": "blue",
    "region": "kanto",
    "gx": 8,
    "gz": -4,
    "x": 28.8,
    "z": -14.4
  },
  {
    "id": "niiza",
    "name": "新座",
    "type": "red",
    "region": "kanto",
    "gx": 8,
    "gz": -2,
    "x": 28.8,
    "z": -7.2
  },
  {
    "id": "higashimurayama",
    "name": "東村山",
    "type": "blue",
    "region": "kanto",
    "gx": 6,
    "gz": -2,
    "x": 21.6,
    "z": -7.2
  },
  {
    "id": "kokubunji",
    "name": "国分寺",
    "type": "card",
    "region": "kanto",
    "gx": 6,
    "gz": 0,
    "x": 21.6,
    "z": 0
  },
  {
    "id": "kichijoji",
    "name": "吉祥寺",
    "type": "property",
    "region": "kanto",
    "gx": 8,
    "gz": 2,
    "x": 28.8,
    "z": 7.2,
    "properties": [
      {
        "id": "kichijoji_1",
        "name": "井の頭恩賜公園ボート",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "kichijoji_2",
        "name": "ハモニカ横丁",
        "category": "商業",
        "price": 12000,
        "rate": 0.09
      },
      {
        "id": "kichijoji_3",
        "name": "メンチカツ行列店",
        "category": "食品",
        "price": 2000,
        "rate": 0.35
      },
      {
        "id": "kichijoji_4",
        "name": "吉祥寺アニメーション工房",
        "category": "商業",
        "price": 24000,
        "rate": 0.06
      }
    ]
  },
  {
    "id": "fuchu_t",
    "name": "府中",
    "type": "blue",
    "region": "kanto",
    "gx": 6,
    "gz": 2,
    "x": 21.6,
    "z": 7.2
  },
  {
    "id": "chofu",
    "name": "調布",
    "type": "nice_card",
    "region": "kanto",
    "gx": 8,
    "gz": 0,
    "x": 28.8,
    "z": 0
  },
  {
    "id": "matsudo",
    "name": "松戸",
    "type": "blue",
    "region": "kanto",
    "gx": 26,
    "gz": 0,
    "x": 93.6,
    "z": 0
  },
  {
    "id": "abiko",
    "name": "我孫子",
    "type": "card",
    "region": "kanto",
    "gx": 26,
    "gz": -2,
    "x": 93.6,
    "z": -7.2
  },
  {
    "id": "toride",
    "name": "取手",
    "type": "red",
    "region": "kanto",
    "gx": 26,
    "gz": -4,
    "x": 93.6,
    "z": -14.4
  },
  {
    "id": "ichikawa",
    "name": "市川",
    "type": "blue",
    "region": "kanto",
    "gx": 26,
    "gz": 2,
    "x": 93.6,
    "z": 7.2
  },
  {
    "id": "inzai",
    "name": "印西",
    "type": "blue",
    "region": "kanto",
    "gx": 28,
    "gz": 0,
    "x": 100.8,
    "z": 0
  },
  {
    "id": "narita_n",
    "name": "香取佐原西",
    "type": "card",
    "region": "kanto",
    "gx": 30,
    "gz": 0,
    "x": 108,
    "z": 0
  },
  {
    "id": "yachimata",
    "name": "八街",
    "type": "blue",
    "region": "kanto",
    "gx": 30,
    "gz": 6,
    "x": 108,
    "z": 21.6
  },
  {
    "id": "togane",
    "name": "東金",
    "type": "property",
    "region": "kanto",
    "gx": 32,
    "gz": 6,
    "x": 115.2,
    "z": 21.6,
    "properties": [
      {
        "id": "togane_1",
        "name": "九十九里いわし加工場",
        "category": "水産",
        "price": 4000,
        "rate": 0.18
      },
      {
        "id": "togane_2",
        "name": "東金いちご狩り園",
        "category": "農林",
        "price": 3000,
        "rate": 0.22
      },
      {
        "id": "togane_3",
        "name": "山武杉林業組合",
        "category": "農林",
        "price": 6000,
        "rate": 0.13
      },
      {
        "id": "togane_4",
        "name": "東金商業モール",
        "category": "商業",
        "price": 10000,
        "rate": 0.1
      }
    ]
  },
  {
    "id": "chonan",
    "name": "長南",
    "type": "red",
    "region": "kanto",
    "gx": 30,
    "gz": 8,
    "x": 108,
    "z": 28.8
  },
  {
    "id": "fujisawa",
    "name": "藤沢",
    "type": "property",
    "region": "kanto",
    "gx": 10,
    "gz": 12,
    "x": 36,
    "z": 43.2,
    "properties": [
      {
        "id": "fujisawa_1",
        "name": "江の島シーキャンドル",
        "category": "観光",
        "price": 14000,
        "rate": 0.08
      },
      {
        "id": "fujisawa_2",
        "name": "湘南しらす直売所",
        "category": "水産",
        "price": 3000,
        "rate": 0.24
      },
      {
        "id": "fujisawa_3",
        "name": "江ノ電観光鉄道",
        "category": "鉄道",
        "price": 22000,
        "rate": 0.07,
        "isRailway": true
      },
      {
        "id": "fujisawa_4",
        "name": "片瀬海岸サーフショップ",
        "category": "商業",
        "price": 7000,
        "rate": 0.12
      }
    ]
  },
  {
    "id": "hiratsuka",
    "name": "平塚",
    "type": "blue",
    "region": "kanto",
    "gx": 8,
    "gz": 12,
    "x": 28.8,
    "z": 43.2
  },
  {
    "id": "gosen",
    "name": "五泉",
    "type": "blue",
    "region": "chubu",
    "gx": 10,
    "gz": -20,
    "x": 36,
    "z": -72
  },
  {
    "id": "ojiya",
    "name": "小千谷",
    "type": "property",
    "region": "chubu",
    "gx": 6,
    "gz": -16,
    "x": 21.6,
    "z": -57.6,
    "properties": [
      {
        "id": "ojiya_1",
        "name": "錦鯉の里展示館",
        "category": "観光",
        "price": 6000,
        "rate": 0.14
      },
      {
        "id": "ojiya_2",
        "name": "へぎそば老舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.3
      },
      {
        "id": "ojiya_3",
        "name": "小千谷縮織物工房",
        "category": "商業",
        "price": 8000,
        "rate": 0.11
      },
      {
        "id": "ojiya_4",
        "name": "魚沼産コシヒカリ農園",
        "category": "農林",
        "price": 12000,
        "rate": 0.09
      }
    ]
  },
  {
    "id": "kashiwazaki_s",
    "name": "柏崎南",
    "type": "red",
    "region": "chubu",
    "gx": 4,
    "gz": -16,
    "x": 14.4,
    "z": -57.6
  },
  {
    "id": "muikamachi",
    "name": "六日町",
    "type": "blue",
    "region": "chubu",
    "gx": 8,
    "gz": -16,
    "x": 28.8,
    "z": -57.6
  },
  {
    "id": "minamiuonuma",
    "name": "南魚沼",
    "type": "card",
    "region": "chubu",
    "gx": 10,
    "gz": -16,
    "x": 36,
    "z": -57.6
  },
  {
    "id": "iiyama_e",
    "name": "野沢温泉",
    "type": "property",
    "region": "chubu",
    "gx": 0,
    "gz": -16,
    "x": 0,
    "z": -57.6,
    "properties": [
      {
        "id": "nozawa_1",
        "name": "野沢温泉外湯巡り",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "nozawa_2",
        "name": "野沢菜漬本舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.32
      },
      {
        "id": "nozawa_3",
        "name": "野沢温泉スキー場",
        "category": "観光",
        "price": 20000,
        "rate": 0.07
      },
      {
        "id": "nozawa_4",
        "name": "おやき茶屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.55
      }
    ]
  },
  {
    "id": "saku",
    "name": "佐久平",
    "type": "property",
    "region": "chubu",
    "gx": -2,
    "gz": -6,
    "x": -7.2,
    "z": -21.6,
    "properties": [
      {
        "id": "saku_1",
        "name": "佐久鯉料理店",
        "category": "食品",
        "price": 3000,
        "rate": 0.22
      },
      {
        "id": "saku_2",
        "name": "佐久バルーンフェス",
        "category": "観光",
        "price": 9000,
        "rate": 0.11
      },
      {
        "id": "saku_3",
        "name": "信州りんご農園",
        "category": "農林",
        "price": 4000,
        "rate": 0.18
      },
      {
        "id": "saku_4",
        "name": "佐久平イオンモール",
        "category": "商業",
        "price": 16000,
        "rate": 0.08
      }
    ]
  },
  {
    "id": "tateshina",
    "name": "蓼科",
    "type": "blue",
    "region": "chubu",
    "gx": -4,
    "gz": -6,
    "x": -14.4,
    "z": -21.6
  },
  {
    "id": "kiyosato",
    "name": "清里",
    "type": "nice_card",
    "region": "chubu",
    "gx": -2,
    "gz": -2,
    "x": -7.2,
    "z": -7.2
  },
  {
    "id": "nirasaki",
    "name": "韮崎",
    "type": "blue",
    "region": "chubu",
    "gx": -4,
    "gz": 2,
    "x": -14.4,
    "z": 7.2
  },
  {
    "id": "enkyo",
    "name": "勝沼ぶどう郷",
    "type": "property",
    "region": "chubu",
    "gx": 0,
    "gz": 2,
    "x": 0,
    "z": 7.2,
    "properties": [
      {
        "id": "katsunuma_1",
        "name": "勝沼ワイナリー",
        "category": "食品",
        "price": 12000,
        "rate": 0.09
      },
      {
        "id": "katsunuma_2",
        "name": "甲州ぶどう狩り農園",
        "category": "農林",
        "price": 4000,
        "rate": 0.2
      },
      {
        "id": "katsunuma_3",
        "name": "笛吹桃源郷観光",
        "category": "観光",
        "price": 7000,
        "rate": 0.13
      },
      {
        "id": "katsunuma_4",
        "name": "ほうとう茶屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.55
      }
    ]
  },
  {
    "id": "tomei_gotemba",
    "name": "上野原",
    "type": "blue",
    "region": "chubu",
    "gx": 2,
    "gz": 2,
    "x": 7.2,
    "z": 7.2
  },
  {
    "id": "fujinomiya",
    "name": "富士宮",
    "type": "property",
    "region": "chubu",
    "gx": 0,
    "gz": 10,
    "x": 0,
    "z": 36,
    "properties": [
      {
        "id": "fujinomiya_1",
        "name": "富士宮やきそば屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.65
      },
      {
        "id": "fujinomiya_2",
        "name": "白糸の滝観光",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "fujinomiya_3",
        "name": "朝霧高原牧場",
        "category": "農林",
        "price": 9000,
        "rate": 0.11
      },
      {
        "id": "fujinomiya_4",
        "name": "富士山本宮浅間大社門前",
        "category": "商業",
        "price": 14000,
        "rate": 0.08
      }
    ]
  },
  {
    "id": "fuji_city",
    "name": "富士",
    "type": "red",
    "region": "chubu",
    "gx": 2,
    "gz": 10,
    "x": 7.2,
    "z": 36
  },
  {
    "id": "mishima",
    "name": "三島",
    "type": "property",
    "region": "chubu",
    "gx": 2,
    "gz": 14,
    "x": 7.2,
    "z": 50.4,
    "properties": [
      {
        "id": "mishima_1",
        "name": "三島スカイウォーク",
        "category": "観光",
        "price": 14000,
        "rate": 0.08
      },
      {
        "id": "mishima_2",
        "name": "三島うなぎ老舗",
        "category": "食品",
        "price": 4000,
        "rate": 0.22
      },
      {
        "id": "mishima_3",
        "name": "伊豆箱根鉄道",
        "category": "鉄道",
        "price": 18000,
        "rate": 0.07,
        "isRailway": true
      },
      {
        "id": "mishima_4",
        "name": "箱根西麓三島野菜",
        "category": "農林",
        "price": 3000,
        "rate": 0.22
      }
    ]
  },
  {
    "id": "kakegawa_s",
    "name": "御前崎",
    "type": "blue",
    "region": "chubu",
    "gx": -4,
    "gz": 14,
    "x": -14.4,
    "z": 50.4
  },
  {
    "id": "iwata_s",
    "name": "磐田南",
    "type": "card",
    "region": "chubu",
    "gx": -6,
    "gz": 14,
    "x": -21.6,
    "z": 50.4
  },
  {
    "id": "handa",
    "name": "豊川",
    "type": "property",
    "region": "chubu",
    "gx": -8,
    "gz": 10,
    "x": -28.8,
    "z": 36,
    "properties": [
      {
        "id": "toyokawa_1",
        "name": "豊川稲荷門前町",
        "category": "観光",
        "price": 10000,
        "rate": 0.1
      },
      {
        "id": "toyokawa_2",
        "name": "豊川いなり寿司本舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.35
      },
      {
        "id": "toyokawa_3",
        "name": "三河自動車部品工場",
        "category": "工業",
        "price": 26000,
        "rate": 0.06
      },
      {
        "id": "toyokawa_4",
        "name": "東三河バラ温室園",
        "category": "農林",
        "price": 4000,
        "rate": 0.18
      }
    ]
  },
  {
    "id": "kariya",
    "name": "刈谷",
    "type": "blue",
    "region": "chubu",
    "gx": -10,
    "gz": 10,
    "x": -36,
    "z": 36
  },
  {
    "id": "seto_aichi",
    "name": "瀬戸",
    "type": "red",
    "region": "chubu",
    "gx": -8,
    "gz": 6,
    "x": -28.8,
    "z": 21.6
  },
  {
    "id": "ena",
    "name": "恵那",
    "type": "blue",
    "region": "chubu",
    "gx": -8,
    "gz": 2,
    "x": -28.8,
    "z": 7.2
  },
  {
    "id": "kakamigahara",
    "name": "各務原",
    "type": "card",
    "region": "chubu",
    "gx": -12,
    "gz": 2,
    "x": -43.2,
    "z": 7.2
  },
  {
    "id": "gujo_s",
    "name": "美濃太田",
    "type": "blue",
    "region": "chubu",
    "gx": -12,
    "gz": -2,
    "x": -43.2,
    "z": -7.2
  },
  {
    "id": "gero_n",
    "name": "萩原",
    "type": "blue",
    "region": "chubu",
    "gx": -12,
    "gz": -6,
    "x": -43.2,
    "z": -21.6
  },
  {
    "id": "johana",
    "name": "荘川",
    "type": "red",
    "region": "chubu",
    "gx": -12,
    "gz": -8,
    "x": -43.2,
    "z": -28.8
  },
  {
    "id": "tonami",
    "name": "砺波",
    "type": "property",
    "region": "chubu",
    "gx": -12,
    "gz": -16,
    "x": -43.2,
    "z": -57.6,
    "properties": [
      {
        "id": "tonami_1",
        "name": "砺波チューリップ公園",
        "category": "観光",
        "price": 10000,
        "rate": 0.1
      },
      {
        "id": "tonami_2",
        "name": "庄川ゆず農園",
        "category": "農林",
        "price": 3000,
        "rate": 0.22
      },
      {
        "id": "tonami_3",
        "name": "散居村展望台",
        "category": "観光",
        "price": 5000,
        "rate": 0.14
      },
      {
        "id": "tonami_4",
        "name": "大門素麺工房",
        "category": "食品",
        "price": 2000,
        "rate": 0.3
      }
    ]
  },
  {
    "id": "takaoka",
    "name": "高岡",
    "type": "property",
    "region": "chubu",
    "gx": -10,
    "gz": -16,
    "x": -36,
    "z": -57.6,
    "properties": [
      {
        "id": "takaoka_1",
        "name": "高岡銅器工房",
        "category": "工業",
        "price": 14000,
        "rate": 0.08
      },
      {
        "id": "takaoka_2",
        "name": "高岡大仏観光",
        "category": "観光",
        "price": 6000,
        "rate": 0.13
      },
      {
        "id": "takaoka_3",
        "name": "瑞龍寺門前街",
        "category": "商業",
        "price": 8000,
        "rate": 0.11
      },
      {
        "id": "takaoka_4",
        "name": "高岡駅路面電車",
        "category": "鉄道",
        "price": 18000,
        "rate": 0.07,
        "isRailway": true
      }
    ]
  },
  {
    "id": "namerikawa",
    "name": "滑川",
    "type": "blue",
    "region": "chubu",
    "gx": -8,
    "gz": -16,
    "x": -28.8,
    "z": -57.6
  },
  {
    "id": "hakusan",
    "name": "白山",
    "type": "blue",
    "region": "chubu",
    "gx": -16,
    "gz": -12,
    "x": -57.6,
    "z": -43.2
  },
  {
    "id": "ono_fukui",
    "name": "大野",
    "type": "card",
    "region": "chubu",
    "gx": -16,
    "gz": -6,
    "x": -57.6,
    "z": -21.6
  },
  {
    "id": "katsuyama",
    "name": "勝山",
    "type": "property",
    "region": "chubu",
    "gx": -16,
    "gz": -4,
    "x": -57.6,
    "z": -14.4,
    "properties": [
      {
        "id": "katsuyama_1",
        "name": "福井県立恐竜博物館",
        "category": "観光",
        "price": 22000,
        "rate": 0.07
      },
      {
        "id": "katsuyama_2",
        "name": "越前大仏観光",
        "category": "観光",
        "price": 10000,
        "rate": 0.1
      },
      {
        "id": "katsuyama_3",
        "name": "おろしそば屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      },
      {
        "id": "katsuyama_4",
        "name": "スキージャム勝山",
        "category": "観光",
        "price": 16000,
        "rate": 0.08
      }
    ]
  },
  {
    "id": "takefu",
    "name": "越前武生",
    "type": "blue",
    "region": "chubu",
    "gx": -16,
    "gz": -2,
    "x": -57.6,
    "z": -7.2
  },
  {
    "id": "imajo",
    "name": "今庄",
    "type": "red",
    "region": "chubu",
    "gx": -16,
    "gz": 0,
    "x": -57.6,
    "z": 0
  },
  {
    "id": "sekigahara",
    "name": "関ヶ原",
    "type": "nice_card",
    "region": "chubu",
    "gx": -16,
    "gz": 2,
    "x": -57.6,
    "z": 7.2
  },
  {
    "id": "yokkaichi",
    "name": "四日市",
    "type": "property",
    "region": "chubu",
    "gx": -16,
    "gz": 6,
    "x": -57.6,
    "z": 21.6,
    "properties": [
      {
        "id": "yokkaichi_1",
        "name": "四日市石油化学コンビナート",
        "category": "工業",
        "price": 55000,
        "rate": 0.05
      },
      {
        "id": "yokkaichi_2",
        "name": "とんてき専門店",
        "category": "食品",
        "price": 2000,
        "rate": 0.32
      },
      {
        "id": "yokkaichi_3",
        "name": "萬古焼陶器工房",
        "category": "工業",
        "price": 6000,
        "rate": 0.13
      },
      {
        "id": "yokkaichi_4",
        "name": "四日市港ポートビル",
        "category": "観光",
        "price": 14000,
        "rate": 0.08
      }
    ]
  },
  {
    "id": "suzuka",
    "name": "鈴鹿",
    "type": "blue",
    "region": "chubu",
    "gx": -16,
    "gz": 8,
    "x": -57.6,
    "z": 28.8
  },
  {
    "id": "tsu_mie",
    "name": "津",
    "type": "blue",
    "region": "chubu",
    "gx": -18,
    "gz": 12,
    "x": -64.8,
    "z": 43.2
  },
  {
    "id": "matsusaka_n",
    "name": "島田",
    "type": "card",
    "region": "chubu",
    "gx": -4,
    "gz": 10,
    "x": -14.4,
    "z": 36
  },
  {
    "id": "ako",
    "name": "赤穂",
    "type": "property",
    "region": "kansai",
    "gx": -36,
    "gz": 2,
    "x": -129.6,
    "z": 7.2,
    "properties": [
      {
        "id": "ako_1",
        "name": "赤穂の塩製塩工場",
        "category": "食品",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "ako_2",
        "name": "赤穂大石神社観光",
        "category": "観光",
        "price": 6000,
        "rate": 0.14
      },
      {
        "id": "ako_3",
        "name": "坂越カキ養殖場",
        "category": "水産",
        "price": 5000,
        "rate": 0.16
      },
      {
        "id": "ako_4",
        "name": "忠臣蔵記念館",
        "category": "観光",
        "price": 7000,
        "rate": 0.12
      }
    ]
  },
  {
    "id": "tatsuno",
    "name": "たつの",
    "type": "blue",
    "region": "kansai",
    "gx": -34,
    "gz": 2,
    "x": -122.4,
    "z": 7.2
  },
  {
    "id": "wadayama",
    "name": "和田山",
    "type": "card",
    "region": "kansai",
    "gx": -32,
    "gz": 0,
    "x": -115.2,
    "z": 0
  },
  {
    "id": "takeda_castle",
    "name": "竹田城",
    "type": "nice_card",
    "region": "kansai",
    "gx": -32,
    "gz": -2,
    "x": -115.2,
    "z": -7.2
  },
  {
    "id": "nishiwaki",
    "name": "西脇",
    "type": "blue",
    "region": "kansai",
    "gx": -34,
    "gz": 0,
    "x": -122.4,
    "z": 0
  },
  {
    "id": "kameoka",
    "name": "亀岡",
    "type": "property",
    "region": "kansai",
    "gx": -28,
    "gz": 2,
    "x": -100.8,
    "z": 7.2,
    "properties": [
      {
        "id": "kameoka_1",
        "name": "保津川下り舟運",
        "category": "観光",
        "price": 12000,
        "rate": 0.09
      },
      {
        "id": "kameoka_2",
        "name": "嵯峨野トロッコ列車",
        "category": "鉄道",
        "price": 18000,
        "rate": 0.07,
        "isRailway": true
      },
      {
        "id": "kameoka_3",
        "name": "湯の花温泉旅館",
        "category": "観光",
        "price": 9000,
        "rate": 0.11
      },
      {
        "id": "kameoka_4",
        "name": "丹波黒豆農園",
        "category": "農林",
        "price": 4000,
        "rate": 0.2
      }
    ]
  },
  {
    "id": "sonobe",
    "name": "園部",
    "type": "blue",
    "region": "kansai",
    "gx": -28,
    "gz": 0,
    "x": -100.8,
    "z": 0
  },
  {
    "id": "ayabe",
    "name": "綾部",
    "type": "red",
    "region": "kansai",
    "gx": -28,
    "gz": -2,
    "x": -100.8,
    "z": -7.2
  },
  {
    "id": "miyazu",
    "name": "宮津",
    "type": "blue",
    "region": "kansai",
    "gx": -24,
    "gz": -4,
    "x": -86.4,
    "z": -14.4
  },
  {
    "id": "obama_w",
    "name": "若狭高浜",
    "type": "card",
    "region": "kansai",
    "gx": -24,
    "gz": -2,
    "x": -86.4,
    "z": -7.2
  },
  {
    "id": "omihachiman",
    "name": "近江八幡",
    "type": "property",
    "region": "kansai",
    "gx": -20,
    "gz": 2,
    "x": -72,
    "z": 7.2,
    "properties": [
      {
        "id": "omihachiman_1",
        "name": "八幡堀水郷めぐり",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "omihachiman_2",
        "name": "近江牛すき焼き店",
        "category": "食品",
        "price": 12000,
        "rate": 0.09
      },
      {
        "id": "omihachiman_3",
        "name": "ラコリーナ菓子工房",
        "category": "食品",
        "price": 16000,
        "rate": 0.08
      },
      {
        "id": "omihachiman_4",
        "name": "赤こんにゃく本舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.3
      }
    ]
  },
  {
    "id": "yokaichi_shiga",
    "name": "宍粟",
    "type": "blue",
    "region": "kansai",
    "gx": -36,
    "gz": 0,
    "x": -129.6,
    "z": 0
  },
  {
    "id": "hikone_city",
    "name": "彦根",
    "type": "property",
    "region": "kansai",
    "gx": -22,
    "gz": 2,
    "x": -79.2,
    "z": 7.2,
    "properties": [
      {
        "id": "hikone_1",
        "name": "彦根城観光",
        "category": "観光",
        "price": 16000,
        "rate": 0.08
      },
      {
        "id": "hikone_2",
        "name": "琵琶湖彦根港遊覧",
        "category": "観光",
        "price": 9000,
        "rate": 0.11
      },
      {
        "id": "hikone_3",
        "name": "ひこにゃんグッズ店",
        "category": "商業",
        "price": 12000,
        "rate": 0.1
      },
      {
        "id": "hikone_4",
        "name": "近江ちゃんぽん屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.55
      }
    ]
  },
  {
    "id": "tenri",
    "name": "天理",
    "type": "blue",
    "region": "kansai",
    "gx": -20,
    "gz": 12,
    "x": -72,
    "z": 43.2
  },
  {
    "id": "kashihara",
    "name": "橿原",
    "type": "property",
    "region": "kansai",
    "gx": -22,
    "gz": 12,
    "x": -79.2,
    "z": 43.2,
    "properties": [
      {
        "id": "kashihara_1",
        "name": "橿原神宮門前町",
        "category": "観光",
        "price": 10000,
        "rate": 0.1
      },
      {
        "id": "kashihara_2",
        "name": "飛鳥歴史公園",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "kashihara_3",
        "name": "柿の葉すし本舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.32
      },
      {
        "id": "kashihara_4",
        "name": "大和三山ホテル",
        "category": "観光",
        "price": 14000,
        "rate": 0.08
      }
    ]
  },
  {
    "id": "yamatokoriyama",
    "name": "加古川",
    "type": "card",
    "region": "kansai",
    "gx": -32,
    "gz": 4,
    "x": -115.2,
    "z": 14.4
  },
  {
    "id": "nabari",
    "name": "佐用",
    "type": "red",
    "region": "kansai",
    "gx": -36,
    "gz": -2,
    "x": -129.6,
    "z": -7.2
  },
  {
    "id": "toda_kishiwada",
    "name": "岸和田",
    "type": "property",
    "region": "kansai",
    "gx": -22,
    "gz": 24,
    "x": -79.2,
    "z": 86.4,
    "properties": [
      {
        "id": "kishiwada_1",
        "name": "岸和田だんじり会館",
        "category": "観光",
        "price": 10000,
        "rate": 0.1
      },
      {
        "id": "kishiwada_2",
        "name": "泉州水なす農園",
        "category": "農林",
        "price": 3000,
        "rate": 0.24
      },
      {
        "id": "kishiwada_3",
        "name": "岸和田カンカンベイ",
        "category": "商業",
        "price": 14000,
        "rate": 0.08
      },
      {
        "id": "kishiwada_4",
        "name": "泉佐野漁協直売所",
        "category": "水産",
        "price": 5000,
        "rate": 0.15
      }
    ]
  },
  {
    "id": "izumisano",
    "name": "高島",
    "type": "blue",
    "region": "kansai",
    "gx": -22,
    "gz": -2,
    "x": -79.2,
    "z": -7.2
  },
  {
    "id": "koyasan",
    "name": "高野山",
    "type": "property",
    "region": "kansai",
    "gx": -24,
    "gz": 18,
    "x": -86.4,
    "z": 64.8,
    "properties": [
      {
        "id": "koyasan_1",
        "name": "高野山金剛峯寺",
        "category": "観光",
        "price": 18000,
        "rate": 0.07
      },
      {
        "id": "koyasan_2",
        "name": "高野山ケーブルカー",
        "category": "鉄道",
        "price": 15000,
        "rate": 0.08,
        "isRailway": true
      },
      {
        "id": "koyasan_3",
        "name": "胡麻豆腐老舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.32
      },
      {
        "id": "koyasan_4",
        "name": "奥之院宿坊体験",
        "category": "観光",
        "price": 12000,
        "rate": 0.09
      }
    ]
  },
  {
    "id": "gojo",
    "name": "五條",
    "type": "blue",
    "region": "kansai",
    "gx": -22,
    "gz": 18,
    "x": -79.2,
    "z": 64.8
  },
  {
    "id": "totsukawa",
    "name": "三木",
    "type": "card",
    "region": "kansai",
    "gx": -32,
    "gz": 6,
    "x": -115.2,
    "z": 21.6
  },
  {
    "id": "toba",
    "name": "鳥羽",
    "type": "property",
    "region": "kansai",
    "gx": -18,
    "gz": 24,
    "x": -64.8,
    "z": 86.4,
    "properties": [
      {
        "id": "toba_1",
        "name": "鳥羽水族館",
        "category": "観光",
        "price": 18000,
        "rate": 0.07
      },
      {
        "id": "toba_2",
        "name": "ミキモト真珠島",
        "category": "商業",
        "price": 26000,
        "rate": 0.06
      },
      {
        "id": "toba_3",
        "name": "伊勢えび漁協",
        "category": "水産",
        "price": 9000,
        "rate": 0.12
      },
      {
        "id": "toba_4",
        "name": "海女小屋体験食堂",
        "category": "食品",
        "price": 4000,
        "rate": 0.18
      }
    ]
  },
  {
    "id": "shima",
    "name": "田辺南",
    "type": "nice_card",
    "region": "kansai",
    "gx": -24,
    "gz": 24,
    "x": -86.4,
    "z": 86.4
  },
  {
    "id": "kumano_city",
    "name": "熊野市",
    "type": "blue",
    "region": "kansai",
    "gx": -20,
    "gz": 24,
    "x": -72,
    "z": 86.4
  },
  {
    "id": "shingu_s",
    "name": "小浜東",
    "type": "red",
    "region": "kansai",
    "gx": -22,
    "gz": -4,
    "x": -79.2,
    "z": -14.4
  },
  {
    "id": "yasugi",
    "name": "安来",
    "type": "blue",
    "region": "chugoku",
    "gx": -48,
    "gz": -2,
    "x": -172.8,
    "z": -7.2
  },
  {
    "id": "unnan",
    "name": "雲南",
    "type": "card",
    "region": "chugoku",
    "gx": -50,
    "gz": -2,
    "x": -180,
    "z": -7.2
  },
  {
    "id": "oda_e",
    "name": "三瓶山",
    "type": "blue",
    "region": "chugoku",
    "gx": -52,
    "gz": -2,
    "x": -187.2,
    "z": -7.2
  },
  {
    "id": "maniwa",
    "name": "真庭",
    "type": "property",
    "region": "chugoku",
    "gx": -42,
    "gz": -2,
    "x": -151.2,
    "z": -7.2,
    "properties": [
      {
        "id": "maniwa_1",
        "name": "蒜山高原ジャージー牧場",
        "category": "農林",
        "price": 7000,
        "rate": 0.14
      },
      {
        "id": "maniwa_2",
        "name": "湯原温泉砂湯",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "maniwa_3",
        "name": "ひるぜん焼そば店",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      },
      {
        "id": "maniwa_4",
        "name": "真庭バイオマス発電",
        "category": "工業",
        "price": 22000,
        "rate": 0.06
      }
    ]
  },
  {
    "id": "kagamino",
    "name": "鏡野",
    "type": "red",
    "region": "chugoku",
    "gx": -40,
    "gz": -2,
    "x": -144,
    "z": -7.2
  },
  {
    "id": "soja",
    "name": "総社",
    "type": "blue",
    "region": "chugoku",
    "gx": -40,
    "gz": 2,
    "x": -144,
    "z": 7.2
  },
  {
    "id": "ibara",
    "name": "井原",
    "type": "card",
    "region": "chugoku",
    "gx": -44,
    "gz": 2,
    "x": -158.4,
    "z": 7.2
  },
  {
    "id": "shobara",
    "name": "庄原",
    "type": "property",
    "region": "chugoku",
    "gx": -46,
    "gz": -2,
    "x": -165.6,
    "z": -7.2,
    "properties": [
      {
        "id": "shobara_1",
        "name": "国営備北丘陵公園",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "shobara_2",
        "name": "比婆牛牧場",
        "category": "農林",
        "price": 10000,
        "rate": 0.1
      },
      {
        "id": "shobara_3",
        "name": "帝釈峡遊覧船",
        "category": "観光",
        "price": 7000,
        "rate": 0.13
      },
      {
        "id": "shobara_4",
        "name": "庄原米酒蔵",
        "category": "食品",
        "price": 4000,
        "rate": 0.18
      }
    ]
  },
  {
    "id": "sera",
    "name": "世羅",
    "type": "blue",
    "region": "chugoku",
    "gx": -48,
    "gz": 0,
    "x": -172.8,
    "z": 0
  },
  {
    "id": "fuchu_h",
    "name": "府中(広島)",
    "type": "red",
    "region": "chugoku",
    "gx": -48,
    "gz": 2,
    "x": -172.8,
    "z": 7.2
  },
  {
    "id": "akitakata",
    "name": "安芸高田",
    "type": "blue",
    "region": "chugoku",
    "gx": -50,
    "gz": 0,
    "x": -180,
    "z": 0
  },
  {
    "id": "higashihiroshima",
    "name": "東広島",
    "type": "property",
    "region": "chugoku",
    "gx": -48,
    "gz": 4,
    "x": -172.8,
    "z": 14.4,
    "properties": [
      {
        "id": "higashihiroshima_1",
        "name": "西条酒蔵通り",
        "category": "食品",
        "price": 12000,
        "rate": 0.09
      },
      {
        "id": "higashihiroshima_2",
        "name": "東広島ハイテク団地",
        "category": "工業",
        "price": 32000,
        "rate": 0.06
      },
      {
        "id": "higashihiroshima_3",
        "name": "美酒鍋料理店",
        "category": "食品",
        "price": 3000,
        "rate": 0.24
      },
      {
        "id": "higashihiroshima_4",
        "name": "賀茂台地米農園",
        "category": "農林",
        "price": 5000,
        "rate": 0.15
      }
    ]
  },
  {
    "id": "takehara",
    "name": "竹原",
    "type": "nice_card",
    "region": "chugoku",
    "gx": -48,
    "gz": 10,
    "x": -172.8,
    "z": 36
  },
  {
    "id": "kaita",
    "name": "可部",
    "type": "blue",
    "region": "chugoku",
    "gx": -52,
    "gz": 6,
    "x": -187.2,
    "z": 21.6
  },
  {
    "id": "ohtake",
    "name": "大竹",
    "type": "red",
    "region": "chugoku",
    "gx": -54,
    "gz": 10,
    "x": -194.4,
    "z": 36
  },
  {
    "id": "yanai",
    "name": "柳井",
    "type": "property",
    "region": "chugoku",
    "gx": -56,
    "gz": 10,
    "x": -201.6,
    "z": 36,
    "properties": [
      {
        "id": "yanai_1",
        "name": "白壁の町並み観光",
        "category": "観光",
        "price": 6000,
        "rate": 0.14
      },
      {
        "id": "yanai_2",
        "name": "金魚ちょうちん工房",
        "category": "商業",
        "price": 3000,
        "rate": 0.22
      },
      {
        "id": "yanai_3",
        "name": "甘露醤油醸造蔵",
        "category": "食品",
        "price": 5000,
        "rate": 0.16
      },
      {
        "id": "yanai_4",
        "name": "周防大島みかん農園",
        "category": "農林",
        "price": 4000,
        "rate": 0.18
      }
    ]
  },
  {
    "id": "hofu",
    "name": "防府",
    "type": "property",
    "region": "chugoku",
    "gx": -56,
    "gz": 6,
    "x": -201.6,
    "z": 21.6,
    "properties": [
      {
        "id": "hofu_1",
        "name": "防府天満宮参道",
        "category": "観光",
        "price": 9000,
        "rate": 0.11
      },
      {
        "id": "hofu_2",
        "name": "防府自動車工場",
        "category": "工業",
        "price": 42000,
        "rate": 0.05
      },
      {
        "id": "hofu_3",
        "name": "天神鱧料理店",
        "category": "食品",
        "price": 4000,
        "rate": 0.18
      },
      {
        "id": "hofu_4",
        "name": "三田尻塩田記念館",
        "category": "観光",
        "price": 5000,
        "rate": 0.14
      }
    ]
  },
  {
    "id": "akiyoshidai",
    "name": "美祢",
    "type": "card_shop",
    "region": "chugoku",
    "gx": -56,
    "gz": 2,
    "x": -201.6,
    "z": 7.2
  },
  {
    "id": "nagato",
    "name": "長門",
    "type": "property",
    "region": "chugoku",
    "gx": -60,
    "gz": 8,
    "x": -216,
    "z": 28.8,
    "properties": [
      {
        "id": "nagato_1",
        "name": "元乃隅神社鳥居",
        "category": "観光",
        "price": 10000,
        "rate": 0.1
      },
      {
        "id": "nagato_2",
        "name": "長門湯本温泉街",
        "category": "観光",
        "price": 12000,
        "rate": 0.09
      },
      {
        "id": "nagato_3",
        "name": "仙崎イカ水産市場",
        "category": "水産",
        "price": 6000,
        "rate": 0.14
      },
      {
        "id": "nagato_4",
        "name": "長門やきとり横丁",
        "category": "食品",
        "price": 2000,
        "rate": 0.32
      }
    ]
  },
  {
    "id": "toyora",
    "name": "川棚温泉",
    "type": "blue",
    "region": "chugoku",
    "gx": -60,
    "gz": 10,
    "x": -216,
    "z": 36
  },
  {
    "id": "niihama",
    "name": "新居浜",
    "type": "property",
    "region": "shikoku",
    "gx": -44,
    "gz": 16,
    "x": -158.4,
    "z": 57.6,
    "properties": [
      {
        "id": "niihama_1",
        "name": "マイントピア別子",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "niihama_2",
        "name": "新居浜化学工場群",
        "category": "工業",
        "price": 38000,
        "rate": 0.05
      },
      {
        "id": "niihama_3",
        "name": "新居浜太鼓祭り会館",
        "category": "観光",
        "price": 6000,
        "rate": 0.14
      },
      {
        "id": "niihama_4",
        "name": "愛媛銅山記念館",
        "category": "観光",
        "price": 7000,
        "rate": 0.12
      }
    ]
  },
  {
    "id": "saijo_ehime",
    "name": "伊予西条",
    "type": "blue",
    "region": "shikoku",
    "gx": -44,
    "gz": 14,
    "x": -158.4,
    "z": 50.4
  },
  {
    "id": "shikokuchuo",
    "name": "四国中央",
    "type": "property",
    "region": "shikoku",
    "gx": -44,
    "gz": 18,
    "x": -158.4,
    "z": 64.8,
    "properties": [
      {
        "id": "shikokuchuo_1",
        "name": "巨大製紙工場",
        "category": "工業",
        "price": 40000,
        "rate": 0.05
      },
      {
        "id": "shikokuchuo_2",
        "name": "水引工芸館",
        "category": "商業",
        "price": 4000,
        "rate": 0.18
      },
      {
        "id": "shikokuchuo_3",
        "name": "霧の森大福茶屋",
        "category": "食品",
        "price": 2000,
        "rate": 0.35
      },
      {
        "id": "shikokuchuo_4",
        "name": "三島港物流基地",
        "category": "商業",
        "price": 14000,
        "rate": 0.08
      }
    ]
  },
  {
    "id": "mima",
    "name": "美馬",
    "type": "red",
    "region": "shikoku",
    "gx": -40,
    "gz": 16,
    "x": -144,
    "z": 57.6
  },
  {
    "id": "yoshinogawa",
    "name": "阿波吉野川",
    "type": "blue",
    "region": "shikoku",
    "gx": -40,
    "gz": 18,
    "x": -144,
    "z": 64.8
  },
  {
    "id": "anan",
    "name": "阿南",
    "type": "property",
    "region": "shikoku",
    "gx": -32,
    "gz": 18,
    "x": -115.2,
    "z": 64.8,
    "properties": [
      {
        "id": "anan_1",
        "name": "阿南LED発光工場",
        "category": "工業",
        "price": 28000,
        "rate": 0.06
      },
      {
        "id": "anan_2",
        "name": "阿波竹ちくわ本舗",
        "category": "食品",
        "price": 2000,
        "rate": 0.32
      },
      {
        "id": "anan_3",
        "name": "蒲生田岬展望台",
        "category": "観光",
        "price": 5000,
        "rate": 0.14
      },
      {
        "id": "anan_4",
        "name": "阿南たけのこ農園",
        "category": "農林",
        "price": 3000,
        "rate": 0.22
      }
    ]
  },
  {
    "id": "kaifu",
    "name": "海陽",
    "type": "blue",
    "region": "shikoku",
    "gx": -32,
    "gz": 20,
    "x": -115.2,
    "z": 72
  },
  {
    "id": "aki_kochi",
    "name": "安芸",
    "type": "card",
    "region": "shikoku",
    "gx": -34,
    "gz": 22,
    "x": -122.4,
    "z": 79.2
  },
  {
    "id": "nankoku",
    "name": "南国",
    "type": "blue",
    "region": "shikoku",
    "gx": -38,
    "gz": 22,
    "x": -136.8,
    "z": 79.2
  },
  {
    "id": "susaki",
    "name": "須崎",
    "type": "property",
    "region": "shikoku",
    "gx": -40,
    "gz": 22,
    "x": -144,
    "z": 79.2,
    "properties": [
      {
        "id": "susaki_1",
        "name": "須崎鍋焼きラーメン",
        "category": "食品",
        "price": 1000,
        "rate": 0.6
      },
      {
        "id": "susaki_2",
        "name": "浦ノ内湾真鯛養殖",
        "category": "水産",
        "price": 6000,
        "rate": 0.14
      },
      {
        "id": "susaki_3",
        "name": "四国カルスト展望",
        "category": "観光",
        "price": 8000,
        "rate": 0.11
      },
      {
        "id": "susaki_4",
        "name": "土佐文旦農園",
        "category": "農林",
        "price": 3000,
        "rate": 0.22
      }
    ]
  },
  {
    "id": "tosashimizu_n",
    "name": "黒潮",
    "type": "nice_card",
    "region": "shikoku",
    "gx": -42,
    "gz": 22,
    "x": -151.2,
    "z": 79.2
  },
  {
    "id": "aino_ehime",
    "name": "愛南",
    "type": "blue",
    "region": "shikoku",
    "gx": -48,
    "gz": 22,
    "x": -172.8,
    "z": 79.2
  },
  {
    "id": "iizuka",
    "name": "飯塚",
    "type": "property",
    "region": "kyushu",
    "gx": -62,
    "gz": 18,
    "x": -223.2,
    "z": 64.8,
    "properties": [
      {
        "id": "iizuka_1",
        "name": "嘉穂劇場観光",
        "category": "観光",
        "price": 6000,
        "rate": 0.14
      },
      {
        "id": "iizuka_2",
        "name": "ひよ子本舗工場",
        "category": "食品",
        "price": 9000,
        "rate": 0.11
      },
      {
        "id": "iizuka_3",
        "name": "筑豊IT開発センター",
        "category": "工業",
        "price": 18000,
        "rate": 0.07
      },
      {
        "id": "iizuka_4",
        "name": "飯塚ホルモン鍋屋",
        "category": "食品",
        "price": 2000,
        "rate": 0.3
      }
    ]
  },
  {
    "id": "tosu",
    "name": "鳥栖",
    "type": "blue",
    "region": "kyushu",
    "gx": -66,
    "gz": 18,
    "x": -237.6,
    "z": 64.8
  },
  {
    "id": "takeo",
    "name": "武雄温泉",
    "type": "property",
    "region": "kyushu",
    "gx": -70,
    "gz": 16,
    "x": -252,
    "z": 57.6,
    "properties": [
      {
        "id": "takeo_1",
        "name": "武雄温泉楼門旅館",
        "category": "観光",
        "price": 12000,
        "rate": 0.09
      },
      {
        "id": "takeo_2",
        "name": "武雄市図書館カフェ",
        "category": "商業",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "takeo_3",
        "name": "佐賀牛すき焼き店",
        "category": "食品",
        "price": 5000,
        "rate": 0.16
      },
      {
        "id": "takeo_4",
        "name": "御船山楽園庭園",
        "category": "観光",
        "price": 9000,
        "rate": 0.11
      }
    ]
  },
  {
    "id": "ureshinonsen",
    "name": "嬉野温泉",
    "type": "card",
    "region": "kyushu",
    "gx": -70,
    "gz": 20,
    "x": -252,
    "z": 72
  },
  {
    "id": "isahaya",
    "name": "諫早",
    "type": "blue",
    "region": "kyushu",
    "gx": -70,
    "gz": 24,
    "x": -252,
    "z": 86.4
  },
  {
    "id": "shimabara",
    "name": "島原",
    "type": "property",
    "region": "kyushu",
    "gx": -68,
    "gz": 22,
    "x": -244.8,
    "z": 79.2,
    "properties": [
      {
        "id": "shimabara_1",
        "name": "島原城観光",
        "category": "観光",
        "price": 9000,
        "rate": 0.11
      },
      {
        "id": "shimabara_2",
        "name": "雲仙普賢岳ジオパーク",
        "category": "観光",
        "price": 10000,
        "rate": 0.1
      },
      {
        "id": "shimabara_3",
        "name": "島原手延そうめん",
        "category": "食品",
        "price": 2000,
        "rate": 0.3
      },
      {
        "id": "shimabara_4",
        "name": "具雑煮茶屋",
        "category": "食品",
        "price": 1000,
        "rate": 0.55
      }
    ]
  },
  {
    "id": "omuta",
    "name": "大牟田",
    "type": "red",
    "region": "kyushu",
    "gx": -66,
    "gz": 22,
    "x": -237.6,
    "z": 79.2
  },
  {
    "id": "tamana",
    "name": "玉名",
    "type": "blue",
    "region": "kyushu",
    "gx": -64,
    "gz": 22,
    "x": -230.4,
    "z": 79.2
  },
  {
    "id": "kikuchi",
    "name": "五木",
    "type": "card",
    "region": "kyushu",
    "gx": -62,
    "gz": 28,
    "x": -223.2,
    "z": 100.8
  },
  {
    "id": "takachiho",
    "name": "高千穂",
    "type": "property",
    "region": "kyushu",
    "gx": -58,
    "gz": 28,
    "x": -208.8,
    "z": 100.8,
    "properties": [
      {
        "id": "takachiho_1",
        "name": "高千穂峡貸しボート",
        "category": "観光",
        "price": 10000,
        "rate": 0.1
      },
      {
        "id": "takachiho_2",
        "name": "天岩戸神社観光",
        "category": "観光",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "takachiho_3",
        "name": "高千穂夜神楽公演",
        "category": "観光",
        "price": 6000,
        "rate": 0.14
      },
      {
        "id": "takachiho_4",
        "name": "高千穂牛ステーキ店",
        "category": "食品",
        "price": 5000,
        "rate": 0.16
      }
    ]
  },
  {
    "id": "hyuga",
    "name": "日向",
    "type": "blue",
    "region": "kyushu",
    "gx": -52,
    "gz": 28,
    "x": -187.2,
    "z": 100.8
  },
  {
    "id": "saito_miyazaki",
    "name": "西都",
    "type": "red",
    "region": "kyushu",
    "gx": -52,
    "gz": 30,
    "x": -187.2,
    "z": 108
  },
  {
    "id": "takanabe",
    "name": "高鍋",
    "type": "blue",
    "region": "kyushu",
    "gx": -52,
    "gz": 26,
    "x": -187.2,
    "z": 93.6
  },
  {
    "id": "kobayashi",
    "name": "小林",
    "type": "card",
    "region": "kyushu",
    "gx": -56,
    "gz": 30,
    "x": -201.6,
    "z": 108
  },
  {
    "id": "kushikino",
    "name": "いちき串木野",
    "type": "blue",
    "region": "kyushu",
    "gx": -62,
    "gz": 30,
    "x": -223.2,
    "z": 108
  },
  {
    "id": "kanoya",
    "name": "鹿屋",
    "type": "property",
    "region": "kyushu",
    "gx": -56,
    "gz": 34,
    "x": -201.6,
    "z": 122.4,
    "properties": [
      {
        "id": "kanoya_1",
        "name": "かのやばら園",
        "category": "観光",
        "price": 6000,
        "rate": 0.14
      },
      {
        "id": "kanoya_2",
        "name": "黒豚とんかつ店",
        "category": "食品",
        "price": 3000,
        "rate": 0.24
      },
      {
        "id": "kanoya_3",
        "name": "大隅さつまいも焼酎蔵",
        "category": "食品",
        "price": 8000,
        "rate": 0.12
      },
      {
        "id": "kanoya_4",
        "name": "カンパチ養殖漁協",
        "category": "水産",
        "price": 7000,
        "rate": 0.13
      }
    ]
  },
  {
    "id": "shibushi",
    "name": "志布志",
    "type": "property",
    "region": "kyushu",
    "gx": -54,
    "gz": 34,
    "x": -194.4,
    "z": 122.4,
    "properties": [
      {
        "id": "shibushi_1",
        "name": "志布志港フェリー埠頭",
        "category": "商業",
        "price": 14000,
        "rate": 0.08
      },
      {
        "id": "shibushi_2",
        "name": "大隅うなぎ養殖場",
        "category": "水産",
        "price": 9000,
        "rate": 0.12
      },
      {
        "id": "shibushi_3",
        "name": "志布志お釈迦まつり",
        "category": "観光",
        "price": 4000,
        "rate": 0.16
      },
      {
        "id": "shibushi_4",
        "name": "焼酎ちりめん工房",
        "category": "食品",
        "price": 2000,
        "rate": 0.3
      }
    ]
  },
  {
    "id": "tarumizu",
    "name": "南さつま",
    "type": "nice_card",
    "region": "kyushu",
    "gx": -62,
    "gz": 34,
    "x": -223.2,
    "z": 122.4
  },
  {
    "id": "motobu",
    "name": "美ら海本部",
    "type": "property",
    "region": "okinawa",
    "gx": -66,
    "gz": 46,
    "x": -237.6,
    "z": 165.6,
    "properties": [
      {
        "id": "motobu_1",
        "name": "沖縄美ら海水族館",
        "category": "観光",
        "price": 32000,
        "rate": 0.06
      },
      {
        "id": "motobu_2",
        "name": "古宇利大橋ビーチ",
        "category": "観光",
        "price": 12000,
        "rate": 0.09
      },
      {
        "id": "motobu_3",
        "name": "本部そば街道店",
        "category": "食品",
        "price": 2000,
        "rate": 0.3
      },
      {
        "id": "motobu_4",
        "name": "備瀬フクギ並木観光",
        "category": "観光",
        "price": 5000,
        "rate": 0.15
      }
    ]
  },
  {
    "id": "chatan",
    "name": "北谷",
    "type": "property",
    "region": "okinawa",
    "gx": -66,
    "gz": 50,
    "x": -237.6,
    "z": 180,
    "properties": [
      {
        "id": "chatan_1",
        "name": "美浜アメリカンビレッジ",
        "category": "商業",
        "price": 22000,
        "rate": 0.07
      },
      {
        "id": "chatan_2",
        "name": "サンセットビーチリゾート",
        "category": "観光",
        "price": 18000,
        "rate": 0.08
      },
      {
        "id": "chatan_3",
        "name": "タコライス専門店",
        "category": "食品",
        "price": 1000,
        "rate": 0.55
      },
      {
        "id": "chatan_4",
        "name": "北谷シーサイドホテル",
        "category": "観光",
        "price": 15000,
        "rate": 0.08
      }
    ]
  }
];

  var edges = [
  {
    "a": "shinjuku",
    "b": "rail_fill_1",
    "kind": "rail"
  },
  {
    "a": "rail_fill_1",
    "b": "sendagaya",
    "kind": "rail"
  },
  {
    "a": "sendagaya",
    "b": "rail_fill_2",
    "kind": "rail"
  },
  {
    "a": "rail_fill_2",
    "b": "railway_ministry",
    "kind": "rail"
  },
  {
    "a": "railway_ministry",
    "b": "tokyo",
    "kind": "rail"
  },
  {
    "a": "kofu",
    "b": "rail_fill_3",
    "kind": "rail"
  },
  {
    "a": "rail_fill_3",
    "b": "kobuchizawa",
    "kind": "rail"
  },
  {
    "a": "shinjuku",
    "b": "rail_fill_4",
    "kind": "rail"
  },
  {
    "a": "rail_fill_4",
    "b": "okubo",
    "kind": "rail"
  },
  {
    "a": "okubo",
    "b": "rail_fill_5",
    "kind": "rail"
  },
  {
    "a": "rail_fill_5",
    "b": "korakuen",
    "kind": "rail"
  },
  {
    "a": "sendagaya",
    "b": "rail_fill_6",
    "kind": "rail"
  },
  {
    "a": "rail_fill_6",
    "b": "korakuen",
    "kind": "rail"
  },
  {
    "a": "akihabara",
    "b": "rail_fill_7",
    "kind": "rail"
  },
  {
    "a": "rail_fill_7",
    "b": "ueno",
    "kind": "rail"
  },
  {
    "a": "asakusa",
    "b": "rail_fill_8",
    "kind": "rail"
  },
  {
    "a": "rail_fill_8",
    "b": "kashiwa",
    "kind": "rail"
  },
  {
    "a": "kashiwa",
    "b": "rail_fill_9",
    "kind": "rail"
  },
  {
    "a": "rail_fill_9",
    "b": "makuhari",
    "kind": "rail"
  },
  {
    "a": "narita",
    "b": "rail_fill_10",
    "kind": "rail"
  },
  {
    "a": "rail_fill_10",
    "b": "sawara",
    "kind": "rail"
  },
  {
    "a": "sawara",
    "b": "rail_fill_11",
    "kind": "rail"
  },
  {
    "a": "rail_fill_11",
    "b": "kashima",
    "kind": "rail"
  },
  {
    "a": "saitama",
    "b": "rail_fill_12",
    "kind": "rail"
  },
  {
    "a": "rail_fill_12",
    "b": "rail_fill_13",
    "kind": "rail"
  },
  {
    "a": "rail_fill_13",
    "b": "ueno",
    "kind": "rail"
  },
  {
    "a": "chichibu",
    "b": "rail_fill_14",
    "kind": "rail"
  },
  {
    "a": "rail_fill_14",
    "b": "fukaya",
    "kind": "rail"
  },
  {
    "a": "kumagaya",
    "b": "rail_fill_15",
    "kind": "rail"
  },
  {
    "a": "rail_fill_15",
    "b": "kawagoe",
    "kind": "rail"
  },
  {
    "a": "tsukuba",
    "b": "rail_fill_16",
    "kind": "rail"
  },
  {
    "a": "rail_fill_16",
    "b": "mito",
    "kind": "rail"
  },
  {
    "a": "karuizawa",
    "b": "rail_fill_17",
    "kind": "rail"
  },
  {
    "a": "rail_fill_17",
    "b": "kusatsu",
    "kind": "rail"
  },
  {
    "a": "takasaki",
    "b": "rail_fill_18",
    "kind": "rail"
  },
  {
    "a": "rail_fill_18",
    "b": "rail_fill_19",
    "kind": "rail"
  },
  {
    "a": "rail_fill_19",
    "b": "maebashi",
    "kind": "rail"
  },
  {
    "a": "utsunomiya",
    "b": "rail_fill_20",
    "kind": "rail"
  },
  {
    "a": "rail_fill_20",
    "b": "mashiko",
    "kind": "rail"
  },
  {
    "a": "mashiko",
    "b": "rail_fill_21",
    "kind": "rail"
  },
  {
    "a": "rail_fill_21",
    "b": "hitachi",
    "kind": "rail"
  },
  {
    "a": "fukaya",
    "b": "rail_fill_22",
    "kind": "rail"
  },
  {
    "a": "rail_fill_22",
    "b": "takasaki",
    "kind": "rail"
  },
  {
    "a": "hitachi",
    "b": "rail_fill_23",
    "kind": "rail"
  },
  {
    "a": "rail_fill_23",
    "b": "mito",
    "kind": "rail"
  },
  {
    "a": "maebashi",
    "b": "minakami",
    "kind": "rail"
  },
  {
    "a": "utsunomiya",
    "b": "nasu",
    "kind": "rail"
  },
  {
    "a": "fujiyoshida",
    "b": "rail_fill_24",
    "kind": "rail"
  },
  {
    "a": "rail_fill_24",
    "b": "rail_fill_25",
    "kind": "rail"
  },
  {
    "a": "rail_fill_25",
    "b": "gotemba",
    "kind": "rail"
  },
  {
    "a": "shinagawa",
    "b": "haneda_airport",
    "kind": "rail"
  },
  {
    "a": "gotemba",
    "b": "odawara",
    "kind": "rail"
  },
  {
    "a": "atsugi",
    "b": "rail_fill_26",
    "kind": "rail"
  },
  {
    "a": "rail_fill_26",
    "b": "yokohama",
    "kind": "rail"
  },
  {
    "a": "yokohama",
    "b": "rail_fill_27",
    "kind": "rail"
  },
  {
    "a": "rail_fill_27",
    "b": "rail_fill_28",
    "kind": "rail"
  },
  {
    "a": "rail_fill_28",
    "b": "yokosuka",
    "kind": "rail"
  },
  {
    "a": "shinagawa",
    "b": "yokosuka",
    "kind": "rail"
  },
  {
    "a": "chiba",
    "b": "rail_fill_29",
    "kind": "rail"
  },
  {
    "a": "rail_fill_29",
    "b": "mobara",
    "kind": "rail"
  },
  {
    "a": "mobara",
    "b": "katsuura",
    "kind": "rail"
  },
  {
    "a": "kisarazu",
    "b": "katsuura",
    "kind": "rail"
  },
  {
    "a": "kisarazu",
    "b": "rail_fill_30",
    "kind": "rail"
  },
  {
    "a": "rail_fill_30",
    "b": "tateyama",
    "kind": "rail"
  },
  {
    "a": "odawara",
    "b": "rail_fill_31",
    "kind": "rail"
  },
  {
    "a": "rail_fill_31",
    "b": "atami",
    "kind": "rail"
  },
  {
    "a": "atami",
    "b": "shimoda",
    "kind": "rail"
  },
  {
    "a": "yokohama",
    "b": "rail_fill_32",
    "kind": "rail"
  },
  {
    "a": "rail_fill_32",
    "b": "kamakura",
    "kind": "rail"
  },
  {
    "a": "hitachi",
    "b": "iwaki",
    "kind": "rail"
  },
  {
    "a": "iwaki",
    "b": "rail_fill_33",
    "kind": "rail"
  },
  {
    "a": "rail_fill_33",
    "b": "namie",
    "kind": "rail"
  },
  {
    "a": "namie",
    "b": "soma",
    "kind": "rail"
  },
  {
    "a": "soma",
    "b": "rail_fill_34",
    "kind": "rail"
  },
  {
    "a": "rail_fill_34",
    "b": "sendai_airport",
    "kind": "rail"
  },
  {
    "a": "shirakawa",
    "b": "rail_fill_35",
    "kind": "rail"
  },
  {
    "a": "rail_fill_35",
    "b": "sukagawa",
    "kind": "rail"
  },
  {
    "a": "shirakawa",
    "b": "koriyama",
    "kind": "rail"
  },
  {
    "a": "koriyama",
    "b": "rail_fill_36",
    "kind": "rail"
  },
  {
    "a": "rail_fill_36",
    "b": "fukushima_city",
    "kind": "rail"
  },
  {
    "a": "fukushima_city",
    "b": "tendo",
    "kind": "rail"
  },
  {
    "a": "inawashiro",
    "b": "sukagawa",
    "kind": "rail"
  },
  {
    "a": "aizu",
    "b": "rail_fill_37",
    "kind": "rail"
  },
  {
    "a": "rail_fill_37",
    "b": "yonezawa",
    "kind": "rail"
  },
  {
    "a": "yonezawa",
    "b": "tsuruoka",
    "kind": "rail"
  },
  {
    "a": "tsuruoka",
    "b": "rail_fill_38",
    "kind": "rail"
  },
  {
    "a": "rail_fill_38",
    "b": "sakata",
    "kind": "rail"
  },
  {
    "a": "sakata",
    "b": "akita",
    "kind": "rail"
  },
  {
    "a": "akita",
    "b": "rail_fill_39",
    "kind": "rail"
  },
  {
    "a": "rail_fill_39",
    "b": "noshiro",
    "kind": "rail"
  },
  {
    "a": "noshiro",
    "b": "ajigasawa",
    "kind": "rail"
  },
  {
    "a": "ajigasawa",
    "b": "rail_fill_40",
    "kind": "rail"
  },
  {
    "a": "rail_fill_40",
    "b": "goshogawara",
    "kind": "rail"
  },
  {
    "a": "sendai_airport",
    "b": "matsushima",
    "kind": "rail"
  },
  {
    "a": "ishinomaki",
    "b": "rail_fill_41",
    "kind": "rail"
  },
  {
    "a": "rail_fill_41",
    "b": "kesennuma",
    "kind": "rail"
  },
  {
    "a": "rikuzentakata",
    "b": "rail_fill_42",
    "kind": "rail"
  },
  {
    "a": "rail_fill_42",
    "b": "kesennuma",
    "kind": "rail"
  },
  {
    "a": "kesennuma",
    "b": "kamaishi",
    "kind": "rail"
  },
  {
    "a": "kamaishi",
    "b": "rail_fill_43",
    "kind": "rail"
  },
  {
    "a": "rail_fill_43",
    "b": "miyako",
    "kind": "rail"
  },
  {
    "a": "miyako",
    "b": "hachinohe",
    "kind": "rail"
  },
  {
    "a": "sendai",
    "b": "furukawa",
    "kind": "rail"
  },
  {
    "a": "furukawa",
    "b": "rail_fill_44",
    "kind": "rail"
  },
  {
    "a": "rail_fill_44",
    "b": "ichinoseki",
    "kind": "rail"
  },
  {
    "a": "ichinoseki",
    "b": "hanamaki",
    "kind": "rail"
  },
  {
    "a": "aomori",
    "b": "seikan",
    "kind": "rail"
  },
  {
    "a": "yamagata",
    "b": "rail_fill_45",
    "kind": "rail"
  },
  {
    "a": "rail_fill_45",
    "b": "shinjo",
    "kind": "rail"
  },
  {
    "a": "shinjo",
    "b": "yokote",
    "kind": "rail"
  },
  {
    "a": "yokote",
    "b": "rail_fill_46",
    "kind": "rail"
  },
  {
    "a": "rail_fill_46",
    "b": "odate",
    "kind": "rail"
  },
  {
    "a": "odate",
    "b": "goshogawara",
    "kind": "rail"
  },
  {
    "a": "aomori",
    "b": "rail_fill_47",
    "kind": "rail"
  },
  {
    "a": "rail_fill_47",
    "b": "oma",
    "kind": "rail"
  },
  {
    "a": "oma",
    "b": "rail_fill_48",
    "kind": "rail"
  },
  {
    "a": "rail_fill_48",
    "b": "mutsu",
    "kind": "rail"
  },
  {
    "a": "mutsu",
    "b": "rail_fill_49",
    "kind": "rail"
  },
  {
    "a": "rail_fill_49",
    "b": "hachinohe",
    "kind": "rail"
  },
  {
    "a": "seikan",
    "b": "rail_fill_50",
    "kind": "rail"
  },
  {
    "a": "rail_fill_50",
    "b": "kikonai",
    "kind": "rail"
  },
  {
    "a": "kikonai",
    "b": "mori_hokkaido",
    "kind": "rail"
  },
  {
    "a": "hakodate",
    "b": "muroran",
    "kind": "rail"
  },
  {
    "a": "oshiamanbe",
    "b": "rail_fill_51",
    "kind": "rail"
  },
  {
    "a": "rail_fill_51",
    "b": "mori_hokkaido",
    "kind": "rail"
  },
  {
    "a": "noboribetsu",
    "b": "rail_fill_52",
    "kind": "rail"
  },
  {
    "a": "rail_fill_52",
    "b": "tomakomai",
    "kind": "rail"
  },
  {
    "a": "tomakomai",
    "b": "chitose_airport",
    "kind": "rail"
  },
  {
    "a": "oshiamanbe",
    "b": "rail_fill_53",
    "kind": "rail"
  },
  {
    "a": "rail_fill_53",
    "b": "niseko",
    "kind": "rail"
  },
  {
    "a": "niseko",
    "b": "rail_fill_54",
    "kind": "rail"
  },
  {
    "a": "rail_fill_54",
    "b": "otaru",
    "kind": "rail"
  },
  {
    "a": "sapporo",
    "b": "iwamizawa",
    "kind": "rail"
  },
  {
    "a": "yubari",
    "b": "rail_fill_55",
    "kind": "rail"
  },
  {
    "a": "rail_fill_55",
    "b": "furano",
    "kind": "rail"
  },
  {
    "a": "hidaka",
    "b": "rail_fill_56",
    "kind": "rail"
  },
  {
    "a": "rail_fill_56",
    "b": "shintoku",
    "kind": "rail"
  },
  {
    "a": "erimo",
    "b": "rail_fill_57",
    "kind": "rail"
  },
  {
    "a": "rail_fill_57",
    "b": "obihiro",
    "kind": "rail"
  },
  {
    "a": "shintoku",
    "b": "furano",
    "kind": "rail"
  },
  {
    "a": "kushiro",
    "b": "rail_fill_58",
    "kind": "rail"
  },
  {
    "a": "rail_fill_58",
    "b": "akkeshi",
    "kind": "rail"
  },
  {
    "a": "akkeshi",
    "b": "nemuro",
    "kind": "rail"
  },
  {
    "a": "takikawa",
    "b": "rail_fill_59",
    "kind": "rail"
  },
  {
    "a": "rail_fill_59",
    "b": "rumoi",
    "kind": "rail"
  },
  {
    "a": "asahikawa",
    "b": "rail_fill_60",
    "kind": "rail"
  },
  {
    "a": "rail_fill_60",
    "b": "biei",
    "kind": "rail"
  },
  {
    "a": "furano",
    "b": "rail_fill_61",
    "kind": "rail"
  },
  {
    "a": "rail_fill_61",
    "b": "biei",
    "kind": "rail"
  },
  {
    "a": "rumoi",
    "b": "haboro",
    "kind": "rail"
  },
  {
    "a": "asahikawa",
    "b": "nayoro",
    "kind": "rail"
  },
  {
    "a": "nayoro",
    "b": "rail_fill_62",
    "kind": "rail"
  },
  {
    "a": "rail_fill_62",
    "b": "monbetsu",
    "kind": "rail"
  },
  {
    "a": "rubeshibe",
    "b": "rail_fill_63",
    "kind": "rail"
  },
  {
    "a": "rail_fill_63",
    "b": "shari",
    "kind": "rail"
  },
  {
    "a": "rubeshibe",
    "b": "kitami",
    "kind": "rail"
  },
  {
    "a": "ikeda",
    "b": "akanko",
    "kind": "rail"
  },
  {
    "a": "shiretoko",
    "b": "rail_fill_64",
    "kind": "rail"
  },
  {
    "a": "rail_fill_64",
    "b": "nakashibetsu",
    "kind": "rail"
  },
  {
    "a": "nakashibetsu",
    "b": "nemuro",
    "kind": "rail"
  },
  {
    "a": "abashiri",
    "b": "shari",
    "kind": "rail"
  },
  {
    "a": "horonobe",
    "b": "wakkanai",
    "kind": "rail"
  },
  {
    "a": "murakami",
    "b": "rail_fill_65",
    "kind": "rail"
  },
  {
    "a": "rail_fill_65",
    "b": "tsuruoka",
    "kind": "rail"
  },
  {
    "a": "niigata",
    "b": "tsubame",
    "kind": "rail"
  },
  {
    "a": "uonuma",
    "b": "aizu",
    "kind": "rail"
  },
  {
    "a": "tsubame",
    "b": "nagaoka",
    "kind": "rail"
  },
  {
    "a": "okazaki",
    "b": "rail_fill_66",
    "kind": "rail"
  },
  {
    "a": "rail_fill_66",
    "b": "nagoya",
    "kind": "rail"
  },
  {
    "a": "shirakawa_go",
    "b": "rail_fill_67",
    "kind": "rail"
  },
  {
    "a": "rail_fill_67",
    "b": "kanazawa",
    "kind": "rail"
  },
  {
    "a": "komatsu",
    "b": "fukui",
    "kind": "rail"
  },
  {
    "a": "echizen",
    "b": "rail_fill_68",
    "kind": "rail"
  },
  {
    "a": "rail_fill_68",
    "b": "tsuruga",
    "kind": "rail"
  },
  {
    "a": "takayama",
    "b": "gero",
    "kind": "rail"
  },
  {
    "a": "gero",
    "b": "rail_fill_69",
    "kind": "rail"
  },
  {
    "a": "rail_fill_69",
    "b": "gujo",
    "kind": "rail"
  },
  {
    "a": "hikone",
    "b": "iga",
    "kind": "rail"
  },
  {
    "a": "kameyama",
    "b": "matsusaka",
    "kind": "rail"
  },
  {
    "a": "ise",
    "b": "owase",
    "kind": "rail"
  },
  {
    "a": "owase",
    "b": "rail_fill_70",
    "kind": "rail"
  },
  {
    "a": "rail_fill_70",
    "b": "shingu",
    "kind": "rail"
  },
  {
    "a": "kushimoto",
    "b": "tanabe",
    "kind": "rail"
  },
  {
    "a": "tanabe",
    "b": "rail_fill_71",
    "kind": "rail"
  },
  {
    "a": "rail_fill_71",
    "b": "shirahama",
    "kind": "rail"
  },
  {
    "a": "shirahama",
    "b": "wakayama",
    "kind": "rail"
  },
  {
    "a": "wakayama",
    "b": "rail_fill_72",
    "kind": "rail"
  },
  {
    "a": "rail_fill_72",
    "b": "kix_airport",
    "kind": "rail"
  },
  {
    "a": "otsu",
    "b": "rail_fill_73",
    "kind": "rail"
  },
  {
    "a": "rail_fill_73",
    "b": "kyoto",
    "kind": "rail"
  },
  {
    "a": "maizuru",
    "b": "rail_fill_74",
    "kind": "rail"
  },
  {
    "a": "rail_fill_74",
    "b": "fukuchiyama",
    "kind": "rail"
  },
  {
    "a": "kameyama",
    "b": "rail_fill_75",
    "kind": "rail"
  },
  {
    "a": "rail_fill_75",
    "b": "sakurai",
    "kind": "rail"
  },
  {
    "a": "sakurai",
    "b": "hashimoto",
    "kind": "rail"
  },
  {
    "a": "matsusaka",
    "b": "rail_fill_76",
    "kind": "rail"
  },
  {
    "a": "rail_fill_76",
    "b": "hashimoto",
    "kind": "rail"
  },
  {
    "a": "ise",
    "b": "rail_fill_77",
    "kind": "rail"
  },
  {
    "a": "rail_fill_77",
    "b": "yoshino",
    "kind": "rail"
  },
  {
    "a": "yoshino",
    "b": "shingu",
    "kind": "rail"
  },
  {
    "a": "shirahama",
    "b": "rail_fill_78",
    "kind": "rail"
  },
  {
    "a": "rail_fill_78",
    "b": "hashimoto",
    "kind": "rail"
  },
  {
    "a": "tanabe",
    "b": "rail_fill_79",
    "kind": "rail"
  },
  {
    "a": "rail_fill_79",
    "b": "yoshino",
    "kind": "rail"
  },
  {
    "a": "sakurai",
    "b": "rail_fill_80",
    "kind": "rail"
  },
  {
    "a": "rail_fill_80",
    "b": "wakayama",
    "kind": "rail"
  },
  {
    "a": "osaka",
    "b": "kix_airport",
    "kind": "rail"
  },
  {
    "a": "osaka",
    "b": "rail_fill_81",
    "kind": "rail"
  },
  {
    "a": "rail_fill_81",
    "b": "kobe",
    "kind": "rail"
  },
  {
    "a": "kyoto",
    "b": "rail_fill_82",
    "kind": "rail"
  },
  {
    "a": "rail_fill_82",
    "b": "fukuchiyama",
    "kind": "rail"
  },
  {
    "a": "fukuchiyama",
    "b": "rail_fill_83",
    "kind": "rail"
  },
  {
    "a": "rail_fill_83",
    "b": "amanohashidate",
    "kind": "rail"
  },
  {
    "a": "amanohashidate",
    "b": "rail_fill_84",
    "kind": "rail"
  },
  {
    "a": "rail_fill_84",
    "b": "toyooka",
    "kind": "rail"
  },
  {
    "a": "toyooka",
    "b": "rail_fill_85",
    "kind": "rail"
  },
  {
    "a": "rail_fill_85",
    "b": "kinosaki",
    "kind": "rail"
  },
  {
    "a": "kobe",
    "b": "rail_fill_86",
    "kind": "rail"
  },
  {
    "a": "rail_fill_86",
    "b": "akashi",
    "kind": "rail"
  },
  {
    "a": "akashi",
    "b": "rail_fill_87",
    "kind": "rail"
  },
  {
    "a": "rail_fill_87",
    "b": "himeji",
    "kind": "rail"
  },
  {
    "a": "akashi",
    "b": "awaji",
    "kind": "rail"
  },
  {
    "a": "kinosaki",
    "b": "rail_fill_88",
    "kind": "rail"
  },
  {
    "a": "rail_fill_88",
    "b": "tottori",
    "kind": "rail"
  },
  {
    "a": "tottori",
    "b": "rail_fill_89",
    "kind": "rail"
  },
  {
    "a": "rail_fill_89",
    "b": "kurayoshi",
    "kind": "rail"
  },
  {
    "a": "yonago",
    "b": "rail_fill_90",
    "kind": "rail"
  },
  {
    "a": "rail_fill_90",
    "b": "sakaiminato",
    "kind": "rail"
  },
  {
    "a": "yonago",
    "b": "rail_fill_91",
    "kind": "rail"
  },
  {
    "a": "rail_fill_91",
    "b": "matsue",
    "kind": "rail"
  },
  {
    "a": "matsue",
    "b": "rail_fill_92",
    "kind": "rail"
  },
  {
    "a": "rail_fill_92",
    "b": "izumo",
    "kind": "rail"
  },
  {
    "a": "oda_iwami",
    "b": "rail_fill_93",
    "kind": "rail"
  },
  {
    "a": "rail_fill_93",
    "b": "masuda",
    "kind": "rail"
  },
  {
    "a": "masuda",
    "b": "rail_fill_94",
    "kind": "rail"
  },
  {
    "a": "rail_fill_94",
    "b": "hagi",
    "kind": "rail"
  },
  {
    "a": "okayama",
    "b": "rail_fill_95",
    "kind": "rail"
  },
  {
    "a": "rail_fill_95",
    "b": "kurashiki",
    "kind": "rail"
  },
  {
    "a": "kurashiki",
    "b": "rail_fill_96",
    "kind": "rail"
  },
  {
    "a": "rail_fill_96",
    "b": "fukuyama",
    "kind": "rail"
  },
  {
    "a": "niimi",
    "b": "rail_fill_97",
    "kind": "rail"
  },
  {
    "a": "rail_fill_97",
    "b": "kurashiki",
    "kind": "rail"
  },
  {
    "a": "miyoshi",
    "b": "rail_fill_98",
    "kind": "rail"
  },
  {
    "a": "rail_fill_98",
    "b": "fukuyama",
    "kind": "rail"
  },
  {
    "a": "onomichi",
    "b": "rail_fill_99",
    "kind": "rail"
  },
  {
    "a": "rail_fill_99",
    "b": "hiroshima",
    "kind": "rail"
  },
  {
    "a": "hiroshima",
    "b": "rail_fill_100",
    "kind": "rail"
  },
  {
    "a": "rail_fill_100",
    "b": "kure",
    "kind": "rail"
  },
  {
    "a": "ube",
    "b": "shimonoseki",
    "kind": "rail"
  },
  {
    "a": "saijo",
    "b": "rail_fill_101",
    "kind": "rail"
  },
  {
    "a": "rail_fill_101",
    "b": "masuda",
    "kind": "rail"
  },
  {
    "a": "hiroshima",
    "b": "rail_fill_102",
    "kind": "rail"
  },
  {
    "a": "rail_fill_102",
    "b": "tsuwano",
    "kind": "rail"
  },
  {
    "a": "tsuwano",
    "b": "rail_fill_103",
    "kind": "rail"
  },
  {
    "a": "rail_fill_103",
    "b": "yamaguchi",
    "kind": "rail"
  },
  {
    "a": "yamaguchi",
    "b": "rail_fill_104",
    "kind": "rail"
  },
  {
    "a": "rail_fill_104",
    "b": "ube",
    "kind": "rail"
  },
  {
    "a": "hagi",
    "b": "rail_fill_105",
    "kind": "rail"
  },
  {
    "a": "rail_fill_105",
    "b": "yamaguchi",
    "kind": "rail"
  },
  {
    "a": "onomichi",
    "b": "rail_fill_106",
    "kind": "rail"
  },
  {
    "a": "rail_fill_106",
    "b": "omishima",
    "kind": "rail"
  },
  {
    "a": "omishima",
    "b": "rail_fill_107",
    "kind": "rail"
  },
  {
    "a": "rail_fill_107",
    "b": "imabari",
    "kind": "rail"
  },
  {
    "a": "awaji",
    "b": "rail_fill_108",
    "kind": "rail"
  },
  {
    "a": "rail_fill_108",
    "b": "naruto",
    "kind": "rail"
  },
  {
    "a": "naruto",
    "b": "tokushima",
    "kind": "rail"
  },
  {
    "a": "tokushima",
    "b": "rail_fill_109",
    "kind": "rail"
  },
  {
    "a": "rail_fill_109",
    "b": "muroto",
    "kind": "rail"
  },
  {
    "a": "tokushima",
    "b": "rail_fill_110",
    "kind": "rail"
  },
  {
    "a": "rail_fill_110",
    "b": "awa_ikeda",
    "kind": "rail"
  },
  {
    "a": "awa_ikeda",
    "b": "rail_fill_111",
    "kind": "rail"
  },
  {
    "a": "rail_fill_111",
    "b": "kochi",
    "kind": "rail"
  },
  {
    "a": "imabari",
    "b": "rail_fill_112",
    "kind": "rail"
  },
  {
    "a": "rail_fill_112",
    "b": "matsuyama",
    "kind": "rail"
  },
  {
    "a": "shimanto",
    "b": "rail_fill_113",
    "kind": "rail"
  },
  {
    "a": "rail_fill_113",
    "b": "kochi",
    "kind": "rail"
  },
  {
    "a": "kochi",
    "b": "rail_fill_114",
    "kind": "rail"
  },
  {
    "a": "rail_fill_114",
    "b": "muroto",
    "kind": "rail"
  },
  {
    "a": "shimonoseki",
    "b": "kitakyushu",
    "kind": "rail"
  },
  {
    "a": "fukuoka",
    "b": "fukuoka_airport",
    "kind": "rail"
  },
  {
    "a": "nogata",
    "b": "rail_fill_115",
    "kind": "rail"
  },
  {
    "a": "rail_fill_115",
    "b": "nakatsu",
    "kind": "rail"
  },
  {
    "a": "nakatsu",
    "b": "beppu",
    "kind": "rail"
  },
  {
    "a": "beppu",
    "b": "rail_fill_116",
    "kind": "rail"
  },
  {
    "a": "rail_fill_116",
    "b": "yufuin",
    "kind": "rail"
  },
  {
    "a": "yufuin",
    "b": "oita",
    "kind": "rail"
  },
  {
    "a": "nogata",
    "b": "hita",
    "kind": "rail"
  },
  {
    "a": "hita",
    "b": "rail_fill_117",
    "kind": "rail"
  },
  {
    "a": "rail_fill_117",
    "b": "kurume",
    "kind": "rail"
  },
  {
    "a": "karatsu",
    "b": "rail_fill_118",
    "kind": "rail"
  },
  {
    "a": "rail_fill_118",
    "b": "saga",
    "kind": "rail"
  },
  {
    "a": "saga",
    "b": "rail_fill_119",
    "kind": "rail"
  },
  {
    "a": "rail_fill_119",
    "b": "arita",
    "kind": "rail"
  },
  {
    "a": "arita",
    "b": "sasebo",
    "kind": "rail"
  },
  {
    "a": "sasebo",
    "b": "rail_fill_120",
    "kind": "rail"
  },
  {
    "a": "rail_fill_120",
    "b": "nagasaki",
    "kind": "rail"
  },
  {
    "a": "beppu",
    "b": "rail_fill_121",
    "kind": "rail"
  },
  {
    "a": "rail_fill_121",
    "b": "hita",
    "kind": "rail"
  },
  {
    "a": "yufuin",
    "b": "rail_fill_122",
    "kind": "rail"
  },
  {
    "a": "rail_fill_122",
    "b": "aso",
    "kind": "rail"
  },
  {
    "a": "oita",
    "b": "saiki",
    "kind": "rail"
  },
  {
    "a": "saiki",
    "b": "rail_fill_123",
    "kind": "rail"
  },
  {
    "a": "rail_fill_123",
    "b": "nobeoka",
    "kind": "rail"
  },
  {
    "a": "nobeoka",
    "b": "miyazaki",
    "kind": "rail"
  },
  {
    "a": "saiki",
    "b": "takahachi",
    "kind": "rail"
  },
  {
    "a": "takahachi",
    "b": "rail_fill_124",
    "kind": "rail"
  },
  {
    "a": "rail_fill_124",
    "b": "hitoyoshi",
    "kind": "rail"
  },
  {
    "a": "kumamoto",
    "b": "yatsushiro",
    "kind": "rail"
  },
  {
    "a": "yatsushiro",
    "b": "rail_fill_125",
    "kind": "rail"
  },
  {
    "a": "rail_fill_125",
    "b": "sendai_kago",
    "kind": "rail"
  },
  {
    "a": "hitoyoshi",
    "b": "rail_fill_126",
    "kind": "rail"
  },
  {
    "a": "rail_fill_126",
    "b": "kirishima",
    "kind": "rail"
  },
  {
    "a": "kirishima",
    "b": "kagoshima",
    "kind": "rail"
  },
  {
    "a": "miyazaki",
    "b": "miyakonojo",
    "kind": "rail"
  },
  {
    "a": "miyakonojo",
    "b": "rail_fill_127",
    "kind": "rail"
  },
  {
    "a": "rail_fill_127",
    "b": "kagoshima",
    "kind": "rail"
  },
  {
    "a": "sendai_kago",
    "b": "makurazaki",
    "kind": "rail"
  },
  {
    "a": "nago",
    "b": "naha",
    "kind": "rail"
  },
  {
    "a": "naha",
    "b": "rail_fill_128",
    "kind": "rail"
  },
  {
    "a": "rail_fill_128",
    "b": "naha_airport",
    "kind": "rail"
  },
  {
    "a": "naha",
    "b": "rail_fill_129",
    "kind": "rail"
  },
  {
    "a": "rail_fill_129",
    "b": "itoman",
    "kind": "rail"
  },
  {
    "a": "tokyo",
    "b": "nihonbashi",
    "kind": "rail"
  },
  {
    "a": "nihonbashi",
    "b": "akihabara",
    "kind": "rail"
  },
  {
    "a": "tokyo",
    "b": "ginza",
    "kind": "rail"
  },
  {
    "a": "ginza",
    "b": "shinagawa",
    "kind": "rail"
  },
  {
    "a": "shinjuku",
    "b": "yoyogi",
    "kind": "rail"
  },
  {
    "a": "yoyogi",
    "b": "harajuku",
    "kind": "rail"
  },
  {
    "a": "harajuku",
    "b": "roppongi",
    "kind": "rail"
  },
  {
    "a": "roppongi",
    "b": "machida",
    "kind": "rail"
  },
  {
    "a": "machida",
    "b": "rail_fill_130",
    "kind": "rail"
  },
  {
    "a": "rail_fill_130",
    "b": "ebisu",
    "kind": "rail"
  },
  {
    "a": "ebisu",
    "b": "shinagawa",
    "kind": "rail"
  },
  {
    "a": "tokyo",
    "b": "funabashi",
    "kind": "rail"
  },
  {
    "a": "funabashi",
    "b": "makuhari",
    "kind": "rail"
  },
  {
    "a": "chiba",
    "b": "sakura_chiba",
    "kind": "rail"
  },
  {
    "a": "sakura_chiba",
    "b": "narita",
    "kind": "rail"
  },
  {
    "a": "narita",
    "b": "yokaichiba",
    "kind": "rail"
  },
  {
    "a": "yokaichiba",
    "b": "choshi",
    "kind": "rail"
  },
  {
    "a": "kofu",
    "b": "otsuki",
    "kind": "rail"
  },
  {
    "a": "otsuki",
    "b": "rail_fill_131",
    "kind": "rail"
  },
  {
    "a": "rail_fill_131",
    "b": "hachioji",
    "kind": "rail"
  },
  {
    "a": "hachioji",
    "b": "tachikawa",
    "kind": "rail"
  },
  {
    "a": "tachikawa",
    "b": "rail_fill_132",
    "kind": "rail"
  },
  {
    "a": "rail_fill_132",
    "b": "shinjuku",
    "kind": "rail"
  },
  {
    "a": "hachioji",
    "b": "rail_fill_133",
    "kind": "rail"
  },
  {
    "a": "rail_fill_133",
    "b": "ome",
    "kind": "rail"
  },
  {
    "a": "ome",
    "b": "hanno",
    "kind": "rail"
  },
  {
    "a": "hanno",
    "b": "chichibu",
    "kind": "rail"
  },
  {
    "a": "kawagoe",
    "b": "urawa",
    "kind": "rail"
  },
  {
    "a": "urawa",
    "b": "saitama",
    "kind": "rail"
  },
  {
    "a": "ueno",
    "b": "kitasenju",
    "kind": "rail"
  },
  {
    "a": "kitasenju",
    "b": "asakusa",
    "kind": "rail"
  },
  {
    "a": "kumagaya",
    "b": "kasukabe",
    "kind": "rail"
  },
  {
    "a": "kasukabe",
    "b": "koga",
    "kind": "rail"
  },
  {
    "a": "koga",
    "b": "rail_fill_134",
    "kind": "rail"
  },
  {
    "a": "rail_fill_134",
    "b": "nikko",
    "kind": "rail"
  },
  {
    "a": "maebashi",
    "b": "takara_kanto",
    "kind": "rail"
  },
  {
    "a": "takara_kanto",
    "b": "nikko",
    "kind": "rail"
  },
  {
    "a": "kusatsu",
    "b": "ikaho",
    "kind": "rail"
  },
  {
    "a": "ikaho",
    "b": "rail_fill_135",
    "kind": "rail"
  },
  {
    "a": "rail_fill_135",
    "b": "takasaki",
    "kind": "rail"
  },
  {
    "a": "tsukuba",
    "b": "kasama",
    "kind": "rail"
  },
  {
    "a": "kasama",
    "b": "kashima",
    "kind": "rail"
  },
  {
    "a": "odawara",
    "b": "takara_tokyo_south",
    "kind": "rail"
  },
  {
    "a": "takara_tokyo_south",
    "b": "rail_fill_136",
    "kind": "rail"
  },
  {
    "a": "rail_fill_136",
    "b": "atsugi",
    "kind": "rail"
  },
  {
    "a": "fukushima_city",
    "b": "shiroishi",
    "kind": "rail"
  },
  {
    "a": "shiroishi",
    "b": "sendai",
    "kind": "rail"
  },
  {
    "a": "yamagata",
    "b": "zao",
    "kind": "rail"
  },
  {
    "a": "zao",
    "b": "tendo",
    "kind": "rail"
  },
  {
    "a": "sendai",
    "b": "shiogama",
    "kind": "rail"
  },
  {
    "a": "shiogama",
    "b": "sendai_airport",
    "kind": "rail"
  },
  {
    "a": "matsushima",
    "b": "onagawa",
    "kind": "rail"
  },
  {
    "a": "onagawa",
    "b": "ishinomaki",
    "kind": "rail"
  },
  {
    "a": "ichinoseki",
    "b": "hiraizumi",
    "kind": "rail"
  },
  {
    "a": "hiraizumi",
    "b": "rikuzentakata",
    "kind": "rail"
  },
  {
    "a": "morioka",
    "b": "shizukuishi",
    "kind": "rail"
  },
  {
    "a": "shizukuishi",
    "b": "rail_fill_137",
    "kind": "rail"
  },
  {
    "a": "rail_fill_137",
    "b": "takara_tohoku",
    "kind": "rail"
  },
  {
    "a": "takara_tohoku",
    "b": "miyako",
    "kind": "rail"
  },
  {
    "a": "towada",
    "b": "misawa",
    "kind": "rail"
  },
  {
    "a": "misawa",
    "b": "rail_fill_138",
    "kind": "rail"
  },
  {
    "a": "rail_fill_138",
    "b": "noheji",
    "kind": "rail"
  },
  {
    "a": "noheji",
    "b": "hachinohe",
    "kind": "rail"
  },
  {
    "a": "hirosaki",
    "b": "kuroishi",
    "kind": "rail"
  },
  {
    "a": "kuroishi",
    "b": "towada",
    "kind": "rail"
  },
  {
    "a": "goshogawara",
    "b": "tsugaru",
    "kind": "rail"
  },
  {
    "a": "tsugaru",
    "b": "hirosaki",
    "kind": "rail"
  },
  {
    "a": "yokote",
    "b": "omagarib",
    "kind": "rail"
  },
  {
    "a": "omagarib",
    "b": "kakunodate",
    "kind": "rail"
  },
  {
    "a": "kakunodate",
    "b": "tazawako",
    "kind": "rail"
  },
  {
    "a": "tazawako",
    "b": "hanamaki",
    "kind": "rail"
  },
  {
    "a": "kikonai",
    "b": "esashi",
    "kind": "rail"
  },
  {
    "a": "esashi",
    "b": "hakodate",
    "kind": "rail"
  },
  {
    "a": "mori_hokkaido",
    "b": "toyako",
    "kind": "rail"
  },
  {
    "a": "toyako",
    "b": "muroran",
    "kind": "rail"
  },
  {
    "a": "muroran",
    "b": "shiraoi",
    "kind": "rail"
  },
  {
    "a": "shiraoi",
    "b": "noboribetsu",
    "kind": "rail"
  },
  {
    "a": "hidaka",
    "b": "shizunai",
    "kind": "rail"
  },
  {
    "a": "shizunai",
    "b": "erimo",
    "kind": "rail"
  },
  {
    "a": "otaru",
    "b": "teine",
    "kind": "rail"
  },
  {
    "a": "teine",
    "b": "sapporo",
    "kind": "rail"
  },
  {
    "a": "iwamizawa",
    "b": "rail_fill_139",
    "kind": "rail"
  },
  {
    "a": "rail_fill_139",
    "b": "takara_hokkaido",
    "kind": "rail"
  },
  {
    "a": "takara_hokkaido",
    "b": "kuriyama",
    "kind": "rail"
  },
  {
    "a": "kuriyama",
    "b": "yubari",
    "kind": "rail"
  },
  {
    "a": "obihiro",
    "b": "otofuke",
    "kind": "rail"
  },
  {
    "a": "otofuke",
    "b": "ikeda",
    "kind": "rail"
  },
  {
    "a": "takikawa",
    "b": "rail_fill_140",
    "kind": "rail"
  },
  {
    "a": "rail_fill_140",
    "b": "kamui",
    "kind": "rail"
  },
  {
    "a": "kamui",
    "b": "asahikawa_w",
    "kind": "rail"
  },
  {
    "a": "asahikawa_w",
    "b": "asahikawa",
    "kind": "rail"
  },
  {
    "a": "takikawa",
    "b": "otowi",
    "kind": "rail"
  },
  {
    "a": "otowi",
    "b": "rail_fill_141",
    "kind": "rail"
  },
  {
    "a": "rail_fill_141",
    "b": "horonobe",
    "kind": "rail"
  },
  {
    "a": "monbetsu",
    "b": "yubetsu",
    "kind": "rail"
  },
  {
    "a": "yubetsu",
    "b": "rail_fill_142",
    "kind": "rail"
  },
  {
    "a": "rail_fill_142",
    "b": "saroma",
    "kind": "rail"
  },
  {
    "a": "saroma",
    "b": "rubeshibe",
    "kind": "rail"
  },
  {
    "a": "kitami",
    "b": "bihoro",
    "kind": "rail"
  },
  {
    "a": "bihoro",
    "b": "abashiri",
    "kind": "rail"
  },
  {
    "a": "abashiri",
    "b": "kawakami_shari",
    "kind": "rail"
  },
  {
    "a": "kawakami_shari",
    "b": "utoro",
    "kind": "rail"
  },
  {
    "a": "utoro",
    "b": "shiretoko",
    "kind": "rail"
  },
  {
    "a": "murakami",
    "b": "shibata",
    "kind": "rail"
  },
  {
    "a": "shibata",
    "b": "rail_fill_143",
    "kind": "rail"
  },
  {
    "a": "rail_fill_143",
    "b": "niigata",
    "kind": "rail"
  },
  {
    "a": "tsubame",
    "b": "kamo",
    "kind": "rail"
  },
  {
    "a": "kamo",
    "b": "uonuma",
    "kind": "rail"
  },
  {
    "a": "nagaoka",
    "b": "izumozaki",
    "kind": "rail"
  },
  {
    "a": "izumozaki",
    "b": "kashiwazaki",
    "kind": "rail"
  },
  {
    "a": "kashiwazaki",
    "b": "naoetsu",
    "kind": "rail"
  },
  {
    "a": "naoetsu",
    "b": "itoigawa",
    "kind": "rail"
  },
  {
    "a": "yuzawa",
    "b": "tokamachi",
    "kind": "rail"
  },
  {
    "a": "tokamachi",
    "b": "joetsu",
    "kind": "rail"
  },
  {
    "a": "minakami",
    "b": "doai",
    "kind": "rail"
  },
  {
    "a": "doai",
    "b": "yuzawa",
    "kind": "rail"
  },
  {
    "a": "joetsu",
    "b": "myoko",
    "kind": "rail"
  },
  {
    "a": "myoko",
    "b": "iiyama",
    "kind": "rail"
  },
  {
    "a": "iiyama",
    "b": "nakano_nagano",
    "kind": "rail"
  },
  {
    "a": "nakano_nagano",
    "b": "nagano",
    "kind": "rail"
  },
  {
    "a": "tateyama_mt",
    "b": "hakuba",
    "kind": "rail"
  },
  {
    "a": "hakuba",
    "b": "nagano",
    "kind": "rail"
  },
  {
    "a": "nagano",
    "b": "chikuma",
    "kind": "rail"
  },
  {
    "a": "chikuma",
    "b": "rail_fill_144",
    "kind": "rail"
  },
  {
    "a": "rail_fill_144",
    "b": "ueda",
    "kind": "rail"
  },
  {
    "a": "ueda",
    "b": "komoro",
    "kind": "rail"
  },
  {
    "a": "komoro",
    "b": "karuizawa",
    "kind": "rail"
  },
  {
    "a": "ueda",
    "b": "azumino",
    "kind": "rail"
  },
  {
    "a": "azumino",
    "b": "matsumoto",
    "kind": "rail"
  },
  {
    "a": "matsumoto",
    "b": "shiojiri",
    "kind": "rail"
  },
  {
    "a": "shiojiri",
    "b": "suwa",
    "kind": "rail"
  },
  {
    "a": "suwa",
    "b": "chino",
    "kind": "rail"
  },
  {
    "a": "chino",
    "b": "ina",
    "kind": "rail"
  },
  {
    "a": "ina",
    "b": "komagane",
    "kind": "rail"
  },
  {
    "a": "komagane",
    "b": "iida",
    "kind": "rail"
  },
  {
    "a": "iida",
    "b": "tenryu",
    "kind": "rail"
  },
  {
    "a": "tenryu",
    "b": "hamamatsu",
    "kind": "rail"
  },
  {
    "a": "suwa",
    "b": "narai",
    "kind": "rail"
  },
  {
    "a": "narai",
    "b": "kiso",
    "kind": "rail"
  },
  {
    "a": "kiso",
    "b": "nakatsugawa",
    "kind": "rail"
  },
  {
    "a": "nakatsugawa",
    "b": "tajimi",
    "kind": "rail"
  },
  {
    "a": "tajimi",
    "b": "toyota",
    "kind": "rail"
  },
  {
    "a": "toyota",
    "b": "okazaki",
    "kind": "rail"
  },
  {
    "a": "tajimi",
    "b": "inuyama",
    "kind": "rail"
  },
  {
    "a": "gifu",
    "b": "ichinomiya",
    "kind": "rail"
  },
  {
    "a": "ichinomiya",
    "b": "nagoya",
    "kind": "rail"
  },
  {
    "a": "nagoya",
    "b": "tokoname",
    "kind": "rail"
  },
  {
    "a": "tokoname",
    "b": "chubu_airport",
    "kind": "rail"
  },
  {
    "a": "chubu_airport",
    "b": "gamagori",
    "kind": "rail"
  },
  {
    "a": "gamagori",
    "b": "toyohashi",
    "kind": "rail"
  },
  {
    "a": "toyohashi",
    "b": "hamanako",
    "kind": "rail"
  },
  {
    "a": "hamanako",
    "b": "hamamatsu",
    "kind": "rail"
  },
  {
    "a": "hamamatsu",
    "b": "iwata",
    "kind": "rail"
  },
  {
    "a": "iwata",
    "b": "kakegawa",
    "kind": "rail"
  },
  {
    "a": "fujiyoshida",
    "b": "minobu",
    "kind": "rail"
  },
  {
    "a": "minobu",
    "b": "kakegawa",
    "kind": "rail"
  },
  {
    "a": "itoigawa",
    "b": "unazuki",
    "kind": "rail"
  },
  {
    "a": "unazuki",
    "b": "kurobe",
    "kind": "rail"
  },
  {
    "a": "kurobe",
    "b": "uozu",
    "kind": "rail"
  },
  {
    "a": "uozu",
    "b": "toyama",
    "kind": "rail"
  },
  {
    "a": "toyama",
    "b": "himi",
    "kind": "rail"
  },
  {
    "a": "himi",
    "b": "nanao",
    "kind": "rail"
  },
  {
    "a": "nanao",
    "b": "noto_ana",
    "kind": "rail"
  },
  {
    "a": "noto_ana",
    "b": "wajima",
    "kind": "rail"
  },
  {
    "a": "nanao",
    "b": "hakui",
    "kind": "rail"
  },
  {
    "a": "hakui",
    "b": "rail_fill_145",
    "kind": "rail"
  },
  {
    "a": "rail_fill_145",
    "b": "chayagai",
    "kind": "rail"
  },
  {
    "a": "chayagai",
    "b": "kanazawa",
    "kind": "rail"
  },
  {
    "a": "kanazawa",
    "b": "kaga_onsen",
    "kind": "rail"
  },
  {
    "a": "kaga_onsen",
    "b": "komatsu",
    "kind": "rail"
  },
  {
    "a": "tateyama_mt",
    "b": "gokayama",
    "kind": "rail"
  },
  {
    "a": "gokayama",
    "b": "shirakawa_go",
    "kind": "rail"
  },
  {
    "a": "shirakawa_go",
    "b": "takara_chubu",
    "kind": "rail"
  },
  {
    "a": "takara_chubu",
    "b": "takayama",
    "kind": "rail"
  },
  {
    "a": "gujo",
    "b": "seki",
    "kind": "rail"
  },
  {
    "a": "seki",
    "b": "rail_fill_146",
    "kind": "rail"
  },
  {
    "a": "rail_fill_146",
    "b": "mino",
    "kind": "rail"
  },
  {
    "a": "mino",
    "b": "gifu",
    "kind": "rail"
  },
  {
    "a": "tsuruga",
    "b": "obama",
    "kind": "rail"
  },
  {
    "a": "obama",
    "b": "maizuru",
    "kind": "rail"
  },
  {
    "a": "tsuruga",
    "b": "nagahama",
    "kind": "rail"
  },
  {
    "a": "maibara",
    "b": "azuchi",
    "kind": "rail"
  },
  {
    "a": "azuchi",
    "b": "hikone",
    "kind": "rail"
  },
  {
    "a": "gifu",
    "b": "ogaki",
    "kind": "rail"
  },
  {
    "a": "ogaki",
    "b": "maibara",
    "kind": "rail"
  },
  {
    "a": "maibara",
    "b": "kusatsu_shiga",
    "kind": "rail"
  },
  {
    "a": "kusatsu_shiga",
    "b": "otsu",
    "kind": "rail"
  },
  {
    "a": "kyoto",
    "b": "suita",
    "kind": "rail"
  },
  {
    "a": "suita",
    "b": "osaka",
    "kind": "rail"
  },
  {
    "a": "uji",
    "b": "kadoma",
    "kind": "rail"
  },
  {
    "a": "kadoma",
    "b": "osaka",
    "kind": "rail"
  },
  {
    "a": "nara",
    "b": "sakai",
    "kind": "rail"
  },
  {
    "a": "sakai",
    "b": "kix_airport",
    "kind": "rail"
  },
  {
    "a": "iga",
    "b": "takara_kansai",
    "kind": "rail"
  },
  {
    "a": "takara_kansai",
    "b": "nara",
    "kind": "rail"
  },
  {
    "a": "hikone",
    "b": "koka",
    "kind": "rail"
  },
  {
    "a": "koka",
    "b": "uji",
    "kind": "rail"
  },
  {
    "a": "kyoto",
    "b": "arashiyama",
    "kind": "rail"
  },
  {
    "a": "arashiyama",
    "b": "takarazuka",
    "kind": "rail"
  },
  {
    "a": "takarazuka",
    "b": "arima",
    "kind": "rail"
  },
  {
    "a": "arima",
    "b": "kobe",
    "kind": "rail"
  },
  {
    "a": "toyooka",
    "b": "sasayama",
    "kind": "rail"
  },
  {
    "a": "sasayama",
    "b": "rail_fill_147",
    "kind": "rail"
  },
  {
    "a": "rail_fill_147",
    "b": "sandacity",
    "kind": "rail"
  },
  {
    "a": "sandacity",
    "b": "takarazuka",
    "kind": "rail"
  },
  {
    "a": "shingu",
    "b": "kumano",
    "kind": "rail"
  },
  {
    "a": "kumano",
    "b": "kushimoto",
    "kind": "rail"
  },
  {
    "a": "kurayoshi",
    "b": "daisen",
    "kind": "rail"
  },
  {
    "a": "daisen",
    "b": "yonago",
    "kind": "rail"
  },
  {
    "a": "izumo",
    "b": "iwami_ginzan",
    "kind": "rail"
  },
  {
    "a": "iwami_ginzan",
    "b": "oda_iwami",
    "kind": "rail"
  },
  {
    "a": "okayama",
    "b": "uno",
    "kind": "rail"
  },
  {
    "a": "uno",
    "b": "kojima",
    "kind": "rail"
  },
  {
    "a": "fukuyama",
    "b": "mihara",
    "kind": "rail"
  },
  {
    "a": "mihara",
    "b": "onomichi",
    "kind": "rail"
  },
  {
    "a": "saijo",
    "b": "takara_chugoku",
    "kind": "rail"
  },
  {
    "a": "takara_chugoku",
    "b": "hiroshima",
    "kind": "rail"
  },
  {
    "a": "kure",
    "b": "miyajima",
    "kind": "rail"
  },
  {
    "a": "miyajima",
    "b": "iwakuni",
    "kind": "rail"
  },
  {
    "a": "iwakuni",
    "b": "shunan",
    "kind": "rail"
  },
  {
    "a": "shunan",
    "b": "ube",
    "kind": "rail"
  },
  {
    "a": "kojima",
    "b": "seto_ohashi",
    "kind": "rail"
  },
  {
    "a": "seto_ohashi",
    "b": "rail_fill_148",
    "kind": "rail"
  },
  {
    "a": "rail_fill_148",
    "b": "takamatsu",
    "kind": "rail"
  },
  {
    "a": "takamatsu",
    "b": "marugame",
    "kind": "rail"
  },
  {
    "a": "marugame",
    "b": "kotohira",
    "kind": "rail"
  },
  {
    "a": "kotohira",
    "b": "oboke",
    "kind": "rail"
  },
  {
    "a": "oboke",
    "b": "takara_shikoku",
    "kind": "rail"
  },
  {
    "a": "takara_shikoku",
    "b": "shimanto",
    "kind": "rail"
  },
  {
    "a": "matsuyama",
    "b": "iyo_ozu",
    "kind": "rail"
  },
  {
    "a": "iyo_ozu",
    "b": "uwajima",
    "kind": "rail"
  },
  {
    "a": "uwajima",
    "b": "rail_fill_149",
    "kind": "rail"
  },
  {
    "a": "rail_fill_149",
    "b": "sukumo",
    "kind": "rail"
  },
  {
    "a": "sukumo",
    "b": "ashizuri",
    "kind": "rail"
  },
  {
    "a": "ashizuri",
    "b": "shimanto",
    "kind": "rail"
  },
  {
    "a": "kitakyushu",
    "b": "munakata",
    "kind": "rail"
  },
  {
    "a": "munakata",
    "b": "fukuoka",
    "kind": "rail"
  },
  {
    "a": "fukuoka",
    "b": "rail_fill_150",
    "kind": "rail"
  },
  {
    "a": "rail_fill_150",
    "b": "dazaifu",
    "kind": "rail"
  },
  {
    "a": "dazaifu",
    "b": "kurume",
    "kind": "rail"
  },
  {
    "a": "aso",
    "b": "minami_aso",
    "kind": "rail"
  },
  {
    "a": "minami_aso",
    "b": "kumamoto",
    "kind": "rail"
  },
  {
    "a": "kumamoto",
    "b": "misumi",
    "kind": "rail"
  },
  {
    "a": "misumi",
    "b": "amakusa",
    "kind": "rail"
  },
  {
    "a": "hitoyoshi",
    "b": "takara_kyushu",
    "kind": "rail"
  },
  {
    "a": "takara_kyushu",
    "b": "yatsushiro",
    "kind": "rail"
  },
  {
    "a": "kagoshima",
    "b": "chiran",
    "kind": "rail"
  },
  {
    "a": "chiran",
    "b": "makurazaki",
    "kind": "rail"
  },
  {
    "a": "fukui",
    "b": "tojinbo",
    "kind": "rail"
  },
  {
    "a": "tojinbo",
    "b": "rail_fill_151",
    "kind": "rail"
  },
  {
    "a": "rail_fill_151",
    "b": "sabae",
    "kind": "rail"
  },
  {
    "a": "sabae",
    "b": "echizen",
    "kind": "rail"
  },
  {
    "a": "sabae",
    "b": "rail_fill_152",
    "kind": "rail"
  },
  {
    "a": "rail_fill_152",
    "b": "obama",
    "kind": "rail"
  },
  {
    "a": "ginza",
    "b": "daiba",
    "kind": "rail"
  },
  {
    "a": "akita",
    "b": "oga",
    "kind": "rail"
  },
  {
    "a": "inawashiro",
    "b": "rail_fill_153",
    "kind": "rail"
  },
  {
    "a": "rail_fill_153",
    "b": "kitakata",
    "kind": "rail"
  },
  {
    "a": "morioka",
    "b": "towadako",
    "kind": "rail"
  },
  {
    "a": "niseko",
    "b": "shakotan",
    "kind": "rail"
  },
  {
    "a": "kushiro",
    "b": "mashu",
    "kind": "rail"
  },
  {
    "a": "akanko",
    "b": "rail_fill_154",
    "kind": "rail"
  },
  {
    "a": "rail_fill_154",
    "b": "mashu",
    "kind": "rail"
  },
  {
    "a": "horonobe",
    "b": "rail_fill_155",
    "kind": "rail"
  },
  {
    "a": "rail_fill_155",
    "b": "takara_hokkaido_n",
    "kind": "rail"
  },
  {
    "a": "shizuoka",
    "b": "numazu",
    "kind": "rail"
  },
  {
    "a": "numazu",
    "b": "shuzenji",
    "kind": "rail"
  },
  {
    "a": "shimoda",
    "b": "rail_fill_156",
    "kind": "rail"
  },
  {
    "a": "rail_fill_156",
    "b": "shuzenji",
    "kind": "rail"
  },
  {
    "a": "kakegawa",
    "b": "yaizu",
    "kind": "rail"
  },
  {
    "a": "tateyama_mt",
    "b": "hida_furukawa",
    "kind": "rail"
  },
  {
    "a": "iga",
    "b": "koka_shop",
    "kind": "rail"
  },
  {
    "a": "fukui",
    "b": "fukui_shop",
    "kind": "rail"
  },
  {
    "a": "niimi",
    "b": "rail_fill_157",
    "kind": "rail"
  },
  {
    "a": "rail_fill_157",
    "b": "tsuyama",
    "kind": "rail"
  },
  {
    "a": "okayama",
    "b": "rail_fill_158",
    "kind": "rail"
  },
  {
    "a": "rail_fill_158",
    "b": "tsuyama",
    "kind": "rail"
  },
  {
    "a": "tottori",
    "b": "rail_fill_159",
    "kind": "rail"
  },
  {
    "a": "rail_fill_159",
    "b": "tsuyama",
    "kind": "rail"
  },
  {
    "a": "niimi",
    "b": "takahashi_ch",
    "kind": "rail"
  },
  {
    "a": "takahashi_ch",
    "b": "miyoshi",
    "kind": "rail"
  },
  {
    "a": "kitakyushu",
    "b": "moji",
    "kind": "rail"
  },
  {
    "a": "kurume",
    "b": "yanagawa",
    "kind": "rail"
  },
  {
    "a": "karatsu",
    "b": "rail_fill_160",
    "kind": "rail"
  },
  {
    "a": "rail_fill_160",
    "b": "imari",
    "kind": "rail"
  },
  {
    "a": "imari",
    "b": "rail_fill_161",
    "kind": "rail"
  },
  {
    "a": "rail_fill_161",
    "b": "arita",
    "kind": "rail"
  },
  {
    "a": "oita",
    "b": "usuki",
    "kind": "rail"
  },
  {
    "a": "miyazaki",
    "b": "nichinan",
    "kind": "rail"
  },
  {
    "a": "nago",
    "b": "takara_okinawa",
    "kind": "rail"
  },
  {
    "a": "otsu",
    "b": "extra_otsu_uji",
    "kind": "rail"
  },
  {
    "a": "extra_otsu_uji",
    "b": "uji",
    "kind": "rail"
  },
  {
    "a": "okayama",
    "b": "bizen",
    "kind": "rail"
  },
  {
    "a": "bizen",
    "b": "himeji",
    "kind": "rail"
  },
  {
    "a": "takamatsu",
    "b": "sanuki",
    "kind": "rail"
  },
  {
    "a": "sanuki",
    "b": "naruto",
    "kind": "rail"
  },
  {
    "a": "yaizu",
    "b": "numazu",
    "kind": "sea"
  },
  {
    "a": "oma",
    "b": "hakodate",
    "kind": "sea"
  },
  {
    "a": "sado",
    "b": "itoigawa",
    "kind": "sea"
  },
  {
    "a": "bizen",
    "b": "shodoshima",
    "kind": "sea"
  },
  {
    "a": "shodoshima",
    "b": "sanuki",
    "kind": "sea"
  },
  {
    "a": "kure",
    "b": "matsuyama",
    "kind": "sea"
  },
  {
    "a": "nagasaki",
    "b": "amakusa",
    "kind": "sea"
  },
  {
    "a": "koshiki",
    "b": "sendai_kago",
    "kind": "sea"
  },
  {
    "a": "ibusuki",
    "b": "amami",
    "kind": "sea"
  },
  {
    "a": "yoron",
    "b": "nago",
    "kind": "sea"
  },
  {
    "a": "naha_airport",
    "b": "kumejima",
    "kind": "sea"
  },
  {
    "a": "miyako_okinawa",
    "b": "ishigaki",
    "kind": "sea"
  },
  {
    "a": "chitose_airport",
    "b": "air_chitose_sendai_1",
    "kind": "air"
  },
  {
    "a": "air_chitose_sendai_1",
    "b": "air_chitose_sendai_2",
    "kind": "air"
  },
  {
    "a": "air_chitose_sendai_2",
    "b": "air_chitose_cruise",
    "kind": "air"
  },
  {
    "a": "air_chitose_cruise",
    "b": "air_chitose_sendai_3",
    "kind": "air"
  },
  {
    "a": "air_chitose_sendai_3",
    "b": "air_sendai_gate",
    "kind": "air"
  },
  {
    "a": "air_sendai_gate",
    "b": "sendai_airport",
    "kind": "air"
  },
  {
    "a": "air_chitose_sendai_3",
    "b": "air_sendai_haneda_1",
    "kind": "air"
  },
  {
    "a": "air_sendai_haneda_1",
    "b": "air_fill_1",
    "kind": "air"
  },
  {
    "a": "air_fill_1",
    "b": "air_fill_2",
    "kind": "air"
  },
  {
    "a": "air_fill_2",
    "b": "air_fill_3",
    "kind": "air"
  },
  {
    "a": "air_fill_3",
    "b": "air_sendai_haneda_2",
    "kind": "air"
  },
  {
    "a": "air_sendai_haneda_2",
    "b": "air_fill_4",
    "kind": "air"
  },
  {
    "a": "air_fill_4",
    "b": "air_fill_5",
    "kind": "air"
  },
  {
    "a": "air_fill_5",
    "b": "air_fill_6",
    "kind": "air"
  },
  {
    "a": "air_fill_6",
    "b": "air_sendai_haneda_3",
    "kind": "air"
  },
  {
    "a": "air_sendai_haneda_3",
    "b": "air_fill_7",
    "kind": "air"
  },
  {
    "a": "air_fill_7",
    "b": "air_sendai_haneda_4",
    "kind": "air"
  },
  {
    "a": "air_sendai_haneda_4",
    "b": "air_fill_8",
    "kind": "air"
  },
  {
    "a": "air_fill_8",
    "b": "air_haneda_south",
    "kind": "air"
  },
  {
    "a": "haneda_airport",
    "b": "air_haneda_exit",
    "kind": "air"
  },
  {
    "a": "air_haneda_exit",
    "b": "air_haneda_south",
    "kind": "air"
  },
  {
    "a": "air_haneda_south",
    "b": "air_fill_9",
    "kind": "air"
  },
  {
    "a": "air_fill_9",
    "b": "air_haneda_chubu_1",
    "kind": "air"
  },
  {
    "a": "air_haneda_chubu_1",
    "b": "air_fill_10",
    "kind": "air"
  },
  {
    "a": "air_fill_10",
    "b": "air_fill_11",
    "kind": "air"
  },
  {
    "a": "air_fill_11",
    "b": "air_haneda_chubu_2",
    "kind": "air"
  },
  {
    "a": "air_haneda_chubu_2",
    "b": "air_fill_12",
    "kind": "air"
  },
  {
    "a": "air_fill_12",
    "b": "air_haneda_chubu_3",
    "kind": "air"
  },
  {
    "a": "air_haneda_chubu_3",
    "b": "air_chubu_gate",
    "kind": "air"
  },
  {
    "a": "air_chubu_gate",
    "b": "chubu_airport",
    "kind": "air"
  },
  {
    "a": "air_haneda_south",
    "b": "air_haneda_kansai_1",
    "kind": "air"
  },
  {
    "a": "air_haneda_kansai_1",
    "b": "air_fill_13",
    "kind": "air"
  },
  {
    "a": "air_fill_13",
    "b": "air_fill_14",
    "kind": "air"
  },
  {
    "a": "air_fill_14",
    "b": "air_haneda_kansai_2",
    "kind": "air"
  },
  {
    "a": "air_haneda_kansai_2",
    "b": "air_fill_15",
    "kind": "air"
  },
  {
    "a": "air_fill_15",
    "b": "air_fill_16",
    "kind": "air"
  },
  {
    "a": "air_fill_16",
    "b": "air_fill_17",
    "kind": "air"
  },
  {
    "a": "air_fill_17",
    "b": "air_haneda_kansai_3",
    "kind": "air"
  },
  {
    "a": "air_haneda_kansai_3",
    "b": "air_fill_18",
    "kind": "air"
  },
  {
    "a": "air_fill_18",
    "b": "air_fill_19",
    "kind": "air"
  },
  {
    "a": "air_fill_19",
    "b": "air_haneda_kansai_4",
    "kind": "air"
  },
  {
    "a": "air_haneda_kansai_4",
    "b": "air_fill_20",
    "kind": "air"
  },
  {
    "a": "air_fill_20",
    "b": "air_kix_channel",
    "kind": "air"
  },
  {
    "a": "air_kix_channel",
    "b": "air_fill_21",
    "kind": "air"
  },
  {
    "a": "air_fill_21",
    "b": "air_kix_gate",
    "kind": "air"
  },
  {
    "a": "air_kix_gate",
    "b": "kix_airport",
    "kind": "air"
  },
  {
    "a": "air_haneda_kansai_4",
    "b": "air_fill_22",
    "kind": "air"
  },
  {
    "a": "air_fill_22",
    "b": "air_kansai_naha_1",
    "kind": "air"
  },
  {
    "a": "air_kansai_naha_1",
    "b": "air_fill_23",
    "kind": "air"
  },
  {
    "a": "air_fill_23",
    "b": "air_fill_24",
    "kind": "air"
  },
  {
    "a": "air_fill_24",
    "b": "air_fill_25",
    "kind": "air"
  },
  {
    "a": "air_fill_25",
    "b": "air_kansai_naha_2",
    "kind": "air"
  },
  {
    "a": "air_kansai_naha_2",
    "b": "air_fill_26",
    "kind": "air"
  },
  {
    "a": "air_fill_26",
    "b": "air_fill_27",
    "kind": "air"
  },
  {
    "a": "air_fill_27",
    "b": "air_kansai_naha_3",
    "kind": "air"
  },
  {
    "a": "air_kansai_naha_3",
    "b": "air_fill_28",
    "kind": "air"
  },
  {
    "a": "air_fill_28",
    "b": "air_fill_29",
    "kind": "air"
  },
  {
    "a": "air_fill_29",
    "b": "air_kansai_naha_4",
    "kind": "air"
  },
  {
    "a": "air_kansai_naha_4",
    "b": "air_fill_30",
    "kind": "air"
  },
  {
    "a": "air_fill_30",
    "b": "naha_airport",
    "kind": "air"
  },
  {
    "a": "fukuoka_airport",
    "b": "air_fukuoka_naha_1",
    "kind": "air"
  },
  {
    "a": "air_fukuoka_naha_1",
    "b": "air_fukuoka_naha_2",
    "kind": "air"
  },
  {
    "a": "air_fukuoka_naha_2",
    "b": "air_fill_31",
    "kind": "air"
  },
  {
    "a": "air_fill_31",
    "b": "air_fill_32",
    "kind": "air"
  },
  {
    "a": "air_fill_32",
    "b": "air_fukuoka_naha_3",
    "kind": "air"
  },
  {
    "a": "air_fukuoka_naha_3",
    "b": "air_fill_33",
    "kind": "air"
  },
  {
    "a": "air_fill_33",
    "b": "air_fill_34",
    "kind": "air"
  },
  {
    "a": "air_fill_34",
    "b": "air_fukuoka_naha_4",
    "kind": "air"
  },
  {
    "a": "air_fukuoka_naha_4",
    "b": "air_fill_35",
    "kind": "air"
  },
  {
    "a": "air_fill_35",
    "b": "air_naha_north",
    "kind": "air"
  },
  {
    "a": "air_naha_north",
    "b": "naha_airport",
    "kind": "air"
  },
  {
    "a": "air_sendai_haneda_3",
    "b": "air_fill_36",
    "kind": "air"
  },
  {
    "a": "air_fill_36",
    "b": "air_fill_37",
    "kind": "air"
  },
  {
    "a": "air_fill_37",
    "b": "pacific_air_1",
    "kind": "air"
  },
  {
    "a": "pacific_air_1",
    "b": "pacific_air_2",
    "kind": "air"
  },
  {
    "a": "pacific_air_2",
    "b": "air_fill_38",
    "kind": "air"
  },
  {
    "a": "air_fill_38",
    "b": "honolulu",
    "kind": "air"
  },
  {
    "a": "air_haneda_chubu_3",
    "b": "air_haneda_kansai_3",
    "kind": "air"
  },
  {
    "a": "air_haneda_kansai_1",
    "b": "air_fill_39",
    "kind": "air"
  },
  {
    "a": "air_fill_39",
    "b": "air_fill_40",
    "kind": "air"
  },
  {
    "a": "air_fill_40",
    "b": "pacific_air_south",
    "kind": "air"
  },
  {
    "a": "pacific_air_south",
    "b": "air_fill_41",
    "kind": "air"
  },
  {
    "a": "air_fill_41",
    "b": "air_fill_42",
    "kind": "air"
  },
  {
    "a": "air_fill_42",
    "b": "pacific_air_2",
    "kind": "air"
  },
  {
    "a": "funabashi",
    "b": "daiba",
    "kind": "rail"
  },
  {
    "a": "railway_ministry",
    "b": "marunouchi",
    "kind": "rail"
  },
  {
    "a": "marunouchi",
    "b": "ginza",
    "kind": "rail"
  },
  {
    "a": "rail_fill_1",
    "b": "omotesando",
    "kind": "rail"
  },
  {
    "a": "omotesando",
    "b": "yoyogi",
    "kind": "rail"
  },
  {
    "a": "akihabara",
    "b": "asakusabashi",
    "kind": "rail"
  },
  {
    "a": "asakusabashi",
    "b": "ryogoku",
    "kind": "rail"
  },
  {
    "a": "ryogoku",
    "b": "nihonbashi",
    "kind": "rail"
  },
  {
    "a": "rail_fill_27",
    "b": "minatomirai",
    "kind": "rail"
  },
  {
    "a": "minatomirai",
    "b": "rail_fill_32",
    "kind": "rail"
  },
  {
    "a": "suita",
    "b": "takatsuki",
    "kind": "rail"
  },
  {
    "a": "takatsuki",
    "b": "kadoma",
    "kind": "rail"
  },
  {
    "a": "takatsuki",
    "b": "rail_fill_73",
    "kind": "rail"
  },
  {
    "a": "kadoma",
    "b": "sakai",
    "kind": "rail"
  },
  {
    "a": "kusatsu_shiga",
    "b": "seta",
    "kind": "rail"
  },
  {
    "a": "seta",
    "b": "extra_otsu_uji",
    "kind": "rail"
  },
  {
    "a": "seta",
    "b": "koka",
    "kind": "rail"
  },
  {
    "a": "ichinomiya",
    "b": "sakae_ng",
    "kind": "rail"
  },
  {
    "a": "sakae_ng",
    "b": "rail_fill_66",
    "kind": "rail"
  },
  {
    "a": "rail_fill_66",
    "b": "kanayama",
    "kind": "rail"
  },
  {
    "a": "kanayama",
    "b": "tokoname",
    "kind": "rail"
  },
  {
    "a": "munakata",
    "b": "hakata_nakasu",
    "kind": "rail"
  },
  {
    "a": "hakata_nakasu",
    "b": "rail_fill_150",
    "kind": "rail"
  },
  {
    "a": "teine",
    "b": "susukino",
    "kind": "rail"
  },
  {
    "a": "susukino",
    "b": "iwamizawa",
    "kind": "rail"
  },
  {
    "a": "furukawa",
    "b": "rifu_sendai",
    "kind": "rail"
  },
  {
    "a": "rifu_sendai",
    "b": "shiogama",
    "kind": "rail"
  },
  {
    "a": "rifu_sendai",
    "b": "matsushima",
    "kind": "rail"
  },
  {
    "a": "takara_chugoku",
    "b": "hondori",
    "kind": "rail"
  },
  {
    "a": "hondori",
    "b": "rail_fill_99",
    "kind": "rail"
  },
  {
    "a": "arima",
    "b": "sannomiya",
    "kind": "rail"
  },
  {
    "a": "sannomiya",
    "b": "rail_fill_81",
    "kind": "rail"
  },
  {
    "a": "sannomiya",
    "b": "arashiyama",
    "kind": "rail"
  },
  {
    "a": "uwajima",
    "b": "sea_bungo",
    "kind": "sea"
  },
  {
    "a": "sea_bungo",
    "b": "beppu",
    "kind": "sea"
  },
  {
    "a": "amakusa",
    "b": "sea_amakusa_s",
    "kind": "sea"
  },
  {
    "a": "sea_amakusa_s",
    "b": "koshiki",
    "kind": "sea"
  },
  {
    "a": "amami",
    "b": "sea_amami_s",
    "kind": "sea"
  },
  {
    "a": "sea_amami_s",
    "b": "yoron",
    "kind": "sea"
  },
  {
    "a": "kumejima",
    "b": "sea_kume_s",
    "kind": "sea"
  },
  {
    "a": "sea_kume_s",
    "b": "miyako_okinawa",
    "kind": "sea"
  },
  {
    "a": "niigata",
    "b": "sea_niigata_e",
    "kind": "sea"
  },
  {
    "a": "sea_niigata_e",
    "b": "sea_sado_e",
    "kind": "sea"
  },
  {
    "a": "sea_sado_e",
    "b": "sado",
    "kind": "sea"
  },
  {
    "a": "sado",
    "b": "sea_sado_n",
    "kind": "sea"
  },
  {
    "a": "sea_sado_n",
    "b": "sea_japan_mid",
    "kind": "sea"
  },
  {
    "a": "sea_japan_mid",
    "b": "sea_akita_w",
    "kind": "sea"
  },
  {
    "a": "sea_akita_w",
    "b": "sea_akita_c",
    "kind": "sea"
  },
  {
    "a": "sea_akita_c",
    "b": "sea_akita_bay",
    "kind": "sea"
  },
  {
    "a": "sea_akita_bay",
    "b": "oga",
    "kind": "sea"
  },
  {
    "a": "okushiri_port",
    "b": "shakotan",
    "kind": "sea"
  },
  {
    "a": "okushiri_port",
    "b": "sea_rumoi_w",
    "kind": "sea"
  },
  {
    "a": "sea_rumoi_w",
    "b": "sea_soya_w",
    "kind": "sea"
  },
  {
    "a": "rishiri_port",
    "b": "wakkanai",
    "kind": "sea"
  },
  {
    "a": "wajima",
    "b": "sea_noto_n",
    "kind": "sea"
  },
  {
    "a": "oki_port",
    "b": "sea_izumo_n",
    "kind": "sea"
  },
  {
    "a": "sea_izumo_n",
    "b": "izumo",
    "kind": "sea"
  },
  {
    "a": "tsushima_port",
    "b": "sea_karatsu_n",
    "kind": "sea"
  },
  {
    "a": "sea_karatsu_n",
    "b": "karatsu",
    "kind": "sea"
  },
  {
    "a": "choshi",
    "b": "sea_kujukuri",
    "kind": "sea"
  },
  {
    "a": "sea_kujukuri",
    "b": "sea_boso_se",
    "kind": "sea"
  },
  {
    "a": "sea_boso_se",
    "b": "sea_sotobo",
    "kind": "sea"
  },
  {
    "a": "sea_sotobo",
    "b": "tateyama",
    "kind": "sea"
  },
  {
    "a": "kochi",
    "b": "sea_tosa_n",
    "kind": "sea"
  },
  {
    "a": "sea_tosa_n",
    "b": "sea_tosa_s",
    "kind": "sea"
  },
  {
    "a": "sea_tosa_s",
    "b": "sea_hyuga_e",
    "kind": "sea"
  },
  {
    "a": "sea_hyuga_e",
    "b": "sea_hyuga_w",
    "kind": "sea"
  },
  {
    "a": "sea_hyuga_w",
    "b": "sea_nichinan_port",
    "kind": "sea"
  },
  {
    "a": "sea_nichinan_port",
    "b": "nichinan",
    "kind": "sea"
  },
  {
    "a": "galaxy_1",
    "b": "galaxy_2",
    "kind": "rail"
  },
  {
    "a": "galaxy_2",
    "b": "galaxy_3",
    "kind": "rail"
  },
  {
    "a": "galaxy_3",
    "b": "galaxy_4",
    "kind": "rail"
  },
  {
    "a": "galaxy_4",
    "b": "galaxy_5",
    "kind": "rail"
  },
  {
    "a": "galaxy_5",
    "b": "galaxy_6",
    "kind": "rail"
  },
  {
    "a": "galaxy_6",
    "b": "galaxy_7",
    "kind": "rail"
  },
  {
    "a": "galaxy_7",
    "b": "galaxy_8",
    "kind": "rail"
  },
  {
    "a": "galaxy_8",
    "b": "galaxy_9",
    "kind": "rail"
  },
  {
    "a": "galaxy_9",
    "b": "galaxy_10",
    "kind": "rail"
  },
  {
    "a": "galaxy_10",
    "b": "galaxy_11",
    "kind": "rail"
  },
  {
    "a": "galaxy_11",
    "b": "galaxy_12",
    "kind": "rail"
  },
  {
    "a": "galaxy_12",
    "b": "galaxy_13",
    "kind": "rail"
  },
  {
    "a": "galaxy_13",
    "b": "galaxy_14",
    "kind": "rail"
  },
  {
    "a": "galaxy_14",
    "b": "galaxy_15",
    "kind": "rail"
  },
  {
    "a": "galaxy_15",
    "b": "galaxy_16",
    "kind": "rail"
  },
  {
    "a": "galaxy_16",
    "b": "galaxy_17",
    "kind": "rail"
  },
  {
    "a": "galaxy_17",
    "b": "galaxy_18",
    "kind": "rail"
  },
  {
    "a": "galaxy_18",
    "b": "galaxy_19",
    "kind": "rail"
  },
  {
    "a": "galaxy_19",
    "b": "galaxy_20",
    "kind": "rail"
  },
  {
    "a": "galaxy_20",
    "b": "galaxy_21",
    "kind": "rail"
  },
  {
    "a": "bombiras_1",
    "b": "bombiras_2",
    "kind": "rail"
  },
  {
    "a": "bombiras_2",
    "b": "bombiras_3",
    "kind": "rail"
  },
  {
    "a": "bombiras_3",
    "b": "bombiras_4",
    "kind": "rail"
  },
  {
    "a": "bombiras_4",
    "b": "bombiras_a1",
    "kind": "rail"
  },
  {
    "a": "bombiras_a1",
    "b": "bombiras_a2",
    "kind": "rail"
  },
  {
    "a": "bombiras_a2",
    "b": "bombiras_a3",
    "kind": "rail"
  },
  {
    "a": "bombiras_a3",
    "b": "bombiras_a4",
    "kind": "rail"
  },
  {
    "a": "bombiras_a4",
    "b": "bombiras_door_0",
    "kind": "rail"
  },
  {
    "a": "bombiras_4",
    "b": "bombiras_b1",
    "kind": "rail"
  },
  {
    "a": "bombiras_b1",
    "b": "bombiras_b2",
    "kind": "rail"
  },
  {
    "a": "bombiras_b2",
    "b": "bombiras_b3",
    "kind": "rail"
  },
  {
    "a": "bombiras_b3",
    "b": "bombiras_b4",
    "kind": "rail"
  },
  {
    "a": "bombiras_b4",
    "b": "bombiras_door_1",
    "kind": "rail"
  },
  {
    "a": "bombiras_4",
    "b": "bombiras_c1",
    "kind": "rail"
  },
  {
    "a": "bombiras_c1",
    "b": "bombiras_c2",
    "kind": "rail"
  },
  {
    "a": "bombiras_c2",
    "b": "bombiras_c3",
    "kind": "rail"
  },
  {
    "a": "bombiras_c3",
    "b": "bombiras_c4",
    "kind": "rail"
  },
  {
    "a": "bombiras_c4",
    "b": "bombiras_door_2",
    "kind": "rail"
  },
  {
    "a": "sea_akita_w",
    "b": "sea_aomori_w",
    "kind": "sea"
  },
  {
    "a": "sea_aomori_w",
    "b": "sea_tsugaru_w",
    "kind": "sea"
  },
  {
    "a": "sea_tsugaru_w",
    "b": "sea_matsumae_w",
    "kind": "sea"
  },
  {
    "a": "sea_matsumae_w",
    "b": "sea_esashi_w",
    "kind": "sea"
  },
  {
    "a": "sea_esashi_w",
    "b": "sea_okushiri_w",
    "kind": "sea"
  },
  {
    "a": "sea_okushiri_w",
    "b": "sea_hokkaido_sw1",
    "kind": "sea"
  },
  {
    "a": "sea_hokkaido_sw1",
    "b": "sea_hokkaido_sw2",
    "kind": "sea"
  },
  {
    "a": "sea_hokkaido_sw2",
    "b": "sea_hokkaido_sw3",
    "kind": "sea"
  },
  {
    "a": "sea_hokkaido_sw3",
    "b": "okushiri_port",
    "kind": "sea"
  },
  {
    "a": "sea_soya_w",
    "b": "sea_rebun_w",
    "kind": "sea"
  },
  {
    "a": "sea_rebun_w",
    "b": "rishiri_port",
    "kind": "sea"
  },
  {
    "a": "sea_noto_n",
    "b": "sea_echizen_n",
    "kind": "sea"
  },
  {
    "a": "sea_echizen_n",
    "b": "sea_tsuruga_n",
    "kind": "sea"
  },
  {
    "a": "sea_tsuruga_n",
    "b": "sea_maizuru_n",
    "kind": "sea"
  },
  {
    "a": "sea_maizuru_n",
    "b": "sea_wakasa_n",
    "kind": "sea"
  },
  {
    "a": "sea_wakasa_n",
    "b": "sea_tango_n",
    "kind": "sea"
  },
  {
    "a": "sea_tango_n",
    "b": "sea_inaba_n",
    "kind": "sea"
  },
  {
    "a": "sea_inaba_n",
    "b": "sea_oki_nw",
    "kind": "sea"
  },
  {
    "a": "sea_oki_nw",
    "b": "sea_sanin_w",
    "kind": "sea"
  },
  {
    "a": "sea_sanin_w",
    "b": "sea_oki_n",
    "kind": "sea"
  },
  {
    "a": "sea_oki_n",
    "b": "sea_oki_mid",
    "kind": "sea"
  },
  {
    "a": "sea_oki_mid",
    "b": "oki_port",
    "kind": "sea"
  },
  {
    "a": "oki_port",
    "b": "sea_shimane_n",
    "kind": "sea"
  },
  {
    "a": "sea_shimane_n",
    "b": "sea_yonago_n",
    "kind": "sea"
  },
  {
    "a": "sea_yonago_n",
    "b": "sea_tottori_n",
    "kind": "sea"
  },
  {
    "a": "sea_tottori_n",
    "b": "sea_tajima_n",
    "kind": "sea"
  },
  {
    "a": "sea_tajima_n",
    "b": "sea_toyooka_n",
    "kind": "sea"
  },
  {
    "a": "sea_toyooka_n",
    "b": "sea_kasumi_n",
    "kind": "sea"
  },
  {
    "a": "sea_kasumi_n",
    "b": "toyooka",
    "kind": "sea"
  },
  {
    "a": "oki_port",
    "b": "sea_hagi_n",
    "kind": "sea"
  },
  {
    "a": "sea_hagi_n",
    "b": "sea_shimonoseki_n",
    "kind": "sea"
  },
  {
    "a": "sea_shimonoseki_n",
    "b": "sea_genkai_n",
    "kind": "sea"
  },
  {
    "a": "sea_genkai_n",
    "b": "sea_tsushima_nw",
    "kind": "sea"
  },
  {
    "a": "sea_tsushima_nw",
    "b": "sea_tsushima_n",
    "kind": "sea"
  },
  {
    "a": "sea_tsushima_n",
    "b": "sea_tsushima_c",
    "kind": "sea"
  },
  {
    "a": "sea_tsushima_c",
    "b": "tsushima_port",
    "kind": "sea"
  },
  {
    "a": "numata_h",
    "b": "rail_fill_141",
    "kind": "rail"
  },
  {
    "a": "numata_h",
    "b": "takara_h_mid",
    "kind": "rail"
  },
  {
    "a": "horokanai",
    "b": "kenbuchi",
    "kind": "rail"
  },
  {
    "a": "horokanai",
    "b": "rail_fill_141",
    "kind": "rail"
  },
  {
    "a": "horokanai",
    "b": "rail_fill_155",
    "kind": "rail"
  },
  {
    "a": "kenbuchi",
    "b": "shibetsu_h",
    "kind": "rail"
  },
  {
    "a": "kenbuchi",
    "b": "takara_hokkaido_n",
    "kind": "rail"
  },
  {
    "a": "shibetsu_h",
    "b": "furen",
    "kind": "rail"
  },
  {
    "a": "furen",
    "b": "shimokawa",
    "kind": "rail"
  },
  {
    "a": "furen",
    "b": "nayoro",
    "kind": "rail"
  },
  {
    "a": "shimokawa",
    "b": "rail_fill_62",
    "kind": "rail"
  },
  {
    "a": "okoppe",
    "b": "takara_dohoku",
    "kind": "rail"
  },
  {
    "a": "okoppe",
    "b": "yubetsu",
    "kind": "rail"
  },
  {
    "a": "takara_dohoku",
    "b": "yubetsu_n",
    "kind": "rail"
  },
  {
    "a": "takara_dohoku",
    "b": "rail_fill_142",
    "kind": "rail"
  },
  {
    "a": "yubetsu_n",
    "b": "saroma",
    "kind": "rail"
  },
  {
    "a": "takara_h_mid",
    "b": "haboro",
    "kind": "rail"
  },
  {
    "a": "yoichi",
    "b": "shakotan",
    "kind": "rail"
  },
  {
    "a": "yoichi",
    "b": "rail_fill_54",
    "kind": "rail"
  },
  {
    "a": "kyogoku",
    "b": "kimobetsu",
    "kind": "rail"
  },
  {
    "a": "kyogoku",
    "b": "rail_fill_53",
    "kind": "rail"
  },
  {
    "a": "kyogoku",
    "b": "rail_fill_51",
    "kind": "rail"
  },
  {
    "a": "kyogoku",
    "b": "rail_fill_54",
    "kind": "rail"
  },
  {
    "a": "kimobetsu",
    "b": "jozankei",
    "kind": "rail"
  },
  {
    "a": "kimobetsu",
    "b": "mori_hokkaido",
    "kind": "rail"
  },
  {
    "a": "kimobetsu",
    "b": "otaru",
    "kind": "rail"
  },
  {
    "a": "jozankei",
    "b": "toyako",
    "kind": "rail"
  },
  {
    "a": "jozankei",
    "b": "teine",
    "kind": "rail"
  },
  {
    "a": "enniva",
    "b": "shiraoi",
    "kind": "rail"
  },
  {
    "a": "chitose_city",
    "b": "rail_fill_52",
    "kind": "rail"
  },
  {
    "a": "bibai",
    "b": "sunagawa",
    "kind": "rail"
  },
  {
    "a": "bibai",
    "b": "rumoi",
    "kind": "rail"
  },
  {
    "a": "sunagawa",
    "b": "susukino",
    "kind": "rail"
  },
  {
    "a": "sunagawa",
    "b": "rail_fill_59",
    "kind": "rail"
  },
  {
    "a": "ashibetsu",
    "b": "akabira",
    "kind": "rail"
  },
  {
    "a": "ashibetsu",
    "b": "rail_fill_139",
    "kind": "rail"
  },
  {
    "a": "ashibetsu",
    "b": "rail_fill_140",
    "kind": "rail"
  },
  {
    "a": "akabira",
    "b": "takara_hokkaido",
    "kind": "rail"
  },
  {
    "a": "akabira",
    "b": "kamui",
    "kind": "rail"
  },
  {
    "a": "biei_s",
    "b": "kamishihoro",
    "kind": "rail"
  },
  {
    "a": "biei_s",
    "b": "rail_fill_61",
    "kind": "rail"
  },
  {
    "a": "biei_s",
    "b": "minami_furano",
    "kind": "rail"
  },
  {
    "a": "minami_furano",
    "b": "shihoro",
    "kind": "rail"
  },
  {
    "a": "minami_furano",
    "b": "furano",
    "kind": "rail"
  },
  {
    "a": "shihoro",
    "b": "makubetsu",
    "kind": "rail"
  },
  {
    "a": "shihoro",
    "b": "obihiro",
    "kind": "rail"
  },
  {
    "a": "shihoro",
    "b": "kamishihoro",
    "kind": "rail"
  },
  {
    "a": "kamishihoro",
    "b": "ashoro",
    "kind": "rail"
  },
  {
    "a": "kamishihoro",
    "b": "oketo",
    "kind": "rail"
  },
  {
    "a": "oketo",
    "b": "kunneppu",
    "kind": "rail"
  },
  {
    "a": "oketo",
    "b": "rail_fill_142",
    "kind": "rail"
  },
  {
    "a": "kunneppu",
    "b": "kitami",
    "kind": "rail"
  },
  {
    "a": "kunneppu",
    "b": "ashoro",
    "kind": "rail"
  },
  {
    "a": "kunneppu",
    "b": "saroma",
    "kind": "rail"
  },
  {
    "a": "makubetsu",
    "b": "akanko",
    "kind": "rail"
  },
  {
    "a": "makubetsu",
    "b": "otofuke",
    "kind": "rail"
  },
  {
    "a": "makubetsu",
    "b": "ashoro",
    "kind": "rail"
  },
  {
    "a": "ashoro",
    "b": "rikubetsu",
    "kind": "rail"
  },
  {
    "a": "rikubetsu",
    "b": "tsubetsu",
    "kind": "rail"
  },
  {
    "a": "rikubetsu",
    "b": "akanko",
    "kind": "rail"
  },
  {
    "a": "rikubetsu",
    "b": "kitami",
    "kind": "rail"
  },
  {
    "a": "hiroo",
    "b": "erimo",
    "kind": "rail"
  },
  {
    "a": "hiroo",
    "b": "taiki_h",
    "kind": "rail"
  },
  {
    "a": "taiki_h",
    "b": "rail_fill_57",
    "kind": "rail"
  },
  {
    "a": "taiki_h",
    "b": "otofuke",
    "kind": "rail"
  },
  {
    "a": "urakawa",
    "b": "rail_fill_57",
    "kind": "rail"
  },
  {
    "a": "urakawa",
    "b": "rail_fill_56",
    "kind": "rail"
  },
  {
    "a": "urakawa",
    "b": "shizunai",
    "kind": "rail"
  },
  {
    "a": "shiranuka",
    "b": "kushiro",
    "kind": "rail"
  },
  {
    "a": "shiranuka",
    "b": "ikeda",
    "kind": "rail"
  },
  {
    "a": "shiranuka",
    "b": "rail_fill_154",
    "kind": "rail"
  },
  {
    "a": "teshikaga",
    "b": "koshimizu",
    "kind": "rail"
  },
  {
    "a": "teshikaga",
    "b": "tsubetsu",
    "kind": "rail"
  },
  {
    "a": "teshikaga",
    "b": "mashu",
    "kind": "rail"
  },
  {
    "a": "teshikaga",
    "b": "abashiri",
    "kind": "rail"
  },
  {
    "a": "tsubetsu",
    "b": "rail_fill_154",
    "kind": "rail"
  },
  {
    "a": "tsubetsu",
    "b": "bihoro",
    "kind": "rail"
  },
  {
    "a": "koshimizu",
    "b": "shibetsu_e",
    "kind": "rail"
  },
  {
    "a": "koshimizu",
    "b": "kushiro_n",
    "kind": "rail"
  },
  {
    "a": "koshimizu",
    "b": "kawakami_shari",
    "kind": "rail"
  },
  {
    "a": "shibetsu_e",
    "b": "rail_fill_64",
    "kind": "rail"
  },
  {
    "a": "shibetsu_e",
    "b": "betsukai",
    "kind": "rail"
  },
  {
    "a": "shibetsu_e",
    "b": "utoro",
    "kind": "rail"
  },
  {
    "a": "betsukai",
    "b": "nakashibetsu",
    "kind": "rail"
  },
  {
    "a": "betsukai",
    "b": "kushiro_n",
    "kind": "rail"
  },
  {
    "a": "betsukai",
    "b": "akkeshi",
    "kind": "rail"
  },
  {
    "a": "kushiro_n",
    "b": "mashu",
    "kind": "rail"
  },
  {
    "a": "kushiro_n",
    "b": "rail_fill_58",
    "kind": "rail"
  },
  {
    "a": "tsugaru_kanagi",
    "b": "rail_fill_46",
    "kind": "rail"
  },
  {
    "a": "tsugaru_kanagi",
    "b": "rail_fill_39",
    "kind": "rail"
  },
  {
    "a": "tsugaru_kanagi",
    "b": "yurihonjo",
    "kind": "rail"
  },
  {
    "a": "tsugaru_kanagi",
    "b": "takanosu",
    "kind": "rail"
  },
  {
    "a": "tappi_s",
    "b": "morioka_w",
    "kind": "rail"
  },
  {
    "a": "tappi_s",
    "b": "rail_fill_46",
    "kind": "rail"
  },
  {
    "a": "tappi_s",
    "b": "omagarib",
    "kind": "rail"
  },
  {
    "a": "tappi_s",
    "b": "kazuno",
    "kind": "rail"
  },
  {
    "a": "mutsu_bay",
    "b": "shichinohe",
    "kind": "rail"
  },
  {
    "a": "mutsu_bay",
    "b": "misawa",
    "kind": "rail"
  },
  {
    "a": "shichinohe",
    "b": "rail_fill_138",
    "kind": "rail"
  },
  {
    "a": "shichinohe",
    "b": "oma",
    "kind": "rail"
  },
  {
    "a": "kuji",
    "b": "rail_fill_43",
    "kind": "rail"
  },
  {
    "a": "kuji",
    "b": "otsuchi",
    "kind": "rail"
  },
  {
    "a": "kuji",
    "b": "takara_tohoku",
    "kind": "rail"
  },
  {
    "a": "kazuno",
    "b": "odate",
    "kind": "rail"
  },
  {
    "a": "kazuno",
    "b": "tsugaru",
    "kind": "rail"
  },
  {
    "a": "takanosu",
    "b": "odate",
    "kind": "rail"
  },
  {
    "a": "takanosu",
    "b": "noshiro",
    "kind": "rail"
  },
  {
    "a": "takanosu",
    "b": "rail_fill_40",
    "kind": "rail"
  },
  {
    "a": "hachimantai",
    "b": "morioka_w",
    "kind": "rail"
  },
  {
    "a": "hachimantai",
    "b": "tazawako",
    "kind": "rail"
  },
  {
    "a": "hachimantai",
    "b": "towadako",
    "kind": "rail"
  },
  {
    "a": "morioka_w",
    "b": "kakunodate",
    "kind": "rail"
  },
  {
    "a": "kitakami_e",
    "b": "otsuchi",
    "kind": "rail"
  },
  {
    "a": "kitakami_e",
    "b": "kitakami_city",
    "kind": "rail"
  },
  {
    "a": "kitakami_e",
    "b": "rikuzentakata",
    "kind": "rail"
  },
  {
    "a": "otsuchi",
    "b": "kamaishi",
    "kind": "rail"
  },
  {
    "a": "otsuchi",
    "b": "rail_fill_42",
    "kind": "rail"
  },
  {
    "a": "kitakami_city",
    "b": "hanamaki",
    "kind": "rail"
  },
  {
    "a": "kitakami_city",
    "b": "hiraizumi",
    "kind": "rail"
  },
  {
    "a": "yurihonjo",
    "b": "yokote",
    "kind": "rail"
  },
  {
    "a": "yurihonjo",
    "b": "akita",
    "kind": "rail"
  },
  {
    "a": "yurihonjo",
    "b": "nikaho",
    "kind": "rail"
  },
  {
    "a": "yuzawa_akita",
    "b": "kurihara",
    "kind": "rail"
  },
  {
    "a": "yuzawa_akita",
    "b": "obanazawa",
    "kind": "rail"
  },
  {
    "a": "yuzawa_akita",
    "b": "kakunodate",
    "kind": "rail"
  },
  {
    "a": "nikaho",
    "b": "shinjo",
    "kind": "rail"
  },
  {
    "a": "nikaho",
    "b": "sakata",
    "kind": "rail"
  },
  {
    "a": "nikaho",
    "b": "sagae",
    "kind": "rail"
  },
  {
    "a": "yonezawa_n",
    "b": "yamagata",
    "kind": "rail"
  },
  {
    "a": "yonezawa_n",
    "b": "tsuruoka",
    "kind": "rail"
  },
  {
    "a": "yonezawa_n",
    "b": "sagae",
    "kind": "rail"
  },
  {
    "a": "sagae",
    "b": "rail_fill_45",
    "kind": "rail"
  },
  {
    "a": "sagae",
    "b": "rail_fill_38",
    "kind": "rail"
  },
  {
    "a": "murayama",
    "b": "obanazawa",
    "kind": "rail"
  },
  {
    "a": "murayama",
    "b": "rail_fill_45",
    "kind": "rail"
  },
  {
    "a": "murayama",
    "b": "zao",
    "kind": "rail"
  },
  {
    "a": "obanazawa",
    "b": "naruko",
    "kind": "rail"
  },
  {
    "a": "obanazawa",
    "b": "tendo",
    "kind": "rail"
  },
  {
    "a": "naruko",
    "b": "rail_fill_44",
    "kind": "rail"
  },
  {
    "a": "naruko",
    "b": "kurihara",
    "kind": "rail"
  },
  {
    "a": "kurihara",
    "b": "ichinoseki",
    "kind": "rail"
  },
  {
    "a": "kurihara",
    "b": "tazawako",
    "kind": "rail"
  },
  {
    "a": "tome",
    "b": "matsushima",
    "kind": "rail"
  },
  {
    "a": "tome",
    "b": "rikuzentakata",
    "kind": "rail"
  },
  {
    "a": "natori",
    "b": "rail_fill_34",
    "kind": "rail"
  },
  {
    "a": "natori",
    "b": "watari",
    "kind": "rail"
  },
  {
    "a": "natori",
    "b": "shiogama",
    "kind": "rail"
  },
  {
    "a": "watari",
    "b": "soma",
    "kind": "rail"
  },
  {
    "a": "watari",
    "b": "marumori",
    "kind": "rail"
  },
  {
    "a": "watari",
    "b": "tamura",
    "kind": "rail"
  },
  {
    "a": "marumori",
    "b": "nihonmatsu",
    "kind": "rail"
  },
  {
    "a": "marumori",
    "b": "miharu",
    "kind": "rail"
  },
  {
    "a": "nihonmatsu",
    "b": "koriyama",
    "kind": "rail"
  },
  {
    "a": "miharu",
    "b": "tamura",
    "kind": "rail"
  },
  {
    "a": "miharu",
    "b": "shirakawa_e",
    "kind": "rail"
  },
  {
    "a": "tamura",
    "b": "namie",
    "kind": "rail"
  },
  {
    "a": "tamura",
    "b": "onahama",
    "kind": "rail"
  },
  {
    "a": "onahama",
    "b": "rail_fill_33",
    "kind": "rail"
  },
  {
    "a": "onahama",
    "b": "shirakawa_e",
    "kind": "rail"
  },
  {
    "a": "shirakawa_e",
    "b": "sukagawa_s",
    "kind": "rail"
  },
  {
    "a": "minamiaizu",
    "b": "sukagawa",
    "kind": "rail"
  },
  {
    "a": "minamiaizu",
    "b": "uonuma",
    "kind": "rail"
  },
  {
    "a": "tomioka",
    "b": "annaka",
    "kind": "rail"
  },
  {
    "a": "tomioka",
    "b": "rail_fill_17",
    "kind": "rail"
  },
  {
    "a": "tomioka",
    "b": "ikaho",
    "kind": "rail"
  },
  {
    "a": "annaka",
    "b": "rail_fill_22",
    "kind": "rail"
  },
  {
    "a": "annaka",
    "b": "fujioka_g",
    "kind": "rail"
  },
  {
    "a": "annaka",
    "b": "rail_fill_135",
    "kind": "rail"
  },
  {
    "a": "fujioka_g",
    "b": "fukaya",
    "kind": "rail"
  },
  {
    "a": "isesaki",
    "b": "kiryu",
    "kind": "rail"
  },
  {
    "a": "isesaki",
    "b": "ashikaga",
    "kind": "rail"
  },
  {
    "a": "isesaki",
    "b": "rail_fill_19",
    "kind": "rail"
  },
  {
    "a": "kiryu",
    "b": "rail_fill_22",
    "kind": "rail"
  },
  {
    "a": "kiryu",
    "b": "ota_gunma",
    "kind": "rail"
  },
  {
    "a": "kiryu",
    "b": "rail_fill_18",
    "kind": "rail"
  },
  {
    "a": "ota_gunma",
    "b": "ashikaga",
    "kind": "rail"
  },
  {
    "a": "ota_gunma",
    "b": "fukaya",
    "kind": "rail"
  },
  {
    "a": "ashikaga",
    "b": "kumagaya",
    "kind": "rail"
  },
  {
    "a": "sano",
    "b": "rail_fill_134",
    "kind": "rail"
  },
  {
    "a": "sano",
    "b": "kasukabe",
    "kind": "rail"
  },
  {
    "a": "sano",
    "b": "takara_kanto",
    "kind": "rail"
  },
  {
    "a": "tochigi_city",
    "b": "rail_fill_134",
    "kind": "rail"
  },
  {
    "a": "tochigi_city",
    "b": "oyama",
    "kind": "rail"
  },
  {
    "a": "oyama",
    "b": "koga",
    "kind": "rail"
  },
  {
    "a": "oyama",
    "b": "koga_s",
    "kind": "rail"
  },
  {
    "a": "moka",
    "b": "shimodate",
    "kind": "rail"
  },
  {
    "a": "moka",
    "b": "utsunomiya",
    "kind": "rail"
  },
  {
    "a": "shimodate",
    "b": "shimotsuma",
    "kind": "rail"
  },
  {
    "a": "koga_s",
    "b": "rail_fill_12",
    "kind": "rail"
  },
  {
    "a": "shimotsuma",
    "b": "ueno",
    "kind": "rail"
  },
  {
    "a": "ishioka",
    "b": "mito",
    "kind": "rail"
  },
  {
    "a": "ishioka",
    "b": "tsuchiura",
    "kind": "rail"
  },
  {
    "a": "tsuchiura",
    "b": "rail_fill_16",
    "kind": "rail"
  },
  {
    "a": "tsuchiura",
    "b": "toride",
    "kind": "rail"
  },
  {
    "a": "hitachinaka",
    "b": "mito",
    "kind": "rail"
  },
  {
    "a": "hitachinaka",
    "b": "oarai",
    "kind": "rail"
  },
  {
    "a": "oarai",
    "b": "hokota",
    "kind": "rail"
  },
  {
    "a": "oarai",
    "b": "rail_fill_16",
    "kind": "rail"
  },
  {
    "a": "oarai",
    "b": "kasama",
    "kind": "rail"
  },
  {
    "a": "hokota",
    "b": "kashima",
    "kind": "rail"
  },
  {
    "a": "tokorozawa",
    "b": "sayama",
    "kind": "rail"
  },
  {
    "a": "tokorozawa",
    "b": "chichibu",
    "kind": "rail"
  },
  {
    "a": "tokorozawa",
    "b": "higashimurayama",
    "kind": "rail"
  },
  {
    "a": "sayama",
    "b": "kawagoe",
    "kind": "rail"
  },
  {
    "a": "sayama",
    "b": "niiza",
    "kind": "rail"
  },
  {
    "a": "niiza",
    "b": "higashimurayama",
    "kind": "rail"
  },
  {
    "a": "niiza",
    "b": "chofu",
    "kind": "rail"
  },
  {
    "a": "higashimurayama",
    "b": "hanno",
    "kind": "rail"
  },
  {
    "a": "higashimurayama",
    "b": "kokubunji",
    "kind": "rail"
  },
  {
    "a": "kokubunji",
    "b": "chofu",
    "kind": "rail"
  },
  {
    "a": "kokubunji",
    "b": "ome",
    "kind": "rail"
  },
  {
    "a": "kokubunji",
    "b": "fuchu_t",
    "kind": "rail"
  },
  {
    "a": "kichijoji",
    "b": "rail_fill_4",
    "kind": "rail"
  },
  {
    "a": "kichijoji",
    "b": "fuchu_t",
    "kind": "rail"
  },
  {
    "a": "kichijoji",
    "b": "rail_fill_132",
    "kind": "rail"
  },
  {
    "a": "kichijoji",
    "b": "chofu",
    "kind": "rail"
  },
  {
    "a": "fuchu_t",
    "b": "rail_fill_133",
    "kind": "rail"
  },
  {
    "a": "fuchu_t",
    "b": "tachikawa",
    "kind": "rail"
  },
  {
    "a": "chofu",
    "b": "okubo",
    "kind": "rail"
  },
  {
    "a": "matsudo",
    "b": "inzai",
    "kind": "rail"
  },
  {
    "a": "matsudo",
    "b": "kashiwa",
    "kind": "rail"
  },
  {
    "a": "matsudo",
    "b": "ichikawa",
    "kind": "rail"
  },
  {
    "a": "matsudo",
    "b": "abiko",
    "kind": "rail"
  },
  {
    "a": "abiko",
    "b": "rail_fill_8",
    "kind": "rail"
  },
  {
    "a": "abiko",
    "b": "toride",
    "kind": "rail"
  },
  {
    "a": "toride",
    "b": "tsukuba",
    "kind": "rail"
  },
  {
    "a": "toride",
    "b": "asakusa",
    "kind": "rail"
  },
  {
    "a": "ichikawa",
    "b": "rail_fill_9",
    "kind": "rail"
  },
  {
    "a": "inzai",
    "b": "narita_n",
    "kind": "rail"
  },
  {
    "a": "narita_n",
    "b": "sawara",
    "kind": "rail"
  },
  {
    "a": "yachimata",
    "b": "togane",
    "kind": "rail"
  },
  {
    "a": "yachimata",
    "b": "rail_fill_29",
    "kind": "rail"
  },
  {
    "a": "yachimata",
    "b": "chonan",
    "kind": "rail"
  },
  {
    "a": "yachimata",
    "b": "sakura_chiba",
    "kind": "rail"
  },
  {
    "a": "togane",
    "b": "narita",
    "kind": "rail"
  },
  {
    "a": "chonan",
    "b": "mobara",
    "kind": "rail"
  },
  {
    "a": "fujisawa",
    "b": "hiratsuka",
    "kind": "rail"
  },
  {
    "a": "fujisawa",
    "b": "atsugi",
    "kind": "rail"
  },
  {
    "a": "hiratsuka",
    "b": "rail_fill_136",
    "kind": "rail"
  },
  {
    "a": "gosen",
    "b": "aizu",
    "kind": "rail"
  },
  {
    "a": "gosen",
    "b": "niigata",
    "kind": "rail"
  },
  {
    "a": "gosen",
    "b": "kamo",
    "kind": "rail"
  },
  {
    "a": "ojiya",
    "b": "muikamachi",
    "kind": "rail"
  },
  {
    "a": "ojiya",
    "b": "kashiwazaki_s",
    "kind": "rail"
  },
  {
    "a": "ojiya",
    "b": "yuzawa",
    "kind": "rail"
  },
  {
    "a": "ojiya",
    "b": "nagaoka",
    "kind": "rail"
  },
  {
    "a": "kashiwazaki_s",
    "b": "tokamachi",
    "kind": "rail"
  },
  {
    "a": "kashiwazaki_s",
    "b": "izumozaki",
    "kind": "rail"
  },
  {
    "a": "muikamachi",
    "b": "minamiuonuma",
    "kind": "rail"
  },
  {
    "a": "muikamachi",
    "b": "doai",
    "kind": "rail"
  },
  {
    "a": "muikamachi",
    "b": "tsubame",
    "kind": "rail"
  },
  {
    "a": "minamiuonuma",
    "b": "minakami",
    "kind": "rail"
  },
  {
    "a": "minamiuonuma",
    "b": "kamo",
    "kind": "rail"
  },
  {
    "a": "iiyama_e",
    "b": "myoko",
    "kind": "rail"
  },
  {
    "a": "iiyama_e",
    "b": "naoetsu",
    "kind": "rail"
  },
  {
    "a": "saku",
    "b": "tateshina",
    "kind": "rail"
  },
  {
    "a": "saku",
    "b": "karuizawa",
    "kind": "rail"
  },
  {
    "a": "tateshina",
    "b": "azumino",
    "kind": "rail"
  },
  {
    "a": "tateshina",
    "b": "komoro",
    "kind": "rail"
  },
  {
    "a": "kiyosato",
    "b": "kobuchizawa",
    "kind": "rail"
  },
  {
    "a": "nirasaki",
    "b": "rail_fill_3",
    "kind": "rail"
  },
  {
    "a": "nirasaki",
    "b": "chino",
    "kind": "rail"
  },
  {
    "a": "enkyo",
    "b": "tomei_gotemba",
    "kind": "rail"
  },
  {
    "a": "enkyo",
    "b": "rail_fill_3",
    "kind": "rail"
  },
  {
    "a": "enkyo",
    "b": "otsuki",
    "kind": "rail"
  },
  {
    "a": "tomei_gotemba",
    "b": "rail_fill_133",
    "kind": "rail"
  },
  {
    "a": "tomei_gotemba",
    "b": "rail_fill_131",
    "kind": "rail"
  },
  {
    "a": "fujinomiya",
    "b": "fuji_city",
    "kind": "rail"
  },
  {
    "a": "fujinomiya",
    "b": "minobu",
    "kind": "rail"
  },
  {
    "a": "fujinomiya",
    "b": "shizuoka",
    "kind": "rail"
  },
  {
    "a": "fujinomiya",
    "b": "rail_fill_24",
    "kind": "rail"
  },
  {
    "a": "fuji_city",
    "b": "odawara",
    "kind": "rail"
  },
  {
    "a": "fuji_city",
    "b": "rail_fill_25",
    "kind": "rail"
  },
  {
    "a": "mishima",
    "b": "atami",
    "kind": "rail"
  },
  {
    "a": "mishima",
    "b": "numazu",
    "kind": "rail"
  },
  {
    "a": "mishima",
    "b": "rail_fill_156",
    "kind": "rail"
  },
  {
    "a": "kakegawa_s",
    "b": "yaizu",
    "kind": "rail"
  },
  {
    "a": "kakegawa_s",
    "b": "iwata_s",
    "kind": "rail"
  },
  {
    "a": "kakegawa_s",
    "b": "iwata",
    "kind": "rail"
  },
  {
    "a": "iwata_s",
    "b": "hamamatsu",
    "kind": "rail"
  },
  {
    "a": "handa",
    "b": "tenryu",
    "kind": "rail"
  },
  {
    "a": "handa",
    "b": "kariya",
    "kind": "rail"
  },
  {
    "a": "handa",
    "b": "hamanako",
    "kind": "rail"
  },
  {
    "a": "kariya",
    "b": "kanayama",
    "kind": "rail"
  },
  {
    "a": "kariya",
    "b": "toyohashi",
    "kind": "rail"
  },
  {
    "a": "kariya",
    "b": "okazaki",
    "kind": "rail"
  },
  {
    "a": "seto_aichi",
    "b": "komagane",
    "kind": "rail"
  },
  {
    "a": "seto_aichi",
    "b": "toyota",
    "kind": "rail"
  },
  {
    "a": "ena",
    "b": "chino",
    "kind": "rail"
  },
  {
    "a": "ena",
    "b": "nakatsugawa",
    "kind": "rail"
  },
  {
    "a": "ena",
    "b": "narai",
    "kind": "rail"
  },
  {
    "a": "kakamigahara",
    "b": "nakatsugawa",
    "kind": "rail"
  },
  {
    "a": "kakamigahara",
    "b": "mino",
    "kind": "rail"
  },
  {
    "a": "kakamigahara",
    "b": "inuyama",
    "kind": "rail"
  },
  {
    "a": "gujo_s",
    "b": "seki",
    "kind": "rail"
  },
  {
    "a": "gujo_s",
    "b": "rail_fill_69",
    "kind": "rail"
  },
  {
    "a": "gero_n",
    "b": "takayama",
    "kind": "rail"
  },
  {
    "a": "gero_n",
    "b": "rail_fill_69",
    "kind": "rail"
  },
  {
    "a": "gero_n",
    "b": "johana",
    "kind": "rail"
  },
  {
    "a": "johana",
    "b": "takara_chubu",
    "kind": "rail"
  },
  {
    "a": "johana",
    "b": "rail_fill_67",
    "kind": "rail"
  },
  {
    "a": "tonami",
    "b": "takaoka",
    "kind": "rail"
  },
  {
    "a": "tonami",
    "b": "hakui",
    "kind": "rail"
  },
  {
    "a": "tonami",
    "b": "hida_furukawa",
    "kind": "rail"
  },
  {
    "a": "tonami",
    "b": "himi",
    "kind": "rail"
  },
  {
    "a": "takaoka",
    "b": "namerikawa",
    "kind": "rail"
  },
  {
    "a": "takaoka",
    "b": "tateyama_mt",
    "kind": "rail"
  },
  {
    "a": "takaoka",
    "b": "toyama",
    "kind": "rail"
  },
  {
    "a": "namerikawa",
    "b": "hakuba",
    "kind": "rail"
  },
  {
    "a": "namerikawa",
    "b": "uozu",
    "kind": "rail"
  },
  {
    "a": "hakusan",
    "b": "chayagai",
    "kind": "rail"
  },
  {
    "a": "hakusan",
    "b": "kaga_onsen",
    "kind": "rail"
  },
  {
    "a": "ono_fukui",
    "b": "katsuyama",
    "kind": "rail"
  },
  {
    "a": "ono_fukui",
    "b": "fukui_shop",
    "kind": "rail"
  },
  {
    "a": "katsuyama",
    "b": "gujo",
    "kind": "rail"
  },
  {
    "a": "katsuyama",
    "b": "echizen",
    "kind": "rail"
  },
  {
    "a": "katsuyama",
    "b": "takefu",
    "kind": "rail"
  },
  {
    "a": "takefu",
    "b": "seki",
    "kind": "rail"
  },
  {
    "a": "takefu",
    "b": "rail_fill_68",
    "kind": "rail"
  },
  {
    "a": "takefu",
    "b": "imajo",
    "kind": "rail"
  },
  {
    "a": "imajo",
    "b": "rail_fill_146",
    "kind": "rail"
  },
  {
    "a": "imajo",
    "b": "tsuruga",
    "kind": "rail"
  },
  {
    "a": "imajo",
    "b": "sekigahara",
    "kind": "rail"
  },
  {
    "a": "sekigahara",
    "b": "mino",
    "kind": "rail"
  },
  {
    "a": "sekigahara",
    "b": "nagahama",
    "kind": "rail"
  },
  {
    "a": "sekigahara",
    "b": "ogaki",
    "kind": "rail"
  },
  {
    "a": "yokkaichi",
    "b": "ichinomiya",
    "kind": "rail"
  },
  {
    "a": "yokkaichi",
    "b": "azuchi",
    "kind": "rail"
  },
  {
    "a": "yokkaichi",
    "b": "suzuka",
    "kind": "rail"
  },
  {
    "a": "yokkaichi",
    "b": "ogaki",
    "kind": "rail"
  },
  {
    "a": "suzuka",
    "b": "nagoya",
    "kind": "rail"
  },
  {
    "a": "suzuka",
    "b": "hikone",
    "kind": "rail"
  },
  {
    "a": "suzuka",
    "b": "koka_shop",
    "kind": "rail"
  },
  {
    "a": "tsu_mie",
    "b": "tenri",
    "kind": "rail"
  },
  {
    "a": "tsu_mie",
    "b": "kameyama",
    "kind": "rail"
  },
  {
    "a": "tsu_mie",
    "b": "iga",
    "kind": "rail"
  },
  {
    "a": "matsusaka_n",
    "b": "minobu",
    "kind": "rail"
  },
  {
    "a": "matsusaka_n",
    "b": "tenryu",
    "kind": "rail"
  },
  {
    "a": "matsusaka_n",
    "b": "iwata",
    "kind": "rail"
  },
  {
    "a": "ako",
    "b": "tatsuno",
    "kind": "rail"
  },
  {
    "a": "ako",
    "b": "rail_fill_158",
    "kind": "rail"
  },
  {
    "a": "ako",
    "b": "bizen",
    "kind": "rail"
  },
  {
    "a": "ako",
    "b": "yokaichi_shiga",
    "kind": "rail"
  },
  {
    "a": "tatsuno",
    "b": "himeji",
    "kind": "rail"
  },
  {
    "a": "tatsuno",
    "b": "nishiwaki",
    "kind": "rail"
  },
  {
    "a": "wadayama",
    "b": "rail_fill_147",
    "kind": "rail"
  },
  {
    "a": "wadayama",
    "b": "nishiwaki",
    "kind": "rail"
  },
  {
    "a": "wadayama",
    "b": "takeda_castle",
    "kind": "rail"
  },
  {
    "a": "takeda_castle",
    "b": "sasayama",
    "kind": "rail"
  },
  {
    "a": "takeda_castle",
    "b": "rail_fill_85",
    "kind": "rail"
  },
  {
    "a": "nishiwaki",
    "b": "yokaichi_shiga",
    "kind": "rail"
  },
  {
    "a": "kameoka",
    "b": "rail_fill_82",
    "kind": "rail"
  },
  {
    "a": "kameoka",
    "b": "sandacity",
    "kind": "rail"
  },
  {
    "a": "kameoka",
    "b": "arashiyama",
    "kind": "rail"
  },
  {
    "a": "kameoka",
    "b": "sonobe",
    "kind": "rail"
  },
  {
    "a": "sonobe",
    "b": "fukuchiyama",
    "kind": "rail"
  },
  {
    "a": "sonobe",
    "b": "rail_fill_147",
    "kind": "rail"
  },
  {
    "a": "sonobe",
    "b": "ayabe",
    "kind": "rail"
  },
  {
    "a": "ayabe",
    "b": "rail_fill_83",
    "kind": "rail"
  },
  {
    "a": "ayabe",
    "b": "sasayama",
    "kind": "rail"
  },
  {
    "a": "ayabe",
    "b": "rail_fill_84",
    "kind": "rail"
  },
  {
    "a": "miyazu",
    "b": "shingu_s",
    "kind": "rail"
  },
  {
    "a": "miyazu",
    "b": "amanohashidate",
    "kind": "rail"
  },
  {
    "a": "miyazu",
    "b": "obama_w",
    "kind": "rail"
  },
  {
    "a": "obama_w",
    "b": "izumisano",
    "kind": "rail"
  },
  {
    "a": "obama_w",
    "b": "rail_fill_83",
    "kind": "rail"
  },
  {
    "a": "obama_w",
    "b": "rail_fill_74",
    "kind": "rail"
  },
  {
    "a": "omihachiman",
    "b": "nagahama",
    "kind": "rail"
  },
  {
    "a": "omihachiman",
    "b": "hikone_city",
    "kind": "rail"
  },
  {
    "a": "omihachiman",
    "b": "kusatsu_shiga",
    "kind": "rail"
  },
  {
    "a": "omihachiman",
    "b": "obama",
    "kind": "rail"
  },
  {
    "a": "yokaichi_shiga",
    "b": "tsuyama",
    "kind": "rail"
  },
  {
    "a": "yokaichi_shiga",
    "b": "nabari",
    "kind": "rail"
  },
  {
    "a": "hikone_city",
    "b": "otsu",
    "kind": "rail"
  },
  {
    "a": "hikone_city",
    "b": "maizuru",
    "kind": "rail"
  },
  {
    "a": "tenri",
    "b": "kashihara",
    "kind": "rail"
  },
  {
    "a": "tenri",
    "b": "rail_fill_75",
    "kind": "rail"
  },
  {
    "a": "tenri",
    "b": "takara_kansai",
    "kind": "rail"
  },
  {
    "a": "kashihara",
    "b": "sakurai",
    "kind": "rail"
  },
  {
    "a": "kashihara",
    "b": "nara",
    "kind": "rail"
  },
  {
    "a": "yamatokoriyama",
    "b": "takarazuka",
    "kind": "rail"
  },
  {
    "a": "yamatokoriyama",
    "b": "himeji",
    "kind": "rail"
  },
  {
    "a": "yamatokoriyama",
    "b": "totsukawa",
    "kind": "rail"
  },
  {
    "a": "nabari",
    "b": "rail_fill_159",
    "kind": "rail"
  },
  {
    "a": "nabari",
    "b": "rail_fill_88",
    "kind": "rail"
  },
  {
    "a": "toda_kishiwada",
    "b": "kumano_city",
    "kind": "rail"
  },
  {
    "a": "toda_kishiwada",
    "b": "shima",
    "kind": "rail"
  },
  {
    "a": "toda_kishiwada",
    "b": "shingu",
    "kind": "rail"
  },
  {
    "a": "izumisano",
    "b": "rail_fill_152",
    "kind": "rail"
  },
  {
    "a": "izumisano",
    "b": "maizuru",
    "kind": "rail"
  },
  {
    "a": "izumisano",
    "b": "shingu_s",
    "kind": "rail"
  },
  {
    "a": "koyasan",
    "b": "gojo",
    "kind": "rail"
  },
  {
    "a": "koyasan",
    "b": "rail_fill_71",
    "kind": "rail"
  },
  {
    "a": "koyasan",
    "b": "rail_fill_79",
    "kind": "rail"
  },
  {
    "a": "koyasan",
    "b": "rail_fill_78",
    "kind": "rail"
  },
  {
    "a": "gojo",
    "b": "yoshino",
    "kind": "rail"
  },
  {
    "a": "gojo",
    "b": "hashimoto",
    "kind": "rail"
  },
  {
    "a": "totsukawa",
    "b": "arima",
    "kind": "rail"
  },
  {
    "a": "totsukawa",
    "b": "rail_fill_87",
    "kind": "rail"
  },
  {
    "a": "totsukawa",
    "b": "rail_fill_86",
    "kind": "rail"
  },
  {
    "a": "toba",
    "b": "kumano_city",
    "kind": "rail"
  },
  {
    "a": "toba",
    "b": "owase",
    "kind": "rail"
  },
  {
    "a": "shima",
    "b": "kumano",
    "kind": "rail"
  },
  {
    "a": "kumano_city",
    "b": "rail_fill_70",
    "kind": "rail"
  },
  {
    "a": "shingu_s",
    "b": "sabae",
    "kind": "rail"
  },
  {
    "a": "yasugi",
    "b": "shobara",
    "kind": "rail"
  },
  {
    "a": "yasugi",
    "b": "unnan",
    "kind": "rail"
  },
  {
    "a": "yasugi",
    "b": "sera",
    "kind": "rail"
  },
  {
    "a": "yasugi",
    "b": "rail_fill_91",
    "kind": "rail"
  },
  {
    "a": "unnan",
    "b": "oda_e",
    "kind": "rail"
  },
  {
    "a": "unnan",
    "b": "akitakata",
    "kind": "rail"
  },
  {
    "a": "unnan",
    "b": "matsue",
    "kind": "rail"
  },
  {
    "a": "oda_e",
    "b": "iwami_ginzan",
    "kind": "rail"
  },
  {
    "a": "oda_e",
    "b": "rail_fill_92",
    "kind": "rail"
  },
  {
    "a": "maniwa",
    "b": "kagamino",
    "kind": "rail"
  },
  {
    "a": "maniwa",
    "b": "niimi",
    "kind": "rail"
  },
  {
    "a": "maniwa",
    "b": "kurayoshi",
    "kind": "rail"
  },
  {
    "a": "kagamino",
    "b": "rail_fill_159",
    "kind": "rail"
  },
  {
    "a": "kagamino",
    "b": "rail_fill_157",
    "kind": "rail"
  },
  {
    "a": "kagamino",
    "b": "rail_fill_89",
    "kind": "rail"
  },
  {
    "a": "soja",
    "b": "rail_fill_158",
    "kind": "rail"
  },
  {
    "a": "soja",
    "b": "rail_fill_97",
    "kind": "rail"
  },
  {
    "a": "soja",
    "b": "rail_fill_95",
    "kind": "rail"
  },
  {
    "a": "soja",
    "b": "rail_fill_157",
    "kind": "rail"
  },
  {
    "a": "ibara",
    "b": "rail_fill_97",
    "kind": "rail"
  },
  {
    "a": "ibara",
    "b": "rail_fill_98",
    "kind": "rail"
  },
  {
    "a": "ibara",
    "b": "rail_fill_96",
    "kind": "rail"
  },
  {
    "a": "ibara",
    "b": "takahashi_ch",
    "kind": "rail"
  },
  {
    "a": "shobara",
    "b": "miyoshi",
    "kind": "rail"
  },
  {
    "a": "shobara",
    "b": "yonago",
    "kind": "rail"
  },
  {
    "a": "sera",
    "b": "miyoshi",
    "kind": "rail"
  },
  {
    "a": "sera",
    "b": "akitakata",
    "kind": "rail"
  },
  {
    "a": "sera",
    "b": "fuchu_h",
    "kind": "rail"
  },
  {
    "a": "fuchu_h",
    "b": "rail_fill_98",
    "kind": "rail"
  },
  {
    "a": "fuchu_h",
    "b": "higashihiroshima",
    "kind": "rail"
  },
  {
    "a": "higashihiroshima",
    "b": "fukuyama",
    "kind": "rail"
  },
  {
    "a": "higashihiroshima",
    "b": "saijo",
    "kind": "rail"
  },
  {
    "a": "higashihiroshima",
    "b": "hondori",
    "kind": "rail"
  },
  {
    "a": "takehara",
    "b": "rail_fill_100",
    "kind": "rail"
  },
  {
    "a": "takehara",
    "b": "rail_fill_99",
    "kind": "rail"
  },
  {
    "a": "kaita",
    "b": "takara_chugoku",
    "kind": "rail"
  },
  {
    "a": "kaita",
    "b": "rail_fill_102",
    "kind": "rail"
  },
  {
    "a": "kaita",
    "b": "rail_fill_101",
    "kind": "rail"
  },
  {
    "a": "ohtake",
    "b": "yanai",
    "kind": "rail"
  },
  {
    "a": "ohtake",
    "b": "iwakuni",
    "kind": "rail"
  },
  {
    "a": "ohtake",
    "b": "tsuwano",
    "kind": "rail"
  },
  {
    "a": "yanai",
    "b": "rail_fill_104",
    "kind": "rail"
  },
  {
    "a": "yanai",
    "b": "shunan",
    "kind": "rail"
  },
  {
    "a": "yanai",
    "b": "rail_fill_103",
    "kind": "rail"
  },
  {
    "a": "hofu",
    "b": "rail_fill_105",
    "kind": "rail"
  },
  {
    "a": "hofu",
    "b": "rail_fill_103",
    "kind": "rail"
  },
  {
    "a": "hofu",
    "b": "rail_fill_94",
    "kind": "rail"
  },
  {
    "a": "akiyoshidai",
    "b": "rail_fill_93",
    "kind": "rail"
  },
  {
    "a": "akiyoshidai",
    "b": "rail_fill_94",
    "kind": "rail"
  },
  {
    "a": "nagato",
    "b": "yamaguchi",
    "kind": "rail"
  },
  {
    "a": "nagato",
    "b": "toyora",
    "kind": "rail"
  },
  {
    "a": "toyora",
    "b": "rail_fill_104",
    "kind": "rail"
  },
  {
    "a": "toyora",
    "b": "shimonoseki",
    "kind": "rail"
  },
  {
    "a": "niihama",
    "b": "oboke",
    "kind": "rail"
  },
  {
    "a": "niihama",
    "b": "imabari",
    "kind": "rail"
  },
  {
    "a": "niihama",
    "b": "shikokuchuo",
    "kind": "rail"
  },
  {
    "a": "niihama",
    "b": "saijo_ehime",
    "kind": "rail"
  },
  {
    "a": "saijo_ehime",
    "b": "kotohira",
    "kind": "rail"
  },
  {
    "a": "shikokuchuo",
    "b": "takara_shikoku",
    "kind": "rail"
  },
  {
    "a": "shikokuchuo",
    "b": "ashizuri",
    "kind": "rail"
  },
  {
    "a": "mima",
    "b": "awa_ikeda",
    "kind": "rail"
  },
  {
    "a": "mima",
    "b": "oboke",
    "kind": "rail"
  },
  {
    "a": "mima",
    "b": "yoshinogawa",
    "kind": "rail"
  },
  {
    "a": "mima",
    "b": "marugame",
    "kind": "rail"
  },
  {
    "a": "yoshinogawa",
    "b": "rail_fill_111",
    "kind": "rail"
  },
  {
    "a": "yoshinogawa",
    "b": "takara_shikoku",
    "kind": "rail"
  },
  {
    "a": "yoshinogawa",
    "b": "rail_fill_113",
    "kind": "rail"
  },
  {
    "a": "anan",
    "b": "rail_fill_109",
    "kind": "rail"
  },
  {
    "a": "anan",
    "b": "kaifu",
    "kind": "rail"
  },
  {
    "a": "kaifu",
    "b": "muroto",
    "kind": "rail"
  },
  {
    "a": "aki_kochi",
    "b": "muroto",
    "kind": "rail"
  },
  {
    "a": "nankoku",
    "b": "susaki",
    "kind": "rail"
  },
  {
    "a": "nankoku",
    "b": "kochi",
    "kind": "rail"
  },
  {
    "a": "susaki",
    "b": "tosashimizu_n",
    "kind": "rail"
  },
  {
    "a": "susaki",
    "b": "rail_fill_113",
    "kind": "rail"
  },
  {
    "a": "tosashimizu_n",
    "b": "shimanto",
    "kind": "rail"
  },
  {
    "a": "aino_ehime",
    "b": "rail_fill_149",
    "kind": "rail"
  },
  {
    "a": "iizuka",
    "b": "nogata",
    "kind": "rail"
  },
  {
    "a": "iizuka",
    "b": "dazaifu",
    "kind": "rail"
  },
  {
    "a": "iizuka",
    "b": "rail_fill_117",
    "kind": "rail"
  },
  {
    "a": "iizuka",
    "b": "hakata_nakasu",
    "kind": "rail"
  },
  {
    "a": "tosu",
    "b": "dazaifu",
    "kind": "rail"
  },
  {
    "a": "tosu",
    "b": "saga",
    "kind": "rail"
  },
  {
    "a": "tosu",
    "b": "yanagawa",
    "kind": "rail"
  },
  {
    "a": "takeo",
    "b": "rail_fill_118",
    "kind": "rail"
  },
  {
    "a": "takeo",
    "b": "rail_fill_161",
    "kind": "rail"
  },
  {
    "a": "takeo",
    "b": "rail_fill_119",
    "kind": "rail"
  },
  {
    "a": "takeo",
    "b": "rail_fill_160",
    "kind": "rail"
  },
  {
    "a": "ureshinonsen",
    "b": "sasebo",
    "kind": "rail"
  },
  {
    "a": "ureshinonsen",
    "b": "rail_fill_119",
    "kind": "rail"
  },
  {
    "a": "isahaya",
    "b": "amakusa",
    "kind": "rail"
  },
  {
    "a": "isahaya",
    "b": "nagasaki",
    "kind": "rail"
  },
  {
    "a": "shimabara",
    "b": "omuta",
    "kind": "rail"
  },
  {
    "a": "shimabara",
    "b": "amakusa",
    "kind": "rail"
  },
  {
    "a": "omuta",
    "b": "tamana",
    "kind": "rail"
  },
  {
    "a": "omuta",
    "b": "misumi",
    "kind": "rail"
  },
  {
    "a": "omuta",
    "b": "yanagawa",
    "kind": "rail"
  },
  {
    "a": "tamana",
    "b": "kumamoto",
    "kind": "rail"
  },
  {
    "a": "tamana",
    "b": "kurume",
    "kind": "rail"
  },
  {
    "a": "kikuchi",
    "b": "rail_fill_126",
    "kind": "rail"
  },
  {
    "a": "kikuchi",
    "b": "rail_fill_125",
    "kind": "rail"
  },
  {
    "a": "kikuchi",
    "b": "kushikino",
    "kind": "rail"
  },
  {
    "a": "kikuchi",
    "b": "takara_kyushu",
    "kind": "rail"
  },
  {
    "a": "takachiho",
    "b": "rail_fill_126",
    "kind": "rail"
  },
  {
    "a": "takachiho",
    "b": "rail_fill_124",
    "kind": "rail"
  },
  {
    "a": "hyuga",
    "b": "rail_fill_123",
    "kind": "rail"
  },
  {
    "a": "hyuga",
    "b": "saito_miyazaki",
    "kind": "rail"
  },
  {
    "a": "hyuga",
    "b": "takanabe",
    "kind": "rail"
  },
  {
    "a": "saito_miyazaki",
    "b": "nobeoka",
    "kind": "rail"
  },
  {
    "a": "saito_miyazaki",
    "b": "nichinan",
    "kind": "rail"
  },
  {
    "a": "takanabe",
    "b": "saiki",
    "kind": "rail"
  },
  {
    "a": "takanabe",
    "b": "usuki",
    "kind": "rail"
  },
  {
    "a": "kobayashi",
    "b": "nobeoka",
    "kind": "rail"
  },
  {
    "a": "kobayashi",
    "b": "miyakonojo",
    "kind": "rail"
  },
  {
    "a": "kushikino",
    "b": "kirishima",
    "kind": "rail"
  },
  {
    "a": "kushikino",
    "b": "sendai_kago",
    "kind": "rail"
  },
  {
    "a": "kushikino",
    "b": "chiran",
    "kind": "rail"
  },
  {
    "a": "kanoya",
    "b": "shibushi",
    "kind": "rail"
  },
  {
    "a": "kanoya",
    "b": "miyakonojo",
    "kind": "rail"
  },
  {
    "a": "shibushi",
    "b": "miyazaki",
    "kind": "rail"
  },
  {
    "a": "tarumizu",
    "b": "chiran",
    "kind": "rail"
  },
  {
    "a": "motobu",
    "b": "nago",
    "kind": "rail"
  },
  {
    "a": "motobu",
    "b": "rail_fill_128",
    "kind": "rail"
  },
  {
    "a": "chatan",
    "b": "rail_fill_129",
    "kind": "rail"
  },
  {
    "a": "chatan",
    "b": "rail_fill_128",
    "kind": "rail"
  }
];

  var landmarks = [
  {
    "id": "lm_skytree",
    "name": "東京スカイツリー",
    "type": "skytree",
    "x": 83.52,
    "z": -7.92,
    "scale": 1.35
  },
  {
    "id": "lm_shinjuku",
    "name": "新宿超高層ビル群",
    "type": "shinjuku_towers",
    "x": 42.48,
    "z": 7.92,
    "scale": 1.15
  },
  {
    "id": "lm_tokyo_dome",
    "name": "東京ドーム",
    "type": "tokyo_dome",
    "x": 61.92,
    "z": -6.48,
    "scale": 1
  },
  {
    "id": "lm_stadium",
    "name": "国立競技場",
    "type": "national_stadium",
    "x": 46.08,
    "z": 20.88,
    "scale": 0.95
  },
  {
    "id": "lm_kaminarimon",
    "name": "浅草雷門",
    "type": "kaminarimon",
    "x": 83.52,
    "z": -20.88,
    "scale": 1
  },
  {
    "id": "lm_ueno_panda",
    "name": "上野パンダ",
    "type": "ueno_panda",
    "x": 65.52,
    "z": -20.88,
    "scale": 1
  },
  {
    "id": "lm_fuji",
    "name": "富士山",
    "type": "fuji",
    "x": 3.6,
    "z": 22.32,
    "scale": 1.8
  },
  {
    "id": "lm_kofu_grapes",
    "name": "甲府ぶどう園",
    "type": "kofu_grapes",
    "x": -15.12,
    "z": 22.32,
    "scale": 1
  },
  {
    "id": "lm_matsumoto_castle",
    "name": "松本城",
    "type": "matsumoto_castle",
    "x": -28.8,
    "z": -7.2,
    "scale": 1
  },
  {
    "id": "lm_osaka_castle",
    "name": "大阪城",
    "type": "osaka_castle",
    "x": -88.12,
    "z": 24.05,
    "scale": 1.15
  },
  {
    "id": "lm_kumamoto_castle",
    "name": "熊本城",
    "type": "kumamoto_castle",
    "x": -223.92,
    "z": 81,
    "scale": 1.1
  },
  {
    "id": "lm_sapporo_clock",
    "name": "札幌時計台",
    "type": "sapporo_clock",
    "x": 112.32,
    "z": -185.4,
    "scale": 1.1
  },
  {
    "id": "lm_cherry_hirosaki",
    "name": "弘前さくら名所",
    "type": "cherry_trees",
    "x": 81.12,
    "z": -131.4,
    "scale": 1.1
  },
  {
    "id": "lm_cherry_yoshino",
    "name": "吉野千本桜",
    "type": "cherry_trees",
    "x": -72.72,
    "z": 66.6,
    "scale": 1
  },
  {
    "id": "lm_onsen_monkey",
    "name": "地獄谷温泉サル",
    "type": "onsen_monkey",
    "x": -14.4,
    "z": -43.2,
    "scale": 1
  },
  {
    "id": "lm_shisa",
    "name": "沖縄シーサー",
    "type": "shisa",
    "x": -225.72,
    "z": 181.8,
    "scale": 1.2
  },
  {
    "id": "lm_tokyo_tower",
    "name": "東京タワー",
    "type": "tokyo_tower",
    "x": 63.36,
    "z": 23.52,
    "scale": 1.15
  },
  {
    "id": "lm_yokohama_tower",
    "name": "横浜ランドマーク",
    "type": "yokohama_tower",
    "x": 61.92,
    "z": 34.2,
    "scale": 1.1
  },
  {
    "id": "lm_kamakura_daibutsu",
    "name": "鎌倉大仏",
    "type": "kamakura_buddha",
    "x": 58.8,
    "z": 45.36,
    "scale": 1
  },
  {
    "id": "lm_hakone_torii",
    "name": "箱根大鳥居",
    "type": "hakone_torii",
    "x": 23.52,
    "z": 34.2,
    "scale": 1
  },
  {
    "id": "lm_nikko_shrine",
    "name": "日光東照宮",
    "type": "nikko_shrine",
    "x": 61.92,
    "z": -46.8,
    "scale": 1.05
  },
  {
    "id": "lm_mito_plum",
    "name": "水戸偕楽園",
    "type": "mito_plum",
    "x": 97.92,
    "z": -34.2,
    "scale": 1
  },
  {
    "id": "lm_nagoya_castle",
    "name": "名古屋城",
    "type": "nagoya_castle",
    "x": -44.92,
    "z": 24.05,
    "scale": 1.1
  },
  {
    "id": "lm_ise_shrine",
    "name": "伊勢神宮",
    "type": "ise_shrine",
    "x": -73.04,
    "z": 76.8,
    "scale": 1
  },
  {
    "id": "lm_shirakawago",
    "name": "白川郷合掌造り",
    "type": "shirakawago_houses",
    "x": -29.52,
    "z": -29.52,
    "scale": 1
  },
  {
    "id": "lm_kanazawa_garden",
    "name": "兼六園",
    "type": "kanazawa_garden",
    "x": -43.92,
    "z": -43.2,
    "scale": 1
  },
  {
    "id": "lm_sado_mine",
    "name": "佐渡金山",
    "type": "sado_mine",
    "x": -11.52,
    "z": -76.32,
    "scale": 1
  },
  {
    "id": "lm_kyoto_pagoda",
    "name": "京都五重塔",
    "type": "kyoto_pagoda",
    "x": -87.12,
    "z": 7.92,
    "scale": 1.15
  },
  {
    "id": "lm_kobe_tower",
    "name": "神戸ポートタワー",
    "type": "kobe_tower",
    "x": -101.52,
    "z": 33.48,
    "scale": 1.05
  },
  {
    "id": "lm_himeji_castle",
    "name": "姫路城",
    "type": "himeji_castle",
    "x": -114.48,
    "z": 7.92,
    "scale": 1.15
  },
  {
    "id": "lm_tottori_dunes",
    "name": "鳥取砂丘",
    "type": "tottori_dunes",
    "x": -140.4,
    "z": -20.88,
    "scale": 1.15
  },
  {
    "id": "lm_izumo_shrine",
    "name": "出雲大社",
    "type": "izumo_shrine",
    "x": -184.32,
    "z": -19.44,
    "scale": 1.1
  },
  {
    "id": "lm_miyajima_torii",
    "name": "厳島神社大鳥居",
    "type": "miyajima_torii",
    "x": -183.6,
    "z": 35.28,
    "scale": 1.1
  },
  {
    "id": "lm_seto_bridge",
    "name": "瀬戸大橋",
    "type": "seto_bridge",
    "x": -134.88,
    "z": 34.56,
    "scale": 1.1
  },
  {
    "id": "lm_dogo_onsen",
    "name": "道後温泉",
    "type": "dogo_onsen",
    "x": -169.92,
    "z": 65.52,
    "scale": 1
  },
  {
    "id": "lm_ryoma_statue",
    "name": "龍馬像",
    "type": "katsurahama_statue",
    "x": -126.72,
    "z": 80.64,
    "scale": 1
  },
  {
    "id": "lm_fukuoka_tower",
    "name": "福岡タワー",
    "type": "fukuoka_tower",
    "x": -237.6,
    "z": 50.04,
    "scale": 1.1
  },
  {
    "id": "lm_nagasaki_windmill",
    "name": "ハウステンボス風車",
    "type": "nagasaki_windmill",
    "x": -250.2,
    "z": 81,
    "scale": 1.1
  },
  {
    "id": "lm_beppu_onsen",
    "name": "別府地獄温泉",
    "type": "beppu_onsen",
    "x": -197.28,
    "z": 81,
    "scale": 1.05
  },
  {
    "id": "lm_sakurajima",
    "name": "桜島火山",
    "type": "sakurajima_volcano",
    "x": -207.8,
    "z": 127.6,
    "scale": 1.25
  },
  {
    "id": "lm_shuri_castle",
    "name": "首里城",
    "type": "shuri_castle",
    "x": -225.72,
    "z": 171,
    "scale": 1.05
  },
  {
    "id": "lm_sendai_statue",
    "name": "伊達政宗騎馬像",
    "type": "sendai_statue",
    "x": 81,
    "z": -77.4,
    "scale": 1
  },
  {
    "id": "lm_matsushima_isles",
    "name": "松島島々",
    "type": "matsushima_islands",
    "x": 108.72,
    "z": -88.2,
    "scale": 1
  },
  {
    "id": "lm_aomori_nebuta",
    "name": "青森ねぶた",
    "type": "aomori_nebuta",
    "x": 81,
    "z": -142.2,
    "scale": 1.05
  },
  {
    "id": "lm_hakodate_star",
    "name": "五稜郭",
    "type": "hakodate_star",
    "x": 111.6,
    "z": -165.6,
    "scale": 1.1
  },
  {
    "id": "lm_asahiyama",
    "name": "旭山動物園",
    "type": "asahiyama_penguin",
    "x": 140.4,
    "z": -207,
    "scale": 1
  },
  {
    "id": "lm_kushiro_crane",
    "name": "釧路タンチョウ",
    "type": "kushiro_crane",
    "x": 184.32,
    "z": -184.32,
    "scale": 1
  },
  {
    "id": "lm_drift_ice",
    "name": "オホーツク流氷",
    "type": "drift_ice",
    "x": 198.72,
    "z": -217.8,
    "scale": 1.2
  }
];

  var landmasses = [
  {
    "id": "lm_hokkaido",
    "name": "北海道",
    "region": "hokkaido",
    "x": 144.09,
    "z": -206.81,
    "w": 152.19,
    "d": 91.62,
    "points": [
      [
        103.62,
        -252.62
      ],
      [
        107.38,
        -252.38
      ],
      [
        110.88,
        -251.31
      ],
      [
        114.12,
        -249.44
      ],
      [
        117.12,
        -246.75
      ],
      [
        119.88,
        -243.25
      ],
      [
        123.31,
        -240.25
      ],
      [
        127.44,
        -237.75
      ],
      [
        132.25,
        -235.75
      ],
      [
        137.75,
        -234.25
      ],
      [
        143.62,
        -233.06
      ],
      [
        149.88,
        -232.19
      ],
      [
        156.5,
        -231.62
      ],
      [
        163.5,
        -231.38
      ],
      [
        170.25,
        -231.12
      ],
      [
        176.75,
        -230.88
      ],
      [
        183,
        -230.62
      ],
      [
        189,
        -230.38
      ],
      [
        194.69,
        -229.69
      ],
      [
        200.06,
        -228.56
      ],
      [
        205.12,
        -227
      ],
      [
        209.88,
        -225
      ],
      [
        213.69,
        -222.88
      ],
      [
        216.56,
        -220.62
      ],
      [
        218.5,
        -218.25
      ],
      [
        219.5,
        -215.75
      ],
      [
        220.06,
        -213.12
      ],
      [
        220.19,
        -210.38
      ],
      [
        219.88,
        -207.5
      ],
      [
        219.12,
        -204.5
      ],
      [
        218.69,
        -201.44
      ],
      [
        218.56,
        -198.31
      ],
      [
        218.75,
        -195.12
      ],
      [
        219.25,
        -191.88
      ],
      [
        218.5,
        -189.06
      ],
      [
        216.5,
        -186.69
      ],
      [
        213.25,
        -184.75
      ],
      [
        208.75,
        -183.25
      ],
      [
        203.88,
        -182.19
      ],
      [
        198.62,
        -181.56
      ],
      [
        193,
        -181.38
      ],
      [
        187,
        -181.62
      ],
      [
        181.62,
        -181.25
      ],
      [
        176.88,
        -180.25
      ],
      [
        172.75,
        -178.62
      ],
      [
        169.25,
        -176.38
      ],
      [
        166,
        -174.94
      ],
      [
        163,
        -174.31
      ],
      [
        160.25,
        -174.5
      ],
      [
        157.75,
        -175.5
      ],
      [
        154.94,
        -175.38
      ],
      [
        151.81,
        -174.12
      ],
      [
        148.38,
        -171.75
      ],
      [
        144.62,
        -168.25
      ],
      [
        141,
        -165.62
      ],
      [
        137.5,
        -163.88
      ],
      [
        134.12,
        -163
      ],
      [
        130.88,
        -163
      ],
      [
        127.81,
        -162.88
      ],
      [
        124.94,
        -162.62
      ],
      [
        122.25,
        -162.25
      ],
      [
        119.75,
        -161.75
      ],
      [
        117.12,
        -161.38
      ],
      [
        114.38,
        -161.12
      ],
      [
        111.5,
        -161
      ],
      [
        108.5,
        -161
      ],
      [
        105.62,
        -161.06
      ],
      [
        102.88,
        -161.19
      ],
      [
        100.25,
        -161.38
      ],
      [
        97.75,
        -161.62
      ],
      [
        94.94,
        -161.88
      ],
      [
        91.81,
        -162.12
      ],
      [
        88.38,
        -162.38
      ],
      [
        84.62,
        -162.62
      ],
      [
        81.25,
        -163.56
      ],
      [
        78.25,
        -165.19
      ],
      [
        75.62,
        -167.5
      ],
      [
        73.38,
        -170.5
      ],
      [
        71.56,
        -173.81
      ],
      [
        70.19,
        -177.44
      ],
      [
        69.25,
        -181.38
      ],
      [
        68.75,
        -185.62
      ],
      [
        68.38,
        -189.81
      ],
      [
        68.12,
        -193.94
      ],
      [
        68,
        -198
      ],
      [
        68,
        -202
      ],
      [
        68.69,
        -205.44
      ],
      [
        70.06,
        -208.31
      ],
      [
        72.12,
        -210.62
      ],
      [
        74.88,
        -212.38
      ],
      [
        77,
        -214.56
      ],
      [
        78.5,
        -217.19
      ],
      [
        79.38,
        -220.25
      ],
      [
        79.62,
        -223.75
      ],
      [
        80.75,
        -227.12
      ],
      [
        82.75,
        -230.38
      ],
      [
        85.62,
        -233.5
      ],
      [
        89.38,
        -236.5
      ],
      [
        92.38,
        -239.5
      ],
      [
        94.62,
        -242.5
      ],
      [
        96.12,
        -245.5
      ],
      [
        96.88,
        -248.5
      ],
      [
        98.38,
        -250.69
      ],
      [
        100.62,
        -252.06
      ]
    ]
  },
  {
    "id": "lm_honshu",
    "name": "本州",
    "region": "honshu",
    "x": -41.31,
    "z": -32.81,
    "w": 362.62,
    "d": 243.62,
    "points": [
      [
        105.75,
        -154.62
      ],
      [
        112.25,
        -154.38
      ],
      [
        117.25,
        -153.44
      ],
      [
        120.75,
        -151.81
      ],
      [
        122.75,
        -149.5
      ],
      [
        123.25,
        -146.5
      ],
      [
        123.5,
        -143.12
      ],
      [
        123.5,
        -139.38
      ],
      [
        123.25,
        -135.25
      ],
      [
        122.75,
        -130.75
      ],
      [
        122.44,
        -126.12
      ],
      [
        122.31,
        -121.38
      ],
      [
        122.38,
        -116.5
      ],
      [
        122.62,
        -111.5
      ],
      [
        122.69,
        -106.75
      ],
      [
        122.56,
        -102.25
      ],
      [
        122.25,
        -98
      ],
      [
        121.75,
        -94
      ],
      [
        120.5,
        -90.56
      ],
      [
        118.5,
        -87.69
      ],
      [
        115.75,
        -85.38
      ],
      [
        112.25,
        -83.62
      ],
      [
        109.62,
        -81.25
      ],
      [
        107.88,
        -78.25
      ],
      [
        107,
        -74.62
      ],
      [
        107,
        -70.38
      ],
      [
        107.06,
        -66.06
      ],
      [
        107.19,
        -61.69
      ],
      [
        107.38,
        -57.25
      ],
      [
        107.62,
        -52.75
      ],
      [
        108.5,
        -48.38
      ],
      [
        110,
        -44.12
      ],
      [
        112.12,
        -40
      ],
      [
        114.88,
        -36
      ],
      [
        117.31,
        -32
      ],
      [
        119.44,
        -28
      ],
      [
        121.25,
        -24
      ],
      [
        122.75,
        -20
      ],
      [
        124.81,
        -15.62
      ],
      [
        127.44,
        -10.88
      ],
      [
        130.62,
        -5.75
      ],
      [
        134.38,
        -0.25
      ],
      [
        137.19,
        4.62
      ],
      [
        139.06,
        8.88
      ],
      [
        140,
        12.5
      ],
      [
        140,
        15.5
      ],
      [
        138.56,
        18.12
      ],
      [
        135.69,
        20.38
      ],
      [
        131.38,
        22.25
      ],
      [
        125.62,
        23.75
      ],
      [
        121,
        25.88
      ],
      [
        117.5,
        28.62
      ],
      [
        115.12,
        32
      ],
      [
        113.88,
        36
      ],
      [
        112.31,
        39.94
      ],
      [
        110.44,
        43.81
      ],
      [
        108.25,
        47.62
      ],
      [
        105.75,
        51.38
      ],
      [
        103,
        54.12
      ],
      [
        100,
        55.88
      ],
      [
        96.75,
        56.62
      ],
      [
        93.25,
        56.38
      ],
      [
        90.69,
        54.81
      ],
      [
        89.06,
        51.94
      ],
      [
        88.38,
        47.75
      ],
      [
        88.62,
        42.25
      ],
      [
        88.69,
        37.06
      ],
      [
        88.56,
        32.19
      ],
      [
        88.25,
        27.62
      ],
      [
        87.75,
        23.38
      ],
      [
        86.69,
        20.19
      ],
      [
        85.06,
        18.06
      ],
      [
        82.88,
        17
      ],
      [
        80.12,
        17
      ],
      [
        78.75,
        17.69
      ],
      [
        78.75,
        19.06
      ],
      [
        80.12,
        21.12
      ],
      [
        82.88,
        23.88
      ],
      [
        84.88,
        26.5
      ],
      [
        86.12,
        29
      ],
      [
        86.62,
        31.38
      ],
      [
        86.38,
        33.62
      ],
      [
        85.62,
        35.88
      ],
      [
        84.38,
        38.12
      ],
      [
        82.62,
        40.38
      ],
      [
        80.38,
        42.62
      ],
      [
        78.06,
        44.31
      ],
      [
        75.69,
        45.44
      ],
      [
        73.25,
        46
      ],
      [
        70.75,
        46
      ],
      [
        68.12,
        46.69
      ],
      [
        65.38,
        48.06
      ],
      [
        62.5,
        50.12
      ],
      [
        59.5,
        52.88
      ],
      [
        56.44,
        54.25
      ],
      [
        53.31,
        54.25
      ],
      [
        50.12,
        52.88
      ],
      [
        46.88,
        50.12
      ],
      [
        43.19,
        48
      ],
      [
        39.06,
        46.5
      ],
      [
        34.5,
        45.62
      ],
      [
        29.5,
        45.38
      ],
      [
        25.56,
        46.62
      ],
      [
        22.69,
        49.38
      ],
      [
        20.88,
        53.62
      ],
      [
        20.12,
        59.38
      ],
      [
        18.38,
        63.69
      ],
      [
        15.62,
        66.56
      ],
      [
        11.88,
        68
      ],
      [
        7.12,
        68
      ],
      [
        3.44,
        67.38
      ],
      [
        0.81,
        66.12
      ],
      [
        -0.75,
        64.25
      ],
      [
        -1.25,
        61.75
      ],
      [
        -2.31,
        60
      ],
      [
        -3.94,
        59
      ],
      [
        -6.12,
        58.75
      ],
      [
        -8.88,
        59.25
      ],
      [
        -11.75,
        59.06
      ],
      [
        -14.75,
        58.19
      ],
      [
        -17.88,
        56.62
      ],
      [
        -21.12,
        54.38
      ],
      [
        -24.62,
        52.62
      ],
      [
        -28.38,
        51.38
      ],
      [
        -32.38,
        50.62
      ],
      [
        -36.62,
        50.38
      ],
      [
        -40.62,
        50.19
      ],
      [
        -44.38,
        50.06
      ],
      [
        -47.88,
        50
      ],
      [
        -51.12,
        50
      ],
      [
        -53.31,
        49
      ],
      [
        -54.44,
        47
      ],
      [
        -54.5,
        44
      ],
      [
        -53.5,
        40
      ],
      [
        -53.25,
        37.62
      ],
      [
        -53.75,
        36.88
      ],
      [
        -55,
        37.75
      ],
      [
        -57,
        40.25
      ],
      [
        -58.44,
        43.44
      ],
      [
        -59.31,
        47.31
      ],
      [
        -59.62,
        51.88
      ],
      [
        -59.38,
        57.12
      ],
      [
        -59.12,
        62.56
      ],
      [
        -58.88,
        68.19
      ],
      [
        -58.62,
        74
      ],
      [
        -58.38,
        80
      ],
      [
        -59.31,
        84.5
      ],
      [
        -61.44,
        87.5
      ],
      [
        -64.75,
        89
      ],
      [
        -69.25,
        89
      ],
      [
        -74.06,
        89
      ],
      [
        -79.19,
        89
      ],
      [
        -84.62,
        89
      ],
      [
        -90.38,
        89
      ],
      [
        -94.81,
        87.69
      ],
      [
        -97.94,
        85.06
      ],
      [
        -99.75,
        81.12
      ],
      [
        -100.25,
        75.88
      ],
      [
        -100.56,
        70.62
      ],
      [
        -100.69,
        65.38
      ],
      [
        -100.62,
        60.12
      ],
      [
        -100.38,
        54.88
      ],
      [
        -100,
        50.25
      ],
      [
        -99.5,
        46.25
      ],
      [
        -98.88,
        42.88
      ],
      [
        -98.12,
        40.12
      ],
      [
        -97.69,
        37.5
      ],
      [
        -97.56,
        35
      ],
      [
        -97.75,
        32.62
      ],
      [
        -98.25,
        30.38
      ],
      [
        -98.56,
        29.5
      ],
      [
        -98.69,
        30
      ],
      [
        -98.62,
        31.88
      ],
      [
        -98.38,
        35.12
      ],
      [
        -99.88,
        37.31
      ],
      [
        -103.12,
        38.44
      ],
      [
        -108.12,
        38.5
      ],
      [
        -114.88,
        37.5
      ],
      [
        -120.06,
        36.06
      ],
      [
        -123.69,
        34.19
      ],
      [
        -125.75,
        31.88
      ],
      [
        -126.25,
        29.12
      ],
      [
        -127.38,
        27.75
      ],
      [
        -129.12,
        27.75
      ],
      [
        -131.5,
        29.12
      ],
      [
        -134.5,
        31.88
      ],
      [
        -136.88,
        33.12
      ],
      [
        -138.62,
        32.88
      ],
      [
        -139.75,
        31.12
      ],
      [
        -140.25,
        27.88
      ],
      [
        -141.56,
        25.44
      ],
      [
        -143.69,
        23.81
      ],
      [
        -146.62,
        23
      ],
      [
        -150.38,
        23
      ],
      [
        -153.5,
        23.75
      ],
      [
        -156,
        25.25
      ],
      [
        -157.88,
        27.5
      ],
      [
        -159.12,
        30.5
      ],
      [
        -160.56,
        32.75
      ],
      [
        -162.19,
        34.25
      ],
      [
        -164,
        35
      ],
      [
        -166,
        35
      ],
      [
        -167.62,
        35.88
      ],
      [
        -168.88,
        37.62
      ],
      [
        -169.75,
        40.25
      ],
      [
        -170.25,
        43.75
      ],
      [
        -171.56,
        46.38
      ],
      [
        -173.69,
        48.12
      ],
      [
        -176.62,
        49
      ],
      [
        -180.38,
        49
      ],
      [
        -184.56,
        49
      ],
      [
        -189.19,
        49
      ],
      [
        -194.25,
        49
      ],
      [
        -199.75,
        49
      ],
      [
        -204.81,
        48.81
      ],
      [
        -209.44,
        48.44
      ],
      [
        -213.62,
        47.88
      ],
      [
        -217.38,
        47.12
      ],
      [
        -220.12,
        45.81
      ],
      [
        -221.88,
        43.94
      ],
      [
        -222.62,
        41.5
      ],
      [
        -222.38,
        38.5
      ],
      [
        -221.56,
        35
      ],
      [
        -220.19,
        31
      ],
      [
        -218.25,
        26.5
      ],
      [
        -215.75,
        21.5
      ],
      [
        -213.06,
        16.75
      ],
      [
        -210.19,
        12.25
      ],
      [
        -207.12,
        8
      ],
      [
        -203.88,
        4
      ],
      [
        -201.31,
        -0.19
      ],
      [
        -199.44,
        -4.56
      ],
      [
        -198.25,
        -9.12
      ],
      [
        -197.75,
        -13.88
      ],
      [
        -196,
        -17.44
      ],
      [
        -193,
        -19.81
      ],
      [
        -188.75,
        -21
      ],
      [
        -183.25,
        -21
      ],
      [
        -178.56,
        -21.69
      ],
      [
        -174.69,
        -23.06
      ],
      [
        -171.62,
        -25.12
      ],
      [
        -169.38,
        -27.88
      ],
      [
        -167.06,
        -29.94
      ],
      [
        -164.69,
        -31.31
      ],
      [
        -162.25,
        -32
      ],
      [
        -159.75,
        -32
      ],
      [
        -157.62,
        -31.31
      ],
      [
        -155.88,
        -29.94
      ],
      [
        -154.5,
        -27.88
      ],
      [
        -153.5,
        -25.12
      ],
      [
        -151.44,
        -23.06
      ],
      [
        -148.31,
        -21.69
      ],
      [
        -144.12,
        -21
      ],
      [
        -138.88,
        -21
      ],
      [
        -134.12,
        -21
      ],
      [
        -129.88,
        -21
      ],
      [
        -126.12,
        -21
      ],
      [
        -122.88,
        -21
      ],
      [
        -119.12,
        -21
      ],
      [
        -114.88,
        -21
      ],
      [
        -110.12,
        -21
      ],
      [
        -104.88,
        -21
      ],
      [
        -99.88,
        -20.69
      ],
      [
        -95.12,
        -20.06
      ],
      [
        -90.62,
        -19.12
      ],
      [
        -86.38,
        -17.88
      ],
      [
        -83.06,
        -17.75
      ],
      [
        -80.69,
        -18.75
      ],
      [
        -79.25,
        -20.88
      ],
      [
        -78.75,
        -24.12
      ],
      [
        -77.94,
        -27.31
      ],
      [
        -76.81,
        -30.44
      ],
      [
        -75.38,
        -33.5
      ],
      [
        -73.62,
        -36.5
      ],
      [
        -71.44,
        -39.38
      ],
      [
        -68.81,
        -42.12
      ],
      [
        -65.75,
        -44.75
      ],
      [
        -62.25,
        -47.25
      ],
      [
        -59.62,
        -50.81
      ],
      [
        -57.88,
        -55.44
      ],
      [
        -57,
        -61.12
      ],
      [
        -57,
        -67.88
      ],
      [
        -56.38,
        -73.31
      ],
      [
        -55.12,
        -77.44
      ],
      [
        -53.25,
        -80.25
      ],
      [
        -50.75,
        -81.75
      ],
      [
        -48.5,
        -81.88
      ],
      [
        -46.5,
        -80.62
      ],
      [
        -44.75,
        -78
      ],
      [
        -43.25,
        -74
      ],
      [
        -40.5,
        -71
      ],
      [
        -36.5,
        -69
      ],
      [
        -31.25,
        -68
      ],
      [
        -24.75,
        -68
      ],
      [
        -17.94,
        -68.06
      ],
      [
        -10.81,
        -68.19
      ],
      [
        -3.38,
        -68.38
      ],
      [
        4.38,
        -68.62
      ],
      [
        10.81,
        -69.31
      ],
      [
        15.94,
        -70.44
      ],
      [
        19.75,
        -72
      ],
      [
        22.25,
        -74
      ],
      [
        24.12,
        -76.88
      ],
      [
        25.38,
        -80.62
      ],
      [
        26,
        -85.25
      ],
      [
        26,
        -90.75
      ],
      [
        26.75,
        -95.19
      ],
      [
        28.25,
        -98.56
      ],
      [
        30.5,
        -100.88
      ],
      [
        33.5,
        -102.12
      ],
      [
        35.88,
        -103.56
      ],
      [
        37.62,
        -105.19
      ],
      [
        38.75,
        -107
      ],
      [
        39.25,
        -109
      ],
      [
        38.94,
        -110.62
      ],
      [
        37.81,
        -111.88
      ],
      [
        35.88,
        -112.75
      ],
      [
        33.12,
        -113.25
      ],
      [
        31.12,
        -114.19
      ],
      [
        29.88,
        -115.56
      ],
      [
        29.38,
        -117.38
      ],
      [
        29.62,
        -119.62
      ],
      [
        30.44,
        -121.38
      ],
      [
        31.81,
        -122.62
      ],
      [
        33.75,
        -123.38
      ],
      [
        36.25,
        -123.62
      ],
      [
        38.19,
        -124.94
      ],
      [
        39.56,
        -127.31
      ],
      [
        40.38,
        -130.75
      ],
      [
        40.62,
        -135.25
      ],
      [
        41.81,
        -138.75
      ],
      [
        43.94,
        -141.25
      ],
      [
        47,
        -142.75
      ],
      [
        51,
        -143.25
      ],
      [
        55.69,
        -144.38
      ],
      [
        61.06,
        -146.12
      ],
      [
        67.12,
        -148.5
      ],
      [
        73.88,
        -151.5
      ],
      [
        79.38,
        -153.12
      ],
      [
        83.62,
        -153.38
      ],
      [
        86.62,
        -152.25
      ],
      [
        88.38,
        -149.75
      ],
      [
        90,
        -147.69
      ],
      [
        91.5,
        -146.06
      ],
      [
        92.88,
        -144.88
      ],
      [
        94.12,
        -144.12
      ],
      [
        95.19,
        -144
      ],
      [
        96.06,
        -144.5
      ],
      [
        96.75,
        -145.62
      ],
      [
        97.25,
        -147.38
      ],
      [
        97.5,
        -149
      ],
      [
        97.5,
        -150.5
      ],
      [
        97.25,
        -151.88
      ],
      [
        96.75,
        -153.12
      ],
      [
        98,
        -154
      ],
      [
        101,
        -154.5
      ]
    ]
  },
  {
    "id": "lm_shikoku",
    "name": "四国",
    "region": "shikoku",
    "x": -147.12,
    "z": 63.66,
    "w": 71.75,
    "d": 39.31,
    "points": [
      [
        -111.62,
        50.75
      ],
      [
        -111.38,
        55.25
      ],
      [
        -111.25,
        59.88
      ],
      [
        -111.25,
        64.62
      ],
      [
        -111.38,
        69.5
      ],
      [
        -111.62,
        74.5
      ],
      [
        -112.69,
        78.38
      ],
      [
        -114.56,
        81.12
      ],
      [
        -117.25,
        82.75
      ],
      [
        -120.75,
        83.25
      ],
      [
        -124.06,
        83.31
      ],
      [
        -127.19,
        82.94
      ],
      [
        -130.12,
        82.12
      ],
      [
        -132.88,
        80.88
      ],
      [
        -135.81,
        80.12
      ],
      [
        -138.94,
        79.88
      ],
      [
        -142.25,
        80.12
      ],
      [
        -145.75,
        80.88
      ],
      [
        -149.5,
        81.44
      ],
      [
        -153.5,
        81.81
      ],
      [
        -157.75,
        82
      ],
      [
        -162.25,
        82
      ],
      [
        -166.5,
        81.94
      ],
      [
        -170.5,
        81.81
      ],
      [
        -174.25,
        81.62
      ],
      [
        -177.75,
        81.38
      ],
      [
        -180.38,
        80
      ],
      [
        -182.12,
        77.5
      ],
      [
        -183,
        73.88
      ],
      [
        -183,
        69.12
      ],
      [
        -182.81,
        64.94
      ],
      [
        -182.44,
        61.31
      ],
      [
        -181.88,
        58.25
      ],
      [
        -181.12,
        55.75
      ],
      [
        -179.44,
        53.88
      ],
      [
        -176.81,
        52.62
      ],
      [
        -173.25,
        52
      ],
      [
        -168.75,
        52
      ],
      [
        -164.44,
        51.5
      ],
      [
        -160.31,
        50.5
      ],
      [
        -156.38,
        49
      ],
      [
        -152.62,
        47
      ],
      [
        -148.56,
        45.5
      ],
      [
        -144.19,
        44.5
      ],
      [
        -139.5,
        44
      ],
      [
        -134.5,
        44
      ],
      [
        -129.81,
        44
      ],
      [
        -125.44,
        44
      ],
      [
        -121.38,
        44
      ],
      [
        -117.62,
        44
      ],
      [
        -114.75,
        45.12
      ],
      [
        -112.75,
        47.38
      ]
    ]
  },
  {
    "id": "lm_kyushu",
    "name": "九州",
    "region": "kyushu",
    "x": -219.5,
    "z": 86,
    "w": 85,
    "d": 97.24,
    "points": [
      [
        -221.25,
        41.12
      ],
      [
        -216.75,
        43.88
      ],
      [
        -212.62,
        46.19
      ],
      [
        -208.88,
        48.06
      ],
      [
        -205.5,
        49.5
      ],
      [
        -202.5,
        50.5
      ],
      [
        -200.06,
        52.19
      ],
      [
        -198.19,
        54.56
      ],
      [
        -196.88,
        57.62
      ],
      [
        -196.12,
        61.38
      ],
      [
        -195.56,
        64.88
      ],
      [
        -195.19,
        68.12
      ],
      [
        -195,
        71.12
      ],
      [
        -195,
        73.88
      ],
      [
        -193.88,
        76.31
      ],
      [
        -191.62,
        78.44
      ],
      [
        -188.25,
        80.25
      ],
      [
        -183.75,
        81.75
      ],
      [
        -180.38,
        83.5
      ],
      [
        -178.12,
        85.5
      ],
      [
        -177,
        87.75
      ],
      [
        -177,
        90.25
      ],
      [
        -177.44,
        93
      ],
      [
        -178.31,
        96
      ],
      [
        -179.62,
        99.25
      ],
      [
        -181.38,
        102.75
      ],
      [
        -182.25,
        106.25
      ],
      [
        -182.25,
        109.75
      ],
      [
        -181.38,
        113.25
      ],
      [
        -179.62,
        116.75
      ],
      [
        -178.81,
        119.62
      ],
      [
        -178.94,
        121.88
      ],
      [
        -180,
        123.5
      ],
      [
        -182,
        124.5
      ],
      [
        -184.75,
        125.25
      ],
      [
        -188.25,
        125.75
      ],
      [
        -192.5,
        126
      ],
      [
        -197.5,
        126
      ],
      [
        -201.31,
        125.12
      ],
      [
        -203.94,
        123.38
      ],
      [
        -204.2,
        120.75
      ],
      [
        -204.35,
        117.6
      ],
      [
        -205.2,
        115.2
      ],
      [
        -206.7,
        113.8
      ],
      [
        -208.6,
        113.4
      ],
      [
        -210.6,
        114
      ],
      [
        -212,
        116.1
      ],
      [
        -212.6,
        119.8
      ],
      [
        -212.7,
        123.6
      ],
      [
        -212.4,
        127
      ],
      [
        -212.6,
        130.2
      ],
      [
        -213.81,
        132.81
      ],
      [
        -215.75,
        134.38
      ],
      [
        -218.25,
        134.62
      ],
      [
        -221,
        134.12
      ],
      [
        -224,
        132.88
      ],
      [
        -227.25,
        130.88
      ],
      [
        -230.75,
        128.12
      ],
      [
        -233.38,
        124.69
      ],
      [
        -235.12,
        120.56
      ],
      [
        -236,
        115.75
      ],
      [
        -236,
        110.25
      ],
      [
        -236.75,
        105.56
      ],
      [
        -238.25,
        101.69
      ],
      [
        -240.5,
        98.62
      ],
      [
        -243.5,
        96.38
      ],
      [
        -246.62,
        94.62
      ],
      [
        -249.88,
        93.38
      ],
      [
        -253.25,
        92.62
      ],
      [
        -256.75,
        92.38
      ],
      [
        -259.38,
        90.94
      ],
      [
        -261.12,
        88.31
      ],
      [
        -262,
        84.5
      ],
      [
        -262,
        79.5
      ],
      [
        -262,
        74.44
      ],
      [
        -262,
        69.31
      ],
      [
        -262,
        64.12
      ],
      [
        -262,
        58.88
      ],
      [
        -261,
        54.75
      ],
      [
        -259,
        51.75
      ],
      [
        -256,
        49.88
      ],
      [
        -252,
        49.12
      ],
      [
        -248.44,
        47.94
      ],
      [
        -245.31,
        46.31
      ],
      [
        -242.62,
        44.25
      ],
      [
        -240.38,
        41.75
      ],
      [
        -238.12,
        39.81
      ],
      [
        -235.88,
        38.44
      ],
      [
        -233.62,
        37.62
      ],
      [
        -231.38,
        37.38
      ],
      [
        -228.56,
        37.88
      ],
      [
        -225.19,
        39.12
      ]
    ]
  },
  {
    "id": "lm_sakurajima_isle",
    "name": "桜島",
    "region": "kyushu",
    "x": -207.8,
    "z": 127.6,
    "w": 4.6,
    "d": 4.4,
    "points": [
      [
        -205.5,
        128.2
      ],
      [
        -206,
        129.1
      ],
      [
        -206.8,
        129.7
      ],
      [
        -207.8,
        129.9
      ],
      [
        -209,
        129.5
      ],
      [
        -209.8,
        128.7
      ],
      [
        -210.1,
        127.6
      ],
      [
        -209.7,
        126.4
      ],
      [
        -208.9,
        125.6
      ],
      [
        -207.7,
        125.3
      ],
      [
        -206.6,
        125.7
      ],
      [
        -205.8,
        126.7
      ]
    ]
  },
  {
    "id": "lm_sado",
    "name": "佐渡島",
    "region": "chubu",
    "x": -8.43,
    "z": -72,
    "w": 13.37,
    "d": 16,
    "points": [
      [
        -11,
        -80
      ],
      [
        -7,
        -80
      ],
      [
        -4.12,
        -79.5
      ],
      [
        -2.38,
        -78.5
      ],
      [
        -1.75,
        -77
      ],
      [
        -2.25,
        -75
      ],
      [
        -2.5,
        -73
      ],
      [
        -2.5,
        -71
      ],
      [
        -2.25,
        -69
      ],
      [
        -1.75,
        -67
      ],
      [
        -2.25,
        -65.5
      ],
      [
        -3.75,
        -64.5
      ],
      [
        -6.25,
        -64
      ],
      [
        -9.75,
        -64
      ],
      [
        -12.19,
        -64.5
      ],
      [
        -13.56,
        -65.5
      ],
      [
        -13.88,
        -67
      ],
      [
        -13.12,
        -69
      ],
      [
        -12.88,
        -71
      ],
      [
        -13.12,
        -73
      ],
      [
        -13.88,
        -75
      ],
      [
        -15.12,
        -77
      ],
      [
        -15.06,
        -78.5
      ],
      [
        -13.69,
        -79.5
      ]
    ]
  },
  {
    "id": "lm_awaji",
    "name": "淡路島",
    "region": "kansai",
    "x": -118.78,
    "z": 39.28,
    "w": 11,
    "d": 11.15,
    "points": [
      [
        -113.4,
        41.58
      ],
      [
        -114.58,
        43.09
      ],
      [
        -115.95,
        44.13
      ],
      [
        -117.51,
        44.7
      ],
      [
        -119.07,
        44.85
      ],
      [
        -120.62,
        44.58
      ],
      [
        -122.2,
        43.95
      ],
      [
        -123.78,
        42.97
      ],
      [
        -124.28,
        41.53
      ],
      [
        -123.69,
        39.62
      ],
      [
        -123.14,
        37.86
      ],
      [
        -122.62,
        36.24
      ],
      [
        -121.62,
        34.95
      ],
      [
        -120.12,
        33.99
      ],
      [
        -118.51,
        33.7
      ],
      [
        -116.8,
        34.09
      ],
      [
        -115.62,
        35.1
      ],
      [
        -114.99,
        36.73
      ],
      [
        -114.2,
        38.36
      ],
      [
        -113.28,
        40
      ]
    ]
  },
  {
    "id": "lm_shodoshima",
    "name": "小豆島",
    "region": "shikoku",
    "x": -125.56,
    "z": 39.42,
    "w": 10.62,
    "d": 8.98,
    "points": [
      [
        -120.25,
        39.12
      ],
      [
        -120.82,
        40.62
      ],
      [
        -121.72,
        41.87
      ],
      [
        -122.95,
        42.88
      ],
      [
        -124.37,
        43.54
      ],
      [
        -125.96,
        43.84
      ],
      [
        -127.67,
        43.91
      ],
      [
        -129.48,
        43.74
      ],
      [
        -130.48,
        42.88
      ],
      [
        -130.66,
        41.34
      ],
      [
        -130.79,
        39.88
      ],
      [
        -130.87,
        38.51
      ],
      [
        -130.34,
        37.24
      ],
      [
        -129.21,
        36.07
      ],
      [
        -127.77,
        35.3
      ],
      [
        -126.04,
        34.93
      ],
      [
        -124.56,
        35.21
      ],
      [
        -123.35,
        36.13
      ],
      [
        -122.04,
        37.04
      ],
      [
        -120.66,
        37.93
      ]
    ]
  },
  {
    "id": "lm_omishima",
    "name": "大三島",
    "region": "shikoku",
    "x": -161.81,
    "z": 46.61,
    "w": 10.69,
    "d": 8.88,
    "points": [
      [
        -156.47,
        48.03
      ],
      [
        -157.44,
        49.29
      ],
      [
        -158.66,
        50.22
      ],
      [
        -160.11,
        50.83
      ],
      [
        -161.62,
        51.05
      ],
      [
        -163.21,
        50.88
      ],
      [
        -164.82,
        50.44
      ],
      [
        -166.48,
        49.74
      ],
      [
        -167.16,
        48.62
      ],
      [
        -166.87,
        47.09
      ],
      [
        -166.57,
        45.67
      ],
      [
        -166.25,
        44.33
      ],
      [
        -165.38,
        43.27
      ],
      [
        -163.98,
        42.48
      ],
      [
        -162.4,
        42.17
      ],
      [
        -160.67,
        42.33
      ],
      [
        -159.37,
        43.03
      ],
      [
        -158.5,
        44.26
      ],
      [
        -157.55,
        45.51
      ],
      [
        -156.5,
        46.77
      ]
    ]
  },
  {
    "id": "lm_koshiki",
    "name": "甑島",
    "region": "kyushu",
    "x": -244.89,
    "z": 107.76,
    "w": 10.29,
    "d": 11,
    "points": [
      [
        -240.07,
        110.35
      ],
      [
        -241.32,
        111.74
      ],
      [
        -242.7,
        112.7
      ],
      [
        -244.2,
        113.23
      ],
      [
        -245.65,
        113.26
      ],
      [
        -247.06,
        112.81
      ],
      [
        -248.42,
        112.03
      ],
      [
        -249.73,
        110.92
      ],
      [
        -250.04,
        109.45
      ],
      [
        -249.35,
        107.62
      ],
      [
        -248.66,
        105.91
      ],
      [
        -248,
        104.33
      ],
      [
        -246.91,
        103.16
      ],
      [
        -245.39,
        102.41
      ],
      [
        -243.86,
        102.26
      ],
      [
        -242.31,
        102.73
      ],
      [
        -241.32,
        103.78
      ],
      [
        -240.87,
        105.42
      ],
      [
        -240.35,
        107.09
      ],
      [
        -239.75,
        108.8
      ]
    ]
  },
  {
    "id": "lm_amakusa",
    "name": "天草諸島",
    "region": "kyushu",
    "x": -244.97,
    "z": 86.19,
    "w": 10.96,
    "d": 10.39,
    "points": [
      [
        -239.9,
        89.34
      ],
      [
        -241.3,
        90.47
      ],
      [
        -242.81,
        91.16
      ],
      [
        -244.43,
        91.39
      ],
      [
        -245.97,
        91.2
      ],
      [
        -247.44,
        90.59
      ],
      [
        -248.85,
        89.67
      ],
      [
        -250.21,
        88.43
      ],
      [
        -250.45,
        87
      ],
      [
        -249.59,
        85.37
      ],
      [
        -248.76,
        83.87
      ],
      [
        -247.97,
        82.48
      ],
      [
        -246.76,
        81.53
      ],
      [
        -245.13,
        81
      ],
      [
        -243.51,
        81.09
      ],
      [
        -241.9,
        81.78
      ],
      [
        -240.92,
        82.94
      ],
      [
        -240.55,
        84.56
      ],
      [
        -240.08,
        86.22
      ],
      [
        -239.49,
        87.92
      ]
    ]
  },
  {
    "id": "lm_amami",
    "name": "奄美大島",
    "region": "okinawa",
    "x": -215.53,
    "z": 147.5,
    "w": 12.02,
    "d": 10.71,
    "points": [
      [
        -209.52,
        146.43
      ],
      [
        -209.99,
        148.25
      ],
      [
        -210.88,
        149.79
      ],
      [
        -212.2,
        151.04
      ],
      [
        -213.72,
        151.96
      ],
      [
        -215.44,
        152.53
      ],
      [
        -217.35,
        152.83
      ],
      [
        -219.45,
        152.86
      ],
      [
        -220.66,
        151.95
      ],
      [
        -220.98,
        150.11
      ],
      [
        -221.27,
        148.41
      ],
      [
        -221.54,
        146.84
      ],
      [
        -221.15,
        145.29
      ],
      [
        -220.08,
        143.76
      ],
      [
        -218.58,
        142.71
      ],
      [
        -216.64,
        142.15
      ],
      [
        -214.95,
        142.36
      ],
      [
        -213.51,
        143.35
      ],
      [
        -211.91,
        144.26
      ],
      [
        -210.16,
        145.1
      ]
    ]
  },
  {
    "id": "lm_yoron",
    "name": "与論島",
    "region": "okinawa",
    "x": -215.69,
    "z": 165.42,
    "w": 9.74,
    "d": 9.17,
    "points": [
      [
        -210.82,
        166.3
      ],
      [
        -211.6,
        167.7
      ],
      [
        -212.62,
        168.81
      ],
      [
        -213.87,
        169.62
      ],
      [
        -215.24,
        170
      ],
      [
        -216.73,
        169.96
      ],
      [
        -218.25,
        169.66
      ],
      [
        -219.83,
        169.09
      ],
      [
        -220.56,
        168.01
      ],
      [
        -220.47,
        166.4
      ],
      [
        -220.34,
        164.89
      ],
      [
        -220.17,
        163.47
      ],
      [
        -219.46,
        162.29
      ],
      [
        -218.21,
        161.36
      ],
      [
        -216.79,
        160.87
      ],
      [
        -215.18,
        160.83
      ],
      [
        -213.91,
        161.4
      ],
      [
        -212.99,
        162.58
      ],
      [
        -212,
        163.78
      ],
      [
        -210.95,
        164.99
      ]
    ]
  },
  {
    "id": "lm_okinawa",
    "name": "沖縄本島",
    "region": "okinawa",
    "x": -235.5,
    "z": 173.38,
    "w": 25,
    "d": 41.25,
    "points": [
      [
        -231.75,
        152.75
      ],
      [
        -228.25,
        153.25
      ],
      [
        -225.62,
        154.88
      ],
      [
        -223.88,
        157.62
      ],
      [
        -223,
        161.5
      ],
      [
        -223,
        166.5
      ],
      [
        -223,
        171.5
      ],
      [
        -223,
        176.5
      ],
      [
        -223,
        181.5
      ],
      [
        -223,
        186.5
      ],
      [
        -223.88,
        190.25
      ],
      [
        -225.62,
        192.75
      ],
      [
        -228.25,
        194
      ],
      [
        -231.75,
        194
      ],
      [
        -234.44,
        193.25
      ],
      [
        -236.31,
        191.75
      ],
      [
        -237.38,
        189.5
      ],
      [
        -237.62,
        186.5
      ],
      [
        -238.44,
        184.19
      ],
      [
        -239.81,
        182.56
      ],
      [
        -241.75,
        181.62
      ],
      [
        -244.25,
        181.38
      ],
      [
        -246.12,
        180.5
      ],
      [
        -247.38,
        179
      ],
      [
        -248,
        176.88
      ],
      [
        -248,
        174.12
      ],
      [
        -247.38,
        171.94
      ],
      [
        -246.12,
        170.31
      ],
      [
        -244.25,
        169.25
      ],
      [
        -241.75,
        168.75
      ],
      [
        -239.81,
        167.38
      ],
      [
        -238.44,
        165.12
      ],
      [
        -237.62,
        162
      ],
      [
        -237.38,
        158
      ],
      [
        -236.31,
        155.12
      ],
      [
        -234.44,
        153.38
      ]
    ]
  },
  {
    "id": "lm_kumejima",
    "name": "久米島",
    "region": "okinawa",
    "x": -251.94,
    "z": 176.24,
    "w": 10.39,
    "d": 9.27,
    "points": [
      [
        -246.86,
        178.16
      ],
      [
        -247.93,
        179.37
      ],
      [
        -249.18,
        180.24
      ],
      [
        -250.63,
        180.77
      ],
      [
        -252.1,
        180.87
      ],
      [
        -253.61,
        180.52
      ],
      [
        -255.1,
        179.91
      ],
      [
        -256.59,
        179.04
      ],
      [
        -257.13,
        177.82
      ],
      [
        -256.72,
        176.26
      ],
      [
        -256.29,
        174.8
      ],
      [
        -255.82,
        173.45
      ],
      [
        -254.87,
        172.44
      ],
      [
        -253.41,
        171.78
      ],
      [
        -251.87,
        171.6
      ],
      [
        -250.22,
        171.89
      ],
      [
        -249.04,
        172.72
      ],
      [
        -248.33,
        174.06
      ],
      [
        -247.56,
        175.44
      ],
      [
        -246.74,
        176.85
      ]
    ]
  },
  {
    "id": "lm_miyako",
    "name": "宮古島",
    "region": "okinawa",
    "x": -251.55,
    "z": 194.22,
    "w": 10.82,
    "d": 9.36,
    "points": [
      [
        -246.14,
        193.93
      ],
      [
        -246.72,
        195.48
      ],
      [
        -247.63,
        196.78
      ],
      [
        -248.88,
        197.84
      ],
      [
        -250.32,
        198.52
      ],
      [
        -251.94,
        198.83
      ],
      [
        -253.68,
        198.9
      ],
      [
        -255.52,
        198.71
      ],
      [
        -256.54,
        197.8
      ],
      [
        -256.74,
        196.19
      ],
      [
        -256.88,
        194.67
      ],
      [
        -256.96,
        193.24
      ],
      [
        -256.44,
        191.92
      ],
      [
        -255.28,
        190.71
      ],
      [
        -253.82,
        189.91
      ],
      [
        -252.06,
        189.54
      ],
      [
        -250.55,
        189.83
      ],
      [
        -249.31,
        190.8
      ],
      [
        -247.98,
        191.75
      ],
      [
        -246.56,
        192.68
      ]
    ]
  },
  {
    "id": "lm_ishigaki",
    "name": "石垣島",
    "region": "okinawa",
    "x": -266.19,
    "z": 194.12,
    "w": 11.99,
    "d": 9.66,
    "points": [
      [
        -260.19,
        195.77
      ],
      [
        -261.28,
        197.15
      ],
      [
        -262.65,
        198.13
      ],
      [
        -264.29,
        198.73
      ],
      [
        -265.99,
        198.95
      ],
      [
        -267.74,
        198.8
      ],
      [
        -269.55,
        198.36
      ],
      [
        -271.44,
        197.62
      ],
      [
        -272.18,
        196.41
      ],
      [
        -271.78,
        194.72
      ],
      [
        -271.41,
        193.16
      ],
      [
        -271.07,
        191.74
      ],
      [
        -270.14,
        190.56
      ],
      [
        -268.61,
        189.64
      ],
      [
        -266.88,
        189.29
      ],
      [
        -264.94,
        189.52
      ],
      [
        -263.51,
        190.32
      ],
      [
        -262.59,
        191.69
      ],
      [
        -261.51,
        193.05
      ],
      [
        -260.26,
        194.4
      ]
    ]
  },
  {
    "id": "lm_honolulu",
    "name": "ホノルル・オアフ島",
    "region": "overseas",
    "x": 202.4,
    "z": 122.31,
    "w": 17.14,
    "d": 14.39,
    "points": [
      [
        210.97,
        120.98
      ],
      [
        210.5,
        123.05
      ],
      [
        209.46,
        124.82
      ],
      [
        207.85,
        126.3
      ],
      [
        206.1,
        127.52
      ],
      [
        204.21,
        128.47
      ],
      [
        202.16,
        129.13
      ],
      [
        199.93,
        129.5
      ],
      [
        197.66,
        129.41
      ],
      [
        195.33,
        128.84
      ],
      [
        194.16,
        127.49
      ],
      [
        194.16,
        125.36
      ],
      [
        194.04,
        123.44
      ],
      [
        193.83,
        121.73
      ],
      [
        194.15,
        119.94
      ],
      [
        195,
        118.06
      ],
      [
        196.5,
        116.6
      ],
      [
        198.64,
        115.53
      ],
      [
        200.85,
        115.11
      ],
      [
        203.12,
        115.32
      ],
      [
        204.98,
        116.02
      ],
      [
        206.44,
        117.21
      ],
      [
        208.17,
        118.34
      ],
      [
        210.19,
        119.41
      ]
    ]
  }
];

  var waterways = [
  {
    "id": "rv_ishikari",
    "name": "石狩川",
    "kind": "river",
    "width": 1.6,
    "points": [
      [
        139,
        -206
      ],
      [
        126,
        -198
      ],
      [
        116,
        -191
      ],
      [
        104,
        -184
      ],
      [
        91,
        -181
      ]
    ]
  },
  {
    "id": "rv_kitakami",
    "name": "北上川",
    "kind": "river",
    "width": 1.5,
    "points": [
      [
        106,
        -126
      ],
      [
        104,
        -110
      ],
      [
        104,
        -95
      ],
      [
        108,
        -86
      ]
    ]
  },
  {
    "id": "rv_tone",
    "name": "利根川",
    "kind": "river",
    "width": 1.8,
    "points": [
      [
        33,
        -43
      ],
      [
        52,
        -31
      ],
      [
        74,
        -22
      ],
      [
        96,
        -10
      ],
      [
        115,
        2
      ],
      [
        134,
        14
      ]
    ]
  },
  {
    "id": "rv_ara",
    "name": "荒川・隅田川",
    "kind": "river",
    "width": 1.4,
    "points": [
      [
        32,
        -12
      ],
      [
        50,
        -8
      ],
      [
        67,
        4
      ],
      [
        79,
        20
      ]
    ]
  },
  {
    "id": "rv_shinano",
    "name": "信濃川",
    "kind": "river",
    "width": 1.7,
    "points": [
      [
        -16,
        -34
      ],
      [
        0,
        -45
      ],
      [
        16,
        -56
      ],
      [
        28,
        -70
      ]
    ]
  },
  {
    "id": "rv_kiso",
    "name": "木曽川",
    "kind": "river",
    "width": 1.5,
    "points": [
      [
        -26,
        -6
      ],
      [
        -38,
        8
      ],
      [
        -46,
        20
      ],
      [
        -54,
        34
      ]
    ]
  },
  {
    "id": "rv_yodo",
    "name": "淀川",
    "kind": "river",
    "width": 1.6,
    "points": [
      [
        -72,
        18
      ],
      [
        -82,
        24
      ],
      [
        -91,
        29
      ],
      [
        -98,
        35
      ]
    ]
  },
  {
    "id": "rv_yoshino",
    "name": "吉野川",
    "kind": "river",
    "width": 1.4,
    "points": [
      [
        -158,
        60
      ],
      [
        -142,
        60
      ],
      [
        -126,
        61
      ],
      [
        -113,
        60
      ]
    ]
  },
  {
    "id": "rv_chikugo",
    "name": "筑後川",
    "kind": "river",
    "width": 1.4,
    "points": [
      [
        -207,
        74
      ],
      [
        -222,
        74
      ],
      [
        -234,
        78
      ],
      [
        -240,
        84
      ]
    ]
  },
  {
    "id": "lk_biwa",
    "name": "琵琶湖",
    "kind": "lake",
    "points": [
      [
        -74,
        4
      ],
      [
        -66,
        8
      ],
      [
        -66,
        17
      ],
      [
        -74,
        21
      ],
      [
        -79,
        13
      ]
    ]
  },
  {
    "id": "lk_kasumi",
    "name": "霞ヶ浦",
    "kind": "lake",
    "points": [
      [
        102,
        -16
      ],
      [
        112,
        -14
      ],
      [
        115,
        -7
      ],
      [
        107,
        -3
      ],
      [
        99,
        -9
      ]
    ]
  },
  {
    "id": "lk_inawashiro",
    "name": "猪苗代湖",
    "kind": "lake",
    "points": [
      [
        65,
        -76
      ],
      [
        71,
        -74
      ],
      [
        71,
        -68
      ],
      [
        64,
        -69
      ]
    ]
  }
];

  var urbanZones = [
  {
    "name": "東京・新宿・品川・上野・浅草",
    "x": 54,
    "z": 0.4,
    "w": 46.8,
    "d": 38.2
  },
  {
    "name": "品川・六本木・恵比寿・お台場",
    "x": 54.2,
    "z": 25.2,
    "w": 47.2,
    "d": 14.4
  },
  {
    "name": "横浜・川崎",
    "x": 59.8,
    "z": 39.2,
    "w": 22.4,
    "d": 10
  },
  {
    "name": "千葉・船橋・幕張",
    "x": 96.4,
    "z": 12.6,
    "w": 24.4,
    "d": 8.6
  },
  {
    "name": "名古屋・一宮",
    "x": -44.46,
    "z": 26.64,
    "w": 22.68,
    "d": 17.28
  },
  {
    "name": "京都・嵐山",
    "x": -90.72,
    "z": 14.4,
    "w": 28.8,
    "d": 12.96
  },
  {
    "name": "大阪・吹田・門真・堺",
    "x": -91.44,
    "z": 31.32,
    "w": 17.28,
    "d": 25.2
  },
  {
    "name": "神戸・有馬",
    "x": -108.54,
    "z": 26.28,
    "w": 11.88,
    "d": 15.12
  },
  {
    "name": "金沢・茶屋街",
    "x": -50.4,
    "z": -39.6,
    "w": 10.8,
    "d": 15.84
  },
  {
    "name": "広島",
    "x": -176.4,
    "z": 28.8,
    "w": 14.4,
    "d": 12.96
  },
  {
    "name": "福岡・北九州・門司",
    "x": -219.96,
    "z": 58.86,
    "w": 35.28,
    "d": 20.52
  },
  {
    "name": "仙台・塩竈",
    "x": 89.46,
    "z": -83.16,
    "w": 16.92,
    "d": 13.68
  },
  {
    "name": "札幌・手稲",
    "x": 102.96,
    "z": -190.8,
    "w": 18.72,
    "d": 14.4
  }
];

  var byId = Object.create(null);
  var adj = Object.create(null);
  var edgeKindMap = Object.create(null);
  var propertyNodes = [];
  var propertyById = Object.create(null);

  for (var i = 0; i < nodes.length; i++) {
    var n = nodes[i];
    byId[n.id] = n;
    adj[n.id] = [];
    if (n.type === 'property') {
      propertyNodes.push(n);
      if (Array.isArray(n.properties)) {
        for (var p = 0; p < n.properties.length; p++) {
          var prop = n.properties[p];
          propertyById[prop.id] = {
            id: prop.id,
            name: prop.name,
            category: prop.category,
            price: prop.price,
            rate: prop.rate,
            stationId: n.id,
            stationName: n.name
          };
        }
      }
    }
  }

  function edgeKey(a, b) {
    return a < b ? a + '|' + b : b + '|' + a;
  }

  var revAdj = {};
  for (var ri = 0; ri < nodes.length; ri++) {
    revAdj[nodes[ri].id] = [];
  }

  for (var e = 0; e < edges.length; e++) {
    var edge = edges[e];
    if (adj[edge.a] && adj[edge.b]) {
      if (adj[edge.a].indexOf(edge.b) === -1) adj[edge.a].push(edge.b);
      if (revAdj[edge.b] && revAdj[edge.b].indexOf(edge.a) === -1) revAdj[edge.b].push(edge.a);
      if (!edge.oneWay) {
        if (adj[edge.b].indexOf(edge.a) === -1) adj[edge.b].push(edge.a);
        if (revAdj[edge.a] && revAdj[edge.a].indexOf(edge.b) === -1) revAdj[edge.a].push(edge.b);
      }
      edgeKindMap[edgeKey(edge.a, edge.b)] = edge.kind;
    }
  }

  function getEdgeKind(a, b) {
    if (!a || !b) return null;
    return edgeKindMap[edgeKey(a, b)] || null;
  }

  function getPropertyById(propId) {
    return propertyById[propId] || null;
  }

  var galaxyNodes = [];
  var bombirasNodes = [];
  for (var zi = 0; zi < nodes.length; zi++) {
    if (nodes[zi].region === 'galaxy') galaxyNodes.push(nodes[zi]);
    else if (nodes[zi].region === 'bombiras') bombirasNodes.push(nodes[zi]);
  }
  function getZone(nodeId) {
    var nd = byId[nodeId];
    if (!nd) return 'earth';
    if (nd.region === 'galaxy') return 'galaxy';
    if (nd.region === 'bombiras') return 'bombiras';
    return 'earth';
  }

  Momo.MapData = {
    gridStep: GRID_STEP,
    nodes: nodes,
    edges: edges,
    byId: byId,
    adj: adj,
    revAdj: revAdj,
    landmarks: landmarks,
    landmasses: landmasses,
    waterways: waterways,
    urbanZones: urbanZones,
    propertyNodes: propertyNodes,
    galaxyNodes: galaxyNodes,
    bombirasNodes: bombirasNodes,
    getZone: getZone,
    getEdgeKind: getEdgeKind,
    getPropertyById: getPropertyById
  };
})(window);
