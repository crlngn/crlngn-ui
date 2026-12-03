# Changelog

Notable changes to Carolingian UI, starting at 4.0.0. Earlier releases are
described in the [GitHub releases](https://github.com/crlngn/crlngn-ui/releases).

## 4.6.11 — 2026-12-02

### Fixed

- Combat carousel: when a round change also updates initiative (for
  example, modules that re-roll initiative each round), the carousel
  redraws in the new turn order instead of keeping the old one.

## 4.6.10 — 2026-11-28

### Fixed

- Chat: without Midi-QOL active, GMs no longer get a "Flag scope midi-qol
  is not valid" error on every chat message (introduced in 4.6.9).

## 4.6.9 — 2026-11-26

### Fixed

- Midi-QOL: skill, ability and save checks rolled blind with the "Obscured"
  display stay public, so they lost their badge. The GM now sees an
  OBSCURED badge on those cards; players still see the result as ??.
- Scene controls: a lone toggle keeps its dashed bottom border instead of
  being covered by the control below it.

## 4.6.8 — 2026-11-15

### Fixed

- Better Rolls 2 (SWADE): every picked power modifier in the PP Management
  dialog stays lit, not just the last one clicked.
- Forms that use core's standard layout no longer get triple spacing between
  fieldsets, so footer-less forms such as Kingmaker's Edit Hex keep their
  Save button in view.

## 4.6.7 — 2026-11-09

### Changed

- Verified on Foundry 14.370.

### Fixed

- Calendaria: a HUD snapped to the top center, compact or fullsize, sits
  below the scene navigation instead of behind it.

## 4.6.6 — 2026-11-08

### Changed

- Daggerheart: fear tokens are slightly smaller, with soft square corners.

### Fixed

- Daggerheart: with Daggerheart Core Rulebook, all loadout cards fit in the
  character sheet sidebar again when Apply styles to actor sheets is on
  ([#301](https://github.com/crlngn/crlngn-ui/issues/301)).
- Daggerheart: a freely floating fear tracker can be resized wider even when
  fear tracker docking is off.

## 4.6.5 — 2026-11-05

### Added

- Players with Foundry's Modify Configuration Settings permission can manage
  Carolingian UI like the GM: world settings, setting locks, the bulk lock
  action and the world color theme
  ([#300](https://github.com/crlngn/crlngn-ui/issues/300)).

### Changed

- The "Apply theme to actor sheets" setting is now "Apply styles to actor
  sheets".
- The System & Modules settings tab shows "System: <name>", without the
  extra space below it.
- Daggerheart: items in the character sheet sidebar are a little less faded
  (0.8 opacity).

### Fixed

- Daggerheart: with Apply styles to actor sheets off, sheets are left as the
  system draws them. Actor sheets keep the system's colors, buttons, inputs
  and hover outlines, and the module's sheet fonts, glass effect and layout
  tweaks no longer apply.
- With Apply styles to actor sheets off, dnd5e and Daggerheart sheet tabs
  keep their tooltips.
- The Daggerheart info block in the Settings sidebar is stacked vertically.
- The bulk lock action only prompts the user who changed it, not every GM
  online.

## 4.6.4 — 2026-11-03

### Fixed

- Foundry v13: compact cards catch up with 4.6.1–4.6.3. The Collapse
  repeated rolls setting, the GM roll bonus and the midi-qol saves fix were
  missing from the v13 build.

## 4.6.3 — 2026-11-03

### Changed

- Context menus opened from character sheets have tighter spacing between
  items. Other context menus are unchanged.

### Fixed

- dnd5e 5.x with midi-qol: compact cards no longer add their own saves list
  when midi-qol already shows the targets and their saves on the card.

## 4.6.2 — 2026-10-25

### Changed

- An encounter with no combatants closes the combat carousel and shows a
  "No combatants in encounter" notification, instead of leaving an empty
  tracker on screen. This applies only with the carousel combat tracker on.
- The GM's lock on the player Color Theme also covers players' custom colors
  and the "Apply Secondary color to Foundry interface backgrounds" option.
  Under a hard lock, Customize Colors and that checkbox are disabled for
  players. Under a soft lock, players get the GM's choice and can still
  change it.

### Fixed

- The "No combatants" message in the combat tracker is readable in light mode.
- Locked settings that hold an object, such as custom colors, are no longer
  written again for players on every load.

## 4.6.1 — 2026-10-19

### Added

- dnd5e 5.x: compact cards keep every roll when an activity is rolled more
  than once from the same card, such as Flurry of Blows. A new Collapse
  repeated rolls setting shows only the newest attack and damage in full, with
  earlier ones folded to their numbered title and total.
- dnd5e 5.x: the GM can add a bonus to a compact card's roll after it is made,
  from a typed formula or a list.

### Fixed

- Effect rows in the apply-effects tray no longer show a border on hover.

## 4.6.0 — 2026-10-18

### Added

- A settings locks API. Other modules can lock the settings of their own
  menus through `api.settingsLocks` or the `crlngn-ui.settingsLocksReady`
  hook, with the locks stored in Carolingian UI's world settings.
- A GM setting, off by default, that adds lock icons to Foundry core's and
  other modules' client settings in Configure Settings.

### Changed

- 64 personal preferences moved from client to user scope, so they follow the
  player across devices. Device-specific settings, such as sizes, positions,
  the camera dock, glass effect and broadcast follow, stay per client. Each
  player's existing values are copied over once, the first time they load the
  new version.

## 4.5.5 — 2026-10-17

### Added

- A client setting to turn off resizing the sidebar by dragging its edge. It
  is on by default and applies without a reload.
- Call of Cthulhu 7e: roomier padding around chat card buttons, and keeper-only
  blocks and other whisper, blind and emote panels follow the chat card theme.

### Changed

- The combat carousel fills the whole tracker width with copies of the next
  combatants in initiative order on both sides, instead of a single copy
  after the last card.
- Start and end combat buttons in the docked tracker are 20% shorter.

### Fixed

- Locked and unlocked settings lock icons share a fixed width, so the label no
  longer shifts when the state changes.

## 4.5.4 — 2026-10-10

### Added

- The sidebar can be resized by dragging its left edge, between 280px and
  420px. Double-click the edge to restore the default width. The handle is
  hidden for players when the GM locks the width setting.
- Other Modules: Baileywiki Content, Baileywiki's Mass Edit and Token Magic FX
  take the theme accent in place of their orange.

### Changed

- The sidebar width slider goes up to 420px.
- The docked combat carousel re-fits when the sidebar width changes.
- Tag inputs have roomier padding.

### Fixed

- The left controls hover area no longer covers module flyouts. Mass Edit's
  macro bar adjustments only apply with the custom left controls layout.

## 4.5.3 — 2026-10-07

### Changed

- Combat tracker control buttons use a fixed font size.
- Compact notification pills fit narrow screens.
- PF2e: the DC and price columns in the crafting formula list are wider.

### Fixed

- Docked combat tracker layout on touch screens.
- World of Darkness 5e: settings form labels no longer squeeze their fields.

## 4.5.2 — 2026-10-06

### Changed

- Compact notifications are on by default on Foundry v14.
- A single compact notification shows its whole message in a wider pill.
  Core and macro notifications, which have no source label, are vertically
  centered when the stack is spread out. Spreading the stack adds time to each
  notification instead of pausing it.
- Settings tabs in module forms fade at whichever edge has more to scroll, and
  each tab keeps a minimum width.
- Module settings forms have slightly tighter padding, and chat card buttons
  smaller text.

### Fixed

- Compact cards have a visible result box border in light mode.
- The notice about reopening the closed combat carousel is skipped in Swipe
  VTT phone mode, where the combat tab it points to is hidden.

## 4.5.1 — 2026-10-04

### Added

- A notice the first time the broadcast view is turned on, saying that scene
  position and zoom are being shared with players. It shows once per client.

### Changed

- The broadcast view button sits in the primary column of the scene controls,
  after the layer buttons, instead of among the token tools.
- Foundry v14 renders its own status icons on scene navigation entries. Where
  it does, Carolingian UI's drawn markers stand down and core's eye and
  bullseye show at full strength, with the hidden-scene mark drawn as a
  crossed-out user labelled "Hidden from players". Scenes inside the module's
  navigation folders take the same marks.
- Scene navigation menu icons keep full opacity on Foundry v14.

### Fixed

- Compact notifications no longer expire while the stack is open; their
  lifetime pauses and starts over when it folds. A lone pill whose message
  already fits dismisses on click, and the close glyph always dismisses.
- With Foundry's default left controls, the scene navigation toggle lands on
  the controls column at core's button size. With Foundry's default sidebar,
  the navigation bar and its scroll carets run to the edge of the screen.
- The scene navigation toggle could be added several times when renders
  overlapped. It is now added only when none exists.

## 4.5.0 — 2026-10-03

### Added

- Broadcast GM view: a GM shares their canvas view with the players by
  pressing Z (rebindable under Configure Controls) or with a toggle on the
  scene controls. Players on the same scene pan along, with their zoom matched
  so they see the same height of map whatever their window size. A player who
  moves their own view keeps it, and eases back to the GM's view two seconds
  after letting go. The GM's screen is outlined while broadcasting, and the
  broadcast ends on a scene change. Settings on the Interface Elements tab
  choose the mode, whether zoom is included, and let players opt out.
- Compact notifications, an optional layout showing notifications as small
  pills at the top center of the screen, stacked behind the newest one. The
  folded pill names the source of the notifications, such as a module, the
  system or Foundry itself, with the count and the icon of the most urgent
  one. Clicking the stack spreads it out with the full messages. Progress bars
  such as scene loading are unaffected.
- dnd5e 5.x: compact activity cards work alongside midi-qol. Midi keeps its
  roll buttons, while its attack and damage results are shown as compact rows
  with hit and miss per target. Retroactive advantage is off for rolls midi
  made.

### Changed

- The combat carousel keeps its control bar visible until combat starts, so
  the roll and Start buttons are at hand.
- Dark-mode chat cards and whispers are darker and read better against the
  chat log.
- The module declares a socket for the broadcast feature. Updating through
  Setup handles it; a server running since before the update needs a return to
  Setup, or a restart, before broadcasting works.

### Fixed

- dnd5e 6.0: chat cards no longer turn dark under a light interface when the
  applications theme is dark.

## 4.4.2 — 2026-09-30

### Changed

- Module settings show a tab select instead of the tab bar on narrow screens,
  and secondary text is a softer color.
- Chat message text under an inline font keeps that font.

## 4.4.0 — 2026-09-25

### Added

- dnd5e 5.x: compact activity cards and retroactive advantage, through a
  system adapter in the shared compact cards package.

### Fixed

- dnd5e 6.0: recorded targets stay off the card face.

## 4.3.3 — 2026-09-23

### Added

- Blade Runner on Foundry v14: a "Detach Window" button in the header of
  actor and item sheets moves the sheet into its own browser window, and
  brings it back on a second click. Foundry only offers detaching to sheets
  built on its new application framework, which the system's sheets are not
  yet. Dragging, resizing and minimizing are inert while a sheet is detached.

### Fixed

- Blade Runner: disabled buttons style.

## 4.3.2 — 2026-09-22

### Added

- dnd5e 6.0: retroactive advantage on d20 rolls. The roll's author and the
  GM get angles-up and angles-down buttons flanking the total of attack rows,
  save entries, check summaries and standalone check and save cards, which
  apply advantage or disadvantage after the roll, or return it to normal.
  One extra d20 is rolled (two with Elven Accuracy) and shown through Dice So
  Nice, the kept die follows the new mode, and hit, miss, critical and fumble
  follow the new total. Dice rolled this way are remembered on the message,
  so toggling back and forth reuses them, and a changed roll shows a marked
  pill. Not shown when Ready Set Roll is active, and the GM can turn the
  buttons off with the new world setting "Retroactive advantage buttons".

## 4.3.1 — 2026-09-21

### Changed

- dnd5e 6.0: the "Compact activity cards" setting and the system's "Summary
  Chat Cards" client setting now stay in sync. On load Carolingian UI's setting
  wins and the dnd5e setting is changed to match it, with a notification.
  After that, turning either one on or off applies to both.
- dnd5e 6.0: in the damage tray, the Apply button sits at the end of the
  multiplier row instead of on its own line, and the multipliers start next
  to their icon rather than being pushed to the right.

## 4.3.0 — 2026-09-20

### Changed

- License changed from MIT to Creative Commons Attribution-NonCommercial 4.0.
  Earlier releases remain under MIT; see the LICENSE file for third-party
  notices.

### Added

- dnd5e 6.0: compact activity cards. Attack, damage and healing rolls made
  from an activity card are folded into that card instead of posting their
  own cards, using the system's chat card summary mechanism. Each roll is a
  row with its total in a fixed column on the right and a chevron that opens
  a drawer with the dice result and formula, one line per damage type; the
  damage tray keeps its place under the damage row. Attacks against three or
  more targets show hit and miss counts on the row and list the targets in
  the drawer. Saving throws rolled from the card are grouped into one row per
  ability with success and failure counts, and the DC is only shown when the
  system's challenge visibility setting allows it for the current user.
  Buttons whose roll already exists shrink to their icon. Client setting
  "Compact activity cards" under Systems and Modules, enabled by default;
  it requires the system's own "Summarize Chat Cards" setting and is skipped
  when Midi-QOL is active.
- dnd5e 6.0: the tags of a compact activity card and of its rolls are merged
  into one deduplicated row, ordered by usefulness (activation, range or
  reach, area, properties, duration, then the rest) and collapsed to the
  first three behind a "+N" chip. Client setting "Collapse card tags by
  default" under Systems and Modules, enabled by default.
- dnd5e 6.0: client setting "Labeled card buttons" under Systems and Modules
  chooses between the text-labeled action buttons (default) and icon-only
  buttons on activity cards.
- dnd5e 6.0: the compact activity cards now live in a shared package
  (`shared/dnd5e-compact-cards`, a git submodule) that Flash Token Bar 5e
  bundles as well, so users of either module get the same cards. When both
  modules are active only one copy runs: the one bundling the newer package
  version, Carolingian UI on ties. The other module's compact card settings
  say which module handles the feature. Integrations can listen to
  `dnd5e-compact-cards.renderRoll` and `dnd5e-compact-cards.renderCard`;
  the `crlngn-ui.renderCompactRoll` and `crlngn-ui.renderCompactCard` hooks
  still fire when this module runs the feature. The body classes are now
  `dnd5e-compact-cards` and `dnd5e-icon-card-buttons`.

### Fixed

- Saving the Systems and Modules settings tab without touching any module
  checkbox logged "otherModulesList is malformed string" and fell back to
  the stored list. The hidden input carrying the list was rendered without
  HTML escaping, so the first quote inside the JSON ended the attribute and
  the form only submitted `[{`. The value is now escaped, so the submitted
  list is read correctly.
- dnd5e 6.0: the Welcome Screen button in the Settings sidebar tab grew to
  fill all spare vertical space, most visible on tall windows and on the
  player side. The system appends that button directly to the tab rather
  than inside a section, so it picked up the shared sidebar button rule's
  flex grow; direct children of the tab no longer grow.

## 4.2.4 — 2026-09-15

### Changed

- dnd5e 6.0: the action buttons on activity cards (attack, damage, save,
  template, consume and so on) were bare 24px icons that were hard to find.
  Each one now shows a short label next to its icon, using the same
  localized strings as the 5.x card buttons and falling back to the button's
  own accessible name for anything else. The buttons are laid out two per
  row across the card width, and an odd last button spans the full row.
- dnd5e 6.0: pill rows, target rows and action buttons on compact cards are
  aligned to the left edge of the card, and the leading icon of every row
  sits in the same 24px column as the targets row's toggle button.
- dnd5e 6.0: the damage tray "Apply" button label no longer renders in
  small caps; it uses the same typography as the action button labels.
- dnd5e 6.0: chat card pills are outlined with the theme's alternate
  background color instead of filled, so they read as tags rather than
  buttons, with slightly larger text, padding and spacing and a text color
  derived from the hyperlink color. Target pills keep a highlight fill. Card
  buttons size by content with a shared 2.5em minimum, and card tray headers
  and damage multiplier buttons are bolder. dnd5e 5.x cards are unchanged.
- Chat card buttons use the theme's alternate background color (all systems).
- The sender name in the chat message header uses the titles font when the
  chat titles font setting is on; card titles keep the body font.
- dnd5e 6.0: the dark-mode rules that forced the module's text color onto
  every element inside a chat message are no longer applied. dnd5e 6.0
  themes its own cards in dark mode, and the blanket override was flattening
  colors that other modules put in their chat cards. Other systems keep the
  override, since some system and core markup (for example the whisper
  recipients label) still depends on it there; that label now also has its
  own explicit color everywhere.

### Fixed

- Foundry 14: the scene directory context menu showed "Edit" twice. Core now
  ships its own "Edit" entry, and the module added another one on top. The
  module's shortcut is only added when no edit entry exists yet, whoever
  provided it, and any copy it added itself on an earlier pass is removed
  first.
- The "Toggle Chat Box" button in the roll-mode strip could appear twice
  (most visible on Foundry 14, where the strip is laid out vertically
  whenever chat is not the active tab). The button was built from an async
  template, so two sidebar hooks firing back to back both passed the
  "already exists" check before either had inserted anything. The button is
  now created synchronously, and every render pass removes any extra copies
  wherever they ended up, so a single button is guaranteed regardless of
  how many times or from where the hooks fire.
- Scene directory status icons (active, current, hidden) are replaced instead
  of prepended on every render, so they can no longer stack up.

### Fixed

- Pathfinder 2e: clicking a card in the combat carousel, including the
  end-turn button on the active card, threw that card out of position. On GM
  clients PF2e attaches a SortableJS instance to the tracker list for drag
  reordering, and Sortable clears the inline transform of any card that is
  pressed and released, so the card snapped to its natural place before the
  turn animation ran. The Sortable instance is now disabled on the carousel
  after every render.
- Daggerheart: the spotlight request button on the carousel is only shown to
  players for combatants whose token or actor they own. GMs keep it on every
  card.

### Added

- Daggerheart: a combatant requesting the spotlight gets a thin animated
  outline on its carousel card, a conic gradient swirling around the frame,
  and the sparkling-hand button glows.

## 4.2.2 — 2026-09-10

### Fixed

- Whisper and blind chat cards had no background in light mode (visible in
  the chat notifications overlay and the sidebar alike): their background
  tokens were only defined for dark mode, so the `!important` background
  resolved to nothing. Light-mode whisper and blind tokens for cards,
  buttons and dice are now defined and derived from the light card color.

## 4.2.1 — 2026-09-10

### Fixed

- Chat cards follow the interface theme again when Applications and Interface
  use different themes (for example Applications: Dark with Interface: Light).
  Foundry v14 renamed the sidebar body from `.sidebar-content` to
  `#sidebar-content`, which left the interface-scoped chat color overrides
  inert, and a body-theme-scoped override was painting dark cards with dark
  text into the light sidebar. The chat tokens derived from dnd5e variables
  are now also re-resolved inside the light interface region.

## 4.2.0 — 2026-09-10

### Fixed

- **D&D 5e 6.0 compatibility.** The body now carries a `crlngn-<system>-v<major>`
  class (for example `crlngn-dnd5e-v6`) so styles can be gated per system
  version while 5.x and 6.0 worlds coexist. Sheet tooltips no longer force
  the light parchment palette on dnd5e 6.0, which themes tooltips from their
  context and left dark text on a dark tooltip. The item tooltip scroll icon
  works again: 6.0 moves the tooltip into `data-tooltip-html`, which is now
  carried over to the icon along with `data-tooltip`. The "Welcome Screen"
  button dnd5e 6.0 adds to the Settings sidebar picks up the same styling as
  the other sidebar buttons and no longer overlaps the system links, which
  now use the primary text color. Chat cards created under dnd5e 5.x and
  re-rendered by 6.0 (which adds its new compact layout to them without the
  legacy header styles) get their icon / name / chevron row restored, and
  the transparent-background rule for non-system content no longer strips
  the pill backgrounds on 6.0 cards. Compact cards get the chat title
  treatment on the sender name, a little spacing around the card header,
  narrower damage-tray multiplier buttons, and expanded collapsible content
  gets some outer margin. Roll-type chat classes now fall back to the 6.0
  message `system` data when the legacy `flags.dnd5e` are absent.

### Changed

- The chat sender / title line (`.name-stacked .title`) now uses the UI font
  instead of the titles font when the custom title font is enabled; chat
  headings keep the titles font.

## 4.1.4 — 2026-09-09

### Added

- **Group Combatants (D&D 5e)** (Combat Tracker, client setting, off by
  default). Combatants that the D&D 5e tracker groups together collapse into
  a single card in the carousel with a badge showing the group size, or the
  current member as "2/3" while the group has the turn. Click the badge to
  unfold the group to the right, or fold it again; the sidebar tracker and the
  carousel share the same expanded state. Folded members stay loaded behind
  the scenes so unfolding does not blink, and turn navigation walks through a
  folded group in place. Closes #248.

### Fixed

- Changing the Combat Tracker Layout between carousel and simple list with a
  combat open rebuilds the carousel from scratch, instead of leaving cards
  positioned for the previous mode.
- Grouped combatants no longer blink on re-render: the image cache now also
  covers cards nested inside system group rows.

## 4.1.3 — 2026-09-09

### Added

- **Keep Horizontal Tabs in a Single Row** (Sidebar & Chat, client setting,
  on by default). With horizontal sidebar tabs enabled, the tab icons stay on
  one row: the collapse arrow keeps its fixed spot, the row shows as many tabs
  as fit, and a "…" button on the right jumps to the last tabs that fit, with
  the "…" then on the left to jump back. Activating a tab that sits at the
  other end jumps there automatically, and the "…" shows a notification pip
  when a hidden tab has one. The option only appears while horizontal tabs are
  enabled; untick it to let the tabs wrap into two rows as before.

### Fixed

- Horizontal sidebar tabs no longer push part of the sidebar content off
  screen when the tabs wrap into more than one row: the content area now
  fills whatever height remains below the tab row instead of assuming a
  single row.

### Changed

- Tooltips on horizontal sidebar tabs open downward instead of to the left.

## 4.1.2 — 2026-09-05

### Added

- **Calendaria** joins the Modules & Systems compatibility list, enabled by
  default. While the Carolingian combat carousel is enabled, the Calendaria
  HUD sits beneath the carousel and comes back to the front as soon as it is
  hovered, so the two no longer fight over the top of the screen. Untick
  Calendaria in the list to keep its original stacking.

### Changed

- D&D 5e actor sheets and the compendium browser in vertical-tabs mode use a
  tighter gap between the horizontal tabs (1rem, down from 1.5rem).
- Context menu items get a little more padding so entries are easier to hit.

### Fixed

- **Item Piles.** Merchant, vault and trade windows are now themed through the
  Modules & Systems compatibility styles, scoped to the dark applications
  colour scheme, so each player can switch it off from the list. Even/odd item
  rows, price lists, sublists, trade quantity fields and the plain buttons that
  core's AppV1 rule painted cream all follow the dark theme, and the forced
  dark theme reaches the Item Piles sheet windows it used to skip.
- The minimized camera dock disappeared whenever the players list re-rendered,
  taking its restore button with it. It is re-attached on every render.
- `--current-sidebar-width` pointed at a variable that no longer exists, so
  anything reading it resolved to nothing. On Foundry v14 this overrode Flash
  Token Bar's own value and its docked menu lost its sidebar offset.

## 4.1.1 — 2026-08-22

- Fixed the release package shipping without its manifest and module archive.
  The merged release serves both Foundry generations from a single
  `dist/templates`, so the build requires the v13 and v14 branches to produce
  identical template folders, and moving custom CSS into its own dialog changed
  a shared template. The custom CSS field now renders behind a conditional so
  one file serves both generations. 4.1.0 was published without installable
  assets and is superseded by this release.

## 4.1.0 — 2026-08-22

### Added

- **Custom CSS dialog.** Custom CSS now has its own GM-only dialog, opened from
  the module settings root below Interface Settings, instead of being buried in
  the Theme & Styles tab.
  - **World** tab applies to everyone, backed by the existing setting so nothing
    saved before this release is lost.
  - **Users** tab applies styles per user. Pick *All Players* to reach every
    player — Game Masters are never included — or a single user, a Game Master
    included, to target just them.
  - Both editors use Foundry's built-in CodeMirror element, so line numbers,
    undo history, bracket matching and find/replace come along.

### Changed

- World custom CSS applies as soon as it is saved and no longer asks for a
  reload. Clearing the field now removes the styles instead of leaving them in
  place until the next page load.
- Daggerheart fear tracker docking now requires the system's own fear position
  to be *Free*, and asks before switching it. If the position is later changed
  in Daggerheart's settings, docking steps aside rather than fighting the system
  for placement.
- The update news chat message is disabled until its payload is refreshed.

### Fixed

- **Daggerheart 2.x.** The system made `#resources` frameless and now re-parents
  it itself, which broke docking and every style written against the old markup.
  - Fear tokens and the +/- controls no longer swallow their own clicks; the
    drag handler was capturing every mousedown on the tracker.
  - Docking and the system no longer fight over where the tracker lives.
  - Tracker styles rewritten for the frameless markup, with the 1.x rules kept
    intact for Foundry v13.
- Daggerheart character sheets: flattened the new trait chips, kept slot borders
  off the icon-based armor slots, and fixed the armor slot label turning
  unreadable on hover where its text resolved to the same colour as its
  background.
- The Daggerheart docking setting never reacted to being toggled, as
  client-scoped settings emit `clientSettingChanged` rather than `updateSetting`.

## 4.0.2 — 2026-08-21

- Foundry v14.367 rewrote the scene navigation template: the label span lost its
  `scene-name` class, core dropped its own `.scene::after` status-icon rules in
  favour of a rendered `span.icons`, and the levels menu renders as a sibling of
  `#scene-navigation-viewed`. All fixes are version-tolerant, so v13 and earlier
  v14 builds keep working from the same source.
  - Added `TopNavigation.getSceneNameElem()` to locate the scene label either way
    and restore the `scene-name` class when missing, fixing the null
    `addEventListener` crash that aborted the whole `renderSceneNavigation` hook.
  - Scene ids resolve via `closest([data-scene-id], [data-entry-id])` instead of a
    class check, so handlers work bound to either the `li` or the label.
  - The levels menu anchors on the scene id its entries carry rather than on
    position, since `handleSceneList` is async and the viewed scene may already
    have moved; the append is now idempotent.
  - Scene status glyphs are positioned explicitly, having previously inherited
    from core's removed `::after` rule.
  - Widened the Font Awesome fallback stack (v14 ships FA7, v13 ships FA6).
- Themed the pf2e action-tab activate button, gated on `crlngn-sheets`.
- Dropped Monk's Enhanced Journal's light parchment background when its compat
  styles are active, unless the user picked one of MEJ's own backgrounds.
- Gave popped-out chat a themed background, which dnd5e sets to none.
- Scoped docked chat card colours to `#interface` so they follow the interface
  theme instead of the applications theme, and fixed a missing comma that broke
  the popout selector list.
- Marked 14.367 verified.

## 4.0.1 — 2026-07-06

- Fixed chat message text being unreadable in dark mode on Foundry v14 after the
  merge with the v13 code.

## 4.0.0 — 2026-07-04

- Unified the Foundry v13 and v14 lines into a single package. The module detects
  your Foundry version at load time and activates the matching build — v13 users
  keep the 2.x feature set, v14 users the 3.x one. Everyone can now update
  normally from the same release line.
