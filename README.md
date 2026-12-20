# hey Diary — The Listening Diary

hey Diary is a scroll-driven digital journal experience. The user opens a journal and moves through its pages physically by scrolling. Each spread reveals part of a poem and a metaphorical line-art illustration. The final spread invites the user to write.

## Run the journal
Install with `npm ci` and launch with `npm run dev`. Open the local address printed by Vite. Scroll, swipe or use the arrow keys or buttons.

The [opening spread](./Still-illustrations.gif) has four scenes. The [second spread](./preview-second.png) has the remaining three. On phones the journal shows one page at a time. Close and reopen the cover to replay the sequence.

Use `npm run build` for a production build and `npm test` for Playwright checks with installed Chrome.

Scroll or swipe to start a line and its illustration. Further gestures during a drawing speed it up to three times its usual pace. When the ink settles, scroll again for the next scene. After the last scene on the visible pages, scroll to turn the page. Scroll back to retrace the most recent illustration and its lettering, even mid-stroke. Retracing the first scene turns back to the previous page or cover. Reduced motion reveals one complete scene per step.

Start typing or choose Write to retract the visible ink and open the editor. The first keystrokes go straight into the draft during the 720 ms transition. Scroll back or swipe down to exit writing and close the diary. Within a long entry, scroll to the top first and then use a fresh gesture. Done or Escape returns to the poem. A single draft is stored in this browser’s local storage under `still.entry.v1`. Clear the text to remove it. Anyone with access to the same browser profile can read the draft.

After the seventh illustration finishes, scroll forward once more to turn to a fresh writing page. The editor opens on the left and restores any saved draft. Done or Escape turns back to the last illustration.

## Background music
Use the speaker button to play or pause music. Playback starts only on request. The journal loops `public/still-morning.wav`, a 20-second instrumental generated in ElevenLabs from a text prompt for felt piano and viola. The recording has short fades at the loop boundary and a 4 dB reduction applied directly to the audio file.

Publish only the contents of `dist`. With the development server on port 5180, run `npm run build` then `node tests/music.cjs` to check the music controls and confirm that old preview links play the same new track.

## Template integration
The journal uses the TypeScript and Three.js core of [happyqu/flipbook](https://github.com/happyqu/flipbook). See the [third-party notices](public/THIRD-PARTY.txt).
