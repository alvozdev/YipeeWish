# Sharing a card

In the studio, select **Send → Create recipient link** (no sender name or signatures required). The link and downloadable QR both open the same snapshot in a separate browser, without an account or local draft. **Print PDF with this QR** adds a back page with that same link. A regular PDF export remains local and has no QR. Editing the draft does not edit a shared copy; create a new link to send a revision.

Anyone with the recipient link can view it. Keep the separate management link if you need to disable it. Revocation removes the stored card and invalidates its QR, but cannot erase copies someone already saved. A scheduled card is withheld by the API until midnight on the selected date in the sender's time zone (the viewer sees the equivalent local time). Up to four browser-normalized JPEG photos travel with the shared card, with a longest side of up to 384 pixels. This bound applies only to new shared snapshots; the editor, regular local exports and existing shared cards are unaffected. Cards can contain the site's art, but no external image references or links in the card text. QR checks are automated and do not replace abuse review.

## Group cards

1. In **Send**, expand **Invite people to sign** and choose **Create signing link**. Give the signing link only to people you invite; keep the separate organizer link private and save it for later.
2. Each guest can preview the complete card and read prior wishes. Signing is optional; the name and plain-text message are visible to people with the signing link and to the recipient. The private organizer page can refresh and remove messages before release. There are up to 30 visible messages; no contributor photos, attachments or external links.
3. Select **Finish card** when ready. This closes signing and reveals the distinct recipient URL and QR. Messages appear after the card is opened. The finished snapshot cannot be edited. As with individual cards, anyone with the final link can open it; use the private organizer link to disable it.

The invitation is an independent random ID, not a derivation of the recipient ID. Only newly created, explicitly opted-in invitations show the read-only card preview and prior public wishes. Older invitations retain the privacy expectations under which they were issued. No invitation exposes the management credential or the recipient link. The Worker uses conditional R2 writes to serialize concurrent signatures, removal, finalization and revocation on a single record. The immutable scene is stored separately under the same expiry policy, so adding a signature never reads or rewrites photos. A retried submission cannot duplicate a message.

After opening a finished card, **Download card** offers PNG and PDF, plus animated GIF and MP4 on supported browsers. Signed exports include the wishes on designed correspondence sheets. The animation runs first, followed by the wishes; MP4 supports the card soundtrack, while GIF has no audio.

## Local verification

```sh
npm ci
npm test
npm run build
npx wrangler dev
```

Test with the URL printed by Wrangler (Astro dev alone does not run the Worker). Build from scratch before testing HTML changes. Create a card with custom text, then open the resulting link in a separate browser profile. Scan the standalone QR or the back of the print PDF, check that the exact shared card opens, then disable the link from its management page and check that the recipient sees the unavailable state.

## Deploy prerequisites

This patch does not provision Cloudflare resources or deploy. In the account that owns the existing `yipeewish` Worker, enable R2 if necessary. Before merging to an auto-deploying branch, create the **private** bucket named in `wrangler.jsonc` and add the expiration rules. Do not enable public bucket URLs.

```sh
npx wrangler r2 bucket create yipeewish-shared-cards
npx wrangler r2 bucket lifecycle add yipeewish-shared-cards expire-cards cards/ --expire-days 730
npx wrangler r2 bucket lifecycle add yipeewish-shared-cards expire-invites invites/ --expire-days 730
npx wrangler r2 bucket lifecycle add yipeewish-shared-cards expire-reports reports/ --expire-days 90
```

- Shared objects are available for up to 730 days **from creation**; the Worker stops serving them at that point, independent of when R2 performs physical cleanup. Removal from the management page is immediate. Reports create private, reason-only records under `reports/<card id>/`. Set up an owner review routine before advertising moderation; reviewing reports and removing abusive cards is not automated.
- Review the existing draft privacy, terms and content-policy text before launch: match the actual retention, private management link, upload behavior and moderation process. Do not advertise group photo uploads, voice notes or a photo nudity filter as part of this release.
- Keep optional session recording off on recipient pages; exclude `/card/`, `/group/` and the card API from any additional dashboard analytics. Keep caching disabled for the card API, even if cache rules are added later.
- Verify Worker CPU usage with several photos on a staging deployment; the Worker validates JPEGs and runs a QR check. With the public launch, review abuse volume, adjust the write rate limit if necessary and add edge bot protection if needed.
- Build and deploy on staging first, with a separate bucket, then repeat the cross-browser QR check before deploying the existing production route. The UI and API must deploy together.

Cloudflare references: [R2 object lifecycle](https://developers.cloudflare.com/r2/buckets/object-lifecycles/) and [Worker rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).
