# JetPros Pilot History Form

A static page with no build step. Deploy this folder as-is to GitHub Pages, Netlify, S3 or any other static host.

- `index.html` contains the form.
- `assets/styles.css` holds the screen, phone and print styles.
- `assets/app.js` handles validation, autosave and submission. The `ENDPOINT` setting is at the top of this file.
- `assets/jetpros-logo*.png` are the logos taken from the original Numbers file.

## Submission
The form sends a POST with a JSON body to `https://formsubmit.co/ajax/ops@jetpros.com` and these FormSubmit settings:
- `_subject` = "Pilot Application – {name}"
- `_template` = "table"
- `_captcha` = "false"
- `_replyto` = the pilot's email
- `_honey` is a spam trap.

**One-time setup:** the first live submission makes FormSubmit send an "Activate Form" email to ops@jetpros.com. Click its link once, and every submission after that is delivered. You can optionally swap the email in `ENDPOINT` for the random alias FormSubmit provides after activation, so the address doesn't appear in the page source.

FormSubmit can reject submissions from pages opened as `file://`, so serve the page over http(s).
