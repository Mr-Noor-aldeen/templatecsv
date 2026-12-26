(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };

  var SAMPLE = 'first_name\nlast_name\nemail\nphone\ncompany\njob_title\ncountry\nnotes';
  var SAMPLE_FILE = 'first_name,last_name,email,phone,company\nAna,Silva,ana@example.com,079 000 0000,Northwind\nBen,Osei,ben@example.com,+962 79 000 0001,Contoso';

  var state = { headers: [], output: null };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function options() {
    var examples = $('examples').value.split(/\r?\n/).map(function (line) { return line.trim(); });
    return {
      delimiter: $('delimiter').value,
      bom: $('bom').checked,
      quoteAll: $('quote-all').checked,
      examples: examples
    };
  }

  function render() {
    var out = TEMPLATECSV.buildTemplate(state.headers, options());
    if (out.reason) {
      $('summary').innerHTML = '<span class="warn">' + escapeHtml(out.reason) + '</span>';
      $('preview').innerHTML = '';
      $('raw').value = '';
      $('download').disabled = true;
      state.output = null;
      return;
    }

    var summary = '<span class="count">' + out.count + '</span> ' + (out.count === 1 ? 'column' : 'columns') + ' in the template, and ' +
      (out.rows.length === 1 ? 'no data rows: it is blank and ready to fill.'
        : '<span class="count">one</span> row of examples under the headers.');
    if (out.duplicates.length) {
      summary += ' <span class="warn">Repeated header' + (out.duplicates.length === 1 ? '' : 's') +
        ' renamed so the file stays valid: ' + out.duplicates.map(escapeHtml).join(', ') + '.</span>';
    }
    $('summary').innerHTML = summary;

    var html = '<tr>' + out.rows[0].map(function (name) {
      return '<th>' + escapeHtml(name) + '</th>';
    }).join('') + '</tr>';
    if (out.rows[1]) {
      html += '<tr>' + out.rows[1].map(function (cell) {
        return '<td class="mono muted">' + escapeHtml(cell) + '</td>';
      }).join('') + '</tr>';
    }
    $('preview').innerHTML = html;
    $('raw').value = out.text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
    state.output = out.text;
    $('download').disabled = false;
  }

  function useHeaders(headers) {
    if (!headers.length) { alert('No headers found there.'); return; }
    state.headers = headers;
    $('headers').value = headers.join('\n');
    $('workspace').classList.remove('hidden');
    $('result').classList.remove('hidden');
    render();
    $('workspace').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  $('build').addEventListener('click', function () {
    useHeaders(TEMPLATECSV.splitHeaderList($('headers').value));
  });

  $('file-toggle').addEventListener('click', function () {
    $('file-wrap').classList.toggle('hidden');
  });

  $('file-go').addEventListener('click', function () {
    if (!$('file-text').value.trim()) return;
    useHeaders(TEMPLATECSV.headersFromFile($('file-text').value));
  });

  // Reads a file as text. UTF-8 first, and only when the bytes are not valid UTF-8 does it
  // fall back: Windows-1256 when the high bytes look Arabic, Windows-1252 otherwise.
  // Reads a file as text. The sniffing lives in core.js so it can be tested: UTF-8
  // first, then the UTF-16 byte order marks Excel writes, then the code-page guess.
  function readFileText(file, done) {
    var reader = new FileReader();
    reader.onload = function () {
      var result = TEMPLATECSV.decodeBytes(new Uint8Array(reader.result));
      done(result.text, result.encoding);
    };
    reader.readAsArrayBuffer(file);
  }

  function showEncoding(encoding) {
    var note = $('encoding-note');
    if (!note) return;
    if (encoding === 'utf-8') {
      note.textContent = '';
      note.classList.add('hidden');
      return;
    }
    note.textContent = 'Read as ' + encoding + '. If the text looks wrong, save the file as CSV UTF-8 and load it again.';
    note.classList.remove('hidden');
  }

  $('drop').addEventListener('click', function () { $('file').click(); });
  $('drop').addEventListener('dragover', function (e) { e.preventDefault(); $('drop').classList.add('hot'); });
  $('drop').addEventListener('dragleave', function () { $('drop').classList.remove('hot'); });
  $('drop').addEventListener('drop', function (e) {
    e.preventDefault();
    $('drop').classList.remove('hot');
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      readFileText(e.dataTransfer.files[0], function (text, encoding) {
        showEncoding(encoding);
        useHeaders(TEMPLATECSV.headersFromFile(text));
      });
    }
  });
  $('file').addEventListener('change', function () {
    if (!this.files || !this.files[0]) return;
    readFileText(this.files[0], function (text, encoding) {
      showEncoding(encoding);
      useHeaders(TEMPLATECSV.headersFromFile(text));
    });
  });

  $('sample').addEventListener('click', function () {
    $('headers').value = SAMPLE;
    useHeaders(TEMPLATECSV.splitHeaderList(SAMPLE));
  });

  $('sample-file').addEventListener('click', function () {
    $('file-text').value = SAMPLE_FILE;
    $('file-wrap').classList.remove('hidden');
    useHeaders(TEMPLATECSV.headersFromFile(SAMPLE_FILE));
  });

  ['delimiter', 'bom', 'quote-all', 'examples'].forEach(function (id) {
    $(id).addEventListener('change', function () { if (state.headers.length) render(); });
  });

  $('download').addEventListener('click', function () {
    if (!state.output) return;
    var blob = new Blob([state.output], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  });

  $('reset').addEventListener('click', function () {
    state.headers = [];
    state.output = null;
    $('headers').value = '';
    $('file-text').value = '';
    $('examples').value = '';
    $('workspace').classList.add('hidden');
    $('result').classList.add('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();
