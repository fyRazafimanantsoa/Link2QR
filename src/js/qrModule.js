// QR Code function
export function buildQrUrl(data, {size=300,ecc='M',format='png'}={}){
  const qs = new URLSearchParams({data, size:`${size}x${size}`, ecc, format});
  return `https://api.qrserver.com/v1/create-qr-code/?${qs.toString()}`;
}

export async function downloadQrImage(dataUrl, options={filename:'link2qr.png'}){

  const res = await fetch(dataUrl);
  if(!res.ok) throw new Error('Failed to fetch QR image');
  const blob = await res.blob();

  const ext = blob.type.includes('svg') ? 'svg' : 'png';
  const filename = options.filename || `qr.${ext}`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click();
  setTimeout(()=>{URL.revokeObjectURL(url); a.remove();},1000);
}
