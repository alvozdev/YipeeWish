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

## Bundled CC0 music recordings

The two files are same-origin assets fetched only when selected for playback or an MP4 render. The card displays that the sound comes from the card, not a track title or author. Studio titles help senders choose. Original source recordings and this project's excerpts have separate hashes. [CC0 1.0 legal code](https://creativecommons.org/publicdomain/zero/1.0/legalcode.en): only the rights the affirmer has are affected; no clearance against mistaken social-platform claims is promised.

| Track | Evidence and original file | Local edit and SHA-256 |
|---|---|---|
| Sax and Piano (free track), Maarten Schellekens | [Track release and individual CC0 license](https://freemusicarchive.org/music/maarten-schellekens/public-domain-1/sax-and-piano-free-track/), [source MP3](https://files.freemusicarchive.org/storage-freemusicarchive-org/tracks/TO9pespKwvOS6RWH79akyO4eAyurS0ZSQgQXvdAX.mp3). Its ID3 tags identify Schellekens as artist and composer and CC0 as the license. Source SHA-256: `83b8c88b10bbb21788636bccca8f0aa6817d195ef91557507d0981f323865ff1`. | `public/audio/sax-and-piano.mp3`, first 28 seconds, levels matched, short edge fades, MP3 transcode. SHA-256 `0875431e301deffccb9be118b6c5522ece82b125d95214499ae381591d87809b`. |
| Swingshot, Haley Halcyon | [Author's track, tracker project and CC0 license](https://opengameart.org/content/nes-chiptune-swingshot-swing-jazz), [source OGG](https://opengameart.org/sites/default/files/swing.ogg), loop starts at 11.36 s. Source SHA-256: `7bf2d9ac367e49c8168b9dd79f12ec5e2bf67cfc9fa66e6c3ced0da2d2aba91b`. | `public/audio/swingshot.mp3`, author's loop region transcoded to MP3 with matched level. SHA-256 `4f344f819d851205f52ecce491f518e3ccd6b18bdeafb1de6f7d6eb1292a4697`. |

Individual release pages checked 2026-12-17. No general stock library terms are treated as permission to redistribute the source files to browsers.

### Original Studio masters

`first-light`, `terrace-bossa`, `paper-lanterns`, `confetti-club`, `blue-hour` and `ribbon-parade` are original YippeeWish compositions and recordings synthesized from `src/engine/studio-music.ts` and the instrument code in `src/engine/music.ts`. The matching `public/audio/` MP3s contain no sampled third-party recordings. These masters are used to avoid a slow cold synth render on phones; the original scores remain available as a local fallback. They are offered for YippeeWish cards and their exported videos.

The second Studio set (Mirrorball, Woodland Postcard, Velvet Room, Snow Globe,
Silver Screen, After Hours Trio, Neon Letter, and Mango Sunrise) consists of
original compositions and synthesized recordings, with no sampled material.
The score and synthesis recipe is `tools/music/render-studio-two.py`; the
matching stereo MP3 masters are bundled for use in cards and their exports.

### Curated recordings collection

The individual release page, exact authorized source file, creator evidence,
SHA-256 of source and local asset, and re-encode recipe parameters for each
addition are in [the machine-readable register](../public/audio/cc0-recordings.json).
[Readable credits](../public/audio/credits.txt) include the existing two
licensed recordings too. These credits are voluntary and offered in Studio;
card recipients see no track title or artist.

For Free Music Archive, we verify **the individual release**, not a tag/category
or an album-level assumption. FMA's [licence guide](https://freemusicarchive.org/License_Guide)
confirms CC0 permits commercial use, distribution and putting a track in a video.
OpenGameArt items have each creator's own public release and CC0 designation.
The shipped assets are same-origin excerpts, not links to externally hosted
players. Original source files, used locally for review, are not included in the
repository. Each approved excerpt uses the listed range and one constant gain
(preserve dynamics), a 90 ms start and 280 ms end fade, stereo 44.1 kHz MP3
at 112 kb/s, and voluntary original-title/artist/license file tags. The recipient
player and export receive the built-in ID only; no third-party URL is accepted
from card data. Silence remains available without a selected soundtrack.

[CC0 legal code](https://creativecommons.org/publicdomain/zero/1.0/legalcode.en)
waives/licences rights the affirmer actually has, not unrelated third-party
rights. Evidence records public creator statements and available file credits,
not a forensic audit of the creator's studio sessions. [FMA's film FAQ](https://freemusicarchive.org/FAQ_For_Videos/)
also notes that it cannot clear platform Content ID claims. A valid grant is
not a promise that a social network won't fingerprint or error. Keep the
individual source/credit links to support a dispute. No tracks from sources
with standalone-library restrictions were included. One candidate, John
Bartmann's “Robot Gypsy Jazz”, was omitted because the exact FMA-served file
retains a conflicting restrictive license tag.
“Panama Lounge” and “Free To Use 1” were also left out: their creator
storefronts advertise different licence terms for similarly titled editions.
