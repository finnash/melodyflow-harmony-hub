package app.lovable.melodyflow_harmony_hub.twa;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.SystemClock;
import android.support.v4.media.MediaMetadataCompat;
import android.support.v4.media.session.MediaSessionCompat;
import android.support.v4.media.session.PlaybackStateCompat;
import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class CadenceMediaService extends Service {
    static final String CHANNEL_ID = "cadence_playback";
    static final int NOTIFICATION_ID = 9042;
    static final String ACTION_PLAY_PAUSE = "cadence.PLAY_PAUSE";
    static final String ACTION_NEXT = "cadence.NEXT";
    static final String ACTION_PREVIOUS = "cadence.PREVIOUS";
    static final String ACTION_REPEAT = "cadence.REPEAT";
    static final String ACTION_DICE = "cadence.DICE_SHUFFLE";
    static final String ACTION_STOP = "cadence.STOP";

    private static final int CADENCE_BG_COLOR = 0xFF1C2534;
    private static CadenceMediaService activeService;

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final ExecutorService artExecutor = Executors.newSingleThreadExecutor();

    private MediaSessionCompat mediaSession;
    private String title = "Cadence";
    private String artist = "";
    private String album = "Cadence";
    private String artworkUrl = "";
    private String cachedArtUrl = "";
    private Bitmap artworkBitmap = null;
    private long durationMs = 0L;
    private long positionMs = 0L;
    private boolean playing = false;
    private String repeatMode = "all"; // "off" | "one" | "all"
    private boolean diceRolling = false;

    @Override
    public void onCreate() {
        super.onCreate();
        activeService = this;
        createChannel();
        mediaSession = new MediaSessionCompat(this, "CadencePlayback");
        mediaSession.setFlags(
            MediaSessionCompat.FLAG_HANDLES_MEDIA_BUTTONS |
            MediaSessionCompat.FLAG_HANDLES_TRANSPORT_CONTROLS
        );
        mediaSession.setCallback(new MediaSessionCompat.Callback() {
            @Override
            public void onPlay() {
                if (!playing) {
                    playing = true;
                    refreshSessionAndNotification();
                    NativeMediaPlugin.emitAction("toggle");
                }
            }

            @Override
            public void onPause() {
                if (playing) {
                    playing = false;
                    refreshSessionAndNotification();
                    NativeMediaPlugin.emitAction("toggle");
                }
            }

            @Override
            public void onSkipToNext() {
                NativeMediaPlugin.emitAction("next");
            }

            @Override
            public void onSkipToPrevious() {
                NativeMediaPlugin.emitAction("previous");
            }

            @Override
            public void onSeekTo(long pos) {
                positionMs = Math.max(0L, pos);
                NativeMediaPlugin.seekToMs(positionMs);
                updateMediaSessionState();
            }

            @Override
            public void onStop() {
                NativeMediaPlugin.emitAction("stop");
                stopForegroundCompat();
                stopSelf();
            }

            @Override
            public void onCustomAction(String action, Bundle extras) {
                if (ACTION_DICE.equals(action)) {
                    triggerDiceRollVisual();
                    NativeMediaPlugin.diceShuffleLibrary();
                } else if (ACTION_REPEAT.equals(action)) {
                    NativeMediaPlugin.cycleRepeat();
                }
            }
        });
        mediaSession.setActive(true);
    }

    static void syncFromWeb(long nextDurationMs, long nextPositionMs, boolean nextPlaying, String nextArtUrl) {
        if (activeService == null) return;
        final CadenceMediaService svc = activeService;
        svc.mainHandler.post(() -> {
            boolean metaChanged = false;
            boolean stateChanged = false;

            if (nextDurationMs > 0L && nextDurationMs != svc.durationMs) {
                svc.durationMs = nextDurationMs;
                metaChanged = true;
            }
            if (nextPositionMs >= 0L && Math.abs(nextPositionMs - svc.positionMs) >= 800L) {
                svc.positionMs = nextPositionMs;
                stateChanged = true;
            }
            if (nextPlaying != svc.playing) {
                svc.playing = nextPlaying;
                stateChanged = true;
            }
            if (nextArtUrl != null && !nextArtUrl.isEmpty() && !nextArtUrl.equals(svc.artworkUrl)) {
                svc.artworkUrl = nextArtUrl;
                if (!nextArtUrl.equals(svc.cachedArtUrl)) {
                    svc.loadArtworkAsync(nextArtUrl);
                }
            }

            if (metaChanged) {
                svc.refreshSessionAndNotification();
            } else if (stateChanged) {
                svc.updateMediaSessionState();
            }
        });
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null) {
            String nextTitle = intent.getStringExtra("title");
            String nextArtist = intent.getStringExtra("artist");
            String nextAlbum = intent.getStringExtra("album");
            String nextArtUrl = intent.getStringExtra("artworkUrl");
            String nextRepeat = intent.getStringExtra("repeatMode");

            if (nextTitle != null && !nextTitle.isEmpty()) title = nextTitle;
            if (nextArtist != null) artist = nextArtist;
            if (nextAlbum != null && !nextAlbum.isEmpty()) album = nextAlbum;
            if (nextRepeat != null && !nextRepeat.isEmpty()) repeatMode = nextRepeat;
            if (intent.hasExtra("durationMs")) durationMs = Math.max(0L, intent.getLongExtra("durationMs", durationMs));
            if (intent.hasExtra("positionMs")) positionMs = Math.max(0L, intent.getLongExtra("positionMs", positionMs));
            if (intent.hasExtra("playing")) playing = intent.getBooleanExtra("playing", playing);

            if (nextArtUrl != null && !nextArtUrl.equals(artworkUrl)) {
                artworkUrl = nextArtUrl;
                if (!artworkUrl.isEmpty() && !artworkUrl.equals(cachedArtUrl)) {
                    loadArtworkAsync(artworkUrl);
                } else if (artworkUrl.isEmpty()) {
                    artworkBitmap = null;
                    cachedArtUrl = "";
                }
            }

            String action = intent.getAction();
            if (ACTION_STOP.equals(action)) {
                NativeMediaPlugin.emitAction("stop");
                stopForegroundCompat();
                stopSelf();
                return START_NOT_STICKY;
            }
            if (ACTION_PLAY_PAUSE.equals(action)) {
                playing = !playing;
                NativeMediaPlugin.emitAction("toggle");
            } else if (ACTION_NEXT.equals(action)) {
                NativeMediaPlugin.emitAction("next");
            } else if (ACTION_PREVIOUS.equals(action)) {
                NativeMediaPlugin.emitAction("previous");
            } else if (ACTION_REPEAT.equals(action)) {
                NativeMediaPlugin.cycleRepeat();
            } else if (ACTION_DICE.equals(action)) {
                triggerDiceRollVisual();
                NativeMediaPlugin.diceShuffleLibrary();
            }
        }

        refreshSessionAndNotification();
        return START_STICKY;
    }

    private void triggerDiceRollVisual() {
        diceRolling = true;
        refreshSessionAndNotification();
        mainHandler.removeCallbacks(resetDiceRunnable);
        mainHandler.postDelayed(resetDiceRunnable, 260L);
    }

    private final Runnable resetDiceRunnable = () -> {
        diceRolling = false;
        refreshSessionAndNotification();
    };

    private void refreshSessionAndNotification() {
        updateMediaSessionMetadata();
        updateMediaSessionState();
        Notification notification = buildNotification();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
            );
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }
    }

    private void updateMediaSessionMetadata() {
        MediaMetadataCompat.Builder meta = new MediaMetadataCompat.Builder()
            .putString(MediaMetadataCompat.METADATA_KEY_TITLE, title)
            .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, artist)
            .putString(MediaMetadataCompat.METADATA_KEY_ALBUM, album);

        if (durationMs > 0L) {
            meta.putLong(MediaMetadataCompat.METADATA_KEY_DURATION, durationMs);
        }
        if (artworkBitmap != null && !artworkBitmap.isRecycled()) {
            meta.putBitmap(MediaMetadataCompat.METADATA_KEY_ALBUM_ART, artworkBitmap);
            meta.putBitmap(MediaMetadataCompat.METADATA_KEY_DISPLAY_ICON, artworkBitmap);
        }
        mediaSession.setMetadata(meta.build());
    }

    private void updateMediaSessionState() {
        long actions =
            PlaybackStateCompat.ACTION_PLAY |
            PlaybackStateCompat.ACTION_PAUSE |
            PlaybackStateCompat.ACTION_PLAY_PAUSE |
            PlaybackStateCompat.ACTION_SKIP_TO_NEXT |
            PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS |
            PlaybackStateCompat.ACTION_SEEK_TO |
            PlaybackStateCompat.ACTION_STOP;

        PlaybackStateCompat.Builder stateBuilder = new PlaybackStateCompat.Builder()
            .setActions(actions)
            .setState(
                playing ? PlaybackStateCompat.STATE_PLAYING : PlaybackStateCompat.STATE_PAUSED,
                positionMs,
                playing ? 1.0f : 0f,
                SystemClock.elapsedRealtime()
            )
            .addCustomAction(
                new PlaybackStateCompat.CustomAction.Builder(
                    ACTION_DICE,
                    "Shuffle Library",
                    diceRolling ? R.drawable.ic_media_dice_roll : R.drawable.ic_media_dice
                ).build()
            )
            .addCustomAction(
                new PlaybackStateCompat.CustomAction.Builder(
                    ACTION_REPEAT,
                    repeatLabel(),
                    repeatIconRes()
                ).build()
            );

        mediaSession.setPlaybackState(stateBuilder.build());
    }

    private Notification buildNotification() {
        Intent openIntent = new Intent(this, MainActivity.class)
            .setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openPending = PendingIntent.getActivity(
            this, 0, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_cadence)
            .setContentTitle(title)
            .setContentText(artist)
            .setSubText(album)
            .setContentIntent(openPending)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setCategory(NotificationCompat.CATEGORY_TRANSPORT)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setColorized(true)
            .setColor(CADENCE_BG_COLOR)
            .setShowWhen(false)
            .setOnlyAlertOnce(true)
            .setOngoing(true)
            .addAction(R.drawable.ic_media_prev, "Previous", actionPending(ACTION_PREVIOUS, 1))
            .addAction(
                playing ? R.drawable.ic_media_pause : R.drawable.ic_media_play,
                playing ? "Pause" : "Play",
                actionPending(ACTION_PLAY_PAUSE, 2)
            )
            .addAction(R.drawable.ic_media_next, "Next", actionPending(ACTION_NEXT, 3))
            .addAction(repeatIconRes(), repeatLabel(), actionPending(ACTION_REPEAT, 4))
            .addAction(
                diceRolling ? R.drawable.ic_media_dice_roll : R.drawable.ic_media_dice,
                "Shuffle Library",
                actionPending(ACTION_DICE, 5)
            )
            .setStyle(new androidx.media.app.NotificationCompat.MediaStyle()
                .setMediaSession(mediaSession.getSessionToken())
                .setShowActionsInCompactView(0, 1, 2)
                .setShowCancelButton(true)
                .setCancelButtonIntent(actionPending(ACTION_STOP, 6)));

        if (artworkBitmap != null && !artworkBitmap.isRecycled()) {
            builder.setLargeIcon(artworkBitmap);
        }

        return builder.build();
    }

    private int repeatIconRes() {
        if ("one".equals(repeatMode)) return R.drawable.ic_media_repeat_one;
        if ("off".equals(repeatMode)) return R.drawable.ic_media_repeat_off;
        return R.drawable.ic_media_repeat_all;
    }

    private String repeatLabel() {
        if ("one".equals(repeatMode)) return "Repeat: One";
        if ("off".equals(repeatMode)) return "Repeat: Off";
        return "Repeat: All";
    }

    private void loadArtworkAsync(final String urlString) {
        artExecutor.execute(() -> {
            HttpURLConnection conn = null;
            try {
                URL url = new URL(urlString);
                conn = (HttpURLConnection) url.openConnection();
                conn.setConnectTimeout(5000);
                conn.setReadTimeout(5000);
                conn.setDoInput(true);
                conn.connect();
                try (InputStream is = conn.getInputStream()) {
                    Bitmap raw = BitmapFactory.decodeStream(is);
                    if (raw == null) return;
                    Bitmap scaled = scaleDownBitmap(raw, 512);
                    if (scaled != raw) raw.recycle();
                    mainHandler.post(() -> {
                        if (urlString.equals(artworkUrl)) {
                            artworkBitmap = scaled;
                            cachedArtUrl = urlString;
                            refreshSessionAndNotification();
                        } else {
                            scaled.recycle();
                        }
                    });
                }
            } catch (Exception ignored) {
                // Keep existing artwork or none if network fetch fails
            } finally {
                if (conn != null) conn.disconnect();
            }
        });
    }

    private static Bitmap scaleDownBitmap(Bitmap src, int maxPx) {
        int w = src.getWidth();
        int h = src.getHeight();
        if (w <= maxPx && h <= maxPx) return src;
        float ratio = Math.min((float) maxPx / w, (float) maxPx / h);
        return Bitmap.createScaledBitmap(src, Math.round(w * ratio), Math.round(h * ratio), true);
    }

    private PendingIntent actionPending(String action, int requestCode) {
        Intent intent = new Intent(this, CadenceMediaService.class).setAction(action);
        return PendingIntent.getService(
            this, requestCode, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationChannel channel = new NotificationChannel(
            CHANNEL_ID, "Playback", NotificationManager.IMPORTANCE_LOW
        );
        channel.setDescription("Cadence playback & lock-screen controls");
        channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        channel.setShowBadge(false);
        getSystemService(NotificationManager.class).createNotificationChannel(channel);
    }

    @SuppressWarnings("deprecation")
    private void stopForegroundCompat() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE);
        } else {
            stopForeground(true);
        }
    }

    @Override
    public void onDestroy() {
        if (activeService == this) activeService = null;
        mainHandler.removeCallbacks(resetDiceRunnable);
        artExecutor.shutdownNow();
        if (mediaSession != null) {
            mediaSession.setActive(false);
            mediaSession.release();
        }
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
