# 0.11.7

- Improve Agenda Center contrast in dark and light themes: readable summary metrics, people labels, counts, input fields and action buttons. Preserve the white agenda preview and existing print/PDF formatting.

# 0.11.6

- Show open action People assignments alongside objective and Markdown items, independently of the parent’s agenda selection. Close or unassign an action in Objective Manager to remove it.
- Open objective or an action’s parent directly in Vault Control Center; do not open ordinary note tabs. Retain ordinary agenda topics and print behavior.

# 0.11.4

- Print and save objectives as ordinary numbered agenda rows, with no Objective label or Open objective button. Keep the controls in Agenda Center itself.

# 0.11.3

- On mobile, **Save PDF** creates the full Letter-size agenda locally and saves it to **Agenda Exports** inside your agenda folder. Open the file in Obsidian or use **Share / Print** if the device exposes file sharing. Desktop printing is unchanged.

# 0.11.2

- Print the full agenda independently of the on-screen viewport. Let long rows flow across pages and keep Objective Manager items labeled in print.

# 0.11.1

- Show progress and a visible result when manually refreshing Agenda Center, including guidance when no objectives are selected for agendas.

## 0.11.0 — Objective Manager agendas

Restore People-associated, explicitly selected objectives in the native Agenda Center. Merge the portable Objective Manager snapshot with ordinary Markdown topics, preserve source completion boundaries, and open objectives directly from their agenda row. Repeated refresh deduplicates; completed, archived and deselected objectives disappear. Invalid snapshots keep the previous display.

# Changelog

## 0.10.1 — 2026-09-21

- Replace the blocked browser pop-up with an in-place Obsidian print flow.
- Keep the same reference-matched Letter layout and multi-page pagination without requiring a pop-up permission setting.
- Clean up the temporary print document after printing or a print failure.

## 0.10.0 — 2026-09-21

- Match the Agenda Center preview and Letter-size PDF export to the Student Support Services department agenda design.
- Let live voice find hashtag items from spoken words, including “Cal Works” for `#CalWORKs`, and reliably update or remove them.
- Let live voice reorder agenda items by requested position while preserving Markdown details and completed tasks.
- Keep hashtags when rewriting an item unless the user explicitly asks to change its tags.
- Parse multi-line checklist items safely and omit completed items from the active dashboard and export.

## 0.9.0 — 2026-09-21

- Replace the dashboard's form-filling voice shortcut with an Objective Manager-style conversational agenda controller.
- Let voice list and read agendas aloud, including item titles, categories, and priorities.
- Let explicit voice requests add multiple items, rename an item, mark it complete, or permanently delete it.
- Add revision checks and exact agenda/item identifiers so stale or ambiguous voice edits cannot silently change the wrong item.
- Refresh the Agenda Center immediately after successful voice writes.

## 0.8.2 — 2026-09-21

- Let live voice read the currently selected agenda's open Markdown items through a read-only tool.
- Refresh agenda context after changing the selected person, team, or program.
- Keep batch agenda items on separate lines during voice capture.

## 0.8.1 — 2026-09-21

- Move live Talk to Capture controls to the top of the capture window.
- Prefer the existing FJG Objective Manager OpenAI key, with the Agenda Capture key as fallback.
- Allow multiple agenda items in one capture, one item per line, and save them together.
- Add a dashboard action that marks an item complete in Markdown and immediately removes it from the active agenda.

## 0.6.0 — 2026-08-28

### Added

- Expose the reviewed Agenda Capture modal through a small native plugin API so
  FJG Task Manager can prefill an item from its unified capture launcher.

### Changed

- Remove the superseded Apple Mail Intelligence protocol adapter. Agenda items
  continue to require explicit review and **Save** confirmation.

## 0.5.0 — 2026-08-27

### Added

- Add a structured, review-first Apple Mail protocol that can prefill team
  member, agenda item, priority, and hashtag from an on-device Apple
  Intelligence draft.
- Validate incoming team members against the current Agenda Capture roster and
  require the user to press **Save** before any Markdown is changed.
- Add regression tests for valid, malformed, invented-roster, and unsupported
  priority payloads.
# 0.8.0

- Added the Obsidian-native Agenda Center dashboard backed directly by `05 People/Agenda Items`.
- Added live voice and typed capture actions from the dashboard, with the selected agenda prefilled.
- Added printable individual agendas and one-click access to each source Markdown note.
- Added live counts, agenda search, refresh, empty states, and automatic updates after vault changes.
