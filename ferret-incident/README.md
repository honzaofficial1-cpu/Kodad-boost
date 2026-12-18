# THE FERRET INCIDENT: ONE NIGHT, NO ESCAPE

A found-footage "psychological horror" short (3:28) about one night with three ferrets.
All visuals are drawn on canvas and all sound except the narration is synthesized.

Build (needs python3 with numpy+scipy, piper-tts with the en_US-ryan-medium voice, node with playwright, ffmpeg):

1. Generate narration into `build/vo/` from `narration.json` (piper, length-scale 1.18) and write `build/vo/durations.json`.
2. `python3 timeline.py` writes `build/timeline.json` (scenes, captions, ferret paths, sound events).
3. `node render_video.js video 4` renders the frames to `build/seg/`.
4. `python3 audio.py` writes `build/mix.wav`.
5. Concatenate `build/seg/list.txt` and mux with `build/mix.wav` using ffmpeg.

`node render_video.js stills 45 120` renders single frames to check them.
