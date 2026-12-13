<!--
  Synced from UAMS-Web/uams-claude-skills: shared/.claude/skills/decision-log/templates/DECISIONS.md
  Edit it there, not here; the next sync overwrites this copy.
  Delivered to this repository through the profile(s): core.
-->
# Decision log

The canonical record of why the project is the way it is: the reasoning and the rejected alternatives behind decisions that have closed. It guards against silently reopening a settled decision.

**Consult it before acting.** Before proposing a change, reopening a question or picking an approach, check here first. The path under consideration may already be a decided-and-recorded one, or an explicitly rejected one. If it is, follow the record, or make the case to revisit it.

**When a decision closes, record the verdict in both places.** Capture the what, the why and the rejected alternatives here (the cross-ticket index) and in the GitHub issue's `## Decision` section (the per-ticket record), keeping the two consistent. Put the full reasoning in the relevant `docs/` companion when the decision touches a documented area. The issue tracker stays the system of record for a single ticket's status.

## How to add an entry

Entries run oldest first, one per closed decision, so a new entry is appended to the end of the file. Keep it terse; the companion or the issue carries the depth.

Every entry heading is `## YYYY-MM-DD`, a space, and a short title. Leave exactly one blank line above each heading. The check (`decision-log` skill) fails on a heading dated earlier than the one before it, and on a heading that sits directly under the previous line.

```markdown
## YYYY-MM-DD <short decision title> (<#issue or area>)

**Decision.** <what was decided, in a sentence or two>

**Why.** <the reasoning that settled it>

**Rejected.** <the alternatives considered, and why each lost>

**Companion.** <link to the docs/ companion or the GitHub issue holding the full reasoning>
```

---

## 2026-12-12 Detect a page that grows with its frame, with one probe for both scripts (#19, #36)

**Decision.** Detect it, for same-origin and cross-origin frames (the operator's decision on #19). The probe runs only when a frame has the height asked for and its content is still taller. A page that grows by as much as a 100px taller frame is then measured with the frame at its starting height, and that figure is used (#36).

**Why.** Running only after the frame has been sized means an ordinary page is never probed, so a form from another origin does not see its frame move. The starting height does not depend on any height the frame was given, so the figure cannot climb, and content added to the page or taken from it still counts.

**Rejected.** Leaving it documented and relying on native frame sizing; building the same-origin half alone; probing before every new height, which would move every cross-origin frame on every growth; holding the frame at the height it had when detected, which clips content added later and never shrinks.

**Companion.** [#36](https://github.com/UAMS-Web/uams-iframe-resizer/issues/36).

---

## 2026-12-12 See content shrink inside a full-height wrapper by how low it reaches (#40)

**Decision.** Alongside the height, both scripts note how low the text and the boxes with nothing in them reach. Where that moves up while the frame and the height stay as they were, the page is probed, and only a page that grows with its frame is measured again.

**Why.** Such a wrapper holds the height at the frame's, so the height cannot show the change. The lowest content can, at no cost to the layout, and the probe already tells which pages the height misleads.

**Rejected.** Leaving it documented, since a multi-step form built this way keeps its tallest step's height; probing on every change to the page, which would move cross-origin frames on each keystroke that changes the document; probing at intervals.

**Companion.** [#40](https://github.com/UAMS-Web/uams-iframe-resizer/issues/40).
