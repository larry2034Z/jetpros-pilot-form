/* JetPros Pilot History Form
 * Static, no dependencies. Submits via FormSubmit AJAX (JSON) to JetPros Ops.
 */
(function () {
  'use strict';

  // ---- Configuration -------------------------------------------------------
  // After FormSubmit activation you may replace the email with the random
  // alias FormSubmit provides (e.g. https://formsubmit.co/ajax/abc123...) so the
  // address is not visible in the page source.
  var ENDPOINT = 'https://formsubmit.co/ajax/ops@jetpros.com';
  var STORAGE_KEY = 'jetpros-pilot-form-v1';
  var DASH = ' \u2013 '; // " – "

  var QUESTIONS = [
    'Have you ever had an aircraft claim, incident or accident?',
    'Have you ever been cited or fined for violation of an aviation regulation?',
    'Has your pilot certificate ever been suspended or revoked?',
    'Have you ever been convicted of driving a motor vehicle while under the influence of alcohol or narcotics or for reckless driving?',
    'Have you ever been convicted of a felony or are you under indictment for a felony?',
    'Has your driver\u2019s license ever been suspended or revoked?',
    'Have you ever been convicted of or are you under indictment in a legal action involving drugs or narcotics?',
    'Have you ever had or been treated for a chemical dependency?',
    'Are you regularly using any medication?',
    'Do you have any physical impairments or do you have any waivers, limitations or conditions attached to your Medical Certificate?',
    'Have you ever had an application for aircraft hull or liability insurance declined by an insurance company?'
  ];

  var TOTAL_HOURS = [
    'All Aircraft', 'Fixed Wing', 'Single Engine', 'Multi Engine',
    'Turbo-Prop (PIC)', 'Turbo-Prop (SIC)', 'Turbo Jet (PIC)', 'Turbo Jet (SIC)',
    'Instrument', 'Tail Wheel', 'Retractable Gear', 'Last 12 Months'
  ];

  var TYPES = ['DA50', 'CL30', 'LR45', 'CE560XL', 'CE560', 'CE550', 'CE500', 'CE525',
    'BE200', 'BE90', 'PA46', 'BE36', 'C414', 'C340'];

  var MM_COLS = [
    { key: 'PIC Total Hours', label: 'PIC Total Hours', short: 'PIC Total' },
    { key: 'PIC Last 90 Days', label: 'PIC Last 90 Days', short: 'PIC 90 Days' },
    { key: 'PIC Last 12 Months', label: 'PIC Last 12 Months', short: 'PIC 12 Mo' },
    { key: 'PIC IFR Last 12 Months', label: 'PIC IFR Last 12 Months', short: 'PIC IFR 12 Mo' },
    { key: 'SIC Total Hours', label: 'SIC Total Hours', short: 'SIC Total' },
    { key: 'SIC Last 12 Months', label: 'SIC Last 12 Months', short: 'SIC 12 Mo' }
  ];

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var form = $('#pilotForm');
  var statusEl = $('#status');
  var submitBtn = $('#submitBtn');

  // ---- Build dynamic sections ---------------------------------------------
  function buildQuestions() {
    var ol = $('#questions');
    QUESTIONS.forEach(function (q, i) {
      var n = i + 1;
      var li = document.createElement('li');
      li.className = 'q';
      li.setAttribute('data-q', n);
      li.innerHTML =
        '<span class="q-num">' + n + '</span>' +
        '<span class="q-text" id="q' + n + '-label"></span>' +
        '<span class="seg yn" role="radiogroup" aria-labelledby="q' + n + '-label" aria-required="true">' +
        '<label><input type="radio" name="q' + n + '" value="Yes"><span>Yes</span></label>' +
        '<label><input type="radio" name="q' + n + '" value="No"><span>No</span></label>' +
        '</span>' +
        '<span class="err-msg">Please answer Yes or No.</span>';
      li.querySelector('.q-text').textContent = q;
      ol.appendChild(li);
    });
  }

  function buildTotalHours() {
    var g = $('#totalHours');
    TOTAL_HOURS.forEach(function (label, i) {
      var id = 'th' + i;
      var d = document.createElement('div');
      d.className = 'field';
      d.innerHTML = '<label for="' + id + '"></label>' +
        '<input id="' + id + '" type="number" min="0" step="0.1" inputmode="decimal" placeholder="0">';
      d.querySelector('label').textContent = label;
      d.querySelector('input').setAttribute('data-key', 'Total Hours' + DASH + label);
      g.appendChild(d);
    });
  }

  function mmRow(type, isCustom) {
    var tr = document.createElement('tr');
    if (isCustom) tr.className = 'custom';
    var th = document.createElement('th');
    th.scope = 'row';
    th.className = 'type-col';
    if (isCustom) {
      th.innerHTML = '<input type="text" class="type-input" placeholder="Type (e.g. PC12)" aria-label="Aircraft make and model">' +
        '<button type="button" class="remove" aria-label="Remove type">\u00d7</button>';
      th.querySelector('.type-input').value = type || '';
    } else {
      th.textContent = type;
    }
    tr.appendChild(th);
    MM_COLS.forEach(function (c) {
      var td = document.createElement('td');
      td.setAttribute('data-label', c.short);
      td.title = c.label;
      var inp = document.createElement('input');
      inp.type = 'number'; inp.min = '0'; inp.step = '0.1';
      inp.inputMode = 'decimal';
      inp.setAttribute('data-col', c.key);
      inp.setAttribute('aria-label', (type || 'Other type') + ' ' + c.label);
      td.appendChild(inp);
      tr.appendChild(td);
    });
    return tr;
  }

  function buildMakeModel() {
    var body = $('#mmBody');
    TYPES.forEach(function (t) {
      var tr = mmRow(t, false);
      tr.setAttribute('data-type', t);
      body.appendChild(tr);
    });
  }

  function addCustomType(value) {
    var tr = mmRow(value, true);
    $('#mmBody').appendChild(tr);
    return tr;
  }

  function addRow(containerSel, tplSel, titlePrefix, values) {
    var c = $(containerSel);
    var node = $(tplSel).content.firstElementChild.cloneNode(true);
    if (values) {
      $$('[data-col]', node).forEach(function (el) {
        var v = values[el.getAttribute('data-col')];
        if (v != null) el.value = v;
      });
    }
    c.appendChild(node);
    renumber(containerSel, titlePrefix);
    return node;
  }

  function renumber(containerSel, prefix) {
    $$(containerSel + ' > .row-card').forEach(function (rc, i, all) {
      $('.row-title', rc).textContent = prefix + ' ' + (i + 1);
      $('.remove', rc).hidden = all.length < 2;
    });
  }

  // ---- Helpers ------------------------------------------------------------
  function fmtDate(v) {
    // yyyy-mm-dd -> mm/dd/yyyy
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || '');
    return m ? m[2] + '/' + m[3] + '/' + m[1] : (v || '');
  }
  function val(el) {
    if (!el) return '';
    if (el.type === 'date') return fmtDate(el.value);
    return (el.value || '').trim();
  }
  function radioVal(name) {
    var r = form.querySelector('input[name="' + name + '"]:checked');
    return r ? r.value : '';
  }
  function anyYes() {
    for (var i = 1; i <= QUESTIONS.length; i++) if (radioVal('q' + i) === 'Yes') return true;
    return false;
  }

  // ---- Build payload (human-readable keys, form order) --------------------
  function buildPayload() {
    var p = {};
    var name = val($('#pilotName'));
    // FormSubmit control fields (hidden from the email table)
    p._subject = 'Pilot Application \u2013 ' + (name || 'Unnamed');
    p._template = 'table';
    p._captcha = 'false';
    p._replyto = val($('#email'));
    p._honey = $('#_honey').value;

    // 1. General
    ['#pilotName', '#faaCert', '#dob', '#address', '#phone', '#email', '#occupation', '#namedInsured']
      .forEach(function (s) { var el = $(s); p[el.getAttribute('data-key')] = val(el); });
    var certs = $$('fieldset[data-type="checkgroup"] input:checked').map(function (c) { return c.value; });
    p['Certificates & Ratings Held'] = certs.length ? certs.join(', ') : 'None checked';
    p['Other Certificates or Ratings'] = val($('#otherCerts'));

    // 2. Medical
    p['FAA Medical \u2013 Date Issued'] = val($('#medDate'));
    p['FAA Medical \u2013 Class'] = radioVal('medClass');

    // 3. Questions
    QUESTIONS.forEach(function (q, i) { p['Q' + (i + 1) + '. ' + q] = radioVal('q' + (i + 1)); });
    if (anyYes()) p['Explanation of \u201cYes\u201d Answers'] = val($('#explain'));

    // 4. Employment
    $$('#employmentRows > .row-card').forEach(function (rc, i) {
      var cells = $$('[data-col]', rc);
      if (!cells.some(function (c) { return val(c); }) && i > 0) return;
      cells.forEach(function (c) { p['Employment ' + (i + 1) + DASH + c.getAttribute('data-col')] = val(c); });
    });

    // 5. Total hours
    $$('#totalHours input').forEach(function (el) { p[el.getAttribute('data-key')] = val(el); });

    // 6. Training
    $$('#trainingRows > .row-card').forEach(function (rc, i) {
      var cells = $$('[data-col]', rc);
      if (!cells.some(function (c) { return val(c); }) && i > 0) return;
      cells.forEach(function (c) { p['Training ' + (i + 1) + DASH + c.getAttribute('data-col')] = val(c); });
    });

    // 7. Make & model (only cells with a value, to keep the email readable)
    var otherN = 0;
    $$('#mmBody > tr').forEach(function (tr) {
      var type;
      if (tr.classList.contains('custom')) {
        otherN++;
        type = val($('.type-input', tr)) || ('Other Type ' + otherN);
      } else {
        type = tr.getAttribute('data-type');
      }
      $$('input[data-col]', tr).forEach(function (inp) {
        var v = val(inp);
        if (v !== '') p[type + DASH + inp.getAttribute('data-col')] = v;
      });
    });
    p['Date of Last Flight Review'] = val($('#lastFR'));

    // 8. Attestation
    p['Applicant Certification'] = $('#attest').checked ? $('#attest').getAttribute('data-true') : 'NOT CERTIFIED';
    p['Signature (Typed Full Name)'] = val($('#sigName'));
    p['Signature Date'] = val($('#sigDate'));
    p['Submitted'] = new Date().toLocaleString('en-US', { timeZoneName: 'short' });
    return p;
  }

  // ---- Validation ---------------------------------------------------------
  function setErr(fieldEl, msg) {
    var wrap = fieldEl.closest('.field, .q, .attest') || fieldEl;
    wrap.classList.add('invalid');
    var m = wrap.querySelector('.err-msg');
    if (!m) { m = document.createElement('span'); m.className = 'err-msg'; wrap.appendChild(m); }
    if (msg) m.textContent = msg;
    return wrap;
  }
  function clearErrs() { $$('.invalid').forEach(function (e) { e.classList.remove('invalid'); }); }

  function validate() {
    clearErrs();
    var firstBad = null;
    function bad(el, msg) { var w = setErr(el, msg); if (!firstBad) firstBad = w; }

    var req = [
      ['#pilotName', 'Enter your full name.'],
      ['#faaCert', 'Enter your FAA certificate number.'],
      ['#dob', 'Enter your date of birth.'],
      ['#phone', 'Enter a phone number.'],
      ['#email', 'Enter your email address.']
    ];
    req.forEach(function (r) { var el = $(r[0]); if (!el.value.trim()) bad(el, r[1]); });
    var email = $('#email');
    if (email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) bad(email, 'Enter a valid email address.');
    var phone = $('#phone');
    if (phone.value.trim() && phone.value.replace(/\D/g, '').length < 10) bad(phone, 'Enter a phone number with area code.');

    $$('#questions .q').forEach(function (li) {
      if (!radioVal('q' + li.getAttribute('data-q'))) { li.classList.add('invalid'); if (!firstBad) firstBad = li; }
    });
    if (anyYes() && !$('#explain').value.trim()) bad($('#explain'), 'Please explain each “Yes” answer.');

    if (!$('#attest').checked) bad($('#attest'), 'You must certify the information before submitting.');
    if (!$('#sigName').value.trim()) bad($('#sigName'), 'Type your full name as your signature.');
    if (!$('#sigDate').value) bad($('#sigDate'), 'Enter the date.');

    return firstBad;
  }

  // ---- Status -------------------------------------------------------------
  function showStatus(kind, html) {
    statusEl.hidden = false;
    statusEl.className = 'status ' + kind;
    statusEl.innerHTML = html;
    statusEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  // ---- Submit -------------------------------------------------------------
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var firstBad = validate();
    if (firstBad) {
      var n = $$('.invalid').length;
      showStatus('error', '<strong>Please fix ' + n + ' item' + (n === 1 ? '' : 's') + ' before submitting.</strong> Required fields are highlighted in red.');
      setTimeout(function () {
        firstBad.scrollIntoView({ behavior: 'smooth', block: 'center' });
        var f = firstBad.querySelector('input:not([type=radio]), textarea') || firstBad.querySelector('input');
        if (f) f.focus({ preventScroll: true });
      }, 400);
      return;
    }
    var payload = buildPayload();
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting\u2026';
    statusEl.hidden = true;

    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) { return { ok: res.ok, data: data }; });
    }).then(function (r) {
      var success = r.ok && (r.data.success === true || r.data.success === 'true');
      if (success) {
        try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
        form.classList.add('done');
        showStatus('success', '<strong>Thank you, ' + esc(payload['Pilot’s Name']) + '. Your form was submitted.</strong> JetPros Operations has received your information. You can still use “Print / Save PDF” to keep a copy for your records.');
      } else {
        var msg = (r.data && r.data.message) ? esc(r.data.message) : 'The server did not accept the submission.';
        showStatus('error', '<strong>Submission failed.</strong> ' + msg + '<br>Your answers are still here. Please try again, or use “Print / Save PDF” and email the PDF to <a href="mailto:ops@jetpros.com">ops@jetpros.com</a>.');
      }
    }).catch(function () {
      showStatus('error', '<strong>Submission failed: we could not reach the server.</strong> Check your connection and try again. Your answers are saved in this browser. You can also use “Print / Save PDF” and email it to <a href="mailto:ops@jetpros.com">ops@jetpros.com</a>.');
    }).then(function () {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit to JetPros';
    });
  });

  // ---- Live behaviors -----------------------------------------------------
  function syncExplain() {
    var show = anyYes();
    $('#explainWrap').hidden = !show;
    $('#explain').required = show;
  }

  form.addEventListener('change', function (e) {
    if (/^q\d+$/.test(e.target.name || '')) {
      syncExplain();
      var li = e.target.closest('.q');
      if (li) li.classList.remove('invalid');
      clearStaleError();
    }
    save();
  });
  form.addEventListener('input', function (e) {
    var w = e.target.closest('.invalid');
    if (w && e.target.value) w.classList.remove('invalid');
    clearStaleError();
    save();
  });
  $('#attest').addEventListener('change', function () { if (this.checked) this.closest('.attest').classList.remove('invalid'); clearStaleError(); });
  function clearStaleError() {
    if (statusEl.classList.contains('error') && !$$('.invalid').length) statusEl.hidden = true;
  }

  $('#addEmployment').addEventListener('click', function () { addRow('#employmentRows', '#tpl-employment', 'Employer'); save(); });
  $('#addTraining').addEventListener('click', function () { addRow('#trainingRows', '#tpl-training', 'School'); save(); });
  $('#addType').addEventListener('click', function () { var tr = addCustomType(''); $('.type-input', tr).focus(); save(); });

  document.addEventListener('click', function (e) {
    var rm = e.target.closest('.remove');
    if (!rm) return;
    var rc = rm.closest('.row-card');
    if (rc) {
      var container = rc.parentElement;
      rc.remove();
      renumber('#' + container.id, container.id === 'employmentRows' ? 'Employer' : 'School');
    } else {
      var tr = rm.closest('tr'); if (tr) tr.remove();
    }
    save();
  });

  $('#printBtn').addEventListener('click', function () { window.print(); });
  $('#resetBtn').addEventListener('click', function () {
    if (!confirm('Clear every answer on this form?')) return;
    try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
    location.reload();
  });

  // ---- Autosave (this browser only) ---------------------------------------
  var saveTimer;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var s = { ids: {}, radios: {}, checks: [], emp: [], trn: [], mm: {}, custom: [] };
      $$('input[id], textarea[id]', form).forEach(function (el) {
        if (el.id === '_honey' || el.readOnly) return;
        if (el.type === 'checkbox') s.ids[el.id] = el.checked; else s.ids[el.id] = el.value;
      });
      $$('input[type=radio]:checked', form).forEach(function (r) { s.radios[r.name] = r.value; });
      $$('fieldset[data-type="checkgroup"] input:checked').forEach(function (c) { s.checks.push(c.value); });
      function rows(sel) { return $$(sel + ' > .row-card').map(function (rc) { var o = {}; $$('[data-col]', rc).forEach(function (c) { o[c.getAttribute('data-col')] = c.value; }); return o; }); }
      s.emp = rows('#employmentRows'); s.trn = rows('#trainingRows');
      $$('#mmBody > tr').forEach(function (tr) {
        var o = {}; $$('input[data-col]', tr).forEach(function (i) { if (i.value) o[i.getAttribute('data-col')] = i.value; });
        if (tr.classList.contains('custom')) { o._type = $('.type-input', tr).value; s.custom.push(o); }
        else if (Object.keys(o).length) s.mm[tr.getAttribute('data-type')] = o;
      });
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch (_) {}
    }, 300);
  }
  function fillRow(tr, o) { $$('input[data-col]', tr).forEach(function (i) { var v = o[i.getAttribute('data-col')]; if (v != null) i.value = v; }); }
  function restore() {
    var s;
    try { s = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (_) { s = null; }
    if (!s) return false;
    Object.keys(s.ids || {}).forEach(function (id) {
      var el = document.getElementById(id); if (!el) return;
      if (el.type === 'checkbox') el.checked = !!s.ids[id]; else el.value = s.ids[id];
    });
    Object.keys(s.radios || {}).forEach(function (n) {
      var r = form.querySelector('input[name="' + n + '"][value="' + s.radios[n] + '"]'); if (r) r.checked = true;
    });
    $$('fieldset[data-type="checkgroup"] input').forEach(function (c) { c.checked = (s.checks || []).indexOf(c.value) > -1; });
    (s.emp && s.emp.length ? s.emp : [{}]).forEach(function (o) { addRow('#employmentRows', '#tpl-employment', 'Employer', o); });
    (s.trn && s.trn.length ? s.trn : [{}]).forEach(function (o) { addRow('#trainingRows', '#tpl-training', 'School', o); });
    Object.keys(s.mm || {}).forEach(function (t) { var tr = $('#mmBody > tr[data-type="' + t + '"]'); if (tr) fillRow(tr, s.mm[t]); });
    (s.custom || []).forEach(function (o) { fillRow(addCustomType(o._type), o); });
    return true;
  }

  // ---- Init ---------------------------------------------------------------
  buildQuestions();
  buildTotalHours();
  buildMakeModel();
  if (!restore()) {
    addRow('#employmentRows', '#tpl-employment', 'Employer', { 'Employer': 'JetPros', 'Occupation': 'Pro Pilot, Full Time' });
    addRow('#trainingRows', '#tpl-training', 'School');
  }
  if (!$('#sigDate').value) {
    var d = new Date();
    $('#sigDate').value = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  syncExplain();

  // Expose for testing
  window.__jetprosForm = { buildPayload: buildPayload, validate: validate, ENDPOINT: ENDPOINT };
})();
