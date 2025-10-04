const KEY = 'link2qr_history_v1';

export function getHistory(){
  try{
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  }catch(e){return []}
}

export function saveEntry(entry){
  const list = getHistory();
  list.unshift(entry);
  // keep max 50
  const trimmed = list.slice(0,50);
  localStorage.setItem(KEY, JSON.stringify(trimmed));
  return trimmed;
}

export function clearHistory(){
  localStorage.removeItem(KEY);
}
