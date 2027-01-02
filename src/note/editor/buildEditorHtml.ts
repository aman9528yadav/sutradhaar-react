export function buildEditorHtml(initialHtml: string, textColor: string, accentColor: string, focusMode: boolean) {
  const escaped = JSON.stringify(initialHtml || '<p><br></p>');
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<style>
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  html, body { margin: 0; padding: 0; background: transparent; color: ${textColor}; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; font-size: 15px; line-height: 1.55; }
  #editor { min-height: 48px; padding: 4px 2px 8px 2px; outline: none; word-wrap: break-word; }
  #editor ul { list-style-type: disc; padding-left: 1.4rem; margin: 0.35rem 0; }
  #editor ol { list-style-type: decimal; padding-left: 1.4rem; margin: 0.35rem 0; }
  #editor blockquote { border-left: 3px solid ${accentColor}; padding-left: 0.75rem; opacity: 0.85; margin: 0.5rem 0; }
  #editor hr { border: none; border-top: 1px solid rgba(100,116,139,0.4); margin: 0.75rem 0; }
  #editor table { width: 100%; border-collapse: collapse; margin: 8px 0; font-size: 13px; }
  #editor th, #editor td { border: 1px solid rgba(100,116,139,0.4); padding: 6px; text-align: left; }
  #editor th { background: rgba(16,185,129,0.12); font-weight: 700; }
  #editor img { max-width: 100%; border-radius: 12px; margin: 6px 0; }
  #editor:empty:before { content: "Start writing..."; opacity: 0.45; }
</style>
</head>
<body>
  <div id="editor" contenteditable="${focusMode ? 'false' : 'true'}"></div>
  <script>
    const editor = document.getElementById('editor');
    editor.innerHTML = ${escaped};
    let lastRange = null;
    function sendHeight() {
      // scrollHeight reports the WebView viewport height, not the text height —
      // use the rendered rect so the box hugs the content.
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'height',
        height: Math.max(48, Math.ceil(editor.getBoundingClientRect().height) + 8)
      }));
    }
    editor.querySelectorAll('img').forEach(function(img) { img.onload = sendHeight; });
    function saveRange() {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && editor.contains(sel.anchorNode)) {
        lastRange = sel.getRangeAt(0).cloneRange();
      }
    }
    function restoreRange() {
      editor.focus();
      const sel = window.getSelection();
      if (lastRange && sel) { sel.removeAllRanges(); sel.addRange(lastRange); }
    }
    function sendSync() {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'sync',
        html: editor.innerHTML,
        text: editor.innerText || ''
      }));
      sendHeight();
    }
    function sendState() {
      saveRange();
      const sel = window.getSelection();
      let node = sel ? sel.anchorNode : null;
      let inTable = false;
      while (node && node !== editor) {
        if (node.nodeName === 'TD' || node.nodeName === 'TH') { inTable = true; break; }
        node = node.parentNode;
      }
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'state',
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strike: document.queryCommandState('strikeThrough'),
        ul: document.queryCommandState('insertUnorderedList'),
        ol: document.queryCommandState('insertOrderedList'),
        inTable
      }));
    }
    editor.addEventListener('input', sendSync);
    document.addEventListener('selectionchange', sendState);
    window.__rnExec = function(cmd, val) {
      restoreRange();
      document.execCommand('styleWithCSS', false, true);
      document.execCommand(cmd, false, val);
      sendSync();
      sendState();
    };
    window.__rnSetHtml = function(html) {
      editor.innerHTML = html;
      sendSync();
    };
    sendHeight();
    setTimeout(sendHeight, 150);
    window.__rnStepSize = function(delta) {
      restoreRange();
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
      const range = sel.getRangeAt(0);
      const p = sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode;
      const cur = parseFloat(window.getComputedStyle(p).fontSize) || 15;
      const next = Math.max(11, Math.min(30, Math.round(cur + delta)));
      const span = document.createElement('span');
      span.style.fontSize = next + 'px';
      try { span.appendChild(range.extractContents()); range.insertNode(span); } catch(e) {}
      sendSync();
    };
    window.__rnTableAction = function(action) {
      restoreRange();
      const sel = window.getSelection();
      let node = sel ? sel.anchorNode : null;
      let cell = null, row = null, table = null;
      while (node && node !== editor) {
        if (!cell && (node.nodeName === 'TD' || node.nodeName === 'TH')) cell = node;
        if (!row && node.nodeName === 'TR') row = node;
        if (node.nodeName === 'TABLE') { table = node; break; }
        node = node.parentNode;
      }
      if (!table || !row) return;
      if (action === 'addRow') {
        const nr = document.createElement('tr');
        for (let i = 0; i < row.cells.length; i++) {
          const td = document.createElement('td'); td.innerHTML = '&nbsp;'; nr.appendChild(td);
        }
        row.parentNode.insertBefore(nr, row.nextSibling);
      } else if (action === 'delRow') {
        if (table.rows.length <= 1) table.remove(); else row.remove();
      } else if (action === 'addCol') {
        Array.from(table.rows).forEach(r => {
          const c = document.createElement(r.parentNode.nodeName === 'THEAD' ? 'th' : 'td');
          c.innerHTML = r.parentNode.nodeName === 'THEAD' ? 'Col' : '&nbsp;';
          r.appendChild(c);
        });
      } else if (action === 'delCol' && cell) {
        const idx = cell.cellIndex;
        if (row.cells.length <= 1) table.remove();
        else Array.from(table.rows).forEach(r => r.cells[idx] && r.cells[idx].remove());
      } else if (action === 'delTable') {
        table.remove();
      }
      sendSync();
    };
    window.__rnReplaceAll = function(find, repl) {
      if (!find) return;
      const esc = find.replace(/[.*+?^$\{}()|[\\]\\\\]/g, '\\\\$&');
      editor.innerHTML = editor.innerHTML.replace(new RegExp(esc, 'gi'), repl);
      sendSync();
    };
  </script>
</body>
</html>`;
}

