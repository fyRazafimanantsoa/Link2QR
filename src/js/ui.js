import { shortenUrl, parseBulk } from './urlProcessor.js';
import { buildQrUrl, downloadQrImage } from './qrModule.js';
import { getHistory, saveEntry, clearHistory } from './storage.js';
import { copyToClipboard } from './utils.js';


const $ = function (sel) {
  return document.querySelector(sel);
};

// exported function
export function initUI() {
  // grab DOM nodes we need
  const form = $('#link-form');
  const urlInput = $('#url-input');
  const resultContent = $('#result-content');
  const resultActions = $('#result-actions');
  const copyBtn = $('#copy-short');
  const openBtn = $('#open-short');
  const downloadBtn = $('#download-qr');
  const historyList = $('#history-list');
  const clearBtn = $('#clear-history');
  const bulkToggle = $('#bulk-toggle');
  const bulkArea = $('#bulk-area');
  const bulkInput = $('#bulk-input');
  const processBulk = $('#process-bulk');

  const loaderHtml = '<div class="loader" aria-hidden="true"><span></span><span></span><span></span></div>';


  function setLoading(isLoading) {
    const gen = $('#generate');
    if (gen) {
      gen.disabled = isLoading;
      if (isLoading) {
        gen.dataset.orig = gen.textContent;
        gen.innerHTML = loaderHtml + ' Generating...';
        gen.classList.add('loading');
      } else {
        gen.innerHTML = gen.dataset.orig || 'Shorten + Generate QR';
        gen.classList.remove('loading');
      }
    }
  }


  function flashFooter(msg, ms = 1400) {
    if (footerStatus) {
      const prev = footerStatus.textContent;
      footerStatus.textContent = msg;
      setTimeout(() => { if (footerStatus) footerStatus.textContent = prev; }, ms);
    }
  }


  async function tryAutoPasteOnLoad() {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const txt = await navigator.clipboard.readText();
        if (txt && txt.trim().length > 5 && urlInput && !urlInput.value.trim()) {
          urlInput.value = txt.trim();
          flashFooter('Pasted from clipboard');
        }
      }
    } catch (e) {

    }
  }

  // Paste 
  window.addEventListener('paste', (ev) => {
    try {
      const p = (ev.clipboardData && ev.clipboardData.getData) ? ev.clipboardData.getData('text') : '';
      if (p && urlInput && !urlInput.value.trim()) {
        urlInput.value = p.trim();
        flashFooter('Pasted URL');
      }
    } catch (e) {}
  });

  // Drag & drop
  window.addEventListener('dragover', (ev) => { ev.preventDefault(); ev.dataTransfer.dropEffect = 'copy'; });
  window.addEventListener('drop', async (ev) => {
    ev.preventDefault();
    try {

      const dt = ev.dataTransfer;
      if (dt && dt.files && dt.files.length) {
        const f = dt.files[0];
        // only handle small text files for safety
        if (f.type.startsWith('text') || /\.txt$/.test(f.name)) {
          const txt = await f.text();
          if (txt && urlInput) { urlInput.value = txt.trim(); flashFooter('Loaded from file'); }
          return;
        }
       
      }
      const text = dt.getData && dt.getData('text');
      if (text && urlInput) { urlInput.value = text.trim(); flashFooter('Dropped text'); }
    } catch (e) {
      // swallow
    }
  });


  // THEME: simple toggle, persist in localStorage
  const themeToggle = document.getElementById('theme-toggle');
  const root = document.documentElement;
  function applyTheme(theme){
    if(theme === 'dark'){
      root.classList.add('dark');
      if (themeToggle) themeToggle.innerHTML = '<i class="fa fa-sun"></i>';
    } else {
      root.classList.remove('dark');
      if (themeToggle) themeToggle.innerHTML = '<i class="fa fa-moon"></i>';
    }
    try{ localStorage.setItem('link2qr-theme', theme); }catch(e){}
  }
  // initialize theme
  const saved = (function(){ try{return localStorage.getItem('link2qr-theme')}catch(e){return null} })();
  applyTheme(saved === 'dark' ? 'dark' : 'light');
  if (themeToggle) themeToggle.addEventListener('click', function(){ applyTheme(root.classList.contains('dark') ? 'light' : 'dark'); });

  // footer year
  try{ const yEl = document.getElementById('year'); if(yEl) yEl.textContent = new Date().getFullYear(); }catch(e){}

  // overlay control helpers
  const overlay = document.getElementById('overlay-loader');
  const footerStatus = document.getElementById('footer-status');
  function showOverlay(msg){
    if (overlay) { overlay.classList.remove('hidden'); }
    if (footerStatus) footerStatus.textContent = msg || 'Working...';
  }
  function hideOverlay(){
    if (overlay) { overlay.classList.add('hidden'); }
    if (footerStatus) footerStatus.textContent = 'Ready';
  }

  // utility: wait at least ms and return after both promise and delay finish
  async function withMinimumDelay(promise, ms){
    const delay = new Promise(r => setTimeout(r, ms));
    const result = await Promise.all([promise, delay]);
    return result[0];
  }

  // render the history into the inline list and side list
  function renderHistory() {
    const list = getHistory();
    // clear both lists
    if (historyList) historyList.innerHTML = '';

    for (let i = 0; i < list.length; i += 1) {
      const item = list[i];
      // make an li for the small history
      const li = document.createElement('li');
      li.className = 'history-item';
      li.innerHTML = '<div><strong>' + item.short + '</strong></div>' + '<div class="meta">' + item.original + '</div>';
      // clicking shows the result
      li.addEventListener('click', function () {
        showResult(item);
      });
      if (historyList) historyList.appendChild(li);

      // only inline history is used now
    }
  }

  // show the result block for a single entry
  function showResult(entry) {
    const original = entry.original;
    const short = entry.short;
    const size = $('#qr-size').value;
    const ecc = $('#qr-ecc').value;
    const format = $('#qr-format').value;

    const qUrl = buildQrUrl(original, { size: size, ecc: ecc, format: format });
    const qShortUrl = buildQrUrl(short, { size: size, ecc: ecc, format: format });

    const html = '' +
      '<div class="result-block">' +
        '<p><strong>Short:</strong> <a href="' + short + '" target="_blank" rel="noreferrer">' + short + '</a></p>' +
        '<p><strong>Original:</strong> <a href="' + original + '" target="_blank" rel="noreferrer">' + original + '</a></p>' +
        '<div class="qr-row">' +
          '<div>' +
            '<img src="' + qUrl + '" alt="QR for original" />' +
            '<div class="meta">Original QR</div>' +
          '</div>' +
          '<div>' +
            '<img src="' + qShortUrl + '" alt="QR for short" />' +
            '<div class="meta">Short URL QR</div>' +
          '</div>' +
        '</div>' +
      '</div>';

  if (resultContent) resultContent.innerHTML = html;
    if (resultActions) resultActions.hidden = false;

  // wire up action buttons
  if (copyBtn) copyBtn.onclick = async function () { await copyToClipboard(short); copyBtn.textContent = 'Copied'; setTimeout(function () { copyBtn.textContent = 'Copy Short URL'; }, 1200); };
    if (openBtn) openBtn.onclick = function () { window.open(short, '_blank'); };
    if (downloadBtn) downloadBtn.onclick = async function () {
      const url = buildQrUrl(short, { size: $('#qr-size').value, ecc: $('#qr-ecc').value, format: $('#qr-format').value });
      await downloadQrImage(url, { filename: 'qr-' + Date.now() + '.' + $('#qr-format').value });
    };

    // Auto-copy short URL for convenience (best-effort)
    (async function(){
      try{
        const ok = await copyToClipboard(short);
        if(ok){
          if (copyBtn) {
            const prev = copyBtn.textContent;
            copyBtn.textContent = 'Copied';
            setTimeout(()=>{ if (copyBtn) copyBtn.textContent = prev; }, 1400);
          }
          flashFooter('Short URL copied');
        }
      }catch(e){}
    })();
  }

  // submit handler
  form.addEventListener('submit', async function (ev) {
    ev.preventDefault();
    const raw = urlInput.value.trim();
    if (!raw) return;

    // detect multiple lines
    if (raw.split(/\r?\n/).length > 1) {
      const urls = parseBulk(raw);
      await handleBulk(urls);
      return;
    }

    try {
  // show loading overlay and animation
  setLoading(true);
  showOverlay('Generating link & QR...');
  if (resultContent) resultContent.innerHTML = '<div class="placeholder">' + loaderHtml + ' Processing...</div>';
  // run shortenUrl but ensure minimum 3s overlay to show off the animation
  const res = await withMinimumDelay(shortenUrl(raw), 3000);
      saveEntry(res);
      renderHistory();
      showResult(res);
    } catch (e) {
      if (resultContent) resultContent.textContent = 'Error: ' + e.message;
      if (resultActions) resultActions.hidden = true;
    } finally {
      setLoading(false);
      hideOverlay();
    }
  });

  // bulk toggle and process
  if (bulkToggle) bulkToggle.addEventListener('click', function () { bulkArea.classList.toggle('hidden'); });
  if (processBulk) processBulk.addEventListener('click', async function () { const urls = parseBulk(bulkInput.value || ''); await handleBulk(urls); });

  if (clearBtn) clearBtn.addEventListener('click', function () { clearHistory(); renderHistory(); if (resultContent) resultContent.textContent = 'History cleared'; if (resultActions) resultActions.hidden = true; });

  // bulk handler - process one by one
  async function handleBulk(list) {
    if (!list || !list.length) return;
  setLoading(true);
  showOverlay('Processing bulk...');
  if (resultContent) resultContent.innerHTML = '<div class="placeholder">' + loaderHtml + ' Processing bulk...</div>';
    const processed = [];
    for (let i = 0; i < list.length; i += 1) {
      const u = list[i];
      try {
        const r = await shortenUrl(u);
        processed.push(r);
        saveEntry(r);
      } catch (err) {
        processed.push({ original: u, short: '(error)' });
      }
    }
    renderHistory();
    if (processed[0]) showResult(processed[0]);
    setLoading(false);
    hideOverlay();
  }

  // initial render
  renderHistory();
  // try auto-pasting from clipboard on load (best-effort)
  tryAutoPasteOnLoad();
}
