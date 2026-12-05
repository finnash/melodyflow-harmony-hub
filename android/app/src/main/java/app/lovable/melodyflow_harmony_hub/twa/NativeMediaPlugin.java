package app.lovable.melodyflow_harmony_hub.twa;

import android.content.Intent;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import androidx.core.content.ContextCompat;

@CapacitorPlugin(name = "NativeMedia")
public class NativeMediaPlugin extends Plugin {
    private static NativeMediaPlugin activePlugin;

    @Override
    public void load() {
        activePlugin = this;
    }

    @PluginMethod
    public void update(PluginCall call) {
        Intent intent = new Intent(getContext(), CadenceMediaService.class);
        intent.putExtra("title", call.getString("title", "Cadence"));
        intent.putExtra("artist", call.getString("artist", ""));
        intent.putExtra("playing", Boolean.TRUE.equals(call.getBoolean("playing", false)));
        String album = call.getString("album");
        if (album != null) intent.putExtra("album", album);
        String artwork = call.getString("artwork");
        if (artwork != null && artwork.startsWith("https://")) intent.putExtra("artwork", artwork);
        Double duration = call.getDouble("duration");
        if (duration != null) intent.putExtra("duration", duration.doubleValue());
        Double position = call.getDouble("position");
        if (position != null) intent.putExtra("position", position.doubleValue());
        ContextCompat.startForegroundService(getContext(), intent);
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        Intent intent = new Intent(getContext(), CadenceMediaService.class).setAction(CadenceMediaService.ACTION_STOP);
        getContext().startService(intent);
        call.resolve();
    }

    static void emitSeek(double seconds) {
        if (activePlugin == null) return;
        JSObject payload = new JSObject();
        payload.put("action", "seek");
        payload.put("position", seconds);
        activePlugin.notifyListeners("mediaAction", payload);
    }

    static void emitAction(String action) {
        if (activePlugin == null) return;
        JSObject payload = new JSObject();
        payload.put("action", action);
        activePlugin.notifyListeners("mediaAction", payload);
    }
}