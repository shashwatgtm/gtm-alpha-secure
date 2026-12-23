import { marketCode, normalizePlaces, placeMatches } from './region-scope.js';

// Check the complete clause. A long description between “plan” and a market
// does not turn an intention into an observed sale.
const clauseBefore = (text,index) => text.slice(0,index)
  .split(/[.;!?\n]|\b(?:but|however|whereas)\b|(?:,|\band\b)\s*(?=(?:we|our)\b)/i).at(-1);
const speculative = /\b(?:not|never|was|previously|formerly|target|aim|hope|raise|plans?|planned|planning|consider(?:ing)?|explor(?:e|ing)|would|could|may|might|will|intend(?:ing)?|future|next year)\b/i;
const buyerStage = /\b(?:sell(?:s|ing)?\b[^.;!?]*\bto|serv(?:e|es|ing)|buyers?|customers?|clients?|target(?:s|ing)?|prospects?|work(?:ing)? with)\b/i;
const foreignCurrency = new Set(Intl.supportedValuesOf('currency').filter(code=>code!=='USD'));

function currentMarket(text) {
  const values = [];
  for (const clause of text.replace(/\bU\.S\.(?:A\.)?/g,'US').replace(/\bU\.K\./gi,'UK').split(/[;!?\n]|\.(?=\s|$)/)) {
    const normalized = normalizePlaces(clause);
    for (const match of placeMatches(normalized)) {
      if (/^(?:us|sea)$/i.test(match[0]) && match[0]!==match[0].toUpperCase()) continue;
      const before = clauseBefore(normalized,match.index);
      const after = normalized.slice(match.index + match[0].length);
      if (speculative.test(before) || /^\s+(?:(?:is|are)\s+)?(?:planned|possible|next year|a future market)\b/i.test(after)) continue;
      if (/\b(?:in|across|from|within|serving|serve|selling to|sell to|(?:markets?|regions?|geography)\s+(?:is|are))\b/i.test(before)
          || /\b(?:market|region|geography)s?\s*:\s*$/i.test(before)
          || /^\s+(?:market|region|customers?|buyers?|teams?|B2B)\b/i.test(after)) values.push(match[0]);
    }
    if (!speculative.test(normalized) && /\bglobal(?:ly)?\s+(?:market|customers?|buyers?|company|presence|operations)|\b(?:operate|sell|serving|serve)\s+globally\b/i.test(normalized)) return 'global';
  }
  return marketCode(values.join('; ')) ?? undefined;
}

// Fault row L01-026 (24 Dec 2026): a deal cycle written in the challenge ("sales cycle is 90 days", "120 day deal cycle",
// or a bare "cycle is 200 days") is read in days. A bare "cycle" needs "is", "of", ":" or "=" before the number, so words
// such as "development cycles" are never read. A planned or past cycle ("we hope the cycle is 30 days") is not read.
export function cycleFromText(value) {
  const text = String(value || '');
  const cycle=text.match(/\b(?:sales|deal)\s+cycle\s*(?:is|of|:|=)?\s*(\d+(?:\.\d+)?)\s*[- ]?\s*(days?|weeks?|months?)\b/i)
    || text.match(/\b(\d+(?:\.\d+)?)\s*[- ]?\s*(days?|weeks?|months?)\s+(?:sales|deal)\s+cycle\b/i)
    || text.match(/\bcycles?\s*(?:is|are|of|:|=)\s*(\d+(?:\.\d+)?)\s*[- ]?\s*(days?|weeks?|months?)\b/i);
  if(!cycle || speculative.test(clauseBefore(text,cycle.index)))return undefined;
  return Number(cycle[1])*(/^week/i.test(cycle[2])?7:/^month/i.test(cycle[2])?30:1);
}

// Fill absent structured inputs only from explicit, observed challenge facts.
export function epicInputs(input) {
  const out = {...input}, text = String(input.challenge || ''), inferred = {}, issues = [];
  const empty = key => out[key] === undefined || out[key] === null || (typeof out[key] === 'string' && !out[key].trim());
  const put = (key,value) => { if(empty(key) && value !== undefined) {out[key]=value;inferred[key]=value;} };
  const observed = match => !speculative.test(clauseBefore(text,match.index));
  const stages = [...text.matchAll(/\b(?:pre[ -]?seed|pre[ -]?series[ -]?a|seed[ -](?:stage|round|funded)|series[ -]?[a-d](?:\+|\s+or\s+(?:later|higher))?|growth(?=[ -](?:stage|phase|company))|public company|publicly listed|listed company|bootstrapped)\b/gi)].filter(match => observed(match) && !buyerStage.test(clauseBefore(text,match.index)));
  const uniqueStages = [...new Set(stages.map(m=>m[0].replace(/[- ]+/g,' ').toLowerCase().replace(/^seed (?:stage|round|funded)$/,'seed').replace(/^(?:public company|publicly listed|listed company)$/,'public')))];
  if(empty('business_stage')) {if(uniqueStages.length===1)put('business_stage',uniqueStages[0]);else if(uniqueStages.length>1)issues.push('Confirm the current business stage; the challenge names more than one.');}
  const number = s => {const m=s.replace(/,/g,'').match(/(\d+(?:\.\d+)?)\s*(k|m|million|thousand)?/i);return m?Number(m[1])*({k:1000,thousand:1000,m:1000000,million:1000000}[m[2]?.toLowerCase()]||1):undefined;};
  const amount='(?:USD|US\\$|(?<![A-Za-z])\\$)\\s*\\d[\\d,]*(?:\\.\\d+)?\\s*(?:million|thousand|[km]\\b)?';
  const label='(?:acv|(?:average |annual )?(?:contract value|deal size))';
  const acv=text.match(new RegExp('\\b'+label+'\\s*(?:is|of|:|=)?\\s*('+amount+')','i')) || text.match(new RegExp('('+amount+')\\s*(?:annual )?'+label+'\\b','i'));
  if(acv && observed(acv)) {
    const suffix = text.slice(acv.index + acv[0].length).match(/^\s*\(?([a-z]{3})\b/i)?.[1];
    const prefix = text.slice(0, acv.index).match(/\b([a-z]{3})\s*$/i)?.[1];
    if (![prefix,suffix].some(code=>code && foreignCurrency.has(code.toUpperCase()))) put('acv_usd',number(acv[1]));
  }
  if(empty('acv_usd') && /\b(?:acv|deal size|contract value)\b/i.test(text))issues.push('Supply ACV in USD to apply the USD deal-size thresholds; no exchange rate is assumed.');
  put('deal_cycle_days',cycleFromText(text));
  // A bare TAM can be revenue. Only count explicit account units.
  const accounts=text.match(/\b(\d[\d,]*(?:\.\d+)?\s*(?:million|thousand|[km])?)\s+(?:addressable|potential|target|total)\s+(?:accounts?|companies)\b/i)
    || text.match(/\b(?:account count|addressable accounts)\s*(?:is|of|:|=)?\s*(\d[\d,]*(?:\.\d+)?\s*(?:million|thousand|[km])?)\b/i)
    || text.match(/\btam\s*(?:is|of|:|=)?\s*(\d[\d,]*(?:\.\d+)?\s*(?:million|thousand|[km])?)\s+(?:accounts?|companies)\b/i);
  if(accounts && observed(accounts))put('tam_accounts',number(accounts[1]));
  if(empty('geography'))put('geography',currentMarket(text));
  return {args:out,inferred,issues};
}

// Keep the existing preliminary/default-stage score when the caller has real business context.
export function hasEpicContext(input) {
  const fields=['industry','acv_usd','deal_cycle_days','tam_accounts','geography','nrr_percent','current_channels','business_model','deal_source','company_size','revenue_range','self_serve'];
  return fields.some(k=>input[k]!==undefined&&input[k]!==null&&String(input[k]).trim()!=='') || /\b(?:sell|selling|serve|serving|software|fintech|telecom|cybersecurity|services?|customers?|buyers?|pipeline|revenue|renewal|conversion|retention|onboarding|contract|sales cycle|deal size|ACV|accounts?)\b/i.test(String(input.challenge||''));
}
