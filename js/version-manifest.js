(function (global) {
  'use strict';

  var manifest = {
    version: '2026.11.30.9',
    releasedAt: '2026-12-01T22:50:00+09:00',
    notes: '新機能・遅延ボトルネック修正（スキップ投票の途中離脱再評価＆観戦者誤投票防止、目的地ニュース速報ルーレットの確定Enter/スキップ投票接続、観戦者の全体マップ自動解除＆いけるかな3Dハイライト表示、オンラインつづきから定員＆離脱枠解放、ゲスト連続先読み入力＆DICE_ROLL直後の遅着movingロールバック防止、リモート移動追従高速化＆3D独占色キャッシュ軽量化）',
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
