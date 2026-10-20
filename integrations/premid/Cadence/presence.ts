import { ActivityType, getTimestamps } from 'premid'

const presence = new Presence({ clientId: '1556678839214805063' })
const logo = 'https://melodyflow-harmony-hub.lovable.app/icons/icon-512.png'

presence.on('UpdateData', () => {
  const node = document.querySelector<HTMLElement>('#cadence-playback-activity')
  const track = node?.dataset
  // Never show a profile, browsing activity, or a falsely advancing paused song.
  if (!track || track.playing !== 'true' || track.loading === 'true' || !track.title || !track.trackId) {
    presence.clearActivity()
    return
  }
  const data: PresenceData = {
    type: ActivityType.Listening,
    details: track.title.slice(0, 128),
    state: (track.artist || 'Unknown artist').slice(0, 128),
    largeImageKey: /^https:\/\//.test(track.artwork || '') ? track.artwork : logo,
    largeImageText: (track.album || track.title).slice(0, 128),
    smallImageKey: logo,
    smallImageText: 'Playing on Cadence',
    buttons: [{ label: 'Listen on Cadence', url: `https://melodyflow-harmony-hub.lovable.app/s/${encodeURIComponent(track.trackId)}` }],
  }
  const position = Number(track.position)
  const duration = Number(track.duration)
  if (Number.isFinite(position) && position >= 0 && Number.isFinite(duration) && duration > position) {
    [data.startTimestamp, data.endTimestamp] = getTimestamps(position, duration)
  }
  presence.setActivity(data)
})