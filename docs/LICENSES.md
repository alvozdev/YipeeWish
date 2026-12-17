# YippeeWish licence register

Every third-party asset shipped with YippeeWish is listed here. Add a row before adding a pack.
Packs are listed in `src/data/stickers.json`; each pack folder keeps a copy of its licence as `LICENSE.txt`.

| Pack | Files | Source | Licence | Attribution | Checked | Notes |
|---|---|---|---|---|---|---|
| Flat (`fluent-flat`) | `public/stickers/*.svg` (150 listed; `white-flower.svg` not listed; 30 added 2026-12-16 for the new occasions, same source and licence) | https://github.com/microsoft/fluentui-emoji | MIT, https://github.com/microsoft/fluentui-emoji/blob/main/LICENSE | Fluent Emoji © Microsoft, MIT License | 2026-12-15 | Licence copy: `public/stickers/LICENSE-fluentui-emoji.txt`. Already in the project before this register. |
| 3D (`fluent-3d`) | `public/packs/fluent-3d/*.webp` (226) | https://github.com/microsoft/fluentui-emoji (`assets/<Name>/3D/*_3d.png`, default skin tone `assets/<Name>/Default/3D/*_3d_default.png`) | MIT, https://github.com/microsoft/fluentui-emoji/blob/main/LICENSE | Fluent Emoji © Microsoft, MIT License | 2026-12-15 | Downloaded from raw.githubusercontent.com (main branch). Converted to 256 px WebP, quality 85, alpha kept. MIT allows commercial use, modification and redistribution; keep the copyright and licence notice (`public/packs/fluent-3d/LICENSE.txt`). No flags, national symbols, weapons or skin-tone variants. |
| Line icons (`icons`) | `public/packs/icons/*.svg` (75) | https://github.com/phosphor-icons/core (npm `@phosphor-icons/core` 2.1.1, `assets/regular`) | MIT, https://github.com/phosphor-icons/core/blob/main/LICENSE | Phosphor Icons © Phosphor Icons, MIT License | 2026-12-15 | npm tarball integrity (sha512) verified. `currentColor` replaced with `#2a2233`, `width`/`height` 256 added, then run through `scripts/sanitize-svg.py` (nothing dropped). Licence copy: `public/packs/icons/LICENSE.txt`. |

## Original project artwork

`public/stickers/atelier/*.svg` and `public/stickers/folio/*.svg` contain original vector ornaments drawn for YippeeWish.
They are project artwork, not part of the MIT-licensed Fluent Emoji or Phosphor packs, and follow the repository's default rights notice.

## Checked but not shipped

| Pack | Source | Licence found | Checked | Why not shipped |
|---|---|---|---|---|
| Open Doodles (Pablo Stanley) | https://www.opendoodles.com/ | CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/): "Free for Commercial and Personal Use. No need to credit, license, or anything." | 2026-12-15 | Official files are served from opendoodles.com and cdn.prod.website-files.com, which the build environment could not reach. Re-run when those hosts are reachable. |
| Open Peeps (Pablo Stanley) | https://www.openpeeps.com/ | CC0 1.0: "Free for commercial and personal use under CC0 License." | 2026-12-15 | Same as above: openpeeps.com, cdn.prod.website-files.com and the Gumroad download could not be reached. |
| pixPLace partner pack | https://pixplace.space/legal/content-license | pixPLace Community Content License (last updated 2026-08-17): download, commercial use, modification and redistribution allowed without attribution, for public posts whose author left downloads on. Restrictions: no resale as stock, no claiming authorship, no automated bulk downloading to build a competing library, care with likenesses of real people. | 2026-12-15 | pixplace.space and cdn.pixplace.space could not be reached from the build environment, so no image, per-post author or download flag, or CORS header could be checked. No files downloaded. |

## Code libraries bundled into the browser app

| Library | Version | Licence | Used for |
|---|---|---|---|
| jsQR (`jsqr`) | 1.4.0 | Apache-2.0, https://github.com/cozmo/jsQR/blob/master/LICENSE | Finding QR codes in uploaded photos so they can be blocked (`src/lib/safety.ts`). |
| node-qrcode (`qrcode`) | 1.5.x | MIT | Making our own QR code for a card. |
| pdf-lib | 1.17.1 | MIT | Print PDF export. |
| gifenc | 1.0.3 | MIT | GIF export. |
| Mediabunny (`mediabunny`) | 1.66.7 | MPL-2.0 (unmodified, file-level copyleft only) | MP4 export. |
