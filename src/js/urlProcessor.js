// URL Processing Module - validate and shorten using TinyURL simple API
import { validateUrl } from './utils.js';

export async function shortenUrl(longUrl){
  const valid = validateUrl(longUrl);
  if(!valid) throw new Error('Invalid URL');
  const endpoint = `https://tinyurl.com/api-create.php?url=${encodeURIComponent(valid)}`;
  const res = await fetch(endpoint);
  if(!res.ok) throw new Error('TinyURL service error');
  const short = await res.text();
  return { original: valid, short };
}

export function parseBulk(text){
  return text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
}
