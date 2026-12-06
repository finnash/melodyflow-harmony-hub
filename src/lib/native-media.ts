import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";

type NativeMediaAction = "toggle" | "next" | "previous" | "stop" | "shuffle" | "seek";

type NativeMediaPlugin = {
  update(options: NativeMediaState): Promise<void>;
  stop(): Promise<void>;
  addListener(
    eventName: "mediaAction",
    listener: (event: { action: NativeMediaAction; position?: number }) => void,
  ): Promise<PluginListenerHandle>;
};

export type NativeMediaState = {
  title: string;
  artist: string;
  album?: string;
  artwork?: string | undefined;
  playing: boolean;
  duration?: number;
  position?: number;
};

const NativeMedia = registerPlugin<NativeMediaPlugin>("NativeMedia");

export const isNativeAndroid = () => Capacitor.getPlatform() === "android";

export async function updateNativeMedia(state: NativeMediaState) {
  if (!isNativeAndroid()) return;
  // Older installed APKs ignore the extra fields, so the web push stays compatible.
  await NativeMedia.update(state);
}

export async function listenToNativeMedia(
  listener: (action: NativeMediaAction, position?: number) => void,
) {
  if (!isNativeAndroid()) return null;
  return NativeMedia.addListener("mediaAction", ({ action, position }) => listener(action, position));
}