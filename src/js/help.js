// help form: open mail client with prefilled mailto: link
const $ = (s) => document.querySelector(s);

window.addEventListener('DOMContentLoaded', ()=>{
  const form = $('#help-form');
  const email = $('#help-email');
  const subject = $('#help-subject');
  const body = $('#help-body');
  const sendBtn = $('#send-help');
  const footerStatus = document.getElementById('footer-status');

  try{ const yEl = document.getElementById('year'); if(yEl) yEl.textContent = new Date().getFullYear(); }catch(e){}

  function setFooter(msg){ if(footerStatus) footerStatus.textContent = msg; }

 
  const FEEDBACK_ENDPOINT = '';// e.g. 'https://your-server.example.com/feedback'

  sendBtn.addEventListener('click', async ()=>{
    const from = (email.value || '').trim();
    const subj = (subject.value || '').trim() || 'Link2QR feedback';
    const msg = (body.value || '').trim();


    if (!msg) { setFooter('Please enter a message.'); return; }


    const payload = { from: from || null, subject: subj, message: msg, app: 'Link2QR', ts: Date.now() };

    sendBtn.disabled = true;
    setFooter('Sending feedback...');

    
    if (FEEDBACK_ENDPOINT) {
      try {
        const res = await fetch(FEEDBACK_ENDPOINT, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error('Server responded ' + res.status);
        setFooter('Feedback sent — thank you!');
      } catch (err) {
        console.error('Feedback send failed', err);
        setFooter('Failed to send (will simulate success).');

      }
    } else {

      await new Promise(r => setTimeout(r, 700));
      setFooter('Feedback submitted (simulated). Thank you!');
    }


    try { email.value = ''; subject.value = ''; body.value = ''; } catch (e) {}


    setTimeout(()=>{ sendBtn.disabled = false; setFooter('Ready'); }, 1600);
  });
});
