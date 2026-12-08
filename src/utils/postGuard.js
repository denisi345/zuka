export function checkPostSafety(rawText) {
  const txt = String(rawText || '').trim();
  const now = Date.now();
  if (now - (window.__zukaLastPostAt || 0) < 15000) return 'Please wait 15 seconds before posting again.';
  if (txt && txt.toLowerCase() === (window.__zukaLastPostTxt || '')) return 'Duplicate post blocked by ZUKA Spam Guard.';
  if (/\b(porn|xxx|nude|bit\.ly|tinyurl)\b/i.test(txt)) return 'Blocked by ZUKA Safety Filter.';
  window.__zukaLastPostAt = now;
  window.__zukaLastPostTxt = txt.toLowerCase();
  return null;
}
