# Recipient interface localization
The shared /card/ route resolves its shell language before fetching the card. An
explicit choice stored for the recipient overrides the first supported browser
preference (English or Russian). Neither the lookup URL nor any stored share
payload is changed. Local editor preview remains English. Dates use the
recipient's local timezone, just as before; the stored timestamp is unchanged.
All supported opening gestures have complete Russian instructions, including
release when applicable. Report reasons and thank-you actions keep their
original values and behavior. Authored card text, artwork, signatures, names and
media are not translated. Initial language after a JS-disabled visit is English.

This is an isolated, non-deployed slice, not full-site localization: public
catalog and SEO, Studio/editor and its preview, group signing and organizer,
site nav, and the common file export dialogs/format-specific errors are follow-up
scope. Native OS UI and artwork typography are decided independently.
