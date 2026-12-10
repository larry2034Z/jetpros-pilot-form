# JetPros Pilot History Form

A static page with no build step. Deploy this folder as-is to GitHub Pages, Netlify, S3 or any other static host.

- `index.html` contains the form.
- `assets/styles.css` holds the screen, phone and print styles.
- `assets/app.js` handles validation, autosave and submission. The `ENDPOINT` setting is at the top of this file.
- `assets/jetpros-logo*.png` are the logos taken from the original Numbers file.

## PDF
- `assets/pdf.js` builds the PDF in the browser with jsPDF 4.2.1 and jsPDF-AutoTable 5.0.9, both vendored in `assets/vendor/` under the MIT license. Nothing is loaded from a CDN, and the text in the PDF is real text that can be selected and searched.
- The **Download PDF** button saves a draft at any time. Files are named `JetPros_Pilot_History_{Last}_{First}_{YYYY-MM-DD}.pdf`.

## Submission
- **Normal path:** a `multipart/form-data` POST to `https://formsubmit.co/ops@jetpros.com`. This is FormSubmit's documented file-upload method.
  - It sends every table field in form order, then `_next`, then `attachment` (the generated PDF).
  - FormSubmit then redirects back to `?submitted=1`. That page shows the thank-you screen with a "Download a copy (PDF)" link, which comes from sessionStorage.
- **Fallback:** used only if the browser can't attach a generated file (no `DataTransfer`) or the PDF fails to build. The form is then sent as JSON to `https://formsubmit.co/ajax/ops@jetpros.com`, which carries no attachment, and the PDF downloads automatically for the pilot. FormSubmit's AJAX endpoint does not deliver files.
- Control fields: `_subject`, `_template=table`, `_captcha=false`, `_replyto`, and `_honey` (spam trap).
- Pages opened as `file://` won't work. Serve the form over http(s).
