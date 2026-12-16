(function (global) {
  'use strict';

  var manifest = {
    version: '2026.12.16.1',
    releasedAt: '2026-12-16T18:30:00+09:00',
    notes: '手札の売買・金庫と観戦画面をホストに同期。最終決戦は60秒のスキップなしの3Dレースに刷新し、順位と脱落者を表示。エンジェル系・デビル系の効果回数と進化率を調整し、残り回数と進化演出を追加しました。対戦前に全員が更新してください。',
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
      'js/diorama.js',
      'js/engine.js',
      'js/finale.js',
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
