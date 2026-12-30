// Turns the lines read off a visiting card into named fields. Tuned for Indian business cards.
import { gstinOk } from "../lib/format";
import type { Line } from "./read";

export type Card = {
  name: string; role: string; company: string; phones: string[]; email: string; website: string;
  address: string; city: string; gstin: string;
  // Fields the reader is not sure about, so the form can ask for a second look.
  check: string[];
  // Every line on the card, for tapping into a field that was missed.
  all: string[];
};
export const EMPTY: Card = { name: "", role: "", company: "", phones: [], email: "", website: "", address: "", city: "", gstin: "", check: [], all: [] };

const ROLE = /\b(proprietor|prop\.?|partner|owner|founder|co-?founder|dealer|distributor|stockist|broker|agent|chairman|chairperson|director|c\.?\s?[efmto]\.?\s?o\.?|president|v\.?p\.?|manager|mgr|executive|engineer|officer|head|lead|consultant|architect|contractor|supervisor|incharge|in-charge|representative|accountant|advisor|adviser|associate|trustee|secretary|specialist|analyst|designer|coordinator|co-ordinator|merchandiser|sales|marketing|purchase|procurement|business development|export|gm|agm|dgm|md)\b/i;
const FIRM = /\b(pvt|private|ltd|limited|llp|inc|corp|corporation|company|co|industries|industry|industrial|enterprises?|polymers?|plastics?|plasto|plast|traders?|trading|exports?|imports?|impex|works|products?|group|agency|agencies|associates|solutions|systems|technologies|tech|engineers|engineering|machinery|machines|mould(?:s|ing)?|moulders|chemicals?|packaging|international|global|overseas|manufacturers?|mfg|hardware|sanitary|ceramics?|composites?|pipes?|fittings|infra|infrastructure|constructions?|builders?|developers?|stores?|mart|house|centre|center|brothers|bros|sons|udyog|bhandar|electricals?|textiles?|foods?|pharma|healthcare|laboratories|labs|distributors?|suppliers?|marketing co|services|steels?|metals?|rubber|foundry|fabricators?|ventures|holdings|bank)\b/i;
const PLACE = /\b(road|rd|street|st|marg|nagar|lane|gali|floor|flr|plot|shop|office|gala|unit|shed|sector|phase|opp|opposite|near|nr|behind|b\/h|beside|above|society|soc|chowk|circle|cross|main|estate|gidc|midc|riico|sidco|highway|n\.?h\.?|by-?pass|taluka|tal|dist|district|village|vill|post|building|bldg|tower|towers|complex|apartment|apts?|house no|block|area|zone|colony|park|plaza|arcade|east|west|india|gujarat|maharashtra|rajasthan|karnataka|tamil ?nadu|kerala|telangana|andhra|punjab|haryana|delhi|uttar pradesh|madhya pradesh|west bengal|bihar|odisha|goa|daman|silvassa|dnh|u\.?p|m\.?p)\b/i;
const CITIES = "Mumbai,Navi Mumbai,Thane,Vasai,Virar,Palghar,Bhiwandi,Kalyan,Dombivli,Panvel,Pune,Nashik,Nagpur,Aurangabad,Kolhapur,Solapur,Sangli,Satara,Ahmednagar,Jalgaon,Akola,Amravati,Delhi,New Delhi,Noida,Greater Noida,Ghaziabad,Gurugram,Gurgaon,Faridabad,Sonipat,Panipat,Karnal,Ambala,Bahadurgarh,Ahmedabad,Gandhinagar,Surat,Vadodara,Baroda,Rajkot,Bhavnagar,Jamnagar,Junagadh,Morbi,Vapi,Valsad,Navsari,Ankleshwar,Bharuch,Anand,Nadiad,Mehsana,Kalol,Sanand,Himmatnagar,Palanpur,Gandhidham,Bhuj,Mundra,Gondal,Jetpur,Wankaner,Halol,Umbergaon,Silvassa,Daman,Jaipur,Jodhpur,Udaipur,Kota,Ajmer,Bhiwadi,Bikaner,Alwar,Bhilwara,Kishangarh,Indore,Bhopal,Gwalior,Jabalpur,Ujjain,Dewas,Pithampur,Raipur,Bhilai,Bilaspur,Bengaluru,Bangalore,Mysuru,Mysore,Hubli,Hubballi,Belgaum,Belagavi,Mangalore,Mangaluru,Hosur,Chennai,Coimbatore,Madurai,Salem,Tiruppur,Erode,Tiruchirappalli,Trichy,Vellore,Sivakasi,Puducherry,Pondicherry,Hyderabad,Secunderabad,Warangal,Vijayawada,Visakhapatnam,Guntur,Nellore,Rajahmundry,Tirupati,Kochi,Cochin,Ernakulam,Thrissur,Kozhikode,Calicut,Kollam,Thiruvananthapuram,Trivandrum,Palakkad,Kannur,Kolkata,Howrah,Siliguri,Durgapur,Asansol,Haldia,Patna,Gaya,Muzaffarpur,Ranchi,Jamshedpur,Dhanbad,Bokaro,Bhubaneswar,Cuttack,Rourkela,Guwahati,Lucknow,Kanpur,Agra,Varanasi,Allahabad,Prayagraj,Meerut,Moradabad,Aligarh,Bareilly,Gorakhpur,Mathura,Firozabad,Saharanpur,Dehradun,Haridwar,Roorkee,Rudrapur,Kashipur,Haldwani,Chandigarh,Mohali,Panchkula,Ludhiana,Jalandhar,Amritsar,Patiala,Bathinda,Baddi,Parwanoo,Solan,Shimla,Jammu,Srinagar,Goa,Panaji,Margao,Vasco,Dubai,Sharjah,Abu Dhabi,Kathmandu,Dhaka,Colombo,Nairobi,London,Singapore".split(",").sort((a, b) => b.length - a.length);
const SURNAME = /\b(patel|shah|mehta|desai|joshi|sharma|gupta|agarwal|agrawal|aggarwal|jain|singh|kumar|verma|varma|yadav|mishra|pandey|tiwari|trivedi|bhatt|dave|parekh|parikh|modi|gandhi|thakkar|thakker|soni|panchal|prajapati|chauhan|solanki|rathod|parmar|makwana|vaghela|zala|jadeja|gohil|kapoor|khanna|malhotra|chopra|arora|bansal|goel|goyal|garg|mittal|singhal|khandelwal|maheshwari|reddy|rao|naidu|iyer|iyengar|nair|menon|pillai|pillay|das|dutta|ghosh|bose|banerjee|mukherjee|chatterjee|sen|roy|khan|sheikh|shaikh|ansari|qureshi|patil|pawar|kulkarni|deshpande|deshmukh|more|shinde|jadhav|kadam|gaikwad|chavan|sawant|naik|shetty|hegde|gowda|bhat|kamath|pai|d'?souza|fernandes|pereira|thomas|george|mathew|jacob|bhavsar|vora|vohra|kothari|doshi|sanghvi|zaveri|savla|gala|chheda|mistry|suthar|lakhani|savani|vekariya|kakadiya|dobariya|radadiya|ramani|gajera|borad|hirpara|kansara|darji|barot|raval|rawal|vyas|pandya|acharya|purohit|shukla|dubey|chaudhary|chaudhari|choudhary|chowdhury|bhai|ben|kaur|gill|sandhu|dhillon|bhatia|sethi|ahuja|tandon|saxena|srivastava|mathur|bhargava|rastogi)\b/i;
const HONOUR = /^(mr|mrs|ms|miss|dr|shri|sri|smt|er|ca|adv|prof|col|capt)\b\.?\s*/i;
const LABEL = /^(?:(?:m|mob|mobile|cell|ph|phone|tel|t|p|o|off|office|res|r|f|fax|e|email|e-mail|mail|w|web|website|add|address|contact|whatsapp|wa|gst|gstin|gst no|call)\b\s*(?:no\b\.?)?\s*[.:|\-]*\s*)+/i;

const letters = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const digits = (s: string) => s.replace(/\D/g, "");
// Letters that a camera confuses with digits, corrected only where a number is expected.
const asDigits = (s: string) => s.replace(/[oOQD]/g, "0").replace(/[lI|!]/g, "1").replace(/[sS]/g, "5").replace(/B/g, "8").replace(/[zZ]/g, "2");

function tidy(s: string) {
  const t = s.replace(/^[^\p{L}\p{N}(+]+|[^\p{L}\p{N}).]+$/gu, "").replace(/\s+/g, " ").trim();
  const l = t.replace(/[^A-Za-z]/g, "");
  if (l.length < 4 || l !== l.toUpperCase()) return t;
  // ALL CAPS is easier to read back as a name, but short forms like LLP or MD stay as they are.
  return t.replace(/[A-Za-z][A-Za-z']*/g, (w) => (/^(LLP|MD|CEO|CFO|CTO|COO|GM|AGM|DGM|VP|PVC|FRP|SMC|HDPE|PP|ABS|GIDC|MIDC|USA|UAE|II|III|HR|IT|QA|QC|R|D)$/.test(w) || (w.length <= 3 && !/[AEIOUY]/i.test(w)) ? w : w[0] + w.slice(1).toLowerCase()));
}

function findEmails(t: string): string[] {
  let s = t;
  if (/[@©]/.test(s)) {
    // An address has no spaces, so a gap inside one is a dot the camera missed.
    s = s.replace(LABEL, "").replace(/\s*([@©])\s*/g, "@").replace(/\s*\.?\s+(?=(?:com|co|in|net|org)\b(?!@))/gi, ".");
    s = s.replace(/^(\w+)\s(\w+@)/, "$1.$2");
  }
  s = s.replace(/\s*([@©])\s*/g, "@").replace(/\(at\)|\[at\]/gi, "@").replace(/\s*\.\s*(?=(?:com|co|in|net|org|biz|info)\b)/gi, ".").replace(/,(?=(?:com|co|in|net|org)\b)/gi, ".");
  s = s.replace(/\.c[o0]rn\b/gi, ".com").replace(/\.c0m\b/gi, ".com").replace(/\.con\b/gi, ".com");
  const out = s.match(/[A-Za-z0-9][A-Za-z0-9._%+-]*@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g) ?? [];
  return out.map((e) => {
    const [u, d] = e.toLowerCase().split("@");
    return `${u.replace(/^(?:e-?mail|mail)[:.-]*(?=.{3})/, "")}@${d.replace(/^(gmai[1i]?|grnail|gmall|gmaii|gmial|gmali|gmal|gma[1l]l|qmail)\./, "gmail.").replace(/^(yah00|yahoo0|yaho0)\./, "yahoo.").replace(/^(hotmai1|hotrnail)\./, "hotmail.")}`;
  });
}

type Num = { n: string; mobile: boolean; odd?: boolean };
function findPhones(raw: string): Num[] {
  if (/@|www\.|https?:/i.test(raw)) raw = raw.replace(/\S*@\S*|\S*www\.\S*|https?:\S*/gi, " ");
  const out: Num[] = [];
  // Fix look-alike letters only inside chunks that are mostly digits.
  let last = "";
  for (const piece of raw.split(/[,/|;&]|\bor\b|(?<=\d)\s{2,}/i)) {
    const part = piece.replace(/[0-9oOlISBQ+][0-9oOlISBQ .()-]{7,}/g, (c) => (digits(c).length >= 7 ? asDigits(c) : c));
    const isFax = /\bfax\b/i.test(part);
    for (const c of part.match(/\+?\(?\d[\d .()-]{4,}\d/g) ?? []) {
      let d = digits(c);
      const plus = c.trim().startsWith("+");
      if (isFax) continue;
      // Two mobiles printed with only a space between them.
      if (d.length === 20 && /^[6-9]/.test(d) && /^[6-9]/.test(d.slice(10))) { out.push({ n: `+91${d.slice(0, 10)}`, mobile: true }, { n: `+91${d.slice(10)}`, mobile: true }); continue; }
      if (d.length === 24 && d.startsWith("91") && d.slice(12).startsWith("91")) { out.push({ n: `+${d.slice(0, 12)}`, mobile: true }, { n: `+${d.slice(12)}`, mobile: true }); continue; }
      if (plus && !d.startsWith("91") && d.length >= 9 && d.length <= 15) { out.push({ n: `+${d}`, mobile: true }); continue; }
      d = d.replace(/^0091/, "91");
      // +91 (0) 98250 11111
      if (d.length === 13 && d.startsWith("910")) d = `91${d.slice(3)}`;
      if (/^910[6-9]\d{9}$/.test(d)) d = `91${d.slice(3)}`;
      // A digit was lost or doubled. Keep what was read, but ask for a second look.
      if (plus && d.startsWith("91") && d.length !== 12) { if (d.length > 9 && d.length < 15) out.push({ n: `+${d}`, mobile: false, odd: true }); continue; }
      if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
      if (d.length === 11 && d.startsWith("0") && /^0[6-9]\d{9}$/.test(d) && !/^0(79|80|22|11|33|44|40|20)/.test(d)) d = d.slice(1);
      if (d.length === 10 && /^[6-9]/.test(d)) { out.push({ n: `+91${d}`, mobile: !/^(79|80)\d{8}$/.test(d) || plus || !/^\(?0?(79|80)[)\s-]/.test(c.trim()) }); last = d; continue; }
      if ((d.length === 10 || d.length === 11 || d.length === 12) && (d.startsWith("0") || /^[1-5]/.test(d) || plus)) { out.push({ n: `+91${d.replace(/^0/, "")}`, mobile: false }); last = d; continue; }
    }
    // "98250 11111 / 22" means the second number ends in 22.
    const tail = part.trim().match(/^(\d{1,4})$/);
    if (tail && last) out.push({ n: `+91${last.replace(/^0/, "").slice(0, -tail[1].length)}${tail[1]}`, mobile: /^[6-9]\d{9}$/.test(last) });
  }
  return out;
}

function findGstin(t: string): string {
  const s = t.toUpperCase().replace(/[^A-Z0-9]/g, "");
  for (let i = 0; i + 15 <= s.length; i++) {
    const c = s.slice(i, i + 15).split("");
    const num = (k: number) => { c[k] = asDigits(c[k]); }, let_ = (k: number) => { c[k] = c[k].replace("0", "O").replace("1", "I").replace("5", "S").replace("8", "B"); };
    [0, 1, 7, 8, 9, 10].forEach(num); [2, 3, 4, 5, 6, 11].forEach(let_); if (c[13] === "2") c[13] = "Z";
    const g = c.join("");
    if (gstinOk(g)) return g;
  }
  return "";
}

// How much of the company's web name shows up in this line. "gajanancovers.com" against "GAJANAN COVERS".
function alike(line: string, domain: string) {
  const a = letters(line), b = letters(domain);
  if (a.length < 3 || b.length < 3) return 0;
  if (a.includes(b) || (b.includes(a) && a.length > 4)) return 1;
  let best = 0;
  for (let i = 0; i < b.length; i++) for (let j = i + 3; j <= b.length; j++) if (j - i > best && a.includes(b.slice(i, j))) best = j - i;
  const initials = line.split(/[^A-Za-z]+/).filter(Boolean).map((w) => w[0].toLowerCase()).join("");
  return Math.max(best / b.length, b.length >= 3 && initials.startsWith(b) ? 0.8 : 0);
}

// i, l and 1 look the same in print, and so do o and 0. This spells them alike so words can be compared.
const same = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "").replace(/[i1|j]/g, "l").replace(/0/g, "o").replace(/rn/g, "m");
const plain = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "");
// Respells `word` with the letters of `trusted` where the two differ only by look-alikes.
function respell(word: string, trusted: string): string {
  const w = same(word), t = same(trusted), p = plain(trusted);
  if (w.length < 4 || w.length !== word.length || t.length !== p.length) return word;
  const at = t.indexOf(w);
  if (at >= 0) return p.slice(at, at + w.length);
  const back = w.indexOf(t);
  return back >= 0 && t.length >= 4 ? word.slice(0, back) + p + word.slice(back + t.length) : word;
}
const FIRM_WORDS = "industries enterprises polymers plastics traders trading exports imports products agencies associates solutions systems technologies engineers engineering machinery machines moulding chemicals packaging international manufacturers hardware sanitary ceramics composites fittings infrastructure constructions construction builders developers brothers electricals healthcare distributors suppliers services fabricators ventures holdings drainage bathware corporation company private limited".split(" ");
// How many letters differ between two words, counting one too many or one too few as a single slip.
function slips(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; }
  return row[b.length];
}
// The company, person, email and website on a card usually repeat each other. Use that to settle unclear letters.
function agree(c: Card, lines: L[]) {
  const flag = (f: string) => { if (!c.check.includes(f)) c.check.push(f); };
  // Capital I and small l are the same stroke in many fonts: "AI Noor" is "Al Noor".
  const firm = c.company.replace(/\bAI(?= [A-Z][a-z])/g, "Al").replace(/\bL[A-Za-z1]d\b/g, "Ltd").replace(/([a-z]{2})['`.]([A-Z])/g, "$1 $2").replace(/([a-z])([A-Z][a-z]{3,})/g, (m, a, b, at, all) => (all.length > 12 ? `${a} ${b}` : m));
  c.company = firm.split(" ").map((w) => {
    const l = w.toLowerCase(), hit = l.length > 6 && /^[a-z]+$/.test(l) && !FIRM_WORDS.includes(l) ? FIRM_WORDS.find((x) => x.length === l.length && slips(x, l) === 1) : undefined;
    if (!hit) return w;
    flag("company"); return w[0] + hit.slice(1);
  }).join(" ");
  const site = c.website.replace(/^www\./, "");
  // One letter off from the company's own web address: ask, rather than guess which is right.
  const h0 = same((site || (/gmail|yahoo|hotmail|outlook|rediff/.test(c.email) ? "" : c.email.split("@")[1] ?? "")).split(".")[0]), f0 = same(firm).slice(0, h0.length);
  if (h0.length > 5 && f0.length === h0.length) { let d = 0; for (let i = 0; i < h0.length; i++) if (h0[i] !== f0[i]) d++; if (d > 0 && d < 3) flag("company"); }
  // A letter missing or added in the domain, "malabarbulders" beside Malabar Builders.
  if (h0.length > 7 && c.email && !/gmail|yahoo|hotmail|outlook|rediff/.test(c.email)) {
    const m = same(c.email.split("@")[1].split(".")[0]), f = same(firm), near = (n: number) => f.length >= n && slips(m, f.slice(0, n)) === 1;
    if (!f.startsWith(m) && (near(m.length + 1) || near(m.length - 1))) { flag("email"); if (site) flag("website"); }
  }
  let mail = c.email;
  if (!mail && c.website.startsWith("www")) {
    // The @ was read as another letter: "infogeasterninfra.com".
    const h = same(site.split(".")[0]);
    for (const l of lines) {
      if (/www/i.test(l.clean)) continue;
      const t = l.clean.replace(LABEL, "").split(" ").pop() ?? "", k = same(t).indexOf(h);
      if (k < 3 || h.length < 4) continue;
      let u = t.slice(0, k).toLowerCase().replace(/[^a-z0-9._-]+$/, "");
      if (/^(info|sales|contact|admin|office|mail|enquiry|export|purchase|marketing)./.test(u)) u = u.match(/^(info|sales|contact|admin|office|mail|enquiry|export|purchase|marketing)/)![0];
      mail = `${u}@${site}`; flag("email"); l.used = true; break;
    }
  }
  if (mail) {
    let [u, d] = mail.split("@");
    const free = /^(gmail|yahoo|hotmail|outlook|rediffmail|live|icloud|ymail)\./.test(d), dot = d.indexOf("."), h = d.slice(0, dot), tld = d.slice(dot);
    if (!free) {
      const better = respell(h, firm);
      if (site && same(site) === same(d) && site.length >= d.length) d = plain(better) === plain(h) && site.split(".")[0] !== h && respell(h, site.split(".")[0]) !== h && !plain(firm).includes(h) ? site : better + tld;
      else d = better + tld;
      if (site && same(site.split(".")[0]) !== same(d.split(".")[0])) flag("email");
    } else u = respell(u.replace(/\d+$/, ""), firm) + (u.match(/\d+$/)?.[0] ?? "");
    for (const w of c.name.split(/\s+/)) if (w.length > 3) u = u.split(".").map((x) => (same(x) === same(w) ? plain(w) : x)).join(".");
    // An envelope symbol read as a letter in front of the person's own name.
    const first = c.name.split(/\s+/).map(plain).find((w) => w.length > 2);
    if (first && u.slice(1).startsWith(first) && !u.startsWith(first)) u = u.slice(1);
    // A phone or mail symbol read as a stray first letter: "8.ludhianarubber".
    if (/^[a-z0-9]\.(info|sales|contact|admin|office|enquiry|export|purchase|marketing)$/.test(u) || (/^[a-z0-9]\./.test(u) && plain(firm).startsWith(u.slice(2, 8)))) u = u.slice(2);
    else if (/^[a-z0-9]/.test(u) && !plain(firm).startsWith(u.slice(0, 4)) && u.length > 8 && plain(firm).startsWith(u.slice(1, 8))) u = u.slice(1);
    if (/[a-z]o\d|\do$/.test(u)) flag("email");
    c.email = `${u}@${d}`;
  }
  if (site) {
    const h = site.split(".")[0], rest = site.slice(h.length), md = c.email.split("@")[1] ?? "";
    const next = md && same(md) === same(site) ? md : respell(h, firm) + rest;
    c.website = (c.website.startsWith("www.") ? "www." : "") + next;
  }
}

type L = Line & { clean: string; used: boolean; side: number };
export function toCard(sides: Line[][]): Card {
  const lines: L[] = sides.flatMap((s, side) => join(s).map((l) => ({ ...l, clean: l.text.replace(/\s+/g, " ").trim(), used: false, side })));
  const card: Card = { ...EMPTY, phones: [], check: [], all: lines.map((l) => l.clean).filter((t) => t.length > 1) };
  if (!lines.length) return card;
  const sure = (f: string, c: number) => { if (c < 0.9 && !card.check.includes(f)) card.check.push(f); };
  const big = Math.max(...lines.map((l) => l.h));

  // Email, web, GSTIN and phones have a shape of their own, so they go first.
  for (const l of lines) {
    const e = findEmails(l.clean);
    if (e.length) { l.used = true; if (!card.email) { card.email = e[0]; sure("email", l.conf); } }
    const w = l.clean.replace(/\b[A-Za-z:]{1,4}www(?=[.,])/i, "www").replace(/\s*\.\s*/g, ".").replace(/\S+@\S+/g, " ").match(/(?:https?:\/\/)?(?:www[.,])?[A-Za-z0-9-]{2,}(?:\.[A-Za-z0-9-]+)*\.(?:com|in|net|org|biz|info|co|io|ae|shop|store)(?:\.[a-z]{2})?(?:\/\S*)?/i);
    if (w && (/www|http/i.test(w[0]) || !/\s/.test(l.clean.replace(LABEL, "").trim()) || w[0].length > l.clean.length * 0.6)) { l.used = true; if (!card.website || (/www/i.test(w[0]) && !/^www/.test(card.website))) { card.website = w[0].toLowerCase().replace(/^https?:\/\//, "").replace(/^www,/, "www.").replace(/\/$/, ""); sure("website", l.conf); } }
    if (!card.gstin) { const g = /gst|\d{2}[A-Z0-9]{10,}/i.test(l.clean) ? findGstin(l.clean.replace(/^.*?gst(?:in)?(?:\s*no)?[\s.:-]*/i, "")) || findGstin(l.clean) : ""; if (g) { card.gstin = g; l.used = true; } }
  }
  const nums: (Num & { conf: number; h: number })[] = [];
  for (const l of lines) {
    if (/gst|\bcin\b|\bpan\b/i.test(l.clean) && l.used) continue;
    const f = findPhones(l.clean);
    if (f.length) {
      f.forEach((x) => nums.push({ ...x, conf: l.conf, h: l.h }));
      if (letters(l.clean.replace(LABEL, "")).length < 8 || digits(l.clean).length > letters(l.clean).length) l.used = true;
    }
  }
  const uniq = nums.filter((x, i) => nums.findIndex((y) => y.n === x.n) === i).sort((a, b) => Number(b.mobile) - Number(a.mobile));
  card.phones = uniq.slice(0, 4).map((x) => x.n);
  if (uniq.length) sure("phones", uniq.some((x) => x.odd) ? 0 : Math.min(...uniq.slice(0, 2).map((x) => x.conf - 0.02)));

  const mailHost = card.email.split("@")[1] ?? "", freeMail = /gmail|yahoo|hotmail|outlook|rediff|live\.|icloud|ymail/.test(mailHost);
  const host = (card.website.replace(/^www\./, "") || (freeMail ? "" : mailHost)).split(".")[0];
  const user = card.email.split("@")[0] ?? "";
  const open = () => lines.filter((l) => !l.used && letters(l.clean).length > 1);
  const isPlace = (t: string) => /\b[1-9]\d{2}\s?-?\d{3}\b/.test(t) || (PLACE.test(t) && (/\d|,|-/.test(t) || /\b(road|marg|nagar|gidc|midc|estate|near|opp|floor|plot|highway|street|lane|dist|tal)\b/i.test(t)));

  // Company: trade words, big letters, and a match with the web or mail address.
  const firm = open().filter((l) => !isPlace(l.clean) || alike(l.clean, host) > 0.7).map((l) => {
    const t = l.clean, words = t.split(" ").length;
    let s = 0;
    if (/\b(pvt|private|ltd|limited|llp|inc|corporation|industries|enterprises?)\b/i.test(t)) s += 5;
    else if (FIRM.test(t)) s += 3;
    if (host) s += alike(t, host) * 5;
    if (freeMail && letters(user).length > 5) s += alike(t, user) > 0.7 && FIRM.test(t) ? 1.5 : 0;
    s += (l.h / big) * 2.5;
    if (words > 6 || t.length > 48) s -= 4;
    if (/^(manufacturers?|mfg|mfrs|dealers?|suppliers?|exporters?|importers?|an? iso|deals? in|specialists?|all kinds|wholesalers?|stockists?|traders? of|we )/i.test(t) || /\b(of|in all|kinds?|types?|iso|certified|quality|since|your)\b/i.test(t)) s -= 5;
    if (ROLE.test(t) && !/\b(pvt|ltd|llp)\b/i.test(t)) s -= 3;
    if (HONOUR.test(t) && !FIRM.test(t)) s -= 4;
    if (letters(t).length < 3) s -= 4;
    if (/www|https?:/i.test(t)) s -= 9;
    if (l.side) s -= 0.5;
    return { l, s };
  }).sort((a, b) => b.s - a.s);
  if (firm[0] && firm[0].s >= 3) {
    const f = firm[0].l;
    f.used = true;
    let name = f.clean;
    // "GAJANAN" over "POLYMERS PVT. LTD." is one name on two lines: same size, same edge, close together.
    const titled = (l: L) => lines.some((r) => ROLE.test(r.clean) && r.clean.length < 40 && r.y > l.y && r.y - l.y < (r.h + l.h) * 1.4 && r.x < l.x + l.w && r.x + r.w > l.x);
    // Up to three lines: "TIWARI" / "HARDWARE" / "STORES".
    let block = { x: f.x, w: f.w, y: f.y, y2: f.y };
    for (let k = 0; k < 2; k++) {
      const mate = open().filter((l) => {
        const edge = Math.min(Math.abs(l.x - block.x), Math.abs(l.x + l.w - block.x - block.w), Math.abs(l.x + l.w / 2 - block.x - block.w / 2));
        const gap = Math.min(Math.abs(l.y - block.y), Math.abs(l.y - block.y2));
        return l.side === f.side && Math.min(l.h, f.h) / Math.max(l.h, f.h) > 0.74 && gap < Math.max(l.h, f.h) * 1.7 && edge < f.h * 1.3 && !titled(l) && (FIRM.test(l.clean) || !HONOUR.test(l.clean))
          && !isPlace(l.clean) && l.clean.split(" ").length <= 4 && !/\d|\b(of|in|iso|quality|since|certified|manufacturers?|dealers?)\b/i.test(l.clean) && !(ROLE.test(l.clean) && !FIRM.test(l.clean));
      }).sort((p, q) => Math.abs(p.y - f.y) - Math.abs(q.y - f.y))[0];
      if (!mate) break;
      mate.used = true;
      name = mate.y > block.y ? `${name} ${mate.clean}` : `${mate.clean} ${name}`;
      block = { ...block, y: Math.min(block.y, mate.y), y2: Math.max(block.y2, mate.y), x: Math.min(block.x, mate.x), w: Math.max(block.x + block.w, mate.x + mate.w) - Math.min(block.x, mate.x) };
    }
    card.company = tidy(name);
    sure("company", Math.min(f.conf, firm[0].s < 4.5 ? 0.8 : 1));
  } else if (host && !freeMail) { card.company = host[0].toUpperCase() + host.slice(1); card.check.push("company"); }

  // Person: a short line of plain words, near the job title, often echoed in the mail address.
  const roleLines = open().filter((l) => ROLE.test(l.clean) && l.clean.length < 50 && !isPlace(l.clean) && !/\b(of|all|kinds|manufacturer|exporter|supplier)s?\b/i.test(l.clean.replace(/head of|chief of|director of|manager of/i, "")));
  const person = open().filter((l) => !isPlace(l.clean)).map((l) => {
    const cut = l.clean.replace(HONOUR, "").split(/\s*[(|]|\s-\s|,\s*/)[0].trim(), ws = cut.split(/\s+/);
    let s = 0;
    if (/\d/.test(cut) || /[@:/]/.test(cut)) s -= 6;
    if (ws.length >= 2 && ws.length <= 4) s += 2; else if (ws.length === 1) s += letters(cut).length > 2 ? 0.2 : -4; else s -= 4;
    if (HONOUR.test(l.clean)) s += 4;
    if (SURNAME.test(cut)) s += 3;
    if (/\w(bhai|ben|kumar|lal)\b/i.test(cut)) s += 2;
    if (user && !/^(info|sales|contact|admin|office|mail|enquiry|marketing|export|purchase|accounts)/.test(user)) s += Math.max(...ws.map((w) => (letters(w).length > 2 && letters(user).includes(letters(w)) ? 3 : 0)));
    if (roleLines.some((r) => r !== l && r.side === l.side && r.y > l.y && r.y - l.y < (r.h + l.h) * 1.9 && Math.abs(r.x + r.w / 2 - l.x - l.w / 2) < Math.max(r.w, l.w))) s += 3;
    if (FIRM.test(cut)) s -= 4;
    if (ROLE.test(cut)) s -= 5;
    if (PLACE.test(cut) || CITIES.some((c) => c.toLowerCase() === cut.toLowerCase())) s -= 3;
    if (/\b(of|in|and|for|the|your|we|our|iso|quality|since|all|manufacturers?|dealers?)\b/i.test(cut)) s -= 4;
    s += (l.h / big) * 1.5;
    if (l.side) s -= 0.5;
    return { l, s, cut };
  }).sort((a, b) => b.s - a.s);
  if (person[0] && person[0].s >= 3) {
    // No name starts with a small letter, so "lyer" is "Iyer".
    card.name = tidy(person[0].cut).replace(/\bl(?=[a-z])/g, "I"); person[0].l.used = true;
    sure("name", Math.min(person[0].l.conf, person[0].s < 4.5 ? 0.8 : 1));
    const rest = person[0].l.clean.replace(HONOUR, "").slice(person[0].cut.length).replace(/^[\s(|,-]+|[)\s]+$/g, "");
    if (rest && ROLE.test(rest)) card.role = tidy(rest);
  }
  if (!card.role && roleLines.length) {
    const y = person[0]?.l.y ?? 0;
    const r = roleLines.filter((l) => !l.used).sort((a, b) => Math.abs(a.y - y) - Math.abs(b.y - y))[0];
    if (r) { r.used = true; card.role = tidy(r.clean.replace(/^[(]|[)]$/g, "")); sure("role", r.conf); }
  }

  // Address: every line with a place word, a PIN code or a city, plus lines caught between them.
  const spots = lines.filter((l) => (!l.used || isPlace(l.clean)) && (isPlace(l.clean) || (PLACE.test(l.clean) && !FIRM.test(l.clean)) || (CITIES.some((c) => new RegExp(`\\b${c}\\b`, "i").test(l.clean)) && !l.used)) && !findEmails(l.clean).length && findPhones(l.clean).length === 0);
  if (spots.length) {
    const side = spots[0].side, a = spots.filter((l) => l.side === side);
    const lo = Math.min(...a.map((l) => l.y)), hi = Math.max(...a.map((l) => l.y)), left = Math.min(...a.map((l) => l.x)), right = Math.max(...a.map((l) => l.x + l.w));
    const keep = lines.filter((l) => a.includes(l) || (!l.used && l.side === side && l.y > lo && l.y < hi && l.x < right && l.x + l.w > left));
    // The first line of an address is often just a survey or plot number and a locality.
    for (let top = keep[0]; top;) {
      const up = lines.filter((l) => !l.used && l.side === side && !keep.includes(l) && l.y < top.y && top.y - l.y < top.h * 1.9 && Math.abs(l.x - top.x) < top.h * 1.5 && l.h < top.h * 1.35 && /,/.test(l.clean) && !findEmails(l.clean).length && !findPhones(l.clean).length).pop();
      if (!up) break;
      keep.unshift(up); top = up;
    }
    keep.forEach((l) => { l.used = true; });
    card.address = keep.map((l) => l.clean.replace(/^(?:add|address|office|off|factory|works|regd\.? office)\b\s*[.:-]+\s*/i, "")).join(", ").replace(/,\s*,/g, ",").replace(/\s+,/g, ",").replace(/[,.\s]+$/, "").replace(/^[^\p{L}\p{N}#]+/u, "");
    sure("address", Math.min(...keep.map((l) => l.conf)));
  }
  const hay = card.address || lines.map((l) => l.clean).join(" , ");
  // The town is usually the last place named.
  let at = -1;
  for (const c of CITIES) { const m = [...hay.matchAll(new RegExp(`\\b${c}\\b`, "gi"))].pop(); if (m && m.index > at && !CITIES.some((o) => o !== c && o.includes(c) && new RegExp(`\\b${o}\\b`, "i").test(hay) && hay.toLowerCase().indexOf(o.toLowerCase()) <= m.index && hay.toLowerCase().indexOf(o.toLowerCase()) + o.length >= m.index + c.length)) { at = m.index; card.city = c; } }
  agree(card, lines);
  if (!card.name) card.check.push("name");
  if (!card.phones.length) card.check.push("phones");
  return card;
}

// Puts pieces of the same printed line back together when the gap between them is small.
function join(s: Line[]): Line[] {
  const out: Line[] = [];
  for (const l of [...s].sort((a, b) => a.x - b.x)) {
    const p = out.find((o) => Math.abs(o.y - l.y) < Math.min(o.h, l.h) * 0.45 && Math.max(o.h, l.h) / Math.min(o.h, l.h) < 1.5 && l.x - (o.x + o.w) < Math.min(o.h, l.h) * 1.1 && l.x - (o.x + o.w) > -Math.min(o.h, l.h));
    if (p) { p.text += ` ${l.text}`; p.conf = Math.min(p.conf, l.conf); p.w = l.x + l.w - p.x; p.h = Math.max(p.h, l.h); } else out.push({ ...l });
  }
  return out.sort((a, b) => a.y - b.y || a.x - b.x);
}
