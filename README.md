# Agenda Capture

Quick voice/text capture of agenda items into per-team-member markdown files in your Obsidian vault.

Each captured item lands as a checkbox bullet at the top of `<vault>/05 People/Agenda Items/<TeamMember>.md`. The `[ ]` checkbox represents *whether the item has been shared with the team member yet*, not completion. Capture dates and date headings are deliberately omitted, leaving one newest-first running list per team member.

Version 0.3.0 also receives agenda items from the separate
[FJG Obsidian Agenda Clipper](https://github.com/jajuangarrett-ctrl/obsidian-agenda-clipper)
Chrome extension through the `obsidian://fjg-agenda-clipper` protocol.

Version 0.6.0 exposes the same reviewed capture modal to FJG Task Manager's
native **Capture Task, Agenda, or Update** launcher. The launcher may prefill the
item text, but the user still chooses a roster member, reviews all fields, and
presses **Save**.

## Commands

- **Capture agenda item** — opens the capture modal (also available via the microphone ribbon icon)
- **Manage agenda roster** — add or remove team members

## Chrome agenda clipper

The Chrome extension sends only a versioned agenda payload: team member, item
text, priority, and optional hashtag. This plugin remains authoritative for the
destination folder, roster, filename, Markdown format, and newest-first
insertion. Incoming team members must exactly match `_roster.json`; Chrome
cannot choose an arbitrary vault path.

## Vault layout

```
<vault>/05 People/Agenda Items/
  _roster.json             # team member list (synced via Obsidian Sync)
  Maria Rodriguez.md
  John Chen.md
  ...
```

Each team member's file:

```markdown
- [ ] Discuss intake numbers #followup [Standard]
- [ ] Review eligibility criteria with her [High Impact]
- [ ] Yesterday's item [Standard]
```

## Capture modal

| Field         | Notes                                                                 |
|---------------|-----------------------------------------------------------------------|
| Team member   | Dropdown sourced from `_roster.json`. Last-used preselected.          |
| Item          | Type or use the Record button below. Supports the iOS keyboard mic.   |
| Voice capture | Tap Record -> dictate -> tap Stop. Whisper transcribes; Haiku cleans. |
| Priority      | Standard or High Impact.                                              |
| Hashtag       | Optional. Leading `#` is added automatically if you omit it.          |

After save: notice + the modal reopens with the same team preselected if "Show another after save" is enabled.

The review-first protocol can prefill the Item field without writing anything:

```text
obsidian://agenda-capture?text=<URL-encoded agenda draft>
```

The user must still choose a team member and press **Save**. This protocol is intentionally separate from `obsidian://fjg-agenda-clipper`, whose validated payload is an explicit immediate-write integration for the Chrome extension.

FJG Task Manager calls Agenda Capture's native `openCaptureModal(initialText)`
plugin API. This remains review-first and makes no change merely because the
modal opened.

## Voice pipeline

1. **Record** uses the browser `MediaRecorder` API (works in Obsidian's iOS WebView).
2. Audio is POSTed to OpenAI's `audio/transcriptions` endpoint with `model=whisper-1`.
3. The raw transcript is then sent to Claude Haiku 4.5 with a system prompt that pins your roster names and custom acronyms verbatim. Cleanup is skipped if no Anthropic key is configured.
4. Cleaned text lands in the modal's textarea. You can edit before saving.

## Settings

| Setting               | Default                       |
|-----------------------|-------------------------------|
| Vault subfolder       | `05 People/Agenda Items`      |
| Show another after save | on                          |
| OpenAI API key        | -                             |
| Anthropic API key     | -                             |
| Custom acronyms       | `CalWORKs, VPSS, FJG`         |

## iPhone launch shortcut

After installing on iPhone via BRAT, install the **Advanced URI** community plugin, then build a one-action iOS Shortcut:

- Action: **Open URL**
- URL: `obsidian://advanced-uri?vault=FJG%20Vault&commandid=agenda-capture%3Acapture`

Add the Shortcut to your home screen as a Shortcuts widget for ~1.5s tap-to-capture.

## Install

### BRAT (recommended for mobile)

1. Install [Obsidian42 BRAT](https://github.com/TfTHacker/obsidian42-brat) if not already installed.
2. BRAT settings -> Add Beta Plugin -> paste this repo's URL.
3. Enable "Agenda Capture" in Community Plugins.

### Manual (desktop testing)

1. `npm install && npm run build`
2. Copy `manifest.json`, `main.js`, and `styles.css` to `<vault>/.obsidian/plugins/agenda-capture/`.
3. Reload Obsidian (Ctrl/Cmd+R), enable in Community Plugins.

## Develop

```
npm install
npm run dev    # esbuild watch mode
npm run build  # production build (typecheck + minified bundle)
npm test       # vitest unit tests for markdown surgery
# With Playwright, Chromium, and pdftotext available, verify actual multi-page PDF output:
node scripts/verify-print.mjs
# Also test the mobile export button and saved file (requires pdfinfo and pdfimages):
node scripts/verify-mobile-pdf.mjs
```

## License

MIT

## Live voice capture

Choose **Talk to capture** in the capture window. GPT-Live-1 fills visible fields and applies spoken corrections. Review the form and press its **Save** button to persist the capture; voice has no save operation. **Capture to FJG Vault** uses **Continue to Review** and does not save from its first screen. Existing recording and typing remain available. **Mute** pauses microphone input and **End voice** releases the microphone; closing the capture ends voice too. Audio and current capture fields are sent to OpenAI while connected.

Uses the plugin's saved OpenAI key or the existing FJG Objective Manager key. No keys are copied into releases. Touch controls support mobile layouts; update through BRAT on phones that do not sync plugin files. Physical phone microphone/playback verification remains necessary.

The shared implementation is maintained in obsidian-task-manager/apps/obsidian-plugin/src/capture-live and copied into each capture plugin's src/capture-live so each plugin works independently. Keep those copies synchronized when fixing the shared protocol or form tools.

## Objective Manager People integration (0.11.0)

The native Agenda Center reads `_objectives.json` beside its configured agenda Markdown folder. Objective Manager publishes only open objectives explicitly selected with **People → Show on agendas**. Press **Refresh** in Agenda Center after changes (folder modification events also request a refresh). Associated people get the objective alongside their ordinary topics, even without a roster Markdown file. Assigning People alone does not publish an objective.

Objective rows have **Open objective**, and assigned open action rows show their parent with **Open parent objective**. Both use the existing Vault Control Center reader; update VCC if needed. Action People assignments automatically appear on the corresponding agendas while the action and parent are open, independently of the parent’s People or Show on agendas setting. Neither row uses the Markdown completion action. Complete or deselect the source objective in Objective Manager, then refresh Agenda Center to remove it. Ordinary agenda topics keep their existing completion behavior. Invalid snapshots preserve the previously loaded agendas; missing snapshots remove imported objective rows. Print / Save PDF includes the full agenda, including Objective Manager titles labeled “Objective,” without the on-screen buttons. Desktop uses the device print dialog. On mobile, **Save PDF** creates a PDF offline in **Agenda Exports** inside the configured agenda folder, without overwriting previous exports. The export is an ordinary vault PDF and can sync under your normal vault settings. Select **Open PDF** to view it or **Share / Print** when the device supports file sharing. Non-Latin lines that cannot use the built-in PDF font are rendered using the device’s fonts. Cloud publishing and voice editing retain their existing Markdown scope.

### Shared OpenAI credential

Record and Talk to capture use Email Capture’s saved OpenAI key on the same device by default, without copying it into this plugin or requiring plugin-settings sync. Turn off **Use Email Capture OpenAI key** to use this plugin’s existing key instead. When the preferred key is unavailable, the existing local key and Objective Manager fallback remain supported. No key is exposed in capture UI or logs.
