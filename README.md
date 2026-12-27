# Posten NO Size & Rate

Offline-first calculator for **Posten Bring Norway** domestic letter (*Brev*) and parcel (*Norgespakke™ liten* / *Norgespakke™ stor*) dimensions, thickness slots, weight tiers, and 2025–2026 rates.

- **Region**: Norway (`NO`, domestic Posten Bring services)
- **Public directory**: [TaiOne Web Apps](https://peterkuo.github.io/webApps/)
- **Source repository**: `no-posten-size`
- **Status**: `v001 · Beta` (bilingual `nb` / `en` UI in Beta; full 18-language directory names included)

## Features

- **Automatic dimension rotation**: Enter Length × Width × Thickness in any order; dimensions are sorted automatically (`L ≥ W ≥ T`) to match Posten's physical slot and box limits.
- **2026 Format-based Brev & 2025 Legacy Weight Tiers**: Defaults to Posten's active format schedule (effective 1 Feb 2026: *Lite brev* 28 kr, *Stort brev* 46 kr, *Ekstra stort* 69 kr, *Ekstra stort pluss* 99 kr, all ≤ 2 kg), with an optional toggle for the 2025 weight + thickness schedule (20g–2 kg).
- **Norgespakke™ liten & stor**: Checks *Liten* (≤ 5 kg, 35 × 25 × 12 cm, 76 kr online / +9 kr own mailbox pickup) and *Stor* (0–10 / 10–25 / 25–35 kg, 120 × 60 × 60 cm, online vs counter pricing, auto-detected +205 kr handling surcharge up to 240 cm / 360 cm length+girth, optional +111 kr COD).
- **Smart tracking tips**: Highlights when tracked *Norgespakke™ liten* is cheaper or only marginally more expensive than untracked *Brev*.
- **Print-ready A4 summary & single-file offline HTML**: Press `Ctrl+S` / `⌘S` or use **? → Download offline HTML** to save a self-contained copy.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under `/no-posten-size/` without URL parameters, fragments, or user input. Local previews, offline launches, and downloaded HTML files skip counting.

## Development

Use Node.js 22.15+ or 24+ and Git from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

Written under the pen name TaiOne, which sounds like Taiwan.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
