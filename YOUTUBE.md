# YouTube playback in Cadence

Search supports opening a YouTube or YouTube Music song link in a visible official YouTube player. Catalogue audio pauses before video playback. Starting a catalogue song closes the video. Leaving Search destroys its player.

The video keeps YouTube's own controls and branding. Embedding, autoplay, advertisements, regional restrictions and availability remain controlled by YouTube. Audio-only extraction, offline saving and guaranteed background playback are not included.

## Automatic song search

Automatic YouTube results are not connected yet. The connection request was cancelled when the cover-song request arrived. No credential was saved or assumed.

To enable search, create a Google Cloud project, enable YouTube Data API v3, and create an API key restricted to that API. Connect it through the secure YouTube connector card when requested. Keep credentials on the server. Search only videos that allow embedding and syndicated playback, and preserve YouTube result attribution. Do not treat a returned video as guaranteed playable or as guaranteed to be an official recording.

Official references:
- https://developers.google.com/youtube/v3/docs/search/list
- https://developers.google.com/youtube/iframe_api_reference
- https://developers.google.com/youtube/player_parameters