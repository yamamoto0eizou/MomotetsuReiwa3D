(function () {
  'use strict';

  window.Momo = window.Momo || {};

  var uidCounter = 0;
  function nextPrefix() {
    uidCounter += 1;
    return 'mi' + uidCounter + '_';
  }

  function escXml(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function parseHex(hex) {
    var h = String(hex || '#ff6fa3').replace('#', '').trim();
    if (h.length === 3) {
      h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    }
    if (!/^[0-9a-fA-F]{6}$/.test(h)) {
      return { r: 255, g: 111, b: 163 };
    }
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16)
    };
  }

  function shadeHex(hex, amount) {
    var rgb = parseHex(hex);
    var mix = function (ch) {
      if (amount >= 0) {
        return Math.round(ch + (255 - ch) * (amount / 100));
      }
      return Math.round(ch * (1 + amount / 100));
    };
    var toH = function (v) {
      var clamped = Math.max(0, Math.min(255, v));
      var s = clamped.toString(16);
      return s.length === 1 ? '0' + s : s;
    };
    return '#' + toH(mix(rgb.r)) + toH(mix(rgb.g)) + toH(mix(rgb.b));
  }

  function svgWrap(size, bgDefs, body, viewBox) {
    var vb = viewBox || '0 0 120 120';
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '" width="' + size + '" height="' + size + '" role="img" style="display:block;overflow:visible">' +
      '<defs>' + bgDefs + '</defs>' +
      body +
      '</svg>'
    );
  }

  function bannerWrap(defs, body, viewBox, preserveAspectRatio) {
    var vb = viewBox || '0 0 800 320';
    var par = preserveAspectRatio || 'xMidYMid slice';
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '" width="100%" height="100%" preserveAspectRatio="' + par + '" role="img" style="display:block">' +
      '<defs>' + defs + '</defs>' +
      body +
      '</svg>'
    );
  }

  function makeCircleBackdrop(p, c1, c2, ringColor) {
    var defs =
      '<radialGradient id="' + p + 'bg" cx="35%" cy="26%" r="76%">' +
      '<stop offset="0%" stop-color="' + c1 + '"/>' +
      '<stop offset="100%" stop-color="' + c2 + '"/>' +
      '</radialGradient>';
    var shape =
      '<circle cx="60" cy="60" r="56" fill="url(#' + p + 'bg)" stroke="' + (ringColor || '#23182b') + '" stroke-width="4.2"/>' +
      '<circle cx="60" cy="60" r="52" fill="none" stroke="#ffffff" stroke-width="1.6" opacity="0.45"/>' +
      '<ellipse cx="44" cy="24" rx="22" ry="8.5" fill="#ffffff" opacity="0.32" transform="rotate(-14 44 24)"/>';
    return { defs: defs, shape: shape };
  }

  function drawAnimeEyes(xL, xR, y, eyeColor, angryTilt) {
    var tiltL = angryTilt ? ' transform="rotate(' + angryTilt + ' ' + xL + ' ' + (y - 6) + ')"' : '';
    var tiltR = angryTilt ? ' transform="rotate(' + (-angryTilt) + ' ' + xR + ' ' + (y - 6) + ')"' : '';
    var iris = eyeColor || '#26243d';
    return (
      '<g>' +
      '<ellipse cx="' + xL + '" cy="' + y + '" rx="6.6" ry="7.8" fill="#ffffff" stroke="#21142b" stroke-width="2.4"/>' +
      '<ellipse cx="' + xR + '" cy="' + y + '" rx="6.6" ry="7.8" fill="#ffffff" stroke="#21142b" stroke-width="2.4"/>' +
      '<ellipse cx="' + (xL + 0.5) + '" cy="' + (y + 0.6) + '" rx="4.2" ry="5.0" fill="' + iris + '"/>' +
      '<ellipse cx="' + (xR - 0.5) + '" cy="' + (y + 0.6) + '" rx="4.2" ry="5.0" fill="' + iris + '"/>' +
      '<circle cx="' + (xL + 0.5) + '" cy="' + (y + 1.1) + '" r="2.1" fill="#181224"/>' +
      '<circle cx="' + (xR - 0.5) + '" cy="' + (y + 1.1) + '" r="2.1" fill="#181224"/>' +
      '<circle cx="' + (xL - 1.4) + '" cy="' + (y - 2.0) + '" r="1.9" fill="#ffffff"/>' +
      '<circle cx="' + (xR - 2.3) + '" cy="' + (y - 2.0) + '" r="1.9" fill="#ffffff"/>' +
      '<circle cx="' + (xL + 1.8) + '" cy="' + (y + 2.5) + '" r="0.95" fill="#ffffff" opacity="0.85"/>' +
      '<circle cx="' + (xR + 0.9) + '" cy="' + (y + 2.5) + '" r="0.95" fill="#ffffff" opacity="0.85"/>' +
      (angryTilt
        ? '<path d="M' + (xL - 7.5) + ' ' + (y - 9) + ' L' + (xL + 6.5) + ' ' + (y - 5.5) + '" stroke="#21142b" stroke-width="3.0" stroke-linecap="round"' + tiltL + '/>' +
          '<path d="M' + (xR + 7.5) + ' ' + (y - 9) + ' L' + (xR - 6.5) + ' ' + (y - 5.5) + '" stroke="#21142b" stroke-width="3.0" stroke-linecap="round"' + tiltR + '/>'
        : '') +
      '</g>'
    );
  }

  function drawPeachBadge(cx, cy, scale) {
    var s = scale || 1;
    return (
      '<g transform="translate(' + cx + ',' + cy + ') scale(' + s + ')">' +
      '<path d="M0 10 C-10 8 -13 -2 -7 -9 C-3 -13 0 -10 0 -7 C0 -10 3 -13 7 -9 C13 -2 10 8 0 10 Z" fill="#ff7eb6" stroke="#21142b" stroke-width="2.2"/>' +
      '<path d="M-1 -7 C-4 -13 -11 -13 -11 -8 C-7 -6 -3 -6 -1 -7 Z" fill="#46c96c" stroke="#21142b" stroke-width="1.6"/>' +
      '<path d="M1 -7 C4 -13 11 -13 11 -8 C7 -6 3 -6 1 -7 Z" fill="#46c96c" stroke="#21142b" stroke-width="1.6"/>' +
      '<ellipse cx="-3.6" cy="-2.4" rx="2.1" ry="1.3" fill="#ffe1ef" transform="rotate(-20 -3.6 -2.4)"/>' +
      '</g>'
    );
  }

  // ==================== Pop Switch UI Icon Library ====================
  function stickerStroke(weight) {
    return 'stroke="#ffffff" stroke-width="' + (weight || 6) + '" stroke-linejoin="round" paint-order="stroke"';
  }

  function animeBlush(xL, xR, y, rx) {
    var r = rx || 6;
    return '<ellipse cx="' + xL + '" cy="' + y + '" rx="' + r + '" ry="' + (r * 0.55) + '" fill="#ff7aa2" opacity="0.58"/>' +
           '<ellipse cx="' + xR + '" cy="' + y + '" rx="' + r + '" ry="' + (r * 0.55) + '" fill="#ff7aa2" opacity="0.58"/>';
  }

  function animeSparkleEyes(xL, xR, y, irisCol, browMode, scale) {
    var s = scale || 1;
    var r = 6.2 * s;
    var ir = 4.3 * s;
    var brow = '';
    if (browMode === 'angry') {
      brow = '<path d="M' + (xL - 8*s) + ' ' + (y - 12*s) + ' L' + (xL + 6*s) + ' ' + (y - 7*s) + '" stroke="#1e1624" stroke-width="' + (2.8*s) + '" stroke-linecap="round"/>' +
             '<path d="M' + (xR + 8*s) + ' ' + (y - 12*s) + ' L' + (xR - 6*s) + ' ' + (y - 7*s) + '" stroke="#1e1624" stroke-width="' + (2.8*s) + '" stroke-linecap="round"/>';
    } else if (browMode === 'happy') {
      brow = '<path d="M' + (xL - 6*s) + ' ' + (y - 10*s) + ' Q' + xL + ' ' + (y - 14*s) + ' ' + (xL + 6*s) + ' ' + (y - 10*s) + '" fill="none" stroke="#1e1624" stroke-width="' + (2.4*s) + '" stroke-linecap="round"/>' +
             '<path d="M' + (xR - 6*s) + ' ' + (y - 10*s) + ' Q' + xR + ' ' + (y - 14*s) + ' ' + (xR + 6*s) + ' ' + (y - 10*s) + '" fill="none" stroke="#1e1624" stroke-width="' + (2.4*s) + '" stroke-linecap="round"/>';
    } else if (browMode === 'thick') {
      brow = '<path d="M' + (xL - 8*s) + ' ' + (y - 9*s) + ' Q' + xL + ' ' + (y - 12*s) + ' ' + (xL + 8*s) + ' ' + (y - 8*s) + '" fill="none" stroke="#1e1624" stroke-width="' + (4.2*s) + '" stroke-linecap="round"/>' +
             '<path d="M' + (xR - 8*s) + ' ' + (y - 8*s) + ' Q' + xR + ' ' + (y - 12*s) + ' ' + (xR + 8*s) + ' ' + (y - 9*s) + '" fill="none" stroke="#1e1624" stroke-width="' + (4.2*s) + '" stroke-linecap="round"/>';
    }
    return brow +
      '<ellipse cx="' + xL + '" cy="' + y + '" rx="' + r + '" ry="' + (r * 1.18) + '" fill="#ffffff" stroke="#1e1624" stroke-width="' + (1.8*s) + '"/>' +
      '<ellipse cx="' + xR + '" cy="' + y + '" rx="' + r + '" ry="' + (r * 1.18) + '" fill="#ffffff" stroke="#1e1624" stroke-width="' + (1.8*s) + '"/>' +
      '<ellipse cx="' + xL + '" cy="' + (y + 0.5*s) + '" rx="' + ir + '" ry="' + (ir * 1.12) + '" fill="' + (irisCol || '#1d3557') + '"/>' +
      '<ellipse cx="' + xR + '" cy="' + (y + 0.5*s) + '" rx="' + ir + '" ry="' + (ir * 1.12) + '" fill="' + (irisCol || '#1d3557') + '"/>' +
      '<circle cx="' + xL + '" cy="' + (y + 1*s) + '" r="' + (2.2*s) + '" fill="#111827"/>' +
      '<circle cx="' + xR + '" cy="' + (y + 1*s) + '" r="' + (2.2*s) + '" fill="#111827"/>' +
      '<circle cx="' + (xL - 1.8*s) + '" cy="' + (y - 2*s) + '" r="' + (2.1*s) + '" fill="#ffffff"/>' +
      '<circle cx="' + (xR - 1.8*s) + '" cy="' + (y - 2*s) + '" r="' + (2.1*s) + '" fill="#ffffff"/>' +
      '<circle cx="' + (xL + 2*s) + '" cy="' + (y + 2.5*s) + '" r="' + (1.1*s) + '" fill="#ffffff"/>' +
      '<circle cx="' + (xR + 2*s) + '" cy="' + (y + 2.5*s) + '" r="' + (1.1*s) + '" fill="#ffffff"/>';
  }

  function getIconSVG(type, colorHex, size, opts) {
    var sz = size || 24;
    var col = colorHex || '#ef3b3b';
    var dark = shadeHex(col, -0.34);
    var light = shadeHex(col, 0.34);
    var p = nextPrefix();
    var defs = '';
    var body = '';
    var options = opts || {};

    switch (type) {
      case 'overview_train': {
        var num = options.number != null ? String(options.number) : '1';
        body =
          '<g ' + stickerStroke(6.5) + '>' +
          '<rect x="14" y="16" width="12" height="14" rx="2" fill="' + dark + '"/>' +
          '<path d="M12 16 H28" stroke="' + col + '" stroke-width="5" stroke-linecap="round"/>' +
          '<rect x="18" y="24" width="38" height="22" rx="7" fill="' + col + '"/>' +
          '<rect x="44" y="14" width="16" height="26" rx="4" fill="' + col + '"/>' +
          '<path d="M41 14 H63" stroke="' + dark + '" stroke-width="4" stroke-linecap="round"/>' +
          '</g>' +
          '<g stroke="#1b1426" stroke-width="2" stroke-linejoin="round">' +
          '<path d="M14 14 H28 L25 26 H17 Z" fill="' + dark + '"/>' +
          '<rect x="14" y="25" width="32" height="19" rx="6" fill="' + col + '"/>' +
          '<rect x="20" y="27" width="22" height="5" rx="2.5" fill="' + light + '" opacity="0.8"/>' +
          '<rect x="43" y="14" width="18" height="30" rx="4" fill="' + col + '"/>' +
          '<rect x="40" y="11" width="24" height="5" rx="2.5" fill="' + dark + '"/>' +
          '<rect x="47" y="19" width="10" height="8" rx="2" fill="#e0f2fe"/>' +
          '<polygon points="10,44 17,36 17,44" fill="#fbbf24"/>' +
          '<circle cx="15" cy="30" r="3.5" fill="#fef08a"/>' +
          '<rect x="14" y="42" width="48" height="5" rx="2.5" fill="#1e293b"/>' +
          '<circle cx="24" cy="49" r="6" fill="#334155"/><circle cx="24" cy="49" r="2.6" fill="#f8fafc"/>' +
          '<circle cx="38" cy="49" r="6" fill="#334155"/><circle cx="38" cy="49" r="2.6" fill="#f8fafc"/>' +
          '<circle cx="52" cy="49" r="6.8" fill="#334155"/><circle cx="52" cy="49" r="3" fill="#f8fafc"/>' +
          '</g>' +
          '<g transform="translate(49,47)">' +
          '<circle cx="0" cy="0" r="11" fill="' + dark + '" stroke="#ffffff" stroke-width="3.2"/>' +
          '<text x="0" y="4.5" text-anchor="middle" font-size="13" font-weight="900" fill="#ffffff" font-family="sans-serif">' + escXml(num) + '</text>' +
          '</g>';
        return svgWrap(sz, '', body, '0 0 68 64');
      }

      case 'overview_goal_station': {
        body =
          '<g stroke="#ffffff" stroke-width="7" stroke-linejoin="round" paint-order="stroke">' +
          '<rect x="8" y="30" width="48" height="26" rx="3" fill="#fffbeb"/>' +
          '<polygon points="4,32 32,8 60,32" fill="#c026d3"/>' +
          '</g>' +
          '<rect x="10" y="30" width="44" height="26" rx="2" fill="#fef9e7" stroke="#2e1065" stroke-width="2.4"/>' +
          '<polygon points="4,32 32,8 60,32" fill="#d946ef" stroke="#2e1065" stroke-width="2.4" stroke-linejoin="round"/>' +
          '<polygon points="10,30 32,12 54,30" fill="#a21caf" opacity="0.55"/>' +
          '<line x1="6" y1="31" x2="58" y2="31" stroke="#fae8ff" stroke-width="2.6"/>' +
          '<circle cx="32" cy="21" r="4.2" fill="#fef08a" stroke="#2e1065" stroke-width="1.6"/>' +
          '<rect x="13" y="36" width="9" height="9" rx="1.5" fill="#7dd3fc" stroke="#1e293b" stroke-width="1.8"/>' +
          '<rect x="42" y="36" width="9" height="9" rx="1.5" fill="#7dd3fc" stroke="#1e293b" stroke-width="1.8"/>' +
          '<path d="M26 56 V40 A6 6 0 0 1 38 40 V56 Z" fill="#78350f" stroke="#2e1065" stroke-width="2"/>' +
          '<rect x="6" y="54" width="52" height="5" rx="2.5" fill="#94a3b8" stroke="#1e293b" stroke-width="1.8"/>';
        return svgWrap(sz, '', body, '0 0 64 64');
      }

      case 'peach': {
        defs = '<radialGradient id="' + p + '_pg" cx="38%" cy="32%" r="68%">' +
               '<stop offset="0%" stop-color="#fff0f6"/>' +
               '<stop offset="45%" stop-color="' + col + '"/>' +
               '<stop offset="100%" stop-color="' + dark + '"/></radialGradient>';
        body =
          '<path d="M32 13 C26 6 16 10 14 16 C21 19 28 18 32 13 Z" fill="#22c55e" stroke="#14532d" stroke-width="2.4" stroke-linejoin="round"/>' +
          '<path d="M32 13 C38 6 48 10 50 16 C43 19 36 18 32 13 Z" fill="#4ade80" stroke="#14532d" stroke-width="2.4" stroke-linejoin="round"/>' +
          '<path d="M32 58 C14 54 8 36 13 24 C17 15 26 14 32 20 C38 14 47 15 51 24 C56 36 50 54 32 58 Z" fill="url(#' + p + '_pg)" stroke="#ffffff" stroke-width="5" stroke-linejoin="round" paint-order="stroke"/>' +
          '<path d="M32 58 C14 54 8 36 13 24 C17 15 26 14 32 20 C38 14 47 15 51 24 C56 36 50 54 32 58 Z" fill="url(#' + p + '_pg)" stroke="#3b0764" stroke-width="2.4" stroke-linejoin="round"/>' +
          '<path d="M32 21 Q30 37 32 54" fill="none" stroke="' + dark + '" stroke-width="2" opacity="0.55" stroke-linecap="round"/>' +
          '<ellipse cx="22" cy="27" rx="5" ry="3.2" transform="rotate(-24 22 27)" fill="#ffffff" opacity="0.68"/>';
        break;
      }
      case 'dice': {
        body =
          '<rect x="8" y="8" width="48" height="48" rx="11" fill="#ffffff" stroke="#1e293b" stroke-width="3"/>' +
          '<rect x="11" y="11" width="42" height="42" rx="9" fill="#f8fafc"/>' +
          '<circle cx="22" cy="22" r="4.4" fill="#1e293b"/>' +
          '<circle cx="42" cy="22" r="4.4" fill="#1e293b"/>' +
          '<circle cx="32" cy="32" r="5.2" fill="#ef4444"/>' +
          '<circle cx="22" cy="42" r="4.4" fill="#1e293b"/>' +
          '<circle cx="42" cy="42" r="4.4" fill="#1e293b"/>';
        break;
      }
      case 'dpad': {
        body =
          '<circle cx="32" cy="32" r="24" fill="#1e293b" stroke="#ffffff" stroke-width="2.5"/>' +
          '<path d="M26 13 H38 V26 H51 V38 H38 V51 H26 V38 H13 V26 H26 Z" fill="#94a3b8" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/>' +
          '<circle cx="32" cy="32" r="4.5" fill="#475569"/>';
        break;
      }
      case 'plus': {
        body =
          '<circle cx="32" cy="32" r="24" fill="#f8fafc" stroke="#1e293b" stroke-width="3"/>' +
          '<path d="M27 16 H37 V27 H48 V37 H37 V48 H27 V37 H16 V27 H27 Z" fill="#0f172a"/>';
        break;
      }
      case 'button_r': {
        body =
          '<rect x="8" y="18" width="48" height="28" rx="14" fill="#0f172a" stroke="#ffffff" stroke-width="3"/>' +
          '<text x="32" y="38" text-anchor="middle" font-size="20" font-weight="900" fill="#ffffff" font-family="sans-serif">R</text>';
        break;
      }
      case 'button_a':
      case 'button_b':
      case 'button_x':
      case 'button_y': {
        var lbl = type.slice(-1).toUpperCase();
        var btnCols = { A: '#ef4444', B: '#eab308', X: '#3b82f6', Y: '#22c55e' };
        var bcol = btnCols[lbl] || col;
        body =
          '<circle cx="32" cy="32" r="24" fill="' + bcol + '" stroke="#ffffff" stroke-width="3.5"/>' +
          '<text x="32" y="40" text-anchor="middle" font-size="24" font-weight="900" fill="#ffffff" font-family="sans-serif">' + lbl + '</text>';
        break;
      }
      case 'arrow_up': {
        body = '<polygon points="32,12 52,38 39,38 39,52 25,52 25,38 12,38" fill="#ef4444" stroke="#ffffff" stroke-width="3" stroke-linejoin="round"/>';
        break;
      }
      case 'arrow_down': {
        body = '<polygon points="32,52 52,26 39,26 39,12 25,12 25,26 12,26" fill="#3b82f6" stroke="#ffffff" stroke-width="3" stroke-linejoin="round"/>';
        break;
      }
      case 'arrow_same': {
        body = '<rect x="14" y="25" width="36" height="14" rx="7" fill="#eab308" stroke="#ffffff" stroke-width="3"/>';
        break;
      }
      case 'star': {
        body = '<polygon points="32,7 39,23 56,24 43,36 47,53 32,44 17,53 21,36 8,24 25,23" fill="#fbbf24" stroke="#92400e" stroke-width="2.6" stroke-linejoin="round"/>';
        break;
      }
      case 'train': {
        body =
          '<rect x="14" y="22" width="36" height="22" rx="6" fill="' + col + '" stroke="#1e293b" stroke-width="2.6"/>' +
          '<rect x="38" y="14" width="14" height="26" rx="3" fill="' + col + '" stroke="#1e293b" stroke-width="2.4"/>' +
          '<rect x="18" y="14" width="8" height="10" rx="2" fill="' + dark + '" stroke="#1e293b" stroke-width="2"/>' +
          '<rect x="41" y="18" width="8" height="7" rx="1.5" fill="#e0f2fe"/>' +
          '<circle cx="22" cy="46" r="5" fill="#334155" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="34" cy="46" r="5" fill="#334155" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="46" cy="46" r="5.5" fill="#334155" stroke="#0f172a" stroke-width="2"/>';
        break;
      }
      case 'trophy': {
        body =
          '<path d="M18 14 H46 V26 C46 37 39 42 32 42 C25 42 18 37 18 26 Z" fill="#fbbf24" stroke="#78350f" stroke-width="2.6"/>' +
          '<path d="M18 18 H10 C10 28 14 32 18 31 M46 18 H54 C54 28 50 32 46 31" fill="none" stroke="#b45309" stroke-width="3"/>' +
          '<rect x="28" y="42" width="8" height="9" fill="#d97706" stroke="#78350f" stroke-width="2"/>' +
          '<rect x="20" y="50" width="24" height="6" rx="2" fill="#78350f"/>';
        break;
      }
      case 'pato': {
        body =
          '<rect x="10" y="28" width="44" height="18" rx="6" fill="#ffffff" stroke="#0f172a" stroke-width="2.6"/>' +
          '<path d="M18 28 L24 18 H40 L46 28 Z" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>' +
          '<rect x="10" y="37" width="44" height="9" rx="3" fill="#0f172a"/>' +
          '<rect x="28" y="13" width="8" height="6" rx="2" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.6"/>' +
          '<circle cx="20" cy="47" r="5.5" fill="#334155" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="44" cy="47" r="5.5" fill="#334155" stroke="#0f172a" stroke-width="2"/>';
        break;
      }
      case 'galaxy': {
        body =
          '<circle cx="32" cy="32" r="24" fill="#1e1b4b" stroke="#a5b4fc" stroke-width="2.6"/>' +
          '<ellipse cx="32" cy="32" rx="20" ry="7" transform="rotate(-22 32 32)" fill="none" stroke="#fde047" stroke-width="3"/>' +
          '<circle cx="32" cy="32" r="8" fill="#60a5fa"/><circle cx="22" cy="20" r="2" fill="#fff"/><circle cx="45" cy="43" r="2" fill="#fff"/>';
        break;
      }
      case 'bombiras': {
        body =
          '<circle cx="32" cy="32" r="24" fill="#7f1d1d" stroke="#fca5a5" stroke-width="2.6"/>' +
          '<polygon points="32,12 46,24 41,46 23,46 18,24" fill="#450a0a" stroke="#f87171" stroke-width="2"/>' +
          '<line x1="23" y1="26" x2="29" y2="30" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>' +
          '<line x1="41" y1="26" x2="35" y2="30" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>';
        break;
      }
      default: {
        body =
          '<circle cx="32" cy="32" r="22" fill="' + col + '" stroke="#ffffff" stroke-width="3"/>' +
          '<circle cx="32" cy="32" r="10" fill="#ffffff" opacity="0.4"/>';
      }
    }
    return svgWrap(sz, defs, body, '0 0 64 64');
  }

  function buildConductorMomotaro(cx, cy, sc, badgeColor, mood) {
    var col = badgeColor || '#ff5d9e';
    var hairCol = '#1e1b2e';
    var skin = '#ffe0c8';
    var skinShad = '#f6c3a4';
    var jacket = '#ffffff';
    var trim = '#f59e0b';
    var neck = '#ef4444';
    var eyeMood = mood === 'super' ? 'happy' : 'normal';
    var s = '<g transform="translate(' + cx + ',' + cy + ') scale(' + sc + ')">';
    s += '<g ' + stickerStroke(9) + '>';
    s += '<path d="M-36 16 C-34 -8 -18 -14 0 -14 C18 -14 34 -8 36 16 L40 52 H-40 Z" fill="' + jacket + '"/>';
    s += '<path d="M-34 8 L-48 -14 L-34 -24 L-22 2 Z" fill="' + jacket + '"/>';
    s += '<circle cx="-41" cy="-21" r="8.5" fill="' + skin + '"/>';
    s += '<circle cx="-30" cy="-34" r="7.5" fill="' + skin + '"/>';
    s += '<circle cx="30" cy="-34" r="7.5" fill="' + skin + '"/>';
    s += '<path d="M-28 -44 C-30 -68 30 -68 28 -44 C31 -22 18 -10 0 -10 C-18 -10 -31 -22 -28 -44 Z" fill="' + skin + '"/>';
    s += '<path d="M-35 -60 C-38 -88 38 -88 35 -60 L29 -50 H-29 Z" fill="#ffffff"/>';
    s += '<ellipse cx="0" cy="-52" rx="30" ry="7" fill="#1e293b"/>';
    s += '</g>';
    s += '<path d="M-36 16 C-34 -8 -18 -14 0 -14 C18 -14 34 -8 36 16 L40 52 H-40 Z" fill="' + jacket + '" stroke="#1e1b2e" stroke-width="2.8" stroke-linejoin="round"/>';
    s += '<path d="M-34 22 C-24 26 -14 32 -12 52 H-38 Z" fill="#e2e8f0"/>';
    s += '<path d="M34 22 C24 26 14 32 12 52 H38 Z" fill="#e2e8f0"/>';
    s += '<path d="M-32 10 L-48 -14 L-33 -24 L-22 -2 Z" fill="' + jacket + '" stroke="#1e1b2e" stroke-width="2.6" stroke-linejoin="round"/>';
    s += '<path d="M-46 -12 L-33 -21" stroke="' + trim + '" stroke-width="3.5" stroke-linecap="round"/>';
    s += '<circle cx="-41" cy="-21" r="8" fill="' + skin + '" stroke="#1e1b2e" stroke-width="2.4"/>';
    s += '<path d="M-30 -6 L-17 -10 L-15 -3 L-28 1 Z" fill="' + trim + '" stroke="#1e1b2e" stroke-width="1.8"/>';
    s += '<path d="M30 -6 L17 -10 L15 -3 L28 1 Z" fill="' + trim + '" stroke="#1e1b2e" stroke-width="1.8"/>';
    s += '<polygon points="-16,-12 0,3 16,-12 10,6 0,24 -10,6" fill="' + neck + '" stroke="#1e1b2e" stroke-width="2.4" stroke-linejoin="round"/>';
    s += '<polygon points="-16,-12 0,1 16,-12 11,-17 0,-12 -11,-17" fill="#ffffff" stroke="#1e1b2e" stroke-width="2.2" stroke-linejoin="round"/>';
    s += '<circle cx="0" cy="30" r="3.4" fill="#fbbf24" stroke="#78350f" stroke-width="1.5"/>';
    s += '<circle cx="0" cy="41" r="3.4" fill="#fbbf24" stroke="#78350f" stroke-width="1.5"/>';
    s += '<circle cx="-29" cy="-34" r="6.8" fill="' + skin + '" stroke="#1e1b2e" stroke-width="2.4"/>';
    s += '<circle cx="29" cy="-34" r="6.8" fill="' + skin + '" stroke="#1e1b2e" stroke-width="2.4"/>';
    s += '<path d="M-28 -44 C-30 -68 30 -68 28 -44 C31 -22 18 -10 0 -10 C-18 -10 -31 -22 -28 -44 Z" fill="' + skin + '" stroke="#1e1b2e" stroke-width="2.8"/>';
    s += '<path d="M-21 -19 C-12 -11 12 -11 21 -19 C14 -12 -14 -12 -21 -19 Z" fill="' + skinShad + '"/>';
    s += '<path d="M-28 -42 C-24 -58 24 -58 28 -42 L24 -49 L14 -40 L4 -50 L-4 -40 L-15 -49 L-23 -40 Z" fill="' + hairCol + '"/>';
    s += animeSparkleEyes(-11, 11, -35, '#1e3a8a', eyeMood, 1.05);
    s += animeBlush(-19, 19, -25, 5.4);
    s += '<path d="M-8 -21 Q0 -12 8 -21 Q0 -16 -8 -21 Z" fill="#ef4444" stroke="#1e1b2e" stroke-width="2.1" stroke-linejoin="round"/>';
    s += '<path d="M-35 -59 C-38 -88 38 -88 35 -59 L29 -51 H-29 Z" fill="#ffffff" stroke="#1e1b2e" stroke-width="2.8" stroke-linejoin="round"/>';
    s += '<path d="M-32 -65 Q0 -75 32 -65 C28 -80 -28 -80 -32 -65 Z" fill="#f1f5f9"/>';
    s += '<rect x="-30" y="-56" width="60" height="7.5" rx="2.5" fill="#1e293b" stroke="#0f172a" stroke-width="1.8"/>';
    s += '<line x1="-29" y1="-55" x2="29" y2="-55" stroke="#fbbf24" stroke-width="2.2"/>';
    s += '<ellipse cx="0" cy="-49.5" rx="30" ry="6.2" fill="#0f172a" stroke="#1e1b2e" stroke-width="2"/>';
    s += '<path d="M-20 -49 Q0 -45 20 -49" fill="none" stroke="#475569" stroke-width="2" stroke-linecap="round"/>';
    s += '<path d="M-19 -66 L-7 -69 L-5 -62 L-16 -60 Z" fill="#fbbf24" stroke="#78350f" stroke-width="1.4"/>';
    s += '<path d="M19 -66 L7 -69 L5 -62 L16 -60 Z" fill="#fbbf24" stroke="#78350f" stroke-width="1.4"/>';
    s += '<path d="M0 -59 C-7 -60 -9 -67 -6 -71 C-3 -74 0 -70 0 -70 C0 -70 3 -74 6 -71 C9 -67 7 -60 0 -59 Z" fill="' + col + '" stroke="#78350f" stroke-width="1.6"/>';
    s += '</g>';
    return s;
  }

  var ART_IMAGE_BY_CHAR = {
    momotaro: 'assets/art/char_momotaro.jpg',
    zekkocho: 'assets/art/char_momotaro.jpg',
    chou_zekkocho: 'assets/art/char_momotaro.jpg',
    bomby_normal: 'assets/art/char_bomby.jpg',
    normal: 'assets/art/char_bomby.jpg',
    bomby_mini: 'assets/art/char_mini_bomby.jpg',
    mini: 'assets/art/char_mini_bomby.jpg',
    bomby_pokon: 'assets/art/char_pokon.jpg',
    pokon: 'assets/art/char_pokon.jpg',
    bomby_big: 'assets/art/char_big_bomby.jpg',
    big: 'assets/art/char_big_bomby.jpg',
    bomby_king: 'assets/art/char_king_bomby.jpg',
    king: 'assets/art/char_king_bomby.jpg',
    bomby_destroy: 'assets/art/char_destroy.jpg',
    destroy: 'assets/art/char_destroy.jpg',
    oidon: 'assets/art/char_oidon.jpg',
    ginji: 'assets/art/char_ginji.jpg',
    pato: 'assets/art/char_pato.jpg',
    hermit: 'assets/art/char_hermit.jpg',
    shocker_ono: 'assets/art/char_shocker_ono.jpg'
  };

  function getCharacterSVG(charId, size, opts) {
    var sz = size || 96;
    var options = opts || {};
    var id = String(charId || 'momotaro').toLowerCase();
    var artPath = !options.svgOnly ? ART_IMAGE_BY_CHAR[id] : null;
    if (artPath) {
      var ringMap = {
        momotaro: '#ff5d9e', zekkocho: '#f59e0b', chou_zekkocho: '#f43f5e',
        bomby_normal: '#60a5fa', normal: '#60a5fa',
        bomby_mini: '#fbbf24', mini: '#fbbf24',
        bomby_pokon: '#38bdf8', pokon: '#38bdf8',
        bomby_big: '#e11d48', big: '#e11d48',
        bomby_king: '#c084fc', king: '#c084fc',
        bomby_destroy: '#ef4444', destroy: '#ef4444',
        oidon: '#f59e0b', ginji: '#94a3b8', pato: '#3b82f6',
        hermit: '#fbbf24', shocker_ono: '#22c55e'
      };
      var ringCol = options.color || ringMap[id] || '#ffffff';
      return (
        '<div class="char-art-badge char-kind-' + escXml(id) + '" style="width:' + sz + 'px;height:' + sz + 'px;--char-ring:' + escXml(ringCol) + ';">' +
          '<img class="char-art-img" src="' + escXml(artPath) + '" alt="" aria-hidden="true" loading="eager" decoding="async">' +
        '</div>'
      );
    }
    return getCharacterVectorSVG(charId, sz, options);
  }

  function getCharacterVectorSVG(charId, size, opts) {
    var sz = size || 96;
    var p = nextPrefix();
    var defs = '';
    var body = '';
    var id = String(charId || 'momotaro').toLowerCase();
    var options = opts || {};

    if (id.indexOf('hero_') === 0 || id === 'hero') {
      var hCol = options.color || '#d97706';
      var isMito = id === 'hero_mito';
      var isSaigo = id === 'hero_kagoshima';
      var isMitsuhide = id.indexOf('mitsuhide') !== -1 || id === 'hero_kyoto';
      var isNobunaga = id === 'hero_nagoya';
      var b1 = makeCircleBackdrop(p, '#fef3c7', shadeHex(hCol, 0.28), '#f59e0b');
      defs += b1.defs; body += b1.shape;
      if (isSaigo) {
        body += '<path d="M22 108 C24 80 96 80 98 108 Z" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>';
        body += '<circle cx="60" cy="54" r="24" fill="#ffd9be" stroke="#1e1b2e" stroke-width="3"/>';
        body += '<path d="M36 44 C38 26 82 26 84 44 L76 39 H44 Z" fill="#1e293b"/>';
        body += animeSparkleEyes(49, 71, 52, '#1e293b', 'thick', 0.95);
        body += '<path d="M51 67 Q60 74 69 67" fill="none" stroke="#1e1b2e" stroke-width="3" stroke-linecap="round"/>';
        body += '<circle cx="88" cy="74" r="9" fill="#f8fafc" stroke="#1e1b2e" stroke-width="2.2"/><circle cx="88" cy="74" r="3" fill="#1e1b2e"/>';
      } else if (isMito) {
        body += '<path d="M22 108 C24 80 96 80 98 108 Z" fill="#5b21b6" stroke="#1e1b2e" stroke-width="3"/>';
        body += '<circle cx="60" cy="52" r="22" fill="#ffe2cc" stroke="#1e1b2e" stroke-width="2.8"/>';
        body += '<path d="M36 40 C42 26 78 26 84 40 L76 46 H44 Z" fill="#4c1d95" stroke="#1e1b2e" stroke-width="2.4"/>';
        body += '<path d="M40 58 Q60 96 80 58 Q70 76 60 88 Q50 76 40 58 Z" fill="#f8fafc" stroke="#64748b" stroke-width="2.2"/>';
        body += animeSparkleEyes(50, 70, 50, '#1e293b', 'happy', 0.88);
        body += '<rect x="80" y="66" width="16" height="22" rx="4" fill="#fbbf24" stroke="#78350f" stroke-width="2.4"/><circle cx="88" cy="77" r="4.5" fill="#166534"/>';
      } else {
        var coat = isMitsuhide ? '#581c87' : (isNobunaga ? '#991b1b' : hCol);
        body += '<path d="M22 108 C24 80 96 80 98 108 Z" fill="' + coat + '" stroke="#1e1b2e" stroke-width="3"/>';
        body += '<path d="M44 84 L60 98 L76 84" fill="none" stroke="#fde047" stroke-width="3.2"/>';
        body += '<circle cx="60" cy="55" r="21" fill="#ffe0c8" stroke="#1e1b2e" stroke-width="2.8"/>';
        body += '<path d="M36 48 C34 26 86 26 84 48 Z" fill="#1e293b" stroke="#0f172a" stroke-width="2.6"/>';
        body += '<path d="M38 30 L52 40 L60 22 L68 40 L82 30" fill="none" stroke="#fbbf24" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
        body += animeSparkleEyes(51, 69, 54, isMitsuhide ? '#7e22ce' : '#1e293b', isMitsuhide ? 'angry' : 'thick', 0.9);
        body += '<path d="M52 67 Q60 72 68 67" fill="none" stroke="#1e1b2e" stroke-width="2.6" stroke-linecap="round"/>';
      }
      return svgWrap(sz, defs, body);
    }

    if (id.indexOf('kaiju') === 0) {
      var kCol = options.color || '#16a34a';
      var bK = makeCircleBackdrop(p, '#dcfce7', '#4ade80', '#16a34a');
      defs += bK.defs; body += bK.shape;
      body +=
        '<g ' + stickerStroke(6) + '><path d="M26 98 C24 64 38 40 60 40 C82 40 96 64 94 98 Z" fill="' + kCol + '"/></g>' +
        '<polygon points="44,44 36,24 52,38" fill="#fbbf24" stroke="#1e1b2e" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<polygon points="76,44 84,24 68,38" fill="#fbbf24" stroke="#1e1b2e" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M26 98 C24 64 38 40 60 40 C82 40 96 64 94 98 Z" fill="' + kCol + '" stroke="#1e1b2e" stroke-width="3" stroke-linejoin="round"/>' +
        '<ellipse cx="60" cy="82" rx="22" ry="18" fill="#fef08a" stroke="#1e1b2e" stroke-width="2"/>' +
        animeSparkleEyes(48, 72, 56, '#dc2626', 'angry', 0.92) +
        '<path d="M48 67 H72 L67 74 L60 69 L53 74 Z" fill="#ffffff" stroke="#1e1b2e" stroke-width="2" stroke-linejoin="round"/>';
      return svgWrap(sz, defs, body);
    }

    switch (id) {
      case 'momotaro':
      case 'zekkocho':
      case 'chou_zekkocho': {
        var bgTop = id === 'chou_zekkocho' ? '#fde047' : (id === 'zekkocho' ? '#fef08a' : '#fff0f7');
        var bgBot = id === 'chou_zekkocho' ? '#f43f5e' : (id === 'zekkocho' ? '#fb923c' : '#ff9ec2');
        var bM = makeCircleBackdrop(p, bgTop, bgBot, id === 'chou_zekkocho' ? '#fde047' : '#ffffff');
        defs += bM.defs; body += bM.shape;
        if (id === 'zekkocho' || id === 'chou_zekkocho') {
          body += buildBurstRays(60, 60, 14, 24, 56, '#fffbeb', 0.55);
        }
        body += buildConductorMomotaro(62, 74, 0.72, options.color || '#ff5d9e', id === 'momotaro' ? 'normal' : 'super');
        break;
      }
      case 'oidon':
      case 'oidon_bye': {
        var isBye = id === 'oidon_bye';
        var bO = makeCircleBackdrop(p, '#fffbeb', isBye ? '#93c5fd' : '#f97316', '#fde047');
        defs += bO.defs; body += bO.shape;
        body +=
          '<g ' + stickerStroke(6) + '><path d="M20 106 C20 74 100 74 100 106 Z" fill="#dc2626"/><circle cx="60" cy="54" r="28" fill="#ffd9be"/></g>' +
          '<path d="M20 106 C20 74 100 74 100 106 Z" fill="#dc2626" stroke="#1e1b2e" stroke-width="3"/>' +
          '<path d="M44 76 L60 94 L76 76" fill="none" stroke="#ffffff" stroke-width="5"/>' +
          '<circle cx="60" cy="54" r="27" fill="#ffd9be" stroke="#1e1b2e" stroke-width="3"/>' +
          '<path d="M35 44 C38 22 82 22 85 44 L76 34 L60 39 L44 34 Z" fill="#1e293b"/>' +
          animeSparkleEyes(47, 73, 52, '#1e1b2e', 'thick', 1.05) + animeBlush(38, 82, 60, 6) +
          (isBye ? '<path d="M48 68 Q60 62 72 68" fill="none" stroke="#1e1b2e" stroke-width="3" stroke-linecap="round"/><circle cx="44" cy="59" r="3" fill="#60a5fa"/><circle cx="76" cy="59" r="3" fill="#60a5fa"/>'
                 : '<path d="M47 64 Q60 77 73 64 Z" fill="#ef4444" stroke="#1e1b2e" stroke-width="2.4" stroke-linejoin="round"/>') +
          '<path d="M84 68 L98 54 L94 82 Z" fill="#16a34a" stroke="#1e1b2e" stroke-width="2.4" stroke-linejoin="round"/>';
        break;
      }
      case 'bomby_normal':
      case 'normal': {
        var bN = makeCircleBackdrop(p, '#f1f5f9', '#64748b', '#94a3b8');
        defs += bN.defs; body += bN.shape;
        body +=
          '<g ' + stickerStroke(6) + '><path d="M22 106 C24 72 96 72 98 106 Z" fill="#7c5d48"/><circle cx="60" cy="54" r="25" fill="#f3d2be"/></g>' +
          '<path d="M22 106 C24 72 96 72 98 106 Z" fill="#7c5d48" stroke="#1e1b2e" stroke-width="2.8"/>' +
          '<path d="M46 77 L60 95 L74 77" fill="none" stroke="#cbd5e1" stroke-width="4.2"/>' +
          '<circle cx="60" cy="53" r="25" fill="#f3d2be" stroke="#1e1b2e" stroke-width="2.8"/>' +
          '<path d="M36 42 C42 23 78 23 84 42 C78 34 68 38 60 31 C52 38 42 34 36 42 Z" fill="#1e293b"/>' +
          '<circle cx="60" cy="24" r="6" fill="#1e293b" stroke="#1e1b2e" stroke-width="2"/>' +
          animeSparkleEyes(49, 71, 53, '#475569', 'normal', 0.92) +
          '<path d="M52 66 Q60 71 68 65" fill="none" stroke="#1e1b2e" stroke-width="2.6" stroke-linecap="round"/>' +
          '<polygon points="88,52 106,46 102,74 82,66" fill="#fef08a" stroke="#1e1b2e" stroke-width="2.2" stroke-linejoin="round"/>' +
          '<text x="95" y="65" text-anchor="middle" font-size="11" font-weight="900" fill="#b91c1c">貧</text>';
        break;
      }
      case 'bomby_mini':
      case 'mini': {
        var bMi = makeCircleBackdrop(p, '#fdf2f8', '#f472b6', '#ffffff');
        defs += bMi.defs; body += bMi.shape;
        body +=
          '<path d="M22 60 Q10 42 28 46 Q18 66 28 68 Z" fill="#f43f5e" stroke="#1e1b2e" stroke-width="2.4"/>' +
          '<path d="M98 60 Q110 42 92 46 Q102 66 92 68 Z" fill="#f43f5e" stroke="#1e1b2e" stroke-width="2.4"/>' +
          '<path d="M32 104 C34 78 86 78 88 104 Z" fill="#fb7185" stroke="#1e1b2e" stroke-width="2.8"/>' +
          '<circle cx="60" cy="56" r="24" fill="#ffe4d6" stroke="#1e1b2e" stroke-width="2.8"/>' +
          animeSparkleEyes(50, 70, 55, '#be185d', 'happy', 0.96) + animeBlush(40, 80, 62, 5.8) +
          '<circle cx="60" cy="67" r="4.2" fill="#e11d48" stroke="#1e1b2e" stroke-width="1.8"/>';
        break;
      }
      case 'bomby_big':
      case 'big': {
        var bBg = makeCircleBackdrop(p, '#fef08a', '#b91c1c', '#f59e0b');
        defs += bBg.defs; body += bBg.shape;
        body +=
          '<path d="M16 108 C18 68 102 68 104 108 Z" fill="#991b1b" stroke="#1e1b2e" stroke-width="3.4"/>' +
          '<polygon points="34,34 22,12 46,24" fill="#fde047" stroke="#1e1b2e" stroke-width="2.6"/>' +
          '<polygon points="86,34 98,12 74,24" fill="#fde047" stroke="#1e1b2e" stroke-width="2.6"/>' +
          '<circle cx="60" cy="54" r="29" fill="#f97316" stroke="#1e1b2e" stroke-width="3.2"/>' +
          animeSparkleEyes(47, 73, 50, '#fef08a', 'angry', 1.1) +
          '<rect x="42" y="64" width="36" height="14" rx="4" fill="#ffffff" stroke="#1e1b2e" stroke-width="2.6"/>' +
          '<line x1="51" y1="64" x2="51" y2="78" stroke="#1e1b2e" stroke-width="2"/><line x1="60" y1="64" x2="60" y2="78" stroke="#1e1b2e" stroke-width="2"/><line x1="69" y1="64" x2="69" y2="78" stroke="#1e1b2e" stroke-width="2"/>';
        break;
      }
      case 'bomby_pokon':
      case 'pokon': {
        var bPk = makeCircleBackdrop(p, '#e0f2fe', '#0ea5e9', '#38bdf8');
        defs += bPk.defs; body += bPk.shape;
        body +=
          '<path d="M24 106 C26 74 94 74 96 106 Z" fill="#0284c7" stroke="#1e1b2e" stroke-width="2.8"/>' +
          '<ellipse cx="38" cy="34" rx="8" ry="16" transform="rotate(-18 38 34)" fill="#38bdf8" stroke="#1e1b2e" stroke-width="2.6"/>' +
          '<ellipse cx="82" cy="34" rx="8" ry="16" transform="rotate(18 82 34)" fill="#38bdf8" stroke="#1e1b2e" stroke-width="2.6"/>' +
          '<circle cx="60" cy="56" r="24" fill="#e0f2fe" stroke="#1e1b2e" stroke-width="2.8"/>' +
          '<ellipse cx="60" cy="64" rx="14" ry="10" fill="#ffffff"/>' +
          animeSparkleEyes(49, 71, 52, '#0369a1', 'angry', 0.96) +
          '<path d="M50 67 Q60 75 70 67" fill="none" stroke="#1e1b2e" stroke-width="2.6" stroke-linecap="round"/>';
        break;
      }
      case 'bomby_king':
      case 'king': {
        var bKg = makeCircleBackdrop(p, '#9333ea', '#1e1b4b', '#fde047');
        defs += bKg.defs; body += bKg.shape;
        body +=
          buildBurstRays(60, 60, 14, 24, 55, '#c084fc', 0.45) +
          '<path d="M16 108 C18 68 102 68 104 108 Z" fill="#be123c" stroke="#1e1b2e" stroke-width="3.2"/>' +
          '<polygon points="32,36 16,8 46,24" fill="#fbbf24" stroke="#1e1b2e" stroke-width="2.8" stroke-linejoin="round"/>' +
          '<polygon points="88,36 104,8 74,24" fill="#fbbf24" stroke="#1e1b2e" stroke-width="2.8" stroke-linejoin="round"/>' +
          '<circle cx="60" cy="54" r="28" fill="#ea580c" stroke="#1e1b2e" stroke-width="3.2"/>' +
          animeSparkleEyes(47, 73, 49, '#fef08a', 'angry', 1.1) +
          '<path d="M40 65 H80 L74 79 L60 73 L46 79 Z" fill="#1e1b2e" stroke="#fbbf24" stroke-width="2.2" stroke-linejoin="round"/>';
        break;
      }
      case 'bomby_destroy':
      case 'destroy': {
        var bDs = makeCircleBackdrop(p, '#f97316', '#2a0408', '#fde047');
        defs += bDs.defs +
          '<radialGradient id="' + p + 'furn" cx="50%" cy="62%" r="50%"><stop offset="0%" stop-color="#fef08a"/><stop offset="55%" stop-color="#f97316"/><stop offset="100%" stop-color="#991b1b"/></radialGradient>' +
          '<linearGradient id="' + p + 'iron" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#475569"/><stop offset="50%" stop-color="#1e293b"/><stop offset="100%" stop-color="#090d16"/></linearGradient>';
        body += bDs.shape;
        body +=
          buildBurstRays(60, 60, 18, 22, 57, '#fde047', 0.52) +
          '<path d="M18 32 Q12 18 26 20 Q20 10 38 14 Q48 6 58 18 L52 34 Z" fill="#334155" opacity="0.72"/>' +
          '<g ' + stickerStroke(6.5) + '>' +
            '<path d="M22 44 C22 26 98 26 98 44 L103 86 L86 105 H34 L17 86 Z" fill="#1e293b"/>' +
            '<polygon points="28,36 10,8 40,26" fill="#fbbf24"/>' +
            '<polygon points="92,36 110,8 80,26" fill="#fbbf24"/>' +
            '<path d="M46 10 H74 L70 30 H50 Z" fill="#0f172a"/>' +
          '</g>' +
          '<path d="M45 10 H75 L71 17 H49 Z" fill="#dc2626" stroke="#090d16" stroke-width="2.4" stroke-linejoin="round"/>' +
          '<path d="M49 17 H71 L69 32 H51 Z" fill="url(#' + p + 'iron)" stroke="#090d16" stroke-width="2.4"/>' +
          '<path d="M24 34 Q60 22 96 34 L94 45 Q60 36 26 45 Z" fill="#b91c1c" stroke="#090d16" stroke-width="2.6" stroke-linejoin="round"/>' +
          '<polygon points="28,36 10,8 41,27" fill="#fbbf24" stroke="#78350f" stroke-width="2.4" stroke-linejoin="round"/>' +
          '<polygon points="92,36 110,8 79,27" fill="#fbbf24" stroke="#78350f" stroke-width="2.4" stroke-linejoin="round"/>' +
          '<path d="M24 44 C24 32 96 32 96 44 L100 84 H20 Z" fill="url(#' + p + 'iron)" stroke="#090d16" stroke-width="2.8" stroke-linejoin="round"/>' +
          '<circle cx="43" cy="56" r="11" fill="#111827" stroke="#f59e0b" stroke-width="2.6"/>' +
          '<circle cx="77" cy="56" r="11" fill="#111827" stroke="#f59e0b" stroke-width="2.6"/>' +
          '<circle cx="43" cy="56" r="7.5" fill="url(#' + p + 'furn)"/>' +
          '<circle cx="77" cy="56" r="7.5" fill="url(#' + p + 'furn)"/>' +
          '<path d="M35 45 L51 52 M85 45 L69 52" stroke="#dc2626" stroke-width="3.6" stroke-linecap="round"/>' +
          '<ellipse cx="43" cy="56" rx="2.3" ry="5.5" fill="#090d16"/><ellipse cx="77" cy="56" rx="2.3" ry="5.5" fill="#090d16"/>' +
          '<path d="M55 44 L60 36 L65 44 L60 51 Z" fill="#fef08a" stroke="#dc2626" stroke-width="1.8"/>' +
          '<path d="M26 70 H94 L87 86 H33 Z" fill="url(#' + p + 'furn)" stroke="#090d16" stroke-width="2.4" stroke-linejoin="round"/>' +
          '<path d="M34 70 L39 85 L44 70 L49 85 L54 70 L60 85 L66 70 L71 85 L76 70 L81 85 L86 70" fill="none" stroke="#ffffff" stroke-width="2.8" stroke-linejoin="round"/>' +
          '<path d="M18 85 H102 L90 105 H30 Z" fill="#991b1b" stroke="#090d16" stroke-width="2.6" stroke-linejoin="round"/>' +
          '<line x1="36" y1="86" x2="40" y2="104" stroke="#fbbf24" stroke-width="2.6"/><line x1="48" y1="86" x2="50" y2="104" stroke="#fbbf24" stroke-width="2.6"/><line x1="60" y1="86" x2="60" y2="104" stroke="#fbbf24" stroke-width="2.6"/><line x1="72" y1="86" x2="70" y2="104" stroke="#fbbf24" stroke-width="2.6"/><line x1="84" y1="86" x2="80" y2="104" stroke="#fbbf24" stroke-width="2.6"/>';
        break;
      }
      case 'ginji': {
        var bGj = makeCircleBackdrop(p, '#e2e8f0', '#0f172a', '#ef4444');
        defs += bGj.defs; body += bGj.shape;
        body +=
          '<path d="M22 106 C24 72 96 72 98 106 Z" fill="#0f172a" stroke="#1e293b" stroke-width="2.8"/>' +
          '<circle cx="60" cy="52" r="24" fill="#fde2c8" stroke="#1e293b" stroke-width="2.8"/>' +
          '<path d="M36 52 H84 V78 Q60 88 36 78 Z" fill="#dc2626" stroke="#1e293b" stroke-width="2.6"/>' +
          '<path d="M36 40 C42 26 78 26 84 40 L74 34 L60 40 L46 34 Z" fill="#1e293b"/>' +
          animeSparkleEyes(49, 71, 46, '#38bdf8', 'angry', 0.92) +
          '<polygon points="82,42 96,34 86,49" fill="#fde047"/>';
        break;
      }
      case 'ginji_disguise': {
        var bGd = makeCircleBackdrop(p, '#fef08a', '#fb923c', '#ffffff');
        defs += bGd.defs; body += bGd.shape;
        body +=
          '<ellipse cx="60" cy="54" rx="28" ry="26" fill="#ef4444" stroke="#1e1b2e" stroke-width="3"/>' +
          '<path d="M36 76 C30 96 42 100 48 84 M54 79 C50 98 62 102 64 82 M72 78 C72 98 86 98 86 78" fill="none" stroke="#ef4444" stroke-width="9" stroke-linecap="round"/>' +
          '<circle cx="49" cy="50" r="6.5" fill="#ffffff" stroke="#1e1b2e" stroke-width="2.2"/><circle cx="50" cy="50" r="2.6" fill="#1e1b2e"/>' +
          '<circle cx="71" cy="50" r="6.5" fill="#ffffff" stroke="#1e1b2e" stroke-width="2.2"/><circle cx="72" cy="50" r="2.6" fill="#1e1b2e"/>' +
          '<circle cx="60" cy="64" r="6" fill="#fb7185" stroke="#1e1b2e" stroke-width="2.2"/>';
        break;
      }
      case 'pato': {
        var bPt = makeCircleBackdrop(p, '#dbeafe', '#1d4ed8', '#ef4444');
        defs += bPt.defs; body += bPt.shape;
        body += '<g transform="translate(18,22) scale(1.3)">' + getIconSVG('pato', '#ef4444', 64).replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</g>';
        break;
      }
      case 'hermit': {
        var bHm = makeCircleBackdrop(p, '#fef9c3', '#f59e0b', '#fde047');
        defs += bHm.defs; body += bHm.shape;
        body +=
          buildBurstRays(60, 52, 12, 22, 52, '#ffffff', 0.65) +
          '<path d="M22 106 C26 74 94 74 98 106 Z" fill="#d97706" stroke="#1e1b2e" stroke-width="2.8"/>' +
          '<circle cx="60" cy="50" r="23" fill="#ffe0c8" stroke="#1e1b2e" stroke-width="2.8"/>' +
          '<path d="M36 58 Q60 102 84 58 Q74 86 60 96 Q46 86 36 58 Z" fill="#ffffff" stroke="#94a3b8" stroke-width="2.2"/>' +
          animeSparkleEyes(50, 70, 48, '#78350f', 'happy', 0.9) +
          '<circle cx="60" cy="24" r="7" fill="#ff70a6" stroke="#1e1b2e" stroke-width="2"/>';
        break;
      }
      case 'shocker_ono': {
        var bSh = makeCircleBackdrop(p, '#ffedd5', '#ef4444', '#fde047');
        defs += bSh.defs; body += bSh.shape;
        body +=
          '<path d="M22 106 C24 76 96 76 98 106 Z" fill="#2563eb" stroke="#1e1b2e" stroke-width="2.8"/>' +
          '<polygon points="56,78 64,78 62,102 58,102" fill="#ef4444" stroke="#1e1b2e" stroke-width="2"/>' +
          '<circle cx="60" cy="54" r="23" fill="#ffd9be" stroke="#1e1b2e" stroke-width="2.8"/>' +
          '<path d="M36 42 C38 22 82 22 84 42 Z" fill="#dc2626" stroke="#1e1b2e" stroke-width="2.6"/>' +
          '<path d="M32 42 H88" stroke="#991b1b" stroke-width="5" stroke-linecap="round"/>' +
          animeSparkleEyes(50, 70, 53, '#1e293b', 'happy', 0.95) +
          '<path d="M48 64 Q60 76 72 64 Z" fill="#ef4444" stroke="#1e1b2e" stroke-width="2.2"/>' +
          '<line x1="88" y1="62" x2="96" y2="90" stroke="#1e1b2e" stroke-width="4"/><circle cx="87" cy="58" r="7" fill="#64748b" stroke="#1e1b2e" stroke-width="2.2"/>';
        break;
      }
      case 'angel':
      case 'michael': {
        var bAn = makeCircleBackdrop(p, '#fef9c3', '#60a5fa', '#ffffff');
        defs += bAn.defs; body += bAn.shape;
        body +=
          '<ellipse cx="60" cy="22" rx="18" ry="5" fill="none" stroke="#fde047" stroke-width="4"/>' +
          '<path d="M26 70 Q8 48 28 46 Q18 68 32 76 Z" fill="#ffffff" stroke="#64748b" stroke-width="2"/>' +
          '<path d="M94 70 Q112 48 92 46 Q102 68 88 76 Z" fill="#ffffff" stroke="#64748b" stroke-width="2"/>' +
          '<path d="M34 104 C36 74 84 74 86 104 Z" fill="#ffffff" stroke="#1e1b2e" stroke-width="2.6"/>' +
          '<circle cx="60" cy="52" r="21" fill="#ffe6d5" stroke="#1e1b2e" stroke-width="2.6"/>' +
          animeSparkleEyes(51, 69, 51, '#2563eb', 'happy', 0.95) +
          '<path d="M53 63 Q60 69 67 63" fill="none" stroke="#1e1b2e" stroke-width="2.2" stroke-linecap="round"/>';
        break;
      }
      case 'devil':
      case 'king_devil': {
        var bDv = makeCircleBackdrop(p, '#f3e8ff', '#581c87', '#ef4444');
        defs += bDv.defs; body += bDv.shape;
        body +=
          '<path d="M26 104 C28 74 92 74 94 104 Z" fill="#581c87" stroke="#1e1b2e" stroke-width="2.8"/>' +
          '<polygon points="40,36 30,16 50,28" fill="#ef4444" stroke="#1e1b2e" stroke-width="2.2"/>' +
          '<polygon points="80,36 90,16 70,28" fill="#ef4444" stroke="#1e1b2e" stroke-width="2.2"/>' +
          '<circle cx="60" cy="54" r="22" fill="#a855f7" stroke="#1e1b2e" stroke-width="2.8"/>' +
          animeSparkleEyes(50, 70, 52, '#fde047', 'angry', 0.96) +
          '<path d="M48 66 Q60 74 72 66" fill="none" stroke="#fde047" stroke-width="2.5" stroke-linecap="round"/>';
        break;
      }
      case 'mameoni':
      case 'akaoni':
      case 'gaki':
      case 'enma':
      case 'sakuma': {
        var oniColors = {
          mameoni: ['#dcfce7', '#22c55e', '#16a34a'],
          akaoni:  ['#fee2e2', '#ef4444', '#dc2626'],
          gaki:    ['#fef9c3', '#eab308', '#ca8a04'],
          enma:    ['#f3e8ff', '#9333ea', '#7e22ce'],
          sakuma:  ['#dbeafe', '#1d4ed8', '#1e3a8a']
        };
        var oc = oniColors[id] || oniColors.akaoni;
        var bOn = makeCircleBackdrop(p, oc[0], oc[1], '#ffffff');
        defs += bOn.defs; body += bOn.shape;
        body += buildConductorMomotaro(62, 74, 0.70, oc[2], id === 'sakuma' || id === 'enma' ? 'super' : 'normal');
        break;
      }
      default: {
        var bDf = makeCircleBackdrop(p, '#fff0f7', '#ff9ec2', '#ffffff');
        defs += bDf.defs; body += bDf.shape;
        body += buildConductorMomotaro(62, 74, 0.72, options.color || '#ff5d9e', 'normal');
      }
    }
    return svgWrap(sz, defs, body);
  }

  function buildBurstRays(cx, cy, count, rInner, rOuter, color, opacity) {
    var out = '';
    for (var i = 0; i < count; i++) {
      var a1 = (Math.PI * 2 * i) / count;
      var a2 = a1 + (Math.PI * 2) / (count * 2.1);
      var x1 = (cx + Math.cos(a1) * rInner).toFixed(1);
      var y1 = (cy + Math.sin(a1) * rInner).toFixed(1);
      var x2 = (cx + Math.cos(a1) * rOuter).toFixed(1);
      var y2 = (cy + Math.sin(a1) * rOuter).toFixed(1);
      var x3 = (cx + Math.cos(a2) * rOuter).toFixed(1);
      var y3 = (cy + Math.sin(a2) * rOuter).toFixed(1);
      var x4 = (cx + Math.cos(a2) * rInner).toFixed(1);
      var y4 = (cy + Math.sin(a2) * rInner).toFixed(1);
      out += '<polygon points="' + x1 + ',' + y1 + ' ' + x2 + ',' + y2 + ' ' + x3 + ',' + y3 + ' ' + x4 + ',' + y4 + '" fill="' + color + '" opacity="' + opacity + '"/>';
    }
    return out;
  }

  // Real 5-petal sakura blossom helper
  function drawSakuraBlossom(cx, cy, r, rot, fill, centerFill) {
    var petals = '';
    var fillCol = fill || '#ffb3cd';
    for (var i = 0; i < 5; i++) {
      var angle = rot + i * 72;
      petals +=
        '<path d="M0 0 C-' + (r * 0.42).toFixed(1) + ' -' + (r * 0.35).toFixed(1) +
        ' -' + (r * 0.55).toFixed(1) + ' -' + (r * 0.92).toFixed(1) +
        ' -' + (r * 0.16).toFixed(1) + ' -' + r.toFixed(1) +
        ' L0 -' + (r * 0.80).toFixed(1) +
        ' L' + (r * 0.16).toFixed(1) + ' -' + r.toFixed(1) +
        ' C' + (r * 0.55).toFixed(1) + ' -' + (r * 0.92).toFixed(1) +
        ' ' + (r * 0.42).toFixed(1) + ' -' + (r * 0.35).toFixed(1) +
        ' 0 0 Z" fill="' + fillCol + '" stroke="#f472a3" stroke-width="1" transform="rotate(' + angle + ')"/>';
    }
    return (
      '<g transform="translate(' + cx + ',' + cy + ')">' +
      petals +
      '<circle cx="0" cy="0" r="' + (r * 0.22).toFixed(1) + '" fill="' + (centerFill || '#ff4d88') + '"/>' +
      '<circle cx="0" cy="0" r="' + (r * 0.10).toFixed(1) + '" fill="#ffe066"/>' +
      '</g>'
    );
  }

  function buildSakuraCanopy(flip) {
    var tr = flip ? ' transform="translate(1200,0) scale(-1,1)"' : '';
    return (
      '<g' + tr + '>' +
      // Soft pink cloud clusters behind flowers
      '<circle cx="65" cy="60" r="52" fill="#ffc4d9" opacity="0.55"/>' +
      '<circle cx="155" cy="48" r="46" fill="#ffd4e4" opacity="0.55"/>' +
      '<circle cx="245" cy="70" r="38" fill="#ffb8d2" opacity="0.5"/>' +
      '<circle cx="95" cy="128" r="42" fill="#ffc4d9" opacity="0.5"/>' +
      // Graceful curved branches
      '<path d="M-15 88 Q95 72 195 118 Q265 148 345 128" fill="none" stroke="#633a24" stroke-width="11" stroke-linecap="round"/>' +
      '<path d="M105 84 Q170 36 260 40" fill="none" stroke="#633a24" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M35 82 Q70 132 130 156" fill="none" stroke="#633a24" stroke-width="5" stroke-linecap="round"/>' +
      // Individual 5-petal blossoms layered for lush canopy
      drawSakuraBlossom(38, 62, 26, 12, '#ff9ec2') +
      drawSakuraBlossom(94, 48, 30, 35, '#ffc2d9') +
      drawSakuraBlossom(152, 66, 28, 18, '#ff8eb8') +
      drawSakuraBlossom(214, 42, 24, 52, '#ffd6e6') +
      drawSakuraBlossom(264, 48, 20, 10, '#ffb0ce') +
      drawSakuraBlossom(64, 114, 24, 40, '#ffd0e1') +
      drawSakuraBlossom(122, 126, 26, 20, '#ffa3c5') +
      drawSakuraBlossom(184, 112, 27, 65, '#ffc9dc') +
      drawSakuraBlossom(246, 128, 23, 28, '#ff98be') +
      drawSakuraBlossom(304, 126, 20, 46, '#ffd6e6') +
      drawSakuraBlossom(342, 118, 16, 15, '#ffb3cf') +
      '</g>'
    );
  }

  function buildFloatingPetals() {
    var coords = [
      [390, 165, 22], [470, 95, -28], [560, 145, 42], [740, 118, -18],
      [815, 205, 34], [325, 290, -35], [885, 300, 19], [435, 390, 26],
      [765, 375, -24], [615, 72, 15]
    ];
    var out = '';
    for (var i = 0; i < coords.length; i++) {
      var c = coords[i];
      out += '<path d="M0 -6 C4 -4 5 2 0 7 C-5 2 -4 -4 0 -6 Z" fill="#ffb8d2" opacity="0.88" transform="translate(' + c[0] + ',' + c[1] + ') rotate(' + c[2] + ') scale(1.25)"/>';
    }
    return out;
  }

  // ==================== Title Screen Right-Side Showcase Vignette ====================
  function buildTitleShowcaseParts(p) {
    var defs =
      '<linearGradient id="' + p + '_sky" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#38bdf8"/><stop offset="65%" stop-color="#bae6fd"/><stop offset="100%" stop-color="#fef9c3"/>' +
      '</linearGradient>' +
      '<linearGradient id="' + p + '_fuji" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#2563eb"/><stop offset="100%" stop-color="#1e3a8a"/>' +
      '</linearGradient>';
    var body =
      '<rect x="0" y="0" width="460" height="340" rx="22" fill="url(#' + p + '_sky)"/>' +
      buildBurstRays(230, 120, 18, 30, 230, '#ffffff', 0.34) +
      '<circle cx="230" cy="115" r="46" fill="#fde047" opacity="0.88"/>' +
      '<path d="M55 245 L182 118 Q230 98 278 118 L405 245 Z" fill="url(#' + p + '_fuji)" stroke="#1e293b" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M182 118 Q230 98 278 118 L296 146 L262 135 L230 156 L198 135 L164 146 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M0 236 Q120 205 240 234 Q355 208 460 232 L460 340 L0 340 Z" fill="#4ade80" stroke="#15803d" stroke-width="2.5"/>' +
      '<path d="M0 264 Q160 245 310 262 Q400 248 460 260 L460 340 L0 340 Z" fill="#16a34a"/>' +
      '<rect x="0" y="294" width="460" height="16" fill="#475569"/>' +
      '<line x1="0" y1="298" x2="460" y2="298" stroke="#cbd5e1" stroke-width="2.5" stroke-dasharray="14 8"/>' +
      '<g transform="translate(22,256)">' +
      '<path d="M16 32 Q6 32 18 14 Q36 2 84 2 H214 V32 Z" fill="#ffffff" stroke="#0f172a" stroke-width="3" stroke-linejoin="round"/>' +
      '<rect x="24" y="18" width="188" height="7" fill="#1d7ff2"/>' +
      '<rect x="66" y="7" width="18" height="9" rx="2" fill="#38bdf8"/><rect x="92" y="7" width="18" height="9" rx="2" fill="#38bdf8"/>' +
      '<rect x="118" y="7" width="18" height="9" rx="2" fill="#38bdf8"/><rect x="144" y="7" width="18" height="9" rx="2" fill="#38bdf8"/>' +
      '</g>' +
      buildSakuraCanopy(false) + buildSakuraCanopy(true) + buildFloatingPetals() +
      buildConductorMomotaro(328, 224, 1.38, '#ff5d9e', 'super');
    return { defs: defs, body: body };
  }

  function getTitleShowcaseSVG() {
    return (
      '<div class="title-art-frame">' +
        '<img class="title-art-img" src="assets/art/title_hero.jpg" alt="" aria-hidden="true" loading="eager" decoding="async">' +
      '</div>'
    );
  }

  var MONTH_QUOTES = {
    1: 'あけましておめでとうございます！新年も日本一をめざして出発進行！',
    2: 'まだまだ寒い2月！決算まであと少し、物件やカードを整えよう！',
    3: 'いよいよ3月！今月の終わりに運命の年度末決算が待っています！',
    4: '新年度スタート！桜満開の4月、新たな気持ちで目的地をめざそう！',
    5: '新緑まぶしい5月！鯉のぼりのように勢いよく日本中を駆け抜けよう！',
    6: 'しとしと梅雨の6月！カード駅や便利駅も上手に使って差をつけよう！',
    7: '夏本番の7月！海路や空路も活用して目的地一番乗りを狙おう！',
    8: '真っ赤な太陽の8月！夏祭りの熱気に負けずビッグチャンスをつかもう！',
    9: '実りの秋9月！臨時収入やイベントに期待しながら資産を伸ばそう！',
    10: '紅葉がきれいな10月！後半戦に向けて強力カードを集めておこう！',
    11: '冷え込みはじめる11月！決算に向けて収益率の高い物件を押さえよう！',
    12: '師走の12月！年の瀬の大逆転ドラマが起きるかも！？'
  };

  function getMonthQuote(month) {
    var m = Number(month) || 4;
    return MONTH_QUOTES[m] || MONTH_QUOTES[4];
  }

  function drawHydrangeaCluster(cx, cy, cMain, cLight) {
    return (
      '<g transform="translate(' + cx + ',' + cy + ')">' +
      '<circle cx="-12" cy="-6" r="10" fill="' + cMain + '" stroke="#21142b" stroke-width="2.2"/>' +
      '<circle cx="10" cy="-8" r="10" fill="' + cLight + '" stroke="#21142b" stroke-width="2.2"/>' +
      '<circle cx="-8" cy="10" r="10" fill="' + cLight + '" stroke="#21142b" stroke-width="2.2"/>' +
      '<circle cx="11" cy="9" r="10" fill="' + cMain + '" stroke="#21142b" stroke-width="2.2"/>' +
      '<circle cx="0" cy="0" r="10" fill="' + cMain + '" stroke="#21142b" stroke-width="2.2"/>' +
      '<circle cx="0" cy="0" r="3.5" fill="#fff3b0"/>' +
      '<circle cx="-12" cy="-6" r="2.8" fill="#fff3b0"/>' +
      '<circle cx="10" cy="-8" r="2.8" fill="#fff3b0"/>' +
      '</g>'
    );
  }

  function drawMapleLeaf(cx, cy, r, rot, fill) {
    return (
      '<path d="M0 -' + r + ' L' + (r * 0.28).toFixed(1) + ' -' + (r * 0.35).toFixed(1) +
      ' L' + (r * 0.92).toFixed(1) + ' -' + (r * 0.25).toFixed(1) +
      ' L' + (r * 0.40).toFixed(1) + ' ' + (r * 0.16).toFixed(1) +
      ' L' + (r * 0.65).toFixed(1) + ' ' + (r * 0.78).toFixed(1) +
      ' L0 ' + (r * 0.42).toFixed(1) +
      ' L-' + (r * 0.65).toFixed(1) + ' ' + (r * 0.78).toFixed(1) +
      ' L-' + (r * 0.40).toFixed(1) + ' ' + (r * 0.16).toFixed(1) +
      ' L-' + (r * 0.92).toFixed(1) + ' -' + (r * 0.25).toFixed(1) +
      ' L-' + (r * 0.28).toFixed(1) + ' -' + (r * 0.35).toFixed(1) +
      ' Z" fill="' + fill + '" stroke="#5c1a0a" stroke-width="2" stroke-linejoin="round" transform="translate(' + cx + ',' + cy + ') rotate(' + rot + ')"/>'
    );
  }

  function getMonthBannerSVG(month) {
    var m = parseInt(month, 10) || 4;
    if (m < 1 || m > 12) m = 4;
    var p = nextPrefix();
    var defs = '';
    var body = '';

    // Subtle soft white halo behind seasonal mascot so it pops cleanly over any 3D map terrain
    defs += '<radialGradient id="' + p + 'halo" cx="50%" cy="55%" r="50%">' +
      '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.65"/>' +
      '<stop offset="72%" stop-color="#ffffff" stop-opacity="0.18"/>' +
      '<stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>' +
      '</radialGradient>';
    body += '<ellipse cx="210" cy="170" rx="185" ry="120" fill="url(#' + p + 'halo)"/>';

    switch (m) {
      case 1: {
        // 1月: Kadomatsu + Sunrise Mt. Fuji + Festive Fan
        body +=
          // Golden sunrise fan
          '<path d="M210 210 L105 115 A140 140 0 0 1 315 115 Z" fill="#ffd166" stroke="#c92a2a" stroke-width="5"/>' +
          '<path d="M210 210 L145 95 M210 210 L210 80 M210 210 L275 95" stroke="#f77f00" stroke-width="3"/>' +
          // Red first sunrise
          '<circle cx="210" cy="138" r="36" fill="#ff3b4e" stroke="#ffffff" stroke-width="5"/>' +
          // Mt. Fuji foreground
          '<path d="M90 250 Q175 168 195 142 H225 Q245 168 330 250 Z" fill="#3a6ea5" stroke="#ffffff" stroke-width="6" stroke-linejoin="round"/>' +
          '<path d="M90 250 Q175 168 195 142 H225 Q245 168 330 250 Z" fill="#3a6ea5" stroke="#1b346b" stroke-width="3" stroke-linejoin="round"/>' +
          '<path d="M174 172 L195 142 H225 L246 172 L228 184 L210 170 L192 184 Z" fill="#ffffff"/>' +
          // Left & Right Kadomatsu bamboo
          '<g transform="translate(65,148)">' +
          '<rect x="14" y="18" width="16" height="62" rx="4" fill="#52b788" stroke="#21142b" stroke-width="3"/>' +
          '<rect x="30" y="6" width="16" height="74" rx="4" fill="#74c69d" stroke="#21142b" stroke-width="3"/>' +
          '<rect x="46" y="24" width="16" height="56" rx="4" fill="#40916c" stroke="#21142b" stroke-width="3"/>' +
          '<rect x="10" y="66" width="56" height="32" rx="6" fill="#e9c46a" stroke="#21142b" stroke-width="3"/>' +
          '<line x1="12" y1="78" x2="64" y2="78" stroke="#c92a2a" stroke-width="4"/>' +
          '</g>' +
          '<g transform="translate(279,148)">' +
          '<rect x="14" y="24" width="16" height="56" rx="4" fill="#40916c" stroke="#21142b" stroke-width="3"/>' +
          '<rect x="30" y="6" width="16" height="74" rx="4" fill="#74c69d" stroke="#21142b" stroke-width="3"/>' +
          '<rect x="46" y="18" width="16" height="62" rx="4" fill="#52b788" stroke="#21142b" stroke-width="3"/>' +
          '<rect x="10" y="66" width="56" height="32" rx="6" fill="#e9c46a" stroke="#21142b" stroke-width="3"/>' +
          '<line x1="12" y1="78" x2="64" y2="78" stroke="#c92a2a" stroke-width="4"/>' +
          '</g>' +
          drawSakuraBlossom(118, 95, 16, 12, '#ff6b8b', '#ffd166') +
          drawSakuraBlossom(302, 95, 16, 30, '#ff6b8b', '#ffd166');
        break;
      }

      case 2: {
        // 2月: Smiling Setsubun Oni + Bean Box + Plum Blossoms
        body +=
          drawSakuraBlossom(84, 128, 26, 15, '#ff4d79', '#ffd166') +
          drawSakuraBlossom(336, 128, 26, 40, '#ff85a2', '#ffd166') +
          drawSakuraBlossom(116, 88, 18, 25, '#ffc2d4', '#ff4d79') +
          drawSakuraBlossom(304, 88, 18, 5, '#ffc2d4', '#ff4d79') +
          // Cute red Oni peeking cheerfully
          '<g transform="translate(138,98)">' +
          '<path d="M36 30 L28 4 L50 22 Z" fill="#ffd166" stroke="#21142b" stroke-width="3" stroke-linejoin="round"/>' +
          '<path d="M108 30 L116 4 L94 22 Z" fill="#ffd166" stroke="#21142b" stroke-width="3" stroke-linejoin="round"/>' +
          '<ellipse cx="72" cy="70" rx="52" ry="44" fill="#ff4d4d" stroke="#ffffff" stroke-width="7"/>' +
          '<ellipse cx="72" cy="70" rx="52" ry="44" fill="#ff4d4d" stroke="#21142b" stroke-width="3.4"/>' +
          '<path d="M30 42 Q46 22 64 34 Q82 22 98 34 Q112 24 118 44" fill="#ffbe0b" stroke="#21142b" stroke-width="3"/>' +
          drawAnimeEyes(52, 92, 66, '#1b1b2f', 0) +
          '<ellipse cx="36" cy="78" rx="7" ry="4" fill="#ff94ad"/>' +
          '<ellipse cx="108" cy="78" rx="7" ry="4" fill="#ff94ad"/>' +
          '<path d="M56 84 Q72 98 88 84 Z" fill="#ffffff" stroke="#21142b" stroke-width="2.6"/>' +
          '</g>' +
          // Wooden bean masu box in front
          '<g transform="translate(150,198)">' +
          '<rect x="0" y="14" width="120" height="62" rx="8" fill="#deb887" stroke="#ffffff" stroke-width="6"/>' +
          '<rect x="0" y="14" width="120" height="62" rx="8" fill="#deb887" stroke="#5c3a21" stroke-width="3.4"/>' +
          '<circle cx="28" cy="14" r="9" fill="#ffe184" stroke="#8a5a00" stroke-width="2"/>' +
          '<circle cx="48" cy="11" r="9" fill="#ffd166" stroke="#8a5a00" stroke-width="2"/>' +
          '<circle cx="68" cy="12" r="9" fill="#ffe184" stroke="#8a5a00" stroke-width="2"/>' +
          '<circle cx="90" cy="14" r="9" fill="#ffd166" stroke="#8a5a00" stroke-width="2"/>' +
          '<text x="60" y="54" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="26" fill="#5c3a21">福</text>' +
          '</g>';
        break;
      }

      case 3: {
        // 3月: Peach Blossoms + Hishimochi + Bonbori Lanterns
        body +=
          '<g transform="translate(76,120)">' +
          '<ellipse cx="26" cy="40" rx="22" ry="20" fill="#fff0f6" stroke="#21142b" stroke-width="3"/>' +
          '<rect x="21" y="60" width="10" height="58" fill="#21142b"/>' +
          '<rect x="8" y="114" width="36" height="10" rx="4" fill="#d6326d" stroke="#21142b" stroke-width="2.5"/>' +
          drawSakuraBlossom(26, 40, 12, 10, '#ff699f') +
          '</g>' +
          '<g transform="translate(292,120)">' +
          '<ellipse cx="26" cy="40" rx="22" ry="20" fill="#fff0f6" stroke="#21142b" stroke-width="3"/>' +
          '<rect x="21" y="60" width="10" height="58" fill="#21142b"/>' +
          '<rect x="8" y="114" width="36" height="10" rx="4" fill="#d6326d" stroke="#21142b" stroke-width="2.5"/>' +
          drawSakuraBlossom(26, 40, 12, 24, '#ff699f') +
          '</g>' +
          // 3-layer Hishimochi diamond rice cake
          '<g transform="translate(120,164)">' +
          '<polygon points="90,48 168,78 90,108 12,78" fill="#59c965" stroke="#ffffff" stroke-width="6" stroke-linejoin="round"/>' +
          '<polygon points="90,48 168,78 90,108 12,78" fill="#59c965" stroke="#21142b" stroke-width="3" stroke-linejoin="round"/>' +
          '<polygon points="90,26 168,56 90,86 12,56" fill="#ffffff" stroke="#21142b" stroke-width="3" stroke-linejoin="round"/>' +
          '<polygon points="90,4 168,34 90,64 12,34" fill="#ff85b3" stroke="#21142b" stroke-width="3" stroke-linejoin="round"/>' +
          '</g>' +
          drawSakuraBlossom(150, 96, 26, 10, '#ff85b3', '#ffe066') +
          drawSakuraBlossom(270, 96, 26, 42, '#ff85b3', '#ffe066') +
          drawSakuraBlossom(210, 124, 30, 22, '#ffb3cf', '#ff4d88');
        break;
      }

      case 4: {
        // 4月: Blooming Sakura Wreath + Smiling Spring Bird
        body +=
          '<circle cx="210" cy="175" r="88" fill="none" stroke="#ff9ec2" stroke-width="18" opacity="0.65"/>' +
          drawSakuraBlossom(122, 130, 30, 10, '#ff9ec2') +
          drawSakuraBlossom(298, 130, 30, 44, '#ff9ec2') +
          drawSakuraBlossom(112, 205, 28, 28, '#ffc4d9') +
          drawSakuraBlossom(308, 205, 28, 60, '#ffc4d9') +
          drawSakuraBlossom(160, 250, 26, 18, '#ff8eb8') +
          drawSakuraBlossom(260, 250, 26, 35, '#ff8eb8') +
          drawSakuraBlossom(210, 262, 24, 5, '#ffd6e6') +
          // Cute plump spring bird mascot
          '<g transform="translate(150,128)">' +
          '<ellipse cx="60" cy="64" rx="46" ry="42" fill="#8fd65b" stroke="#ffffff" stroke-width="7"/>' +
          '<ellipse cx="60" cy="64" rx="46" ry="42" fill="#8fd65b" stroke="#21142b" stroke-width="3.4"/>' +
          '<ellipse cx="60" cy="78" rx="30" ry="22" fill="#f6ffe0"/>' +
          drawAnimeEyes(43, 77, 54, '#21142b', 0) +
          '<ellipse cx="32" cy="66" rx="6" ry="3.5" fill="#ff8fa3" opacity="0.75"/>' +
          '<ellipse cx="88" cy="66" rx="6" ry="3.5" fill="#ff8fa3" opacity="0.75"/>' +
          '<polygon points="53,66 67,66 60,76" fill="#ff9f1c" stroke="#21142b" stroke-width="2.2" stroke-linejoin="round"/>' +
          '</g>';
        break;
      }

      case 5: {
        // 5月: Flying Koinobori Carp Streamers + Purple Iris
        body +=
          '<line x1="88" y1="68" x2="88" y2="275" stroke="#5c3a21" stroke-width="8" stroke-linecap="round"/>' +
          '<circle cx="88" cy="64" r="11" fill="#ffd166" stroke="#21142b" stroke-width="3"/>' +
          // Black Magoi carp
          '<g transform="translate(96,86)">' +
          '<path d="M0 24 Q70 -6 175 18 Q210 24 235 4 L218 32 L235 56 Q205 38 175 42 Q70 60 0 36 Z" fill="#2b2d42" stroke="#ffffff" stroke-width="6" stroke-linejoin="round"/>' +
          '<path d="M0 24 Q70 -6 175 18 Q210 24 235 4 L218 32 L235 56 Q205 38 175 42 Q70 60 0 36 Z" fill="#2b2d42" stroke="#111" stroke-width="3" stroke-linejoin="round"/>' +
          '<circle cx="28" cy="27" r="9" fill="#ffffff" stroke="#111" stroke-width="2"/><circle cx="30" cy="27" r="4.5" fill="#111"/>' +
          '<path d="M62 18 Q74 30 62 42 M96 18 Q108 30 96 42 M130 20 Q142 30 130 40" fill="none" stroke="#8d99ae" stroke-width="3.5" stroke-linecap="round"/>' +
          '</g>' +
          // Red Higoi carp
          '<g transform="translate(96,154)">' +
          '<path d="M0 22 Q65 -4 155 16 Q186 22 206 6 L190 29 L206 50 Q180 34 155 38 Q65 54 0 34 Z" fill="#ef3b3b" stroke="#ffffff" stroke-width="6" stroke-linejoin="round"/>' +
          '<path d="M0 22 Q65 -4 155 16 Q186 22 206 6 L190 29 L206 50 Q180 34 155 38 Q65 54 0 34 Z" fill="#ef3b3b" stroke="#21142b" stroke-width="3" stroke-linejoin="round"/>' +
          '<circle cx="25" cy="25" r="8" fill="#ffffff" stroke="#21142b" stroke-width="2"/><circle cx="27" cy="25" r="4" fill="#111"/>' +
          '<path d="M56 17 Q67 27 56 38 M88 18 Q99 27 88 37 M120 19 Q130 27 120 35" fill="none" stroke="#ffd166" stroke-width="3.2" stroke-linecap="round"/>' +
          '</g>' +
          // Green/Iris accent at bottom-right
          '<g transform="translate(275,212)">' +
          '<path d="M24 62 L14 14 M24 62 L34 10 M24 62 L44 26" stroke="#2a9d8f" stroke-width="7" stroke-linecap="round"/>' +
          '<ellipse cx="24" cy="14" rx="18" ry="11" fill="#7209b7" stroke="#21142b" stroke-width="2.5"/>' +
          '<ellipse cx="14" cy="24" rx="12" ry="8" fill="#9d4edd" stroke="#21142b" stroke-width="2.2"/>' +
          '<ellipse cx="34" cy="24" rx="12" ry="8" fill="#9d4edd" stroke="#21142b" stroke-width="2.2"/>' +
          '<circle cx="24" cy="14" r="4" fill="#ffd166"/>' +
          '</g>';
        break;
      }

      case 6: {
        // 6月: Reference 609165aa.jpg! Plush Raincloud Mascot + Hydrangea Wreath + Raindrops + Teru-teru Bozu
        body +=
          // Dangling amber bead strings + glossy blue raindrops
          '<path d="M134 205 L118 238 M168 214 L168 248 M252 214 L252 248 M286 205 L312 228" stroke="#f4a261" stroke-width="5" stroke-dasharray="4 7" stroke-linecap="round"/>' +
          '<path d="M118 238 C128 256 128 274 118 274 C108 274 108 256 118 238 Z" fill="#3a86ff" stroke="#ffffff" stroke-width="4"/>' +
          '<path d="M118 238 C128 256 128 274 118 274 C108 274 108 256 118 238 Z" fill="#3a86ff" stroke="#123a7a" stroke-width="2.4"/>' +
          '<path d="M168 244 C178 262 178 280 168 280 C158 280 158 262 168 244 Z" fill="#4cc9f0" stroke="#ffffff" stroke-width="4"/>' +
          '<path d="M168 244 C178 262 178 280 168 280 C158 280 158 262 168 244 Z" fill="#4cc9f0" stroke="#123a7a" stroke-width="2.4"/>' +
          '<path d="M252 244 C262 262 262 280 252 280 C242 280 242 262 252 244 Z" fill="#3a86ff" stroke="#ffffff" stroke-width="4"/>' +
          '<path d="M252 244 C262 262 262 280 252 280 C242 280 242 262 252 244 Z" fill="#3a86ff" stroke="#123a7a" stroke-width="2.4"/>' +
          // Smiling plush Raincloud mascot body
          '<path d="M126 196 C100 194 94 156 118 144 C124 110 174 100 210 112 C246 100 296 110 302 144 C326 156 320 194 294 196 C280 220 238 220 210 212 C182 220 140 220 126 196 Z" fill="#8ea4be" stroke="#ffffff" stroke-width="8" stroke-linejoin="round"/>' +
          '<path d="M126 196 C100 194 94 156 118 144 C124 110 174 100 210 112 C246 100 296 110 302 144 C326 156 320 194 294 196 C280 220 238 220 210 212 C182 220 140 220 126 196 Z" fill="#8ea4be" stroke="#2c3e55" stroke-width="3.6" stroke-linejoin="round"/>' +
          // Cloud cyan smiling eyes + cute smile
          '<ellipse cx="185" cy="176" rx="7" ry="11" fill="#00b4d8" stroke="#1e2f44" stroke-width="2"/>' +
          '<ellipse cx="235" cy="176" rx="7" ry="11" fill="#00b4d8" stroke="#1e2f44" stroke-width="2"/>' +
          '<circle cx="183" cy="172" r="2.5" fill="#ffffff"/>' +
          '<circle cx="233" cy="172" r="2.5" fill="#ffffff"/>' +
          '<path d="M198 192 Q210 202 222 192" fill="none" stroke="#1e2f44" stroke-width="3.4" stroke-linecap="round"/>' +
          // Hydrangea floral wreath (アジサイ)
          drawHydrangeaCluster(128, 128, '#3a86ff', '#90e0ef') +
          drawHydrangeaCluster(164, 108, '#ff4d88', '#ffb3cc') +
          drawHydrangeaCluster(256, 108, '#9b5de5', '#d8b4ff') +
          drawHydrangeaCluster(292, 128, '#f72585', '#ff9ec2') +
          // Cute Teru-teru Bozu dangling right
          '<g transform="translate(316,222) rotate(-25)">' +
          '<path d="M0 18 L-16 44 Q0 50 16 44 Z" fill="#ffffff" stroke="#1e2f44" stroke-width="3" stroke-linejoin="round"/>' +
          '<circle cx="0" cy="12" r="14" fill="#ffffff" stroke="#1e2f44" stroke-width="3"/>' +
          '<path d="M-9 22 H9" stroke="#3a86ff" stroke-width="3"/>' +
          '<circle cx="-5" cy="10" r="2.2" fill="#1e2f44"/><circle cx="5" cy="10" r="2.2" fill="#1e2f44"/>' +
          '<path d="M-4 16 Q0 19 4 16" fill="none" stroke="#1e2f44" stroke-width="2" stroke-linecap="round"/>' +
          '</g>';
        break;
      }

      case 7: {
        // 7月: Sparkling Fireworks + Cheerful Nyudogumo Summer Cloud
        body +=
          // Bursting fireworks left and right
          buildBurstRays(108, 120, 14, 14, 54, '#ffd166', 0.95) +
          buildBurstRays(108, 120, 14, 6, 36, '#ff4d6d', 0.95) +
          buildBurstRays(314, 114, 14, 14, 56, '#4cc9f0', 0.95) +
          buildBurstRays(314, 114, 14, 6, 38, '#ffd166', 0.95) +
          // Fluffy smiling Nyudogumo cloud mascot
          '<path d="M132 238 C110 236 106 202 128 192 C126 158 156 140 182 148 C194 118 228 118 240 148 C266 140 296 158 294 192 C316 202 312 236 290 238 Z" fill="#ffffff" stroke="#1d7ff2" stroke-width="6" stroke-linejoin="round"/>' +
          drawAnimeEyes(188, 232, 186, '#1d7ff2', 0) +
          '<path d="M196 204 Q210 216 224 204" fill="none" stroke="#1d3557" stroke-width="3.4" stroke-linecap="round"/>' +
          '<ellipse cx="172" cy="196" rx="6" ry="3.5" fill="#ff94ad" opacity="0.7"/>' +
          '<ellipse cx="248" cy="196" rx="6" ry="3.5" fill="#ff94ad" opacity="0.7"/>';
        break;
      }

      case 8: {
        // 8月: Smiling Cool Sunglasses Sun + Juicy Red Watermelon
        body +=
          // Radiant sun rays + face
          buildBurstRays(156, 152, 14, 48, 86, '#ffb703', 0.92) +
          '<circle cx="156" cy="152" r="52" fill="#ffd60a" stroke="#ffffff" stroke-width="6"/>' +
          '<circle cx="156" cy="152" r="52" fill="#ffd60a" stroke="#c96a00" stroke-width="3.2"/>' +
          '<rect x="122" y="138" width="28" height="17" rx="5" fill="#1d2230" stroke="#ffffff" stroke-width="2"/>' +
          '<rect x="162" y="138" width="28" height="17" rx="5" fill="#1d2230" stroke="#ffffff" stroke-width="2"/>' +
          '<line x1="150" y1="145" x2="162" y2="145" stroke="#1d2230" stroke-width="3.5"/>' +
          '<path d="M138 170 Q156 184 174 170" fill="none" stroke="#9e2a00" stroke-width="3.4" stroke-linecap="round"/>' +
          // Juicy watermelon wedge right
          '<g transform="translate(205,156) rotate(-14)">' +
          '<path d="M0 30 A80 80 0 0 0 150 30 Z" fill="#2b9348" stroke="#ffffff" stroke-width="6" stroke-linejoin="round"/>' +
          '<path d="M0 30 A80 80 0 0 0 150 30 Z" fill="#2b9348" stroke="#1b4332" stroke-width="3" stroke-linejoin="round"/>' +
          '<path d="M10 30 A68 68 0 0 0 140 30 Z" fill="#f1faee"/>' +
          '<path d="M16 30 A60 60 0 0 0 134 30 Z" fill="#ef233c"/>' +
          '<circle cx="48" cy="48" r="3.5" fill="#1d2230"/><circle cx="75" cy="58" r="3.5" fill="#1d2230"/>' +
          '<circle cx="102" cy="48" r="3.5" fill="#1d2230"/><circle cx="62" cy="40" r="3" fill="#1d2230"/>' +
          '<circle cx="90" cy="40" r="3" fill="#1d2230"/>' +
          '</g>';
        break;
      }

      case 9: {
        // 9月: Golden Full Moon + Cute Moon Rabbit + Tsukimi Dango
        body +=
          '<circle cx="210" cy="148" r="78" fill="#ffe066" stroke="#ffffff" stroke-width="6"/>' +
          '<circle cx="210" cy="148" r="78" fill="#ffe066" stroke="#c97a00" stroke-width="3.2"/>' +
          // Cute white rabbit silhouette/mascot inside moon
          '<g transform="translate(172,102)">' +
          '<ellipse cx="26" cy="24" rx="8" ry="22" fill="#ffffff" stroke="#c97a00" stroke-width="2.6" transform="rotate(-10 26 24)"/>' +
          '<ellipse cx="48" cy="24" rx="8" ry="22" fill="#ffffff" stroke="#c97a00" stroke-width="2.6" transform="rotate(10 48 24)"/>' +
          '<circle cx="38" cy="54" r="22" fill="#ffffff" stroke="#c97a00" stroke-width="2.6"/>' +
          '<circle cx="31" cy="52" r="2.8" fill="#e63946"/><circle cx="45" cy="52" r="2.8" fill="#e63946"/>' +
          '<path d="M34 60 Q38 64 42 60" fill="none" stroke="#c97a00" stroke-width="2.2" stroke-linecap="round"/>' +
          '</g>' +
          // Susuki pampas grass left
          '<path d="M90 250 Q94 175 112 135 M106 250 Q114 185 130 155" fill="none" stroke="#8d6e63" stroke-width="4" stroke-linecap="round"/>' +
          '<ellipse cx="114" cy="136" rx="8" ry="22" fill="#f4d35e" transform="rotate(14 114 136)"/>' +
          '<ellipse cx="132" cy="156" rx="7" ry="18" fill="#f4d35e" transform="rotate(18 132 156)"/>' +
          // Stacked Tsukimi Dango right
          '<g transform="translate(262,192)">' +
          '<rect x="6" y="42" width="76" height="24" rx="4" fill="#d4a373" stroke="#5c3a21" stroke-width="3"/>' +
          '<circle cx="24" cy="34" r="11" fill="#ffffff" stroke="#21142b" stroke-width="2.4"/>' +
          '<circle cx="44" cy="34" r="11" fill="#ffffff" stroke="#21142b" stroke-width="2.4"/>' +
          '<circle cx="64" cy="34" r="11" fill="#ffffff" stroke="#21142b" stroke-width="2.4"/>' +
          '<circle cx="34" cy="19" r="11" fill="#ffffff" stroke="#21142b" stroke-width="2.4"/>' +
          '<circle cx="54" cy="19" r="11" fill="#ffffff" stroke="#21142b" stroke-width="2.4"/>' +
          '<circle cx="44" cy="4" r="11" fill="#ffe066" stroke="#21142b" stroke-width="2.4"/>' +
          '</g>';
        break;
      }

      case 10: {
        // 10月: Crimson & Amber Momiji Maple Leaves + Smiling Chestnut Mascot
        body +=
          drawMapleLeaf(108, 134, 34, -22, '#e63946') +
          drawMapleLeaf(312, 134, 34, 24, '#f77f00') +
          drawMapleLeaf(132, 224, 26, -35, '#fcbf49') +
          drawMapleLeaf(288, 224, 26, 35, '#d62828') +
          // Cute smiling chestnut mascot
          '<g transform="translate(152,130)">' +
          '<path d="M58 14 C88 22 108 54 102 88 C94 114 22 114 14 88 C8 54 28 22 58 14 Z" fill="#8c3b19" stroke="#ffffff" stroke-width="7" stroke-linejoin="round"/>' +
          '<path d="M58 14 C88 22 108 54 102 88 C94 114 22 114 14 88 C8 54 28 22 58 14 Z" fill="#8c3b19" stroke="#21142b" stroke-width="3.2" stroke-linejoin="round"/>' +
          '<path d="M18 82 Q58 72 98 82 C92 108 24 108 18 82 Z" fill="#e9c46a" stroke="#21142b" stroke-width="2.4"/>' +
          drawAnimeEyes(42, 74, 58, '#21142b', 0) +
          '<path d="M48 73 Q58 82 68 73" fill="none" stroke="#21142b" stroke-width="3" stroke-linecap="round"/>' +
          '</g>';
        break;
      }

      case 11: {
        // 11月: Cozy Steaming Roasted Sweet Potato (焼き芋) + Falling Leaves
        body +=
          drawMapleLeaf(96, 152, 24, -18, '#f77f00') +
          drawMapleLeaf(324, 152, 24, 24, '#ffd166') +
          // Rising cozy steam
          '<path d="M172 135 Q162 114 176 96 M210 128 Q200 105 214 86 M248 135 Q238 114 252 96" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" opacity="0.88"/>' +
          // Split Yaki-imo smiling mascot
          '<g transform="translate(116,144)">' +
          '<ellipse cx="60" cy="64" rx="52" ry="34" fill="#9b2242" stroke="#ffffff" stroke-width="7" transform="rotate(-14 60 64)"/>' +
          '<ellipse cx="60" cy="64" rx="52" ry="34" fill="#9b2242" stroke="#21142b" stroke-width="3.2" transform="rotate(-14 60 64)"/>' +
          '<ellipse cx="128" cy="64" rx="52" ry="34" fill="#9b2242" stroke="#ffffff" stroke-width="7" transform="rotate(14 128 64)"/>' +
          '<ellipse cx="128" cy="64" rx="52" ry="34" fill="#9b2242" stroke="#21142b" stroke-width="3.2" transform="rotate(14 128 64)"/>' +
          '<ellipse cx="94" cy="64" rx="30" ry="26" fill="#ffd60a" stroke="#b5651d" stroke-width="3"/>' +
          '<circle cx="84" cy="60" r="3.4" fill="#21142b"/><circle cx="104" cy="60" r="3.4" fill="#21142b"/>' +
          '<path d="M88 70 Q94 76 100 70" fill="none" stroke="#21142b" stroke-width="2.6" stroke-linecap="round"/>' +
          '</g>';
        break;
      }

      case 12: {
        // 12月: Jolly Snowman + Decorated Christmas Tree + Snowflakes
        body +=
          // Christmas tree left
          '<g transform="translate(88,108)">' +
          '<rect x="34" y="104" width="16" height="24" fill="#6f4e37" stroke="#21142b" stroke-width="2.5"/>' +
          '<polygon points="42,10 8,62 76,62" fill="#2d9d5b" stroke="#ffffff" stroke-width="5" stroke-linejoin="round"/>' +
          '<polygon points="42,38 4,94 80,94" fill="#25854c" stroke="#21142b" stroke-width="3" stroke-linejoin="round"/>' +
          '<polygon points="42,64 0,114 84,114" fill="#1e6b3d" stroke="#21142b" stroke-width="3" stroke-linejoin="round"/>' +
          '<polygon points="42,10 8,62 76,62" fill="#2d9d5b" stroke="#21142b" stroke-width="3" stroke-linejoin="round"/>' +
          '<polygon points="42,-4 46,6 56,7 48,14 50,24 42,19 34,24 36,14 28,7 38,6" fill="#ffd60a" stroke="#21142b" stroke-width="2"/>' +
          '<circle cx="32" cy="52" r="5" fill="#ff4d6d"/><circle cx="52" cy="76" r="5" fill="#4cc9f0"/><circle cx="28" cy="98" r="5" fill="#ffd60a"/>' +
          '</g>' +
          // Jolly Snowman with Santa hat right
          '<g transform="translate(202,118)">' +
          '<circle cx="62" cy="96" r="40" fill="#ffffff" stroke="#8ecae6" stroke-width="4"/>' +
          '<circle cx="62" cy="48" r="30" fill="#ffffff" stroke="#8ecae6" stroke-width="4"/>' +
          '<rect x="38" y="68" width="48" height="12" rx="6" fill="#e63946" stroke="#21142b" stroke-width="2.4"/>' +
          '<path d="M40 24 L62 -4 L84 24 Z" fill="#e63946" stroke="#21142b" stroke-width="2.8" stroke-linejoin="round"/>' +
          '<rect x="36" y="20" width="52" height="9" rx="4" fill="#ffffff" stroke="#21142b" stroke-width="2.4"/>' +
          '<circle cx="62" cy="-6" r="7" fill="#ffffff" stroke="#21142b" stroke-width="2.2"/>' +
          '<circle cx="52" cy="44" r="3.4" fill="#21142b"/><circle cx="72" cy="44" r="3.4" fill="#21142b"/>' +
          '<polygon points="60,48 75,52 60,55" fill="#ff9f1c" stroke="#21142b" stroke-width="1.6"/>' +
          '<path d="M51 58 Q62 65 73 58" fill="none" stroke="#21142b" stroke-width="2.6" stroke-linecap="round"/>' +
          '</g>' +
          '<circle cx="72" cy="108" r="6" fill="#ffffff" opacity="0.9"/><circle cx="348" cy="102" r="7" fill="#ffffff" opacity="0.9"/><circle cx="332" cy="242" r="5" fill="#ffffff" opacity="0.9"/>';
        break;
      }
    }

    return bannerWrap(defs, body, '0 0 420 300', 'xMidYMid meet');
  }

  // ==================== Scene Banners (Cut-ins, Settlement, Title) ====================
  function getSceneBannerSVG(sceneType, payload) {
    var p = nextPrefix();
    var info = payload || {};
    var defs = '';
    var body = '';

    if (sceneType === 'settlement_bg') {
      return '<img class="scene-bg-art" src="assets/art/settlement_bg.jpg" alt="" aria-hidden="true" loading="eager" decoding="async">';
    }

    if (sceneType === 'title_bg') {
      defs = '<linearGradient id="' + p + '_tb" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient>';
      body = '<rect width="800" height="450" fill="url(#' + p + '_tb)"/>';
      return bannerWrap(defs, body, '0 0 800 450', 'xMidYMid slice');
    }

    var paletteMap = {
      goal_cutin: ['#fde047', '#f97316', '#ffffff'],
      oidon_cutin: ['#fed7aa', '#ea580c', '#fef08a'],
      oidon_bye_cutin: ['#bfdbfe', '#2563eb', '#fef08a'],
      zekkocho_cutin: ['#fef08a', '#f59e0b', '#ffffff'],
      chou_zekkocho_cutin: ['#f0abfc', '#ec4899', '#fef08a'],
      galaxy_cutin: ['#312e81', '#0f172a', '#93c5fd'],
      helicopter_cutin: ['#7dd3fc', '#0284c7', '#ffffff'],
      hermit_cutin: ['#fef9c3', '#d97706', '#ffffff'],
      race_cutin: ['#bbf7d0', '#16a34a', '#fef08a'],
      news_cutin: ['#dbeafe', '#1e40af', '#ffffff'],
      economy_cutin: ['#fde68a', '#b45309', '#ffffff'],
      card_cutin: ['#e0f2fe', '#0369a1', '#ffffff'],
      hero_cutin: ['#fef3c7', '#991b1b', '#fde047'],
      kaiju_cutin: ['#dcfce7', '#15803d', '#fde047'],
      ginji_cutin: ['#334155', '#0f172a', '#ef4444'],
      ginji_busted: ['#bfdbfe', '#1d4ed8', '#ef4444'],
      bomby_cutin: ['#7f1d1d', '#1e1b4b', '#f97316'],
      transform_feint_cutin: ['#581c87', '#09090b', '#f43f5e'],
      bombiras_cutin: ['#991b1b', '#09090b', '#fca5a5']
    };
    var pal = paletteMap[sceneType] || ['#fef08a', '#1d4ed8', '#ffffff'];
    defs = '<linearGradient id="' + p + '_sc" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="' + pal[0] + '"/><stop offset="100%" stop-color="' + pal[1] + '"/></linearGradient>';
    body =
      '<rect width="640" height="220" rx="18" fill="url(#' + p + '_sc)"/>' +
      buildBurstRays(160, 110, 18, 28, 340, pal[2], 0.32) +
      '<circle cx="160" cy="110" r="88" fill="#ffffff" opacity="0.18"/>';
    var charKey = info.charId || (
      sceneType === 'oidon_cutin' ? 'oidon' :
      sceneType === 'oidon_bye_cutin' ? 'oidon_bye' :
      sceneType === 'zekkocho_cutin' ? 'zekkocho' :
      sceneType === 'chou_zekkocho_cutin' ? 'chou_zekkocho' :
      sceneType === 'hermit_cutin' ? 'hermit' :
      sceneType === 'race_cutin' ? 'shocker_ono' :
      sceneType === 'ginji_cutin' ? 'ginji' :
      sceneType === 'ginji_busted' ? 'pato' :
      sceneType === 'kaiju_cutin' ? 'kaiju' :
      sceneType === 'hero_cutin' ? (info.heroId || 'hero') :
      sceneType === 'transform_feint_cutin' ? 'bomby_destroy' :
      sceneType === 'bomby_cutin' || sceneType === 'bombiras_cutin' ? ('bomby_' + (info.bombyType || 'king')) :
      'momotaro'
    );
    body += '<g transform="translate(86,28) scale(1.38)">' +
            getCharacterVectorSVG(charKey, 120, info).replace(/^<svg[^>]*>|<\/svg>$/g, '') +
            '</g>';
    return bannerWrap(defs, body, '0 0 640 220', 'xMidYMid slice');
  }

  var _artExports = {
    getIconSVG: getIconSVG,
    getCharacterSVG: getCharacterSVG,
    getTitleShowcaseSVG: getTitleShowcaseSVG,
    getMonthBannerSVG: getMonthBannerSVG,
    getMonthQuote: getMonthQuote,
    getSceneBannerSVG: getSceneBannerSVG
  };
  window.Momo.Art = _artExports;
  window.Momo.Illustrations = _artExports;
})();
