(function (global) {
  'use strict';

  var manifest = {
    version: '2026.11.30.8',
    releasedAt: '2026-12-01T22:28:00+09:00',
    notes: 'オンラインプレイ7件の不具合修正（4/6人部屋定員遵守・重複名2反映・DICE_ROLL後即矢印＆ロック解除・楽観移動の副作用同期ズレ解消・resync時オーバーレイ詰まり解除・観戦時hero_select保護・つづきからボタン入力保持）',
    files: [
      'index.html',
      'css/style.css',
      'vendor/three.min.js',
      'vendor/GLTFLoader.js',
      'vendor/peerjs.min.js',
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
