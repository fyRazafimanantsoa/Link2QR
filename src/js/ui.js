import {shortenUrl, parseBulk} from './urlProcessor.js';
import {buildQrUrl, downloadQrImage} from './qrModule.js';
import {getHistory, saveEntry, clearHistory} from './storage.js';
import {validateUrl, copyToClipboard} from './utils.js';

const $ = sel => document.querySelector(sel);

export function initUI(){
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

  function renderHistory(){
    const list = getHistory();
    historyList.innerHTML = '';
    for(const it of list){
      const li = document.createElement('li'); li.className='history-item';
      li.innerHTML = `<div><strong>${it.short}</strong></div><div class="meta">${it.original}</div>`;
      li.addEventListener('click',()=>{
        showResult(it);
      });
      historyList.appendChild(li);
    }
  }

  function showResult({original, short}){
    const size = $('#qr-size').value;
    const ecc = $('#qr-ecc').value;
    const format = $('#qr-format').value;
    const qUrl = buildQrUrl(original, {size, ecc, format});
    const qShortUrl = buildQrUrl(short, {size, ecc, format});

    resultContent.innerHTML = `
      <div class="result-block">
        <p><strong>Short:</strong> <a href="${short}" target="_blank" rel="noreferrer">${short}</a></p>
        <p><strong>Original:</strong> <a href="${original}" target="_blank" rel="noreferrer">${original}</a></p>
        <div class="qr-row">
          <div>
            <img src="${qUrl}" alt="QR for original" />
            <div class="meta">Original QR</div>
          </div>
          <div>
            <img src="${qShortUrl}" alt="QR for short" />
            <div class="meta">Short URL QR</div>
          </div>
        </div>
      </div>
    `;
    resultActions.hidden = false;

    copyBtn.onclick = async ()=>{ await copyToClipboard(short); copyBtn.textContent='Copied'; setTimeout(()=>copyBtn.textContent='Copy Short URL',1200)};
    openBtn.onclick = ()=>window.open(short,'_blank');
    downloadBtn.onclick = async ()=>{
      // download the QR for short URL in chosen format
      const url = buildQrUrl(short,{size:$('#qr-size').value,ecc:$('#qr-ecc').value,format:$('#qr-format').value});
      await downloadQrImage(url,{filename:`qr-${Date.now()}.${$('#qr-format').value}`});
    };
  }

  form.addEventListener('submit', async (ev)=>{
    ev.preventDefault();
    const raw = urlInput.value.trim();
    if(!raw) return;
    // single or multiple lines detection
    if(raw.split(/\r?\n/).length>1){
      // bulk
      const urls = parseBulk(raw);
      await handleBulk(urls);
      return;
    }
    try{
      const res = await shortenUrl(raw);
      saveEntry(res);
      renderHistory();
      showResult(res);
    }catch(e){
      resultContent.textContent = `Error: ${e.message}`;
      resultActions.hidden = true;
    }
  });

  bulkToggle.addEventListener('click',()=>{bulkArea.classList.toggle('hidden')});
  processBulk.addEventListener('click',async ()=>{
    const urls = parseBulk(bulkInput.value || '');
    await handleBulk(urls);
  });

  clearBtn.addEventListener('click',()=>{ clearHistory(); renderHistory(); resultContent.textContent='History cleared'; resultActions.hidden=true });

  async function handleBulk(list){
    if(!list.length) return;
    resultContent.innerHTML = '<em>Processing bulk...</em>';
    const processed = [];
    for(const u of list){
      try{
        const res = await shortenUrl(u);
        processed.push(res); saveEntry(res);
      }catch(e){
        processed.push({original:u, short:'(error)'});
      }
    }
    renderHistory();
    // show first
    showResult(processed[0]);
  }

  // initial render
  renderHistory();
}
