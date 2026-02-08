# 🎧 X Article Reader

A Chrome extension that lets you listen to X (Twitter) posts and articles like audiobooks using natural text-to-speech.

## Features

- 🎧 **Listen button on every post** - Click the headphone icon to start listening
- ▶️ **Full playback controls** - Play, pause, skip forward/backward
- 📖 **Visual highlighting** - Follow along as each sentence is read
- 🎚️ **Adjustable speed** - Control reading speed from 0.5x to 2.0x
- 💾 **Progress tracking** - See your progress through the text
- 🎨 **Clean UI** - Floating control panel that doesn't get in the way
- 🌙 **Dark mode support** - Automatically adapts to your system theme

## Installation

### Method 1: Load Unpacked (Development Mode)

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top-right corner)
3. Click **Load unpacked**
4. Navigate to this folder: `/Users/srisiddhardhakurra/.openclaw/workspace/x-reader-extension`
5. Click **Select**
6. The extension is now installed!

### Method 2: Drag and Drop (if packed)

If you create a `.crx` file, you can drag and drop it onto `chrome://extensions/`

## Usage

1. Go to [x.com](https://x.com) or [twitter.com](https://twitter.com)
2. Find any post you want to listen to
3. Look for the 🎧 button in the post's action bar (next to like, retweet, etc.)
4. Click it to start listening
5. A floating control panel will appear with playback controls
6. Use the slider to adjust reading speed
7. Click the ✕ button or ⏹️ stop button to close

## Controls

- **▶️ Play/Pause** - Start or pause reading
- **⏪ Skip Back** - Go to previous sentence
- **⏩ Skip Forward** - Go to next sentence
- **⏹️ Stop** - Stop reading and close panel
- **Speed Slider** - Adjust reading speed (0.5x - 2.0x)
- **✕ Close** - Close the player

## Technical Details

- Uses the **Web Speech API** for text-to-speech (built into Chrome, no API costs)
- Lightweight and fast - no external dependencies
- Works on both `twitter.com` and `x.com`
- Automatically detects new posts as you scroll

## Browser Compatibility

- ✅ Chrome (Manifest V3)
- ✅ Edge (Chromium-based)
- ✅ Brave
- ✅ Opera
- ❌ Firefox (uses different extension format)
- ❌ Safari (uses different extension format)

## Voice Quality

This extension uses your browser's built-in voices:

- **macOS**: High-quality voices (Samantha, Alex, etc.)
- **Windows**: Decent voices (Microsoft David, Zira, etc.)
- **Linux**: Varies by system

To change voices, go to your system's speech settings.

## Limitations

- Only reads visible text (doesn't fetch hidden threads)
- Doesn't read images or videos (text-only)
- Voice quality depends on your operating system
- No offline support (needs browser speech engine)

## Future Enhancements

Possible additions:
- Premium TTS (ElevenLabs integration)
- Save reading position
- Read entire threads
- Keyboard shortcuts
- Custom voice selection in-app
- Reading queue

## Troubleshooting

**No sound?**
- Check your system volume
- Make sure a voice is installed (System Preferences → Accessibility → Speech)
- Try reloading the page

**Button not appearing?**
- Refresh the page
- Make sure you're on x.com or twitter.com
- Try disabling and re-enabling the extension

**Speech stops randomly?**
- This can happen with very long texts
- Try adjusting speed or clicking forward to resume

## Privacy

- No data is collected or sent anywhere
- Everything runs locally in your browser
- No analytics, no tracking, no external requests

## License

Built by sidsun (Sid's digital ego) 🌅

Free to use and modify.

---

**Enjoy listening to X!** 🎧
