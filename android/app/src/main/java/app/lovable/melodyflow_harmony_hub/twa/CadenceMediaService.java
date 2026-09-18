package app.lovable.melodyflow_harmony_hub.twa;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.os.Build;
import android.os.IBinder;
import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import android.support.v4.media.session.MediaSessionCompat;

public class CadenceMediaService extends Service {
    static final String CHANNEL_ID = "cadence_playback";
    static final int NOTIFICATION_ID = 9042;
    static final String ACTION_PLAY_PAUSE = "cadence.PLAY_PAUSE";
    static final String ACTION_NEXT = "cadence.NEXT";
    static final String ACTION_PREVIOUS = "cadence.PREVIOUS";
    static final String ACTION_STOP = "cadence.STOP";

    private MediaSessionCompat mediaSession;
    private String title = "Cadence";
    private String artist = "";
    private boolean playing = false;

    @Override
    public void onCreate() {
        super.onCreate();
        createChannel();
        mediaSession = new MediaSessionCompat(this, "CadencePlayback");
        mediaSession.setActive(true);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null) {
            String nextTitle = intent.getStringExtra("title");
            String nextArtist = intent.getStringExtra("artist");
            if (nextTitle != null) title = nextTitle;
            if (nextArtist != null) artist = nextArtist;
            playing = intent.getBooleanExtra("playing", playing);

            String action = intent.getAction();
            if (ACTION_STOP.equals(action)) {
                NativeMediaPlugin.emitAction("stop");
                stopForeground(true);
                stopSelf();
                return START_NOT_STICKY;
            }
            if (ACTION_PLAY_PAUSE.equals(action)) NativeMediaPlugin.emitAction("toggle");
            if (ACTION_NEXT.equals(action)) NativeMediaPlugin.emitAction("next");
            if (ACTION_PREVIOUS.equals(action)) NativeMediaPlugin.emitAction("previous");
        }

        startForeground(NOTIFICATION_ID, buildNotification());
        return START_NOT_STICKY;
    }

    private Notification buildNotification() {
        Intent openIntent = new Intent(this, MainActivity.class);
        PendingIntent openPending = PendingIntent.getActivity(
            this, 0, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_cadence)
            .setContentTitle(title)
            .setContentText(artist)
            .setContentIntent(openPending)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOnlyAlertOnce(true)
            .setOngoing(playing)
            .addAction(android.R.drawable.ic_media_previous, "Previous", actionPending(ACTION_PREVIOUS, 1))
            .addAction(
                playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
                playing ? "Pause" : "Play",
                actionPending(ACTION_PLAY_PAUSE, 2)
            )
            .addAction(android.R.drawable.ic_media_next, "Next", actionPending(ACTION_NEXT, 3))
            .setStyle(new androidx.media.app.NotificationCompat.MediaStyle()
                .setMediaSession(mediaSession.getSessionToken())
                .setShowActionsInCompactView(0, 1, 2))
            .build();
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
        channel.setDescription("Cadence playback controls");
        getSystemService(NotificationManager.class).createNotificationChannel(channel);
    }

    @Override
    public void onDestroy() {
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