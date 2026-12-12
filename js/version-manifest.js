(function (global) {
  'use strict';

  var manifest = {
    version: '2026.12.12.1',
    releasedAt: '2026-12-12T18:30:00+09:00',
    notes: 'いつもの桃鉄の初期カード統一・開始資金による1ターン目記念仙人誤発動修正・到着援助金引き上げ、イベントカード獲得通知の視認性・Sランク排出改善、貧乏神の全5形態均等進化（各20%）＆2年に1回確定変身（2回目以降は低確率）を実装',
    files: [
      'index.html',
      'css/style.css',
      'vendor/three.min.js',
      'vendor/GLTFLoader.js',
      'vendor/peerjs.min.js',
      'vendor/fflate.min.js',
      'assets/art/bg_goal_news_studio.jpg',
      'assets/art/char_big_bomby.jpg',
      'assets/art/char_bomby.jpg',
      'assets/art/char_destroy.jpg',
      'assets/art/char_ginji.jpg',
      'assets/art/char_hermit.jpg',
      'assets/art/char_king_bomby.jpg',
      'assets/art/char_mini_bomby.jpg',
      'assets/art/char_momotaro.jpg',
      'assets/art/char_oidon.jpg',
      'assets/art/char_pato.jpg',
      'assets/art/char_pokon.jpg',
      'assets/art/char_shocker_ono.jpg',
      'assets/art/map_decor_apple.png',
      'assets/art/map_decor_bear.png',
      'assets/art/map_decor_boar.png',
      'assets/art/map_decor_cow.png',
      'assets/art/map_decor_crab.png',
      'assets/art/map_decor_mikan.png',
      'assets/art/map_decor_onsen_monkey.png',
      'assets/art/map_decor_peach.png',
      'assets/art/news_studio_bg.jpg',
      'assets/art/settlement_bg.jpg',
      'assets/art/title_hero.jpg',
      'assets/models/bomby.glb',
      'assets/models/destroy_bomby.glb',
      'assets/models/goal_station.glb',
      'assets/models/king_bomby.glb',
      'assets/models/models_bundle.js',
      'assets/models/oidon.glb',
      'assets/models/plane.glb',
      'assets/models/train.glb',
      'js/ai.js',
      'js/cards_events_data.js',
      'js/config.js',
      'js/engine.js',
      'js/event-stage.js',
      'js/illustrations.js',
      'js/main.js',
      'js/map_data.js',
      'js/map_decor_sprites.js',
      'js/network.js',
      'js/renderer3d.js',
      'js/ui.js',
      'js/updater.js',
      'js/version-manifest.js',
      'play.html'
    ]
  };

  global.__MOMO_LATEST_MANIFEST__ = manifest;
  if (typeof global.__momoOnVersionManifest === 'function') {
    global.__momoOnVersionManifest(manifest);
  }
})(window);
