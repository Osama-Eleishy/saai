# Saai brand & UI guidelines (v1)

## Idea: "lit and unlit"
The app is a dark room and **gold is the only light**. Everything that is done, earned or actionable is *lit* (gold, a soft glow); everything pending is *unlit* (bronze outline on black). This is the same grammar as the story (lanterns that light up when you do real good), so the UI and the game say one thing. Gold is therefore used sparingly — if everything glows, nothing does.

Mood reference: the black-and-gold feel the owner likes (Clair Obscur: Expedition 33). We take only the general mood (black ground, warm gold). **Never** reuse any game's logo, art, characters, fonts or distinctive compositions.

## Color tokens
| Token | Hex | Use |
|---|---|---|
| ink | `#0c0a08` | page background (warm black) |
| soot | `#15120e` | cards |
| ember | `#1f1a13` | raised rows, inputs |
| bronze | `#3a3024` | lines, unlit outlines |
| lantern | `#dba84a` | the one accent: lit states, primary action |
| glow | `#f6d38a` | glow, numerals on gold |
| parchment | `#f2ead9` | text |
| ash | `#a89f8c` | secondary text (contrast ≥ 4.5:1 on soot) |
| sage | `#86b79a` | resisted / ok |
| clay | `#c98474` | slip (soft, never alarming red) |

## Type
- **Amiri** (display: headings, level numeral) — calligraphic, matches lanterns/desert; has Latin.
- **IBM Plex Sans Arabic** (UI/body, 400/500/600) — clear at small sizes; has Latin.
- Loaded from jsDelivr (fontsource) with system fallbacks; the app works if fonts fail.
- Scale: 12 / 14 / 16 / 20 / 26 / 36. Body 16/1.6 (Arabic needs the air). No ALL-CAPS labels, no tracking tricks.

## Shape, space, motion
- Radius: 18 (cards), 14 (rows/inputs), 999 (round controls). 8px spacing grid.
- No drop-shadow cards. Depth = background step (ink → soot → ember) + bronze hairline. Only lit things glow.
- Motion: one moment only — a lit control "ignites" (glow ease-in 350ms) when you complete something. Respect `prefers-reduced-motion`.

## Navigation
Mobile: bottom bar, 5 items (Today, Journey, Character, Shop, More). Desktop ≥ 980px: the same nav as a side rail on the inline-start side (right in Arabic). Report, Log and Settings live under **More**. Keep the tap target ≥ 44px.

## Icons
One inline-SVG set, 1.75px stroke, `currentColor`, 24px grid. No emoji in headings, nav or attributes. (User-chosen shop icons stay emoji — they are the player's own.)

## Imagery rules
- Illustrations are small inline SVG (few KB), flat silhouettes with gold light on black — no photos, no raster images.
- **Characters have a completely blank face** (no eyes, brows, nose, mouth, marks). Modest, loose clothing; no body outline. Siraj is a hooded figure with a lantern, face empty.
- Original art only; no borrowed names, places or compositions from any existing game/IP.
- Scenes use the same palette; gold only on the light source.

## Voice
Egyptian-colloquial Arabic, short, warm, active ("سجّل إنجاز وتعالى"). Errors say what to do. Never shame; empty states invite.
