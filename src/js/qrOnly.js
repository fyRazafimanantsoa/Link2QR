import { buildQrUrl, downloadQrImage } from './qrModule.js';


const $ = (s) => document.querySelector(s);

window.addEventListener('DOMContentLoaded', ()=>{
 
  try{
    const saved = localStorage.getItem('link2qr-theme');
    if(saved === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }catch(e){}
  const form = $('#qr-form');
  const input = $('#qr-input');
  const preview = $('#qr-preview');
  const downloadBtn = $('#download-qr');
  const footerStatus = document.getElementById('footer-status');

  function setFooter(msg){ if(footerStatus) footerStatus.textContent = msg; }
  try{ const yEl = document.getElementById('year'); if(yEl) yEl.textContent = new Date().getFullYear(); }catch(e){}

  function renderPreview(text){
    if(!text) { preview.innerHTML = '<div class="placeholder">No QR generated yet.</div>'; return; }
    const size = $('#qr-size').value;
    const ecc = $('#qr-ecc').value;
    const format = $('#qr-format').value;
    const url = buildQrUrl(text, { size, ecc, format });
    preview.innerHTML = '<div class="result-block"><img src="'+url+'" alt="QR preview" /><div class="meta">Preview</div></div>';
  }


  form.addEventListener('submit', (ev)=>{
    ev.preventDefault();
    const txt = (input.value || '').trim();
    if(!txt) return;
    setFooter('Generating QR...');
    renderPreview(txt);
    setFooter('Ready');
  });

  downloadBtn.addEventListener('click', async ()=>{
    const txt = (input.value || '').trim();
    if(!txt) return;
    const url = buildQrUrl(txt, { size: $('#qr-size').value, ecc: $('#qr-ecc').value, format: $('#qr-format').value });
    await downloadQrImage(url, { filename: 'qr-' + Date.now() + '.' + $('#qr-format').value });
  });

  // allow enter+ctrl to generate
  input.addEventListener('keydown', (ev)=>{ if(ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)){ ev.preventDefault(); form.dispatchEvent(new Event('submit')); } });

  // initial focus
  try{ input.focus(); }catch(e){}
});
