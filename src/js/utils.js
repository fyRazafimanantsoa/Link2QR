export function validateUrl(value){
  if(!value) return false;
  try{
    // allow missing scheme by adding https if needed
    const maybe = value.trim();
    const withScheme = /^(https?:)?\/\//i.test(maybe) ? maybe : `https://${maybe}`;
    new URL(withScheme);
    return withScheme;
  }catch(e){
    return false;
  }
}

export async function copyToClipboard(text){
  if(!text) return false;
  if(navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  // fallback
  const ta = document.createElement('textarea');
  ta.value = text; document.body.appendChild(ta); ta.select();
  try{document.execCommand('copy'); document.body.removeChild(ta); return true}catch(e){document.body.removeChild(ta);return false}
}

export function downloadBlob(blob, filename){
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename || 'qr'; document.body.appendChild(a); a.click();
  setTimeout(()=>{URL.revokeObjectURL(url); a.remove();},1000);
}
