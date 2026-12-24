# ShootieWootie

A browser-based, camera-powered multiplayer **virtual pulse-tag** prototype.

## Features
- Live camera preview with on-device pose landmark detection (MediaPipe Pose Landmarker).
- Peer-to-peer room connection using PeerJS.
- Sends pose landmark coordinates and virtual tag events between connected players.
- Responsive layout for phones, tablets, and desktop browsers.
- Camera video is processed locally and is not transmitted or recorded.

## Play
1. Open the deployed site over HTTPS.
2. Allow camera access and choose a player name.
3. Create a room and share the displayed room code with a friend.
4. Your friend opens the site, enables their camera, selects **Join room**, and enters the code.
5. Use **Send virtual pulse** to score a virtual tag.

Both players should keep the page open during the match. The room host must stay online.

## Deployment
The site is static and can be hosted by GitHub Pages. The repository includes a `CNAME` file for `shootiewootie.pntr.dev`.

The browser loads MediaPipe Tasks Vision and PeerJS from public CDNs. PeerJS uses its public signaling service for connection setup; after connecting, gameplay data travels peer-to-peer. Network restrictions or the public signaling service can affect connectivity.

## Privacy and safety
- Camera access is requested only after the player taps **Enable camera**.
- Camera frames remain on the player's device. Only pose landmark coordinates, player name, and game events are sent to the connected peer.
- No audio, camera recording, video upload, or background tracking is implemented.
- Only play with people who know they are participating and have chosen to enable their own camera.
- This is a virtual arcade tag game. It does not model real weapons or physical combat.

## Current prototype limits
- One-to-one rooms; no matchmaking or persistent accounts.
- The room code is a PeerJS peer ID, not a permanent room.
- Pose landmarks are exchanged as data, but the current interface uses them for live tracking state rather than rendering a remote camera feed.
- Safari/iOS performance depends on device and browser support for WebGL and camera APIs.
