package app.lovable.melodyflow_harmony_hub.twa;

import android.content.Intent;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebView;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONObject;

@CapacitorPlugin(name = "NativeMedia")
public class NativeMediaPlugin extends Plugin {
    private static NativeMediaPlugin activePlugin;
    private static final Handler mainHandler = new Handler(Looper.getMainLooper());
    private static boolean syncLoopActive = false;
    private static long lastKnownDurationMs = 0L;

    @Override
    public void load() {
        activePlugin = this;
    }

    @PluginMethod
    public void update(PluginCall call) {
        final String title = call.getString("title", "Cadence");
        final String artist = call.getString("artist", "");
        final boolean playing = Boolean.TRUE.equals(call.getBoolean("playing", false));
        final String explicitAlbum = call.getString("album", "");
        final String explicitArtwork = call.getString("artworkUrl", "");
        final String explicitRepeat = call.getString("repeatMode", "");

        mainHandler.post(() -> {
            WebView webView = getBridge() != null ? getBridge().getWebView() : null;
            if (webView == null) {
                startMediaService(title, artist, explicitAlbum, explicitArtwork, 0L, 0L, playing, explicitRepeat);
                call.resolve();
                return;
            }
            String js =
                "(function() {" +
                "  try {" +
                "    var ms = navigator.mediaSession && navigator.mediaSession.metadata;" +
                "    var art = (ms && ms.artwork && ms.artwork.length) ? ms.artwork[ms.artwork.length - 1].src : '';" +
                "    if (!art) { var img = document.querySelector('.player-cover, img[alt*=\"cover art\"]'); if (img && img.src) art = img.src; }" +
                "    var audio = window.__cadenceAudio || document.querySelector('audio');" +
                "    var dur = (audio && isFinite(audio.duration) && audio.duration > 0) ? Math.round(audio.duration * 1000) : 0;" +
                "    var pos = (audio && isFinite(audio.currentTime)) ? Math.round(audio.currentTime * 1000) : 0;" +
                "    if (dur <= 0) {" +
                "      var seekEl = document.querySelector('input[aria-label=\"Seek\"]');" +
                "      if (seekEl && Number(seekEl.max) > 1) { dur = Math.round(Number(seekEl.max) * 1000); pos = Math.round((Number(seekEl.value) || 0) * 1000); }" +
                "    }" +
                "    var prefs = {}; try { prefs = JSON.parse(localStorage.getItem('cadence.v1') || '{}'); } catch(e) {}" +
                "    var rep = (prefs.audio && prefs.audio.repeat) ? prefs.audio.repeat : 'all';" +
                "    return JSON.stringify({ album: (ms && ms.album) || 'Cadence', art: art || '', dur: dur, pos: pos, rep: rep });" +
                "  } catch(e) { return '{}'; }" +
                "})()";
            webView.evaluateJavascript(js, raw -> {
                String album = explicitAlbum;
                String art = explicitArtwork;
                String rep = explicitRepeat;
                long dur = 0L;
                long pos = 0L;
                try {
                    String unquoted = raw != null && raw.startsWith("\"")
                        ? new org.json.JSONTokener(raw).nextValue().toString()
                        : raw;
                    if (unquoted != null && unquoted.startsWith("{")) {
                        JSONObject obj = new JSONObject(unquoted);
                        if (album.isEmpty()) album = obj.optString("album", "Cadence");
                        if (art.isEmpty()) art = obj.optString("art", "");
                        if (rep.isEmpty()) rep = obj.optString("rep", "all");
                        dur = obj.optLong("dur", 0L);
                        pos = obj.optLong("pos", 0L);
                    }
                } catch (Exception ignored) {
                }
                lastKnownDurationMs = dur;
                startMediaService(title, artist, album, art, dur, pos, playing, rep);
                if (playing || dur == 0L) {
                    startSyncLoop();
                } else {
                    stopSyncLoop();
                }
                call.resolve();
            });
        });
    }

    private static void startSyncLoop() {
        if (syncLoopActive) return;
        syncLoopActive = true;
        mainHandler.removeCallbacks(syncRunnable);
        mainHandler.postDelayed(syncRunnable, 600L);
    }

    private static void stopSyncLoop() {
        syncLoopActive = false;
        mainHandler.removeCallbacks(syncRunnable);
    }

    private static final Runnable syncRunnable = new Runnable() {
        @Override
        public void run() {
            if (!syncLoopActive || activePlugin == null || activePlugin.getBridge() == null) {
                syncLoopActive = false;
                return;
            }
            WebView webView = activePlugin.getBridge().getWebView();
            if (webView == null) {
                syncLoopActive = false;
                return;
            }
            String js =
                "(function() {" +
                "  try {" +
                "    var a = window.__cadenceAudio || document.querySelector('audio');" +
                "    var ms = navigator.mediaSession && navigator.mediaSession.metadata;" +
                "    var art = (ms && ms.artwork && ms.artwork.length) ? ms.artwork[ms.artwork.length - 1].src : '';" +
                "    if (!art) { var img = document.querySelector('.player-cover, img[alt*=\"cover art\"]'); if (img && img.src) art = img.src; }" +
                "    var dur = (a && isFinite(a.duration) && a.duration > 0) ? Math.round(a.duration * 1000) : 0;" +
                "    var pos = (a && isFinite(a.currentTime)) ? Math.round(a.currentTime * 1000) : -1;" +
                "    if (dur <= 0) {" +
                "      var seekEl = document.querySelector('input[aria-label=\"Seek\"]');" +
                "      if (seekEl && Number(seekEl.max) > 1) { dur = Math.round(Number(seekEl.max) * 1000); pos = Math.round((Number(seekEl.value) || 0) * 1000); }" +
                "    }" +
                "    var playing = a ? !a.paused : false;" +
                "    return JSON.stringify({ dur: dur, pos: pos, playing: playing, art: art || '' });" +
                "  } catch(e) { return '{}'; }" +
                "})()";
            webView.evaluateJavascript(js, raw -> {
                boolean keepRunning = false;
                try {
                    String unquoted = raw != null && raw.startsWith("\"")
                        ? new org.json.JSONTokener(raw).nextValue().toString()
                        : raw;
                    if (unquoted != null && unquoted.startsWith("{")) {
                        JSONObject obj = new JSONObject(unquoted);
                        long dur = obj.optLong("dur", 0L);
                        long pos = obj.optLong("pos", -1L);
                        boolean playing = obj.optBoolean("playing", false);
                        String art = obj.optString("art", "");
                        if (dur > 0L) lastKnownDurationMs = dur;
                        CadenceMediaService.syncFromWeb(dur, pos, playing, art);
                        keepRunning = playing || (dur == 0L);
                    }
                } catch (Exception ignored) {
                }
                if (keepRunning && syncLoopActive) {
                    mainHandler.postDelayed(this, 1000L);
                } else {
                    syncLoopActive = false;
                }
            });
        }
    };

    private void startMediaService(
        String title,
        String artist,
        String album,
        String artworkUrl,
        long durationMs,
        long positionMs,
        boolean playing,
        String repeatMode
    ) {
        Intent intent = new Intent(getContext(), CadenceMediaService.class);
        intent.putExtra("title", title);
        intent.putExtra("artist", artist);
        intent.putExtra("album", album);
        intent.putExtra("artworkUrl", artworkUrl);
        intent.putExtra("durationMs", durationMs);
        intent.putExtra("positionMs", positionMs);
        intent.putExtra("playing", playing);
        intent.putExtra("repeatMode", repeatMode);
        ContextCompat.startForegroundService(getContext(), intent);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        stopSyncLoop();
        Intent intent = new Intent(getContext(), CadenceMediaService.class).setAction(CadenceMediaService.ACTION_STOP);
        getContext().startService(intent);
        call.resolve();
    }

    static void emitAction(String action) {
        if ("toggle".equals(action)) {
            startSyncLoop();
        } else if ("stop".equals(action)) {
            stopSyncLoop();
        }
        if (activePlugin == null) return;
        JSObject payload = new JSObject();
        payload.put("action", action);
        activePlugin.notifyListeners("mediaAction", payload);
    }

    static void seekToMs(final long posMs) {
        if (activePlugin == null || activePlugin.getBridge() == null) return;
        mainHandler.post(() -> {
            WebView webView = activePlugin.getBridge().getWebView();
            if (webView == null) return;
            double sec = posMs / 1000.0;
            webView.evaluateJavascript(
                "(function(){ var a = window.__cadenceAudio || document.querySelector('audio'); if (a) { a.currentTime = " + sec + "; a.dispatchEvent(new Event('timeupdate')); } })()",
                null
            );
        });
    }

    static void cycleRepeat() {
        if (activePlugin == null || activePlugin.getBridge() == null) return;
        mainHandler.post(() -> {
            WebView webView = activePlugin.getBridge().getWebView();
            if (webView == null) return;
            String js =
                "(function() {" +
                "  var btn = document.querySelector('button[aria-label=\"Repeat\"]');" +
                "  if (btn) { btn.click(); }" +
                "  try {" +
                "    var raw = localStorage.getItem('cadence.v1');" +
                "    var prefs = raw ? JSON.parse(raw) : {};" +
                "    prefs.audio = prefs.audio || {};" +
                "    var cur = prefs.audio.repeat || 'all';" +
                "    var next = cur === 'all' ? 'one' : (cur === 'one' ? 'off' : 'all');" +
                "    if (!btn) { prefs.audio.repeat = next; localStorage.setItem('cadence.v1', JSON.stringify(prefs)); }" +
                "    else { setTimeout(function() { try { var p = JSON.parse(localStorage.getItem('cadence.v1') || '{}'); } catch(e){} }, 50); }" +
                "    return btn ? (cur === 'all' ? 'one' : (cur === 'one' ? 'off' : 'all')) : next;" +
                "  } catch(e) { return 'all'; }" +
                "})()";
            webView.evaluateJavascript(js, raw -> {
                String nextMode = "all";
                if (raw != null) {
                    String cleaned = raw.replace("\"", "");
                    if ("one".equals(cleaned) || "off".equals(cleaned) || "all".equals(cleaned)) {
                        nextMode = cleaned;
                    }
                }
                Intent intent = new Intent(activePlugin.getContext(), CadenceMediaService.class);
                intent.putExtra("repeatMode", nextMode);
                ContextCompat.startForegroundService(activePlugin.getContext(), intent);
            });
        });
    }

    static void diceShuffleLibrary() {
        if (activePlugin == null || activePlugin.getBridge() == null) return;
        mainHandler.post(() -> {
            WebView webView = activePlugin.getBridge().getWebView();
            if (webView == null) return;
            // Lightweight GPU-only dice toast + library hearted-song shuffle
            String js =
                "(function() {" +
                "  function showDiceToast(text) {" +
                "    var old = document.getElementById('cadence-dice-toast');" +
                "    if (old) old.remove();" +
                "    if (!document.getElementById('cadence-dice-style')) {" +
                "      var st = document.createElement('style');" +
                "      st.id = 'cadence-dice-style';" +
                "      st.textContent = '@keyframes cadenceDiceSpin{0%{transform:rotate(0deg) scale(0.9)}50%{transform:rotate(180deg) scale(1.12)}100%{transform:rotate(360deg) scale(1)}}';" +
                "      document.head.appendChild(st);" +
                "    }" +
                "    var el = document.createElement('div');" +
                "    el.id = 'cadence-dice-toast';" +
                "    el.style.cssText = 'position:fixed;top:max(14px,env(safe-area-inset-top));left:50%;transform:translate(-50%,-8px);opacity:0;z-index:9999;display:flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;background:rgba(25,23,19,0.94);border:1px solid rgba(255,255,255,0.14);color:#f5f0e8;font:600 12.5px/1.2 system-ui,sans-serif;pointer-events:none;transition:transform 220ms cubic-bezier(0.2,0.8,0.2,1),opacity 220ms ease;';" +
                "    var die = document.createElement('span');" +
                "    die.textContent = '\\uD83C\\uDFB2';" +
                "    die.style.cssText = 'display:inline-block;animation:cadenceDiceSpin 340ms cubic-bezier(0.2,0.8,0.2,1);';" +
                "    var msg = document.createElement('span');" +
                "    msg.textContent = text;" +
                "    el.appendChild(die); el.appendChild(msg);" +
                "    document.body.appendChild(el);" +
                "    requestAnimationFrame(function(){ el.style.opacity='1'; el.style.transform='translate(-50%,0)'; });" +
                "    setTimeout(function(){ el.style.opacity='0'; el.style.transform='translate(-50%,-8px)'; setTimeout(function(){ el.remove(); }, 240); }, 1700);" +
                "  }" +
                "  try {" +
                "    if (typeof window.__cadenceDiceShuffle === 'function') {" +
                "      var picked = window.__cadenceDiceShuffle();" +
                "      if (picked && picked.title) {" +
                "        showDiceToast((picked.source ? ('Shuffled ' + picked.source + ': ') : 'Shuffled: ') + picked.title);" +
                "      } else {" +
                "        showDiceToast('Add a song to Library or Playlist to shuffle');" +
                "      }" +
                "      return;" +
                "    }" +
                "    var prefs = JSON.parse(localStorage.getItem('cadence.v1') || '{}');" +
                "    var lib = Array.isArray(prefs.library) ? prefs.library : [];" +
                "    var playlists = Array.isArray(prefs.playlists) ? prefs.playlists : [];" +
                "    var plTracks = [];" +
                "    var curTitle = (navigator.mediaSession && navigator.mediaSession.metadata) ? navigator.mediaSession.metadata.title : '';" +
                "    var matchedPl = playlists.find(function(pl){ return Array.isArray(pl.tracks) && pl.tracks.some(function(t){ return t && t.title === curTitle; }); });" +
                "    if (matchedPl && matchedPl.tracks.length) {" +
                "      plTracks = matchedPl.tracks;" +
                "    } else {" +
                "      var seenIds = {};" +
                "      lib.concat(playlists.reduce(function(acc, pl){ return acc.concat(Array.isArray(pl.tracks) ? pl.tracks : []); }, [])).forEach(function(t){" +
                "        if (t && t.id && !seenIds[t.id]) { seenIds[t.id] = true; plTracks.push(t); }" +
                "      });" +
                "    }" +
                "    if (!plTracks.length) { showDiceToast('Add a song to Library or Playlist to shuffle'); return; }" +
                "    var candidates = plTracks.length > 1 ? plTracks.filter(function(t){ return t && t.title !== curTitle; }) : plTracks;" +
                "    if (!candidates.length) candidates = plTracks;" +
                "    var pick = candidates[Math.floor(Math.random() * candidates.length)];" +
                "    if (typeof window.__cadencePlayQueue === 'function') {" +
                "      var idx = plTracks.indexOf(pick);" +
                "      window.__cadencePlayQueue(plTracks, idx >= 0 ? idx : 0, 0, matchedPl ? matchedPl.id : undefined);" +
                "      showDiceToast((matchedPl ? ('Shuffled ' + matchedPl.name + ': ') : 'Shuffled: ') + pick.title);" +
                "      return;" +
                "    }" +
                "    var targetIdx = plTracks.indexOf(pick);" +
                "    var playFromLibraryDom = function() {" +
                "      var items = document.querySelectorAll('main ul > li');" +
                "      if (items && items.length > targetIdx && targetIdx >= 0) {" +
                "        var rowBtn = items[targetIdx].querySelector('button');" +
                "        if (rowBtn) { rowBtn.click(); showDiceToast('Shuffled: ' + pick.title); return true; }" +
                "      }" +
                "      return false;" +
                "    };" +
                "    if (location.pathname === '/library' && playFromLibraryDom()) return;" +
                "    var libLink = document.querySelector('nav a[href=\"/library\"]');" +
                "    if (libLink) {" +
                "      libLink.click();" +
                "      setTimeout(function() {" +
                "        var savedBtn = Array.from(document.querySelectorAll('main button')).find(function(b){ return /Saved/i.test(b.textContent || ''); });" +
                "        if (savedBtn) savedBtn.click();" +
                "        setTimeout(function() { playFromLibraryDom(); }, 80);" +
                "      }, 120);" +
                "    }" +
                "  } catch(e) {}" +
                "})()";
            webView.evaluateJavascript(js, null);
        });
    }
}
