# 1 Topic 4 1 Minute

A public speaking practice web app. Spin the wheel to get a random daily-life conversation topic, prepare for 1 minute, then speak for 1 minute — recorded and transcribed automatically.

## How It Works

1. **Spin the Wheel** — A colorful 20-segment pie wheel picks a random topic
2. **Prepare (1 min)** — A countdown gives you time to think
3. **Speak (1 min)** — Your voice is recorded and transcribed live
4. **Review** — Rate your performance (1–5 stars) and save the session
5. **History** — Browse past sessions with playback and full transcripts

## Getting Started

> Speech recognition requires HTTPS or localhost. Run via a local server, not by opening the file directly.

```bash
cd 1topic_4_1min
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

## Features

- Animated spinning wheel with 20 daily-life conversation topics
- 1-minute preparation timer (blue countdown)
- 1-minute speaking timer (red countdown) with live speech-to-text transcript
- Audio recording saved per session (available for replay during the same session)
- Self-rating (1–5 stars) after each session
- Session history with topic, date, stars, transcript preview, and audio playback
- History persists across page reloads via localStorage (transcripts and metadata only — audio is memory-only)
- Sound effects: spin whoosh, segment tick, preparation chime, speaking alarm
- Responsive layout — history panel stacks below on screens under 900px
- Graceful degradation: mic denied → session still completes without recording; Firefox → no transcription but audio still recorded

## Topics

Morning routine, Favorite childhood memory, A place to visit, Favorite food, A skill to learn, Perfect weekend, Something funny recently, Favorite hobby, Life-changing movie, Best advice received, A challenge overcome, Technology in daily life, Dream job, Book recommendation, Something I'm grateful for, Favorite season, Family tradition, Evening routine, Ideal home, Something new I tried

## File Structure

```
index.html   — App shell: two-column layout (main + history panel)
style.css    — Dark theme, CSS Grid layout, animations, responsive styles
script.js    — All logic in a single IIFE with 13 modules
```

### JavaScript Modules (script.js)

| Module | Responsibility |
|---|---|
| `AudioEngine` | Web Audio API tones — tick, chime, alarm, whoosh |
| `WheelModule` | Canvas drawing and RAF spin animation with easeOut |
| `TimerModule` | setInterval countdown with tick and complete callbacks |
| `RecognitionModule` | SpeechRecognition with auto-restart and transcript accumulation |
| `RecorderModule` | MediaRecorder audio capture with mic release on stop |
| `UIController` | Section visibility, timer display, star rating |
| `HistoryModule` | localStorage persistence, session rendering, audio playback |
| `transitionTo()` | State machine: idle → spinning → revealed → preparation → speaking → review → idle |

## Browser Requirements

- Chrome or Edge recommended (full SpeechRecognition support)
- Firefox: audio recording works, live transcription not supported
- Microphone permission required for recording and transcription
- Must be served over HTTPS or localhost (not opened as a local file)

## Known Limitations

- Audio recordings are lost on page reload (Blob URLs are memory-only)
- localStorage history is capped at the last 10 sessions if storage quota is exceeded
