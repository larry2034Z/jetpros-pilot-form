/* JetPros Pilot History Form: client-side PDF generator.
 * Uses vendored jsPDF (assets/vendor/jspdf.umd.min.js) + jsPDF-AutoTable.
 * Exposes window.JetProsPDF = { build(data, logoDataUrl) -> jsPDF doc, fileName(name, date) }.
 */
(function () {
  'use strict';

  var NAVY = [11, 37, 69];
  var NAVY2 = [19, 49, 92];
  var GOLD = [200, 162, 74];
  var INK = [14, 17, 22];
  var MUTED = [107, 115, 128];
  var LINE = [190, 196, 205];
  var LABEL_BG = [240, 243, 247];
  var M = 40; // page margin (pt)

  // jsPDF's built-in fonts use WinAnsi; keep characters inside that set.
  function t(s) {
    if (s == null) return '';
    return String(s)
      .replace(/[\u2010\u2011\u2012]/g, '-')
      .replace(/\u2014/g, '\u2013')
      .replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u00FF\u2013\u2018\u2019\u201C\u201D\u2022\u2026\u20AC]/g, '');
  }
  function dash(s) { s = t(s).trim(); return s === '' ? '\u2013' : s; }

  function getAutoTable(doc) {
    if (typeof window.autoTable === 'function') return function (opts) { return window.autoTable(doc, opts); };
    if (typeof doc.autoTable === 'function') return function (opts) { return doc.autoTable(opts); };
    throw new Error('jsPDF-AutoTable is not loaded');
  }

  function fileName(fullName, date) {
    var parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
    var suffix = /^(jr|sr|ii|iii|iv|v)\.?$/i;
    while (parts.length > 1 && suffix.test(parts[parts.length - 1])) parts.pop();
    var clean = function (s) {
      return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9-]/g, '');
    };
    var first = clean(parts[0]) || 'Pilot';
    var last = clean(parts.length > 1 ? parts[parts.length - 1] : '') || 'Unknown';
    var d = date || new Date();
    var ymd = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    return 'JetPros_Pilot_History_' + last + '_' + first + '_' + ymd + '.pdf';
  }

  // Draw a checkbox; marked = filled navy with a white check.
  function box(doc, x, y, size, marked) {
    doc.setLineWidth(0.8);
    if (marked) {
      doc.setFillColor.apply(doc, NAVY);
      doc.setDrawColor.apply(doc, NAVY);
      doc.rect(x, y, size, size, 'FD');
      doc.setDrawColor(255, 255, 255);
      doc.setLineWidth(1.4);
      doc.lines([[size * 0.22, size * 0.24], [size * 0.38, -size * 0.52]], x + size * 0.2, y + size * 0.52);
    } else {
      doc.setDrawColor(110, 118, 130);
      doc.rect(x, y, size, size, 'S');
    }
    doc.setLineWidth(0.5);
  }

  function build(d, logo) {
    var jsPDF = window.jspdf.jsPDF;
    var doc = new jsPDF({ unit: 'pt', format: 'letter', compress: true });
    var auto = getAutoTable(doc);
    var W = doc.internal.pageSize.getWidth();
    var H = doc.internal.pageSize.getHeight();
    var CW = W - 2 * M;
    var y = M;

    doc.setProperties({
      title: 'JetPros Pilot History Form \u2013 ' + t(d.pilotName || ''),
      subject: 'Pilot History Form',
      author: t(d.pilotName || ''),
      creator: 'JetPros Pilot History Form'
    });

    // ---- Header (first page) ----
    if (logo) {
      try { doc.addImage(logo, 'PNG', M, y - 4, 118, 44.5); } catch (e) { /* ignore */ }
    }
    doc.setDrawColor.apply(doc, LINE);
    doc.setLineWidth(1);
    doc.line(M + 134, y - 2, M + 134, y + 40);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.setTextColor.apply(doc, NAVY);
    doc.text('PILOT HISTORY FORM', M + 148, y + 18, { charSpace: 0.6 });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor.apply(doc, MUTED);
    doc.text('Named Insured: ', M + 148, y + 34);
    doc.setFont('helvetica', 'bold'); doc.setTextColor.apply(doc, INK);
    doc.text(t(d.namedInsured || 'JetPros, LLC'), M + 148 + doc.getTextWidth('Named Insured: '), y + 34);
    // status at right
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor.apply(doc, MUTED);
    var stat = d.submittedAt ? 'Submitted ' + t(d.submittedAt) : 'Draft \u2013 not yet submitted';
    doc.text(stat, W - M, y + 34, { align: 'right' });
    y += 50;
    doc.setFillColor.apply(doc, NAVY); doc.rect(M, y, CW, 2.6, 'F');
    doc.setFillColor.apply(doc, GOLD); doc.rect(M, y + 3.6, CW, 1.4, 'F');
    y += 16;

    var TOP = 56; // top margin on continuation pages (running header)

    function ensure(space) {
      if (y + space > H - 50) { doc.addPage(); y = TOP; }
    }
    function section(num, title, need) {
      ensure(need || 100);
      doc.setFillColor.apply(doc, NAVY);
      doc.roundedRect(M, y, CW, 19, 2, 2, 'F');
      doc.setFillColor.apply(doc, GOLD);
      doc.circle(M + 12, y + 9.5, 6.2, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.setTextColor.apply(doc, NAVY);
      doc.text(String(num), M + 12, y + 12.4, { align: 'center' });
      doc.setFontSize(10); doc.setTextColor(255, 255, 255);
      doc.text(title.toUpperCase(), M + 25, y + 13, { charSpace: 0.5 });
      y += 25;
    }
    function note(text) {
      doc.setFont('helvetica', 'italic'); doc.setFontSize(8); doc.setTextColor.apply(doc, MUTED);
      var lines = doc.splitTextToSize(t(text), CW);
      doc.text(lines, M, y + 7);
      y += lines.length * 10 + 4;
    }
    var base = {
      theme: 'grid',
      margin: { left: M, right: M, top: TOP, bottom: 46 },
      styles: { font: 'helvetica', fontSize: 9, textColor: INK, lineColor: LINE, lineWidth: 0.5, cellPadding: { top: 4, bottom: 4, left: 5, right: 5 }, valign: 'middle', overflow: 'linebreak' },
      headStyles: { fillColor: LABEL_BG, textColor: NAVY, fontStyle: 'bold', fontSize: 8.2, halign: 'center' }
    };
    function table(opts) {
      var o = Object.assign({}, base, opts);
      o.styles = Object.assign({}, base.styles, opts.styles || {});
      o.headStyles = Object.assign({}, base.headStyles, opts.headStyles || {});
      o.startY = y;
      auto(o);
      y = doc.lastAutoTable.finalY + 12;
    }
    var L = function (s) { return { content: t(s), styles: { fillColor: LABEL_BG, fontStyle: 'bold', textColor: [58, 65, 76], fontSize: 8.2 } }; };

    // ---- 1. General information ----
    section(1, 'General Information');
    table({
      body: [
        [L('Pilot\u2019s Name'), dash(d.pilotName), L('FAA Certificate Number'), dash(d.faaCert)],
        [L('Date of Birth'), dash(d.dob), L('Phone'), dash(d.phone)],
        [L('Email'), dash(d.email), L('Occupation'), dash(d.occupation)],
        [L('Address'), { content: dash(d.address), colSpan: 3 }],
        [L('Named Insured'), { content: dash(d.namedInsured), colSpan: 3 }]
      ],
      columnStyles: { 0: { cellWidth: 92 }, 2: { cellWidth: 112 } }
    });

    // Certificates grid
    ensure(70);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.setTextColor.apply(doc, [58, 65, 76]);
    doc.text('CERTIFICATES & RATINGS HELD', M, y + 7, { charSpace: 0.3 });
    y += 14;
    var colW = CW / 5;
    d.certs.forEach(function (c, i) {
      var cx = M + (i % 5) * colW, cy = y + Math.floor(i / 5) * 17;
      box(doc, cx, cy, 9, c.checked);
      doc.setFont('helvetica', c.checked ? 'bold' : 'normal'); doc.setFontSize(9); doc.setTextColor.apply(doc, INK);
      doc.text(t(c.label), cx + 14, cy + 7.6);
    });
    y += Math.ceil(d.certs.length / 5) * 17 + 6;
    table({ body: [[L('Other Certificates or Ratings'), dash(d.otherCerts)]], columnStyles: { 0: { cellWidth: 150 } } });

    // ---- 2. Medical ----
    section(2, 'FAA Medical Certificate');
    var medOpts = d.medical.options;
    table({
      body: [[L('Date Issued'), dash(d.medical.date), L('Class'), { content: '', styles: { minCellHeight: 20 } }]],
      columnStyles: { 0: { cellWidth: 70 }, 1: { cellWidth: 110 }, 2: { cellWidth: 46 } },
      didDrawCell: function (h) {
        if (h.section !== 'body' || h.column.index !== 3) return;
        var x = h.cell.x + 8, cy = h.cell.y + h.cell.height / 2 - 4.5;
        medOpts.forEach(function (o) {
          var on = o === d.medical.cls;
          box(doc, x, cy, 9, on);
          doc.setFont('helvetica', on ? 'bold' : 'normal'); doc.setFontSize(9); doc.setTextColor.apply(doc, INK);
          doc.text(o, x + 13, cy + 7.6);
          x += 22 + doc.getTextWidth(o) + 6;
        });
      }
    });

    // ---- 3. Questions ----
    section(3, 'Answer All Questions');
    table({
      head: [['#', 'Question', 'Yes', 'No']],
      body: d.questions.map(function (q) { return [String(q.n), t(q.text), '', '']; }),
      columnStyles: {
        0: { cellWidth: 22, halign: 'center', fontStyle: 'bold', textColor: NAVY },
        1: { cellWidth: 'auto' },
        2: { cellWidth: 36, halign: 'center' },
        3: { cellWidth: 36, halign: 'center' }
      },
      headStyles: { halign: 'center' },
      didParseCell: function (h) {
        if (h.section === 'body' && h.column.index >= 2) {
          var a = d.questions[h.row.index].answer;
          var mine = h.column.index === 2 ? 'Yes' : 'No';
          if (a === mine && a === 'Yes') h.cell.styles.fillColor = [253, 236, 234];
        }
        if (h.section === 'head' && h.column.index === 1) h.cell.styles.halign = 'left';
      },
      didDrawCell: function (h) {
        if (h.section !== 'body' || h.column.index < 2) return;
        var a = d.questions[h.row.index].answer;
        var mine = h.column.index === 2 ? 'Yes' : 'No';
        var s = 10;
        box(doc, h.cell.x + (h.cell.width - s) / 2, h.cell.y + (h.cell.height - s) / 2, s, a === mine);
      }
    });
    var exp = d.anyYes ? dash(d.explanation) : 'Not required \u2013 no \u201cYes\u201d answers.';
    table({ body: [[L('Explanation of \u201cYes\u201d Answers'), exp]], columnStyles: { 0: { cellWidth: 150 } } });

    // ---- 4. Employment ----
    section(4, 'Employment History', 120);
    note('Occupation: If employed as a pilot, list all duties in addition to those normal for a pilot and indicate percentage of your total time on non-pilot related duties.');
    var emp = d.employment.filter(function (r) { return r.employer || r.dates || r.occupation; });
    table({
      head: [['#', 'Employer', 'Dates Employed', 'Occupation / Duties']],
      body: emp.length ? emp.map(function (r, i) { return [String(i + 1), dash(r.employer), dash(r.dates), dash(r.occupation)]; })
        : [[{ content: 'No employment history entered.', colSpan: 4, styles: { textColor: MUTED, fontStyle: 'italic' } }]],
      columnStyles: { 0: { cellWidth: 22, halign: 'center' }, 1: { cellWidth: 150 }, 2: { cellWidth: 110 } }
    });

    // ---- 5. Total hours ----
    section(5, 'Pilot Experience (Total Hours)');
    var th = d.totalHours; // 12 [label, value] in column order
    var rows = [];
    for (var r = 0; r < 4; r++) {
      rows.push([L(th[r][0]), dash(th[r][1]), L(th[r + 4][0]), dash(th[r + 4][1]), L(th[r + 8][0]), dash(th[r + 8][1])]);
    }
    table({ body: rows, columnStyles: { 1: { halign: 'right' }, 3: { halign: 'right' }, 5: { halign: 'right' } } });

    // ---- 6. Training ----
    section(6, 'Training', 110);
    note('List most recent manufacturer\u2019s approved initial ground & flight schools and dates attended for make and model and similar aircraft.');
    var trn = d.training.filter(function (r) { return r.school || r.model || r.dates; });
    table({
      head: [['School', 'Model', 'Dates Attended']],
      body: trn.length ? trn.map(function (r) { return [dash(r.school), dash(r.model), dash(r.dates)]; })
        : [[{ content: 'No training entered.', colSpan: 3, styles: { textColor: MUTED, fontStyle: 'italic' } }]]
    });

    // ---- 7. Make & model ----
    section(7, 'Make & Model Experience', 150);
    note('Breakdown of experience of make and model to be operated and similar aircraft. Only types with hours entered are shown.');
    var mm = d.makeModel;
    table({
      head: [
        [{ content: 'Make & Model', rowSpan: 2, styles: { valign: 'middle' } },
          { content: 'Total Logged Hours as Pilot-in-Command', colSpan: 4 },
          { content: 'Time as Second-in-Command', colSpan: 2 }],
        ['Total Hours', 'Last 90 Days', 'Last 12 Months', 'IFR Last 12 Months', 'Total Hours', 'Last 12 Months']
      ],
      body: mm.length ? mm.map(function (row) { return [t(row.type)].concat(row.values.map(dash)); })
        : [[{ content: 'No make & model hours entered.', colSpan: 7, styles: { textColor: MUTED, fontStyle: 'italic', halign: 'left' } }]],
      columnStyles: { 0: { cellWidth: 86, fontStyle: 'bold', textColor: NAVY, halign: 'left' }, 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' } },
      headStyles: { fillColor: NAVY, textColor: [255, 255, 255], fontSize: 7.8 },
      didParseCell: function (h) { if (h.section === 'head' && h.column.index >= 5) h.cell.styles.fillColor = NAVY2; }
    });
    table({ body: [[L('Date of Last Flight Review'), dash(d.lastFR)]], columnStyles: { 0: { cellWidth: 150 } } });

    // ---- 8. Certification ----
    section(8, 'Certification & Signature', 170);
    doc.setDrawColor.apply(doc, LINE); doc.setFillColor(232, 238, 247);
    doc.roundedRect(M, y, CW, 30, 3, 3, 'FD');
    box(doc, M + 10, y + 10, 10, !!d.attest);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor.apply(doc, INK);
    doc.text('I certify that the information in this form is true and complete to the best of my knowledge.', M + 28, y + 18.5);
    y += 46;
    var half = (CW - 24) / 2;
    doc.setFont('times', 'italic'); doc.setFontSize(18); doc.setTextColor.apply(doc, INK);
    doc.text(t(d.sigName || ''), M + 4, y + 18);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
    doc.text(t(d.sigDate || ''), M + half + 28, y + 18);
    doc.setDrawColor(80, 86, 96); doc.setLineWidth(0.8);
    doc.line(M, y + 24, M + half, y + 24);
    doc.line(M + half + 24, y + 24, W - M, y + 24);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(7.8); doc.setTextColor.apply(doc, MUTED);
    doc.text('SIGNATURE (TYPED FULL NAME)', M, y + 34);
    doc.text('DATE', M + half + 24, y + 34);
    y += 52;
    doc.setFillColor.apply(doc, d.submittedAt ? [231, 246, 238] : [255, 248, 230]);
    doc.setDrawColor.apply(doc, d.submittedAt ? [166, 220, 191] : [240, 212, 138]);
    doc.roundedRect(M, y, CW, 24, 3, 3, 'FD');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.setTextColor.apply(doc, INK);
    var lab = d.submittedAt ? 'Submitted: ' : 'Status: ';
    doc.text(lab, M + 10, y + 15.5);
    var labW = doc.getTextWidth(lab);
    doc.setFont('helvetica', 'normal');
    doc.text(d.submittedAt ? t(d.submittedAt) + '  \u2013  sent to JetPros Operations'
      : 'Draft copy, not yet submitted (generated ' + t(d.generatedAt) + ')', M + 10 + labW + 2, y + 15.5);

    // ---- Running header/footer on every page ----
    var n = doc.getNumberOfPages();
    for (var p = 1; p <= n; p++) {
      doc.setPage(p);
      if (p > 1) {
        if (logo) { try { doc.addImage(logo, 'PNG', M, 18, 53, 20); } catch (e) { /* ignore */ } }
        doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor.apply(doc, NAVY);
        doc.text('PILOT HISTORY FORM', M + 62, 32, { charSpace: 0.4 });
        doc.setFont('helvetica', 'normal'); doc.setTextColor.apply(doc, MUTED);
        doc.text(t(d.pilotName || ''), W - M, 32, { align: 'right' });
        doc.setDrawColor.apply(doc, NAVY); doc.setLineWidth(1); doc.line(M, 42, W - M, 42);
      }
      doc.setDrawColor.apply(doc, LINE); doc.setLineWidth(0.5); doc.line(M, H - 34, W - M, H - 34);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.8); doc.setTextColor.apply(doc, MUTED);
      doc.text('JetPros, LLC  \u2022  Pilot History Form' + (d.pilotName ? '  \u2022  ' + t(d.pilotName) : ''), M, H - 22);
      doc.text('Page ' + p + ' of ' + n, W - M, H - 22, { align: 'right' });
    }
    return doc;
  }

  window.JetProsPDF = { build: build, fileName: fileName };
})();
