# macOS Screenshot Test

**Goal:** Find a screenshot method that works **silently** without showing macOS overlay/flash.

This is the foundation for building a Truth Social scraper (and other automation tools) that don't disturb the user experience.

---

## Quick Start

```bash
# Navigate to test directory
cd macos-screenshot-test

# Install dependencies
npm install

# Run the test
npm test
```

---

## What It Tests

The script will test **5 different screenshot methods**:

1. **imagesnap (full screen)** - Capture entire screen
2. **imagesnap (window by name)** - Capture specific app window (e.g., Slack)
3. **screencapture (region)** - Capture screen region
4. **screencapture (window by ID)** - Capture window by system ID
5. **Playwright (browser)** - Capture browser page (known to work without overlay)

---

## How It Works

1. **Run the test** - Each method runs with 3-second countdown
2. **Watch for overlay** - Note if you see flash/overlay during each test
3. **Review screenshots** - Check `./screenshots/` folder
4. **Report results** - Tell us which methods showed NO overlay

---

## Test Output

After running, you'll see:

```
TEST 1/5: 📸 imagesnap (full screen)
📝 Full screen capture with imagesnap
⏳ Starting in 3 seconds...
   3...
   2...
   1...
🔧 Command: imagesnap "./screenshots/test_1_1234567890.png"
📸 Capturing...
✅ SUCCESS!
   📁 File: ./screenshots/test_1_1234567890.png
   📊 Size: 245.67 KB
   ⏱️  Duration: 156ms
   👁️  Did you see an overlay? (Y/N)
```

---

## What to Look For

### ✅ Good (No Overlay)
- No screen flash
- No thumbnail preview
- No camera shutter sound
- Screenshot saved silently

### ❌ Bad (Has Overlay)
- Screen flashes white/dark
- Thumbnail appears in corner
- Camera shutter sound
- Preview UI appears

---

## Expected Results

Based on typical macOS behavior:

| Method | Expected Overlay | Notes |
|--------|-----------------|-------|
| imagesnap (full) | ⚠️ Maybe | Depends on macOS version |
| imagesnap (window) | ⚠️ Maybe | Depends on macOS version |
| screencapture (region) | ❌ Yes | Almost always shows overlay |
| screencapture (window ID) | ⚠️ Maybe | Hit or miss |
| **Playwright (browser)** | ✅ **NO** | **Most reliable!** |

---

## Troubleshooting

### "imagesnap: command not found"
```bash
brew install imagesnap
```

### "Permission denied"
Grant Screen Recording permission:
```
System Settings → Privacy & Security → Screen Recording
→ Add your terminal app
→ Restart terminal
```

### All methods show overlay
Try:
```bash
# Disable screenshot thumbnail
defaults write com.apple.screencapture show-thumbnail -bool false
killall SystemUIServer
```

---

## After the Test

1. **Check screenshots folder:**
   ```bash
   open ./screenshots
   ```

2. **Review test results:**
   ```bash
   cat ./screenshots/test-results.json
   ```

3. **Report which methods worked:**
   - Which methods showed NO overlay?
   - Which had the best image quality?
   - Which was fastest?

---

## Next Steps

Once we identify the best screenshot method:

1. ✅ **Verify it works consistently**
2. ✅ **Integrate into Truth Social scraper**
3. ✅ **Build silent automation tools**

---

## Technical Details

### Why Different Methods?

- **imagesnap**: Popular CLI tool, may or may not show overlay
- **screencapture**: Built-in macOS tool, often shows overlay
- **Playwright**: Browser automation, captures page content directly (no macOS overlay)

### Why Overlay Happens

macOS shows screenshot overlay for:
- User awareness (security feature)
- Quick edit/delete options
- Accessibility

Some methods bypass this by:
- Capturing at lower system level
- Using accessibility APIs
- Capturing window buffer directly (not screen)

---

## License

MIT
