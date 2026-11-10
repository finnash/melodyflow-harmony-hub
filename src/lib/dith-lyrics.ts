// Recording-specific cues transcribed from the uploaded cover.
// Later verses still need manual timing review; do not substitute original-track LRC.
export const DITH_LRC = `[00:00.00]♪
[00:23.72]Main rahoon
[00:26.38]Ya na rahoon
[00:29.98]Tum mujhmein kahin baaki rehna
[00:34.22]Mujhe neend aaye jo aakhiri
[00:39.66]Tum khwaabon mein aate rehna
[00:44.48]Bas itna hai tumse kehna
[00:49.58]Bas itna hai tumse kehna
[00:59.96]♪
[01:06.44]Main rahoon ya na rahoon
[01:11.50]Tum mujhmein kahin baaki rehna
[01:16.46]♪
[01:40.60]Kisi roz baarish jo aaye
[01:45.88]Samajh lena boondon mein main hoon
[01:51.10]Subah dhoop tumko sataaye
[01:56.20]Samajh lena kirnon mein main hoon
[02:02.04]♪
[02:06.82]Kisi roz baarish jo aaye
[02:11.80]Samajh lena boondon mein main hoon
[02:17.60]Subah dhoop tumko sataaye
[02:22.72]Samajh lena kirnon mein main hoon
[02:28.52]Kuch kahoon ya na kahoon
[02:33.40]Tum mujhko sada sunte rehna
[02:38.18]Bas itna hai tumse kehna
[02:43.40]Bas itna hai tumse kehna
[02:48.60]Bas itna hai tumse kehna
[02:53.84]♪`;

export const DITH_LYRICS = {
  text: DITH_LRC.replace(/\[[^\]]+\]/g, "").trim(),
  lrc: DITH_LRC,
  synced: true,
  source: "Dith cover • recording-specific cues",
};