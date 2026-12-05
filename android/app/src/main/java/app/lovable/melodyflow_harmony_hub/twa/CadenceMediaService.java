package app.lovable.melodyflow_harmony_hub.twa;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Build;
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

/**
 * Cadence playback notification and lock-screen controls.
 * The WebView stays the only audio engine; this service mirrors its state and forwards taps.
 */
public class CadenceMediaService extends Service {
    static final String CHANNEL_ID = "cadence_playback";
    static final int NOTIFICATION_ID = 9042;
    static final String ACTION_PLAY_PAUSE = "cadence.PLAY_PAUSE";
    static final String ACTION_NEXT = "cadence.NEXT";
    static final String ACTION_PREVIOUS = "cadence.PREVIOUS";
    static final String ACTION_SHUFFLE = "cadence.SHUFFLE";
    static final String ACTION_STOP = "cadence.STOP";
    static final String CUSTOM_SHUFFLE = "cadence.custom.SHUFFLE";
    static final int BRAND_COLOR = 0xFFC9A45C;

    private final ExecutorService artworkLoader = Executors.newSingleThreadExecutor();
    private final Handler main = new Handler(Looper.getMainLooper());
    private MediaSessionCompat mediaSession;
    private String title = "Cadence";
    private String artist = "";
    private String album = "";
    private String artworkUrl = null;
    private Bitmap artwork = null;
    private boolean playing = false;
    private long durationMs = 0;
    private long positionMs = 0;

    @Override
    public void onCreate() {
        super.onCreate();
        createChannel();
        mediaSession = new MediaSessionCompat(this, "CadencePlayback");
        mediaSession.setCallback(new MediaSessionCompat.Callback() {
            @Override public void onPlay() { NativeMediaPlugin.emitAction("toggle"); }
            @Override public void onPause() { NativeMediaPlugin.emitAction("toggle"); }
            @Override public void onSkipToNext() { NativeMediaPlugin.emitAction("next"); }
            @Override public void onSkipToPrevious() { NativeMediaPlugin.emitAction("previous"); }
            @Override public void onStop() { NativeMediaPlugin.emitAction("stop"); }
            @Override public void onSeekTo(long pos) {
                positionMs = pos;
                NativeMediaPlugin.emitSeek(pos / 1000.0);
                publish();
            }
            @Override public void onCustomAction(String action, android.os.Bundle extras) {
                if (CUSTOM_SHUFFLE.equals(action)) NativeMediaPlugin.emitAction("shuffle");
            }
        });
        Intent open = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        mediaSession.setSessionActivity(PendingIntent.getActivity(this, 10, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        mediaSession.setActive(true);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null) {
            String action = intent.getAction();
            if (ACTION_STOP.equals(action)) {
                NativeMediaPlugin.emitAction("stop");
                stopForeground(true);
                stopSelf();
                return START_NOT_STICKY;
            }
            if (ACTION_PLAY_PAUSE.equals(action)) NativeMediaPlugin.emitAction("toggle");
            else if (ACTION_NEXT.equals(action)) NativeMediaPlugin.emitAction("next");
            else if (ACTION_PREVIOUS.equals(action)) NativeMediaPlugin.emitAction("previous");
            else if (ACTION_SHUFFLE.equals(action)) NativeMediaPlugin.emitAction("shuffle");
            else readState(intent);
        }
        startForeground(NOTIFICATION_ID, buildNotification());
        publish();
        return START_NOT_STICKY;
    }

    private void readState(Intent intent) {
        String nextTitle = intent.getStringExtra("title");
        if (nextTitle != null) title = nextTitle;
        String nextArtist = intent.getStringExtra("artist");
        if (nextArtist != null) artist = nextArtist;
        String nextAlbum = intent.getStringExtra("album");
        album = nextAlbum != null ? nextAlbum : "";
        playing = intent.getBooleanExtra("playing", playing);
        durationMs = (long) (intent.getDoubleExtra("duration", 0) * 1000);
        positionMs = (long) (intent.getDoubleExtra("position", 0) * 1000);
        String nextArt = intent.getStringExtra("artwork");
        if (nextArt != null && !nextArt.equals(artworkUrl)) {
            artworkUrl = nextArt;
            artwork = null;
            loadArtwork(nextArt);
        }
    }

    private void loadArtwork(String url) {
        artworkLoader.execute(() -> {
            Bitmap bitmap = null;
            try {
                HttpURLConnection connection = (HttpURLConnection) new URL(url).openConnection();
                connection.setConnectTimeout(6000);
                connection.setReadTimeout(8000);
                try (InputStream in = connection.getInputStream()) { bitmap = BitmapFactory.decodeStream(in); }
                if (bitmap != null && bitmap.getWidth() > 720) {
                    int h = Math.round(bitmap.getHeight() * (720f / bitmap.getWidth()));
                    bitmap = Bitmap.createScaledBitmap(bitmap, 720, h, true);
                }
            } catch (Exception ignored) { /* keep the branded fallback */ }
            final Bitmap result = bitmap;
            main.post(() -> {
                if (!url.equals(artworkUrl)) return;
                artwork = result;
                publish();
                NotificationManager nm = getSystemService(NotificationManager.class);
                if (nm != null) nm.notify(NOTIFICATION_ID, buildNotification());
            });
        });
    }

    private void publish() {
        MediaMetadataCompat.Builder meta = new MediaMetadataCompat.Builder()
            .putString(MediaMetadataCompat.METADATA_KEY_TITLE, title)
            .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, artist)
            .putString(MediaMetadataCompat.METADATA_KEY_ALBUM, album)
            .putLong(MediaMetadataCompat.METADATA_KEY_DURATION, durationMs > 0 ? durationMs : -1);
        if (artwork != null) {
            meta.putBitmap(MediaMetadataCompat.METADATA_KEY_ALBUM_ART, artwork);
            meta.putBitmap(MediaMetadataCompat.METADATA_KEY_DISPLAY_ICON, artwork);
        }
        mediaSession.setMetadata(meta.build());
        PlaybackStateCompat state = new PlaybackStateCompat.Builder()
            .setActions(PlaybackStateCompat.ACTION_PLAY | PlaybackStateCompat.ACTION_PAUSE
                | PlaybackStateCompat.ACTION_PLAY_PAUSE | PlaybackStateCompat.ACTION_SKIP_TO_NEXT
                | PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS | PlaybackStateCompat.ACTION_SEEK_TO
                | PlaybackStateCompat.ACTION_STOP)
            .addCustomAction(new PlaybackStateCompat.CustomAction.Builder(CUSTOM_SHUFFLE, "Surprise me", R.drawable.ic_cadence_dice).build())
            .setState(playing ? PlaybackStateCompat.STATE_PLAYING : PlaybackStateCompat.STATE_PAUSED,
                positionMs, playing ? 1f : 0f, SystemClock.elapsedRealtime())
            .build();
        mediaSession.setPlaybackState(state);
    }

    private Notification buildNotification() {
        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_cadence)
            .setColor(BRAND_COLOR)
            .setColorized(true)
            .setContentTitle(title)
            .setContentText(artist)
            .setSubText("Cadence")
            .setContentIntent(mediaSession.getController().getSessionActivity())
            .setDeleteIntent(actionPending(ACTION_STOP, 5))
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setCategory(NotificationCompat.CATEGORY_TRANSPORT)
            .setOnlyAlertOnce(true)
            .setShowWhen(false)
            .setOngoing(playing)
            .addAction(R.drawable.ic_cadence_dice, "Surprise me", actionPending(ACTION_SHUFFLE, 4))
            .addAction(R.drawable.ic_cadence_previous, "Previous", actionPending(ACTION_PREVIOUS, 1))
            .addAction(playing ? R.drawable.ic_cadence_pause : R.drawable.ic_cadence_play,
                playing ? "Pause" : "Play", actionPending(ACTION_PLAY_PAUSE, 2))
            .addAction(R.drawable.ic_cadence_next, "Next", actionPending(ACTION_NEXT, 3))
            .setStyle(new androidx.media.app.NotificationCompat.MediaStyle()
                .setMediaSession(mediaSession.getSessionToken())
                .setShowActionsInCompactView(1, 2, 3));
        if (artwork != null) builder.setLargeIcon(artwork);
        return builder.build();
    }

    private PendingIntent actionPending(String action, int requestCode) {
        Intent intent = new Intent(this, CadenceMediaService.class).setAction(action);
        return PendingIntent.getService(this, requestCode, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationChannel channel = new NotificationChannel(CHANNEL_ID, "Playback", NotificationManager.IMPORTANCE_LOW);
        channel.setDescription("Cadence playback controls");
        channel.setShowBadge(false);
        channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        getSystemService(NotificationManager.class).createNotificationChannel(channel);
    }

    @Override
    public void onDestroy() {
        artworkLoader.shutdownNow();
        if (mediaSession != null) {
            mediaSession.setActive(false);
            mediaSession.release();
        }
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) { return null; }
}
