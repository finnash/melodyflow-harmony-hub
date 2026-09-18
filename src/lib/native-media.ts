import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";

type NativeMediaAction = "toggle" | "next" | "previous" | "stop";

type NativeMediaPlugin = {
  update(options: { title: string; artist: string; playing: boolean }): Promise<void>;
  stop(): Promise<void>;
  addListener(
    eventName: "mediaAction",
    listener: (event: { action: NativeMediaAction }) => void,
  ): Promise<PluginListenerHandle>;
};

const NativeMedia = registerPlugin<NativeMediaPlugin>("NativeMedia");

export const isNativeAndroid = () => Capacitor.getPlatform() === "android";

export async function updateNativeMedia(title: string, artist: string, playing: boolean) {
  if (!isNativeAndroid()) return;
  await NativeMedia.update({ title, artist, playing });
}

export async function listenToNativeMedia(
  listener: (action: NativeMediaAction) => void,
) {
  if (!isNativeAndroid()) return null;
  return NativeMedia.addListener("mediaAction", ({ action }) => listener(action));
}