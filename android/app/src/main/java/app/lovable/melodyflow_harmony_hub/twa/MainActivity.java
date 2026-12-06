package app.lovable.melodyflow_harmony_hub.twa;

import android.Manifest;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Build;
import android.view.View;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.activity.OnBackPressedCallback;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {
    private static final int CADENCE_BG_COLOR = Color.parseColor("#1C2534");
    private static final long DOUBLE_BACK_WINDOW_MS = 2000L;
    private static final String AUDIO_HOOK_JS =
        "(function(){" +
        "  if (!window.__cadenceAudioHooked) {" +
        "    window.__cadenceAudioHooked = true;" +
        "    var origPlay = HTMLAudioElement.prototype.play;" +
        "    HTMLAudioElement.prototype.play = function() {" +
        "      window.__cadenceAudio = this;" +
        "      return origPlay.apply(this, arguments);" +
        "    };" +
        "  }" +
        "  if (!document.getElementById('cadence-native-player-style')) {" +
        "    var st = document.createElement('style');" +
        "    st.id = 'cadence-native-player-style';" +
        "    st.textContent = " +
        "      '.player-transport button[aria-label=\"Previous\"], .player-transport button[aria-label=\"Next\"] {' +" +
        "      '  width: 3.5rem !important; height: 3.5rem !important; border-radius: 9999px !important;' +" +
        "      '  background: rgba(255,255,255,0.11) !important; border: 1px solid rgba(255,255,255,0.12) !important;' +" +
        "      '  backdrop-filter: blur(12px) !important; -webkit-backdrop-filter: blur(12px) !important;' +" +
        "      '}' +" +
        "      'input[aria-label=\"Seek\"].cadence-wave-enhanced {' +" +
        "      '  position: relative; z-index: 2; height: 2.25rem !important; margin: 0 !important; padding: 0 !important; background: transparent !important;' +" +
        "      '}' +" +
        "      'input[aria-label=\"Seek\"].cadence-wave-enhanced::-webkit-slider-runnable-track {' +" +
        "      '  height: 6px; background: transparent;' +" +
        "      '}' +" +
        "      'input[aria-label=\"Seek\"].cadence-wave-enhanced::-webkit-slider-thumb {' +" +
        "      '  -webkit-appearance: none; width: 16px; height: 16px; margin-top: -5px; border-radius: 9999px;' +" +
        "      '  background: #4B98F4; border: 2.5px solid #ffffff; box-shadow: 0 0 12px rgba(75,152,244,0.85);' +" +
        "      '}' +" +
        "      'button[aria-label=\"Open now playing\"] {' +" +
        "      '  padding: 0 !important; justify-content: flex-start !important; height: auto !important;' +" +
        "      '}' +" +
        "      'button[aria-label=\"Open now playing\"] > span {' +" +
        "      '  flex: 1 1 0%; min-width: 0;' +" +
        "      '}' +" +
        "      '.cadence-mini-card, .cadence-mini-progress {' +" +
        "      '  max-width: 100% !important; width: 100% !important;' +" +
        "      '}' +" +
        "      'nav[aria-label=\"Primary\"] {' +" +
        "      '  left: 0.75rem !important; right: 0.75rem !important; bottom: 0.75rem !important;' +" +
        "      '  width: auto !important; transform: none !important;' +" +
        "      '}';" +
        "    (document.head || document.documentElement).appendChild(st);" +
        "  }" +
        "  if (!window.__cadenceWaveObserver) {" +
        "    window.__cadenceWaveObserver = true;" +
        "    var attachWave = function() {" +
        "      var input = document.querySelector('input[aria-label=\"Seek\"]');" +
        "      if (!input || input.dataset.cadenceWaveAttached) return;" +
        "      input.dataset.cadenceWaveAttached = '1';" +
        "      input.classList.add('cadence-wave-enhanced');" +
        "      var parent = input.parentElement;" +
        "      if (!parent) return;" +
        "      if (getComputedStyle(parent).position === 'static') parent.style.position = 'relative';" +
        "      var canvas = document.createElement('canvas');" +
        "      canvas.style.cssText = 'position:absolute;left:0;right:0;top:0;height:36px;width:100%;pointer-events:none;z-index:1;';" +
        "      parent.insertBefore(canvas, input);" +
        "      var phase = 0, last = performance.now();" +
        "      var renderWave = function(now) {" +
        "        if (!document.body.contains(input)) return;" +
        "        var dt = Math.min(0.05, (now - last) / 1000); last = now;" +
        "        var a = window.__cadenceAudio;" +
        "        var isPlaying = a ? !a.paused : true;" +
        "        if (isPlaying) phase += dt * 3.2;" +
        "        var dpr = Math.min(window.devicePixelRatio || 1, 2);" +
        "        var rect = canvas.getBoundingClientRect();" +
        "        var w = Math.max(1, Math.round(rect.width * dpr)), h = Math.max(1, Math.round(rect.height * dpr));" +
        "        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }" +
        "        var ctx = canvas.getContext('2d');" +
        "        if (ctx) {" +
        "          ctx.clearRect(0, 0, w, h);" +
        "          var maxV = Math.max(1, Number(input.max) || 1);" +
        "          var curV = Math.max(0, Math.min(maxV, Number(input.value) || 0));" +
        "          var ratio = curV / maxV;" +
        "          var trackH = 6 * dpr, trackY = (h - trackH) / 2;" +
        "          ctx.fillStyle = 'rgba(255,255,255,0.20)';" +
        "          ctx.beginPath(); ctx.roundRect(0, trackY, w, trackH, trackH/2); ctx.fill();" +
        "          var pw = w * ratio;" +
        "          if (pw > 2) {" +
        "            var layers = [{f:0.022,s:1.0,a:1.0,al:0.40,c:'#4B98F4'},{f:0.034,s:-1.35,a:0.72,al:0.48,c:'#A9C9F4'},{f:0.015,s:0.7,a:0.58,al:0.34,c:'#DCE4F0'}];" +
        "            var maxAmp = (isPlaying ? 11 : 3.5) * dpr;" +
        "            for (var i = 0; i < layers.length; i++) {" +
        "              var L = layers[i]; ctx.beginPath(); ctx.moveTo(0, trackY + 2 * dpr);" +
        "              for (var x = 0; x <= pw; x += Math.max(2, Math.round(3 * dpr))) {" +
        "                var env = Math.sin((x / pw) * Math.PI);" +
        "                var y = (trackY + 2 * dpr) - env * (0.5 + 0.5 * Math.sin(x * (L.f / dpr) + phase * L.s)) * maxAmp * L.a;" +
        "                ctx.lineTo(x, y);" +
        "              }" +
        "              ctx.lineTo(pw, trackY + 2 * dpr); ctx.closePath(); ctx.fillStyle = L.c; ctx.globalAlpha = L.al; ctx.fill();" +
        "            }" +
        "            ctx.globalAlpha = 1;" +
        "            var grad = ctx.createLinearGradient(0, 0, pw, 0);" +
        "            grad.addColorStop(0, '#4B98F4'); grad.addColorStop(0.5, '#A9C9F4'); grad.addColorStop(1, '#DCE4F0');" +
        "            ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(0, trackY, pw, trackH, trackH/2); ctx.fill();" +
        "          }" +
        "        }" +
        "        requestAnimationFrame(renderWave);" +
        "      };" +
        "      requestAnimationFrame(renderWave);" +
        "    };" +
        "    var layoutMiniBar = function() {" +
        "      var openBtn = document.querySelector('button[aria-label=\"Open now playing\"]');" +
        "      var nav = document.querySelector('nav[aria-label=\"Primary\"]');" +
        "      if (!openBtn) return;" +
        "      var card = openBtn.parentElement;" +
        "      var wrap = card ? card.parentElement : null;" +
        "      if (card) card.classList.add('cadence-mini-card');" +
        "      if (wrap && wrap.children[1]) wrap.children[1].classList.add('cadence-mini-progress');" +
        "      if (wrap && nav) {" +
        "        var navRect = nav.getBoundingClientRect();" +
        "        if (navRect.height > 0) {" +
        "          var offset = Math.ceil(window.innerHeight - navRect.top) + 10;" +
        "          wrap.style.setProperty('bottom', offset + 'px', 'important');" +
        "        }" +
        "      }" +
        "    };" +
        "    var domTimer = null;" +
        "    var onDomChange = function() {" +
        "      if (domTimer) return;" +
        "      domTimer = setTimeout(function() { domTimer = null; attachWave(); layoutMiniBar(); }, 60);" +
        "    };" +
        "    new MutationObserver(onDomChange).observe(document.documentElement, { childList: true, subtree: true });" +
        "    window.addEventListener('resize', layoutMiniBar);" +
        "    attachWave(); layoutMiniBar();" +
        "  }" +
        "})()";

    private static final String CUSTOM_PLAYLIST_JS =
        "(function(){" +
        "  if (window.__cadencePlaylistInjected) return;" +
        "  window.__cadencePlaylistInjected = true;" +
        "  function readPrefs() { try { return JSON.parse(localStorage.getItem('cadence.v1') || '{}'); } catch(e) { return {}; } }" +
        "  function writePrefs(p) { try { localStorage.setItem('cadence.v1', JSON.stringify(p)); } catch(e) {} }" +
        "  function getCurrentTrack() {" +
        "    var ms = navigator.mediaSession && navigator.mediaSession.metadata;" +
        "    var overlay = document.querySelector('div.fixed.inset-0.z-50');" +
        "    var h1 = overlay ? overlay.querySelector('h1') : null;" +
        "    var mini = document.querySelector('button[aria-label=\"Open now playing\"]');" +
        "    var miniSpans = mini ? mini.querySelectorAll('span span') : null;" +
        "    var title = (ms && ms.title) || (h1 && h1.textContent.trim()) || (miniSpans && miniSpans[0] && miniSpans[0].textContent.trim()) || '';" +
        "    if (!title || title === 'Library') return null;" +
        "    var artist = (ms && ms.artist) || (miniSpans && miniSpans[1] && miniSpans[1].textContent.trim()) || '';" +
        "    var art = (ms && ms.artwork && ms.artwork.length) ? ms.artwork[ms.artwork.length - 1].src : '';" +
        "    if (!art && overlay) { var img = overlay.querySelector('img.player-cover'); if (img) art = img.src; }" +
        "    var p = readPrefs();" +
        "    var fromLib = (p.library || []).find(function(t){ return t && t.title === title; });" +
        "    if (fromLib) return fromLib;" +
        "    var fromHist = (p.history || []).find(function(h){ return h && h.track && h.track.title === title; });" +
        "    if (fromHist) return fromHist.track;" +
        "    return { id: 'custom_' + title.toLowerCase().replace(/[^a-z0-9]+/g,'_'), title: title, artist: artist, image: art };" +
        "  }" +
        "  function playTrackList(tracks, startIdx) {" +
        "    if (!tracks || !tracks.length) return;" +
        "    if (typeof window.__cadencePlayQueue === 'function') { window.__cadencePlayQueue(tracks, startIdx || 0); return; }" +
        "    var anchor = document.querySelector('nav[aria-label=\"Primary\"]') || document.getElementById('root') || document.body;" +
        "    var fk = anchor ? Object.keys(anchor).find(function(k){ return k.indexOf('__reactFiber$') === 0 || k.indexOf('__reactInternalInstance$') === 0; }) : null;" +
        "    var f = fk ? anchor[fk] : null;" +
        "    while (f) {" +
        "      var v = f.memoizedProps && f.memoizedProps.value;" +
        "      if (v && typeof v.playQueue === 'function') { v.playQueue(tracks, startIdx || 0); return; }" +
        "      f = f.return;" +
        "    }" +
        "    var rootEl = document.getElementById('root');" +
        "    if (rootEl) {" +
        "      var ck = Object.keys(rootEl).find(function(k){ return k.indexOf('__reactContainer$') === 0; });" +
        "      var q = ck ? [rootEl[ck]] : []; var seen = 0;" +
        "      while (q.length && seen < 400) {" +
        "        seen++; var node = q.shift(); if (!node) continue;" +
        "        var val = node.memoizedProps && node.memoizedProps.value;" +
        "        if (val && typeof val.playQueue === 'function') { val.playQueue(tracks, startIdx || 0); return; }" +
        "        if (node.child) q.push(node.child); if (node.sibling) q.push(node.sibling);" +
        "      }" +
        "    }" +
        "  }" +
        "  function isInAnyPlaylist(track) {" +
        "    if (!track) return false;" +
        "    var pls = readPrefs().playlists || [];" +
        "    return pls.some(function(pl){ return (pl.tracks || []).some(function(t){ return t.id === track.id || t.title === track.title; }); });" +
        "  }" +
        "  function openPlaylistModal() {" +
        "    var track = getCurrentTrack(); if (!track) return;" +
        "    var old = document.getElementById('cadence-pl-modal'); if (old) old.remove();" +
        "    var ov = document.createElement('div');" +
        "    ov.id = 'cadence-pl-modal';" +
        "    ov.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,0.62);padding:16px;backdrop-filter:blur(6px);';" +
        "    ov.onclick = function(e){ if (e.target === ov) ov.remove(); };" +
        "    var card = document.createElement('div');" +
        "    card.style.cssText = 'width:100%;max-width:380px;border-radius:18px;border:1px solid rgba(255,255,255,0.12);background:#221f1a;color:#f6f3ed;padding:16px;font-family:system-ui,sans-serif;';" +
        "    function renderModal() {" +
        "      var p = readPrefs(); var pls = p.playlists || [];" +
        "      card.innerHTML = '<div style=\"display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;\"><strong style=\"font-size:15px;\">Add to custom playlist</strong><button id=\"cpl-close\" style=\"background:none;border:none;color:#aaa;font-size:18px;cursor:pointer;\">✕</button></div>' +" +
        "        '<div style=\"display:flex;gap:8px;margin-bottom:12px;\"><input id=\"cpl-new-name\" placeholder=\"New playlist name…\" style=\"flex:1;min-width:0;border-radius:12px;border:1px solid rgba(255,255,255,0.12);background:#171512;color:#fff;padding:8px 12px;font-size:13.5px;outline:none;\"/><button id=\"cpl-create\" style=\"border:none;border-radius:12px;background:#e6b963;color:#1b1710;font-weight:600;padding:8px 14px;font-size:13px;\">Create</button></div>' +" +
        "        '<div id=\"cpl-list\" style=\"max-height:220px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;\"></div>';" +
        "      card.querySelector('#cpl-close').onclick = function(){ ov.remove(); };" +
        "      card.querySelector('#cpl-create').onclick = function() {" +
        "        var inp = card.querySelector('#cpl-new-name'); var name = (inp.value || '').trim(); if (!name) return;" +
        "        var np = readPrefs(); np.playlists = np.playlists || [];" +
        "        np.playlists.unshift({ id: 'pl_' + Date.now(), name: name, tracks: [track] });" +
        "        writePrefs(np); updatePlusButton(); renderModal(); syncLibraryUi();" +
        "      };" +
        "      var listEl = card.querySelector('#cpl-list');" +
        "      if (!pls.length) { listEl.innerHTML = '<p style=\"text-align:center;color:#999;font-size:12.5px;padding:12px 0;\">No custom playlists yet. Create one above.</p>'; return; }" +
        "      pls.forEach(function(pl) {" +
        "        var has = (pl.tracks || []).some(function(t){ return t.id === track.id || t.title === track.title; });" +
        "        var row = document.createElement('button');" +
        "        row.type = 'button';" +
        "        row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;width:100%;padding:10px 12px;border-radius:12px;text-align:left;font-size:13.5px;color:' + (has ? '#e6b963' : '#f6f3ed') + ';background:' + (has ? 'rgba(230,185,99,0.12)' : 'transparent') + ';border:1px solid ' + (has ? 'rgba(230,185,99,0.55)' : 'rgba(255,255,255,0.1)') + ';';" +
        "        row.innerHTML = '<span style=\"overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500;\">' + pl.name.replace(/</g,'&lt;') + '</span><span style=\"margin-left:8px;font-size:12px;\">' + (pl.tracks||[]).length + ' ' + (has ? '✓' : '+') + '</span>';" +
        "        row.onclick = function() {" +
        "          var np = readPrefs(); np.playlists = (np.playlists || []).map(function(item){" +
        "            if (item.id !== pl.id) return item;" +
        "            var ts = item.tracks || [];" +
        "            var ex = ts.some(function(t){ return t.id === track.id || t.title === track.title; });" +
        "            return { id: item.id, name: item.name, tracks: ex ? ts.filter(function(t){ return t.id !== track.id && t.title !== track.title; }) : [track].concat(ts) };" +
        "          });" +
        "          writePrefs(np); updatePlusButton(); renderModal(); syncLibraryUi();" +
        "        };" +
        "        listEl.appendChild(row);" +
        "      });" +
        "    }" +
        "    renderModal(); ov.appendChild(card); document.body.appendChild(ov);" +
        "  }" +
        "  function updatePlusButton() {" +
        "    var heartBtn = document.querySelector('button[aria-label=\"Save song to library\"], button[aria-label=\"Remove song from library\"]');" +
        "    if (!heartBtn || !heartBtn.parentElement) return;" +
        "    var existing = document.getElementById('cadence-pl-add-btn');" +
        "    if (!existing) {" +
        "      existing = document.createElement('button');" +
        "      existing.id = 'cadence-pl-add-btn';" +
        "      existing.type = 'button';" +
        "      existing.style.cssText = 'width:40px;height:40px;border-radius:9999px;border:1px solid rgba(255,255,255,0.12);display:inline-grid;place-items:center;background:transparent;color:#f6f3ed;margin-top:4px;flex-shrink:0;';" +
        "      existing.onclick = openPlaylistModal;" +
        "      heartBtn.parentElement.insertBefore(existing, heartBtn);" +
        "    }" +
        "    var added = isInAnyPlaylist(getCurrentTrack());" +
        "    var nextState = added ? '1' : '0';" +
        "    if (existing.dataset.plState === nextState) return;" +
        "    existing.dataset.plState = nextState;" +
        "    existing.style.borderColor = added ? 'rgba(230,185,99,0.6)' : 'rgba(255,255,255,0.12)';" +
        "    existing.style.color = added ? '#e6b963' : '#f6f3ed';" +
        "    existing.innerHTML = added" +
        "      ? '<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><polyline points=\"20 6 9 17 4 12\"/></svg>'" +
        "      : '<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><line x1=\"12\" y1=\"5\" x2=\"12\" y2=\"19\"/><line x1=\"5\" y1=\"12\" x2=\"19\" y2=\"12\"/></svg>';" +
        "  }" +
        "  var activeCustomPlId = null;" +
        "  function renderCustomPlaylistView(main, tabRow) {" +
        "    var view = document.getElementById('cadence-custom-pl-view');" +
        "    var sibling = tabRow.nextElementSibling;" +
        "    while (sibling) {" +
        "      if (sibling.id !== 'cadence-custom-pl-view') {" +
        "        sibling.style.display = activeCustomPlId ? 'none' : '';" +
        "      }" +
        "      sibling = sibling.nextElementSibling;" +
        "    }" +
        "    if (!activeCustomPlId) { if (view) view.remove(); return; }" +
        "    var pls = readPrefs().playlists || [];" +
        "    var pl = pls.find(function(x){ return x.id === activeCustomPlId; });" +
        "    if (!pl) { activeCustomPlId = null; renderCustomPlaylistView(main, tabRow); return; }" +
        "    if (!view) {" +
        "      view = document.createElement('div'); view.id = 'cadence-custom-pl-view';" +
        "      view.style.cssText = 'margin-top:24px;';" +
        "      tabRow.insertAdjacentElement('afterend', view);" +
        "    }" +
        "    var tracks = (pl.tracks || []).filter(function(t){ return t && t.title && t.title !== 'Library'; });" +
        "    view.innerHTML = '';" +
        "    if (!tracks.length) {" +
        "      view.innerHTML = '<div style=\"margin-top:32px;border-radius:16px;border:1px solid rgba(255,255,255,0.08);background:rgba(255,255,255,0.03);padding:32px;text-align:center;\"><p style=\"font-size:16px;margin:0;\">No songs in ' + pl.name.replace(/</g,'&lt;') + ' yet</p><p style=\"margin-top:8px;font-size:13.5px;color:#9c968b;\">Tap the + button on any song to add it here.</p></div>';" +
        "      return;" +
        "    }" +
        "    var playAll = document.createElement('button'); playAll.type = 'button';" +
        "    playAll.textContent = 'Play all (' + tracks.length + ')';" +
        "    playAll.style.cssText = 'width:100%;border:none;border-radius:12px;background:#e6b963;color:#1b1710;padding:14px;font-size:14.5px;font-weight:600;margin-bottom:16px;';" +
        "    playAll.onclick = function() { playTrackList(tracks, 0); };" +
        "    view.appendChild(playAll);" +
        "    var ul = document.createElement('ul'); ul.style.cssText = 'list-style:none;padding:0;margin:0;display:grid;gap:4px;';" +
        "    tracks.forEach(function(t, idx) {" +
        "      var li = document.createElement('li');" +
        "      var row = document.createElement('button'); row.type = 'button';" +
        "      row.style.cssText = 'display:flex;align-items:center;gap:12px;width:100%;padding:10px 4px;background:transparent;border:none;border-bottom:1px solid rgba(255,255,255,0.08);text-align:left;color:#f6f3ed;';" +
        "      row.innerHTML = (t.image ? '<img src=\"' + t.image.replace(/\"/g,'&quot;') + '\" style=\"width:44px;height:44px;border-radius:8px;object-fit:cover;flex-shrink:0;\"/>' : '') +" +
        "        '<div style=\"min-width:0;flex:1;\"><div style=\"font-size:14px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;\">' + (t.title||'Untitled').replace(/</g,'&lt;') + '</div><div style=\"font-size:12px;color:#9c968b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;\">' + (t.artist||'').replace(/</g,'&lt;') + '</div></div>';" +
        "      row.onclick = function() { playTrackList(tracks, idx); };" +
        "      li.appendChild(row); ul.appendChild(li);" +
        "    });" +
        "    view.appendChild(ul);" +
        "  }" +
        "  function syncLibraryUi() {" +
        "    if (location.pathname !== '/library') { activeCustomPlId = null; return; }" +
        "    var main = document.querySelector('main'); if (!main) return;" +
        "    var oldRen = document.getElementById('cadence-rename-lib-btn'); if (oldRen) oldRen.remove();" +
        "    var p = readPrefs(); var likedLabel = p.likedName || 'Liked';" +
        "    var btns = Array.from(main.querySelectorAll('button'));" +
        "    var savedBtn = btns.find(function(b){ return !b.classList.contains('cadence-custom-pl-chip') && /Saved|Liked/i.test(b.textContent || '') && !b.id; });" +
        "    var recentBtn = btns.find(function(b){ return !b.classList.contains('cadence-custom-pl-chip') && /Recent/i.test(b.textContent || '') && !b.id; });" +
        "    if (savedBtn && !savedBtn.dataset.cadenceHooked) {" +
        "      savedBtn.dataset.cadenceHooked = '1';" +
        "      savedBtn.addEventListener('click', function(){ activeCustomPlId = null; var tr = savedBtn.parentElement; if (tr) { tr.dataset.plSig = ''; syncLibraryUi(); } });" +
        "    }" +
        "    if (recentBtn && !recentBtn.dataset.cadenceHooked) {" +
        "      recentBtn.dataset.cadenceHooked = '1';" +
        "      recentBtn.addEventListener('click', function(){ activeCustomPlId = null; var tr = recentBtn.parentElement; if (tr) { tr.dataset.plSig = ''; syncLibraryUi(); } });" +
        "    }" +
        "    if (savedBtn && (savedBtn.textContent || '').trim() !== likedLabel) {" +
        "      var svg = savedBtn.querySelector('svg');" +
        "      savedBtn.textContent = ''; if (svg) savedBtn.appendChild(svg); savedBtn.appendChild(document.createTextNode(' ' + likedLabel));" +
        "    }" +
        "    var tabRow = savedBtn ? savedBtn.parentElement : null; if (!tabRow) return;" +
        "    tabRow.style.flexWrap = 'wrap';" +
        "    var pls = p.playlists || [];" +
        "    var sig = (activeCustomPlId || '') + '|' + JSON.stringify(pls.map(function(x){ return [x.id, x.name, (x.tracks||[]).length]; }));" +
        "    if (tabRow.dataset.plSig === sig) { renderCustomPlaylistView(main, tabRow); return; }" +
        "    tabRow.dataset.plSig = sig;" +
        "    tabRow.querySelectorAll('.cadence-custom-pl-chip').forEach(function(el){ el.remove(); });" +
        "    pls.forEach(function(pl) {" +
        "      var isSel = activeCustomPlId === pl.id;" +
        "      var cBtn = document.createElement('button'); cBtn.type = 'button'; cBtn.className = 'cadence-custom-pl-chip';" +
        "      cBtn.textContent = pl.name;" +
        "      cBtn.style.cssText = 'display:flex;align-items:center;gap:6px;border-radius:9999px;padding:10px 16px;font-size:13.5px;font-weight:500;user-select:none;-webkit-user-select:none;' + (isSel ? 'border:1px solid rgba(230,185,99,0.7);background:rgba(230,185,99,0.12);color:#e6b963;' : 'border:1px solid rgba(255,255,255,0.12);background:transparent;color:#ccc;');" +
        "      var holdTimer = null, didHold = false;" +
        "      cBtn.onpointerdown = function() { didHold = false; holdTimer = setTimeout(function(){ didHold = true; var nn = prompt('Rename playlist:', pl.name); if (nn && nn.trim()) { var np = readPrefs(); np.playlists = (np.playlists||[]).map(function(x){ return x.id===pl.id ? {id:x.id,name:nn.trim(),tracks:x.tracks} : x; }); writePrefs(np); tabRow.dataset.plSig = ''; syncLibraryUi(); } }, 500); };" +
        "      cBtn.onpointerup = cBtn.onpointerleave = cBtn.onpointercancel = function() { if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; } };" +
        "      cBtn.oncontextmenu = function(e) { e.preventDefault(); var nn = prompt('Rename playlist:', pl.name); if (nn && nn.trim()) { var np = readPrefs(); np.playlists = (np.playlists||[]).map(function(x){ return x.id===pl.id ? {id:x.id,name:nn.trim(),tracks:x.tracks} : x; }); writePrefs(np); tabRow.dataset.plSig = ''; syncLibraryUi(); } };" +
        "      cBtn.onclick = function() { if (didHold) { didHold = false; return; } activeCustomPlId = pl.id; tabRow.dataset.plSig = ''; syncLibraryUi(); };" +
        "      tabRow.appendChild(cBtn);" +
        "    });" +
        "    var newBtn = document.createElement('button'); newBtn.type = 'button'; newBtn.className = 'cadence-custom-pl-chip';" +
        "    newBtn.textContent = '+ New playlist';" +
        "    newBtn.style.cssText = 'border-radius:9999px;border:1px dashed rgba(230,185,99,0.55);padding:10px 16px;font-size:13.5px;font-weight:500;color:#e6b963;background:transparent;';" +
        "    newBtn.onclick = function() { var n = prompt('Enter custom playlist name:'); if (n && n.trim()) { var np = readPrefs(); np.playlists = np.playlists || []; var created = { id: 'pl_' + Date.now(), name: n.trim(), tracks: [] }; np.playlists.unshift(created); writePrefs(np); activeCustomPlId = created.id; tabRow.dataset.plSig = ''; syncLibraryUi(); } };" +
        "    tabRow.appendChild(newBtn);" +
        "    renderCustomPlaylistView(main, tabRow);" +
        "  }" +
        "  var scheduled = false, isMutating = false;" +
        "  function scheduleUiSync() {" +
        "    if (isMutating || scheduled) return;" +
        "    scheduled = true;" +
        "    setTimeout(function() {" +
        "      scheduled = false; isMutating = true;" +
        "      try { updatePlusButton(); syncLibraryUi(); } finally { isMutating = false; }" +
        "    }, 80);" +
        "  }" +
        "  new MutationObserver(scheduleUiSync).observe(document.documentElement, { childList: true, subtree: true });" +
        "  scheduleUiSync();" +
        "})()";
    private OnBackPressedCallback playerBackCallback;
    private long lastBackPressMs = 0L;

    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(NativeMediaPlugin.class);
        super.onCreate(savedInstanceState);
        setupDynamicSystemBarInsets();
        if (getBridge() != null) {
            getBridge().addWebViewListener(new WebViewListener() {
                @Override
                public void onPageCommitVisible(WebView view, String url) {
                    view.evaluateJavascript(AUDIO_HOOK_JS, null);
                    view.evaluateJavascript(CUSTOM_PLAYLIST_JS, null);
                }
            });
            if (getBridge().getWebView() != null) {
                getBridge().getWebView().evaluateJavascript(AUDIO_HOOK_JS, null);
                getBridge().getWebView().evaluateJavascript(CUSTOM_PLAYLIST_JS, null);
            }
        }
        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            ActivityCompat.requestPermissions(this, new String[]{Manifest.permission.POST_NOTIFICATIONS}, 9042);
        }

        // Registered after super.onCreate so it runs before Capacitor's AppPlugin back handler.
        // 1) Closes the full-screen Now Playing overlay if open.
        // 2) If not on Home (/), navigates to Home via the TabBar link without interrupting audio.
        // 3) On Home, double-tap Back within 2s closes the app.
        playerBackCallback = new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView webView = getBridge() != null ? getBridge().getWebView() : null;
                if (webView == null) {
                    handleHomeBackPress();
                    return;
                }
                String script =
                    "(function() {" +
                    "  var btn = document.querySelector('button[title=\"Close player\"][aria-label=\"Close\"]');" +
                    "  if (btn && btn.getClientRects().length > 0) {" +
                    "    var hiddenParent = btn.closest('[aria-hidden=\"true\"]');" +
                    "    if (!hiddenParent) { btn.click(); return 'closed_player'; }" +
                    "  }" +
                    "  if (location.pathname !== '/') {" +
                    "    var homeLink = document.querySelector('nav a[href=\"/\"]');" +
                    "    if (homeLink) { homeLink.click(); return 'went_home'; }" +
                    "    location.assign('/'); return 'went_home';" +
                    "  }" +
                    "  return 'at_home';" +
                    "})()";
                webView.evaluateJavascript(script, result -> {
                    if ("\"closed_player\"".equals(result) || "\"went_home\"".equals(result)) {
                        lastBackPressMs = 0L;
                        return;
                    }
                    handleHomeBackPress();
                });
            }
        };
        getOnBackPressedDispatcher().addCallback(this, playerBackCallback);
    }

    private void setupDynamicSystemBarInsets() {
        View decorView = getWindow().getDecorView();
        decorView.setBackgroundColor(CADENCE_BG_COLOR);

        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), decorView);
        if (controller != null) {
            controller.setAppearanceLightStatusBars(false);
            controller.setAppearanceLightNavigationBars(false);
        }

        View contentView = findViewById(android.R.id.content);
        if (contentView == null) return;
        contentView.setBackgroundColor(CADENCE_BG_COLOR);

        ViewCompat.setOnApplyWindowInsetsListener(contentView, (view, windowInsets) -> {
            Insets systemBars = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
            );
            Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
            int bottomInset = windowInsets.isVisible(WindowInsetsCompat.Type.ime())
                ? Math.max(systemBars.bottom, ime.bottom)
                : systemBars.bottom;

            view.setPadding(systemBars.left, systemBars.top, systemBars.right, bottomInset);
            return WindowInsetsCompat.CONSUMED;
        });
        ViewCompat.requestApplyInsets(contentView);
    }

    private void handleHomeBackPress() {
        long now = System.currentTimeMillis();
        if (now - lastBackPressMs <= DOUBLE_BACK_WINDOW_MS) {
            finish();
        } else {
            lastBackPressMs = now;
            Toast.makeText(this, "Press back again to exit", Toast.LENGTH_SHORT).show();
        }
    }

    private void forwardBackPress() {
        if (playerBackCallback == null) return;
        playerBackCallback.setEnabled(false);
        try {
            getOnBackPressedDispatcher().onBackPressed();
        } finally {
            playerBackCallback.setEnabled(true);
        }
    }
}
