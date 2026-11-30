// Converts the policy .docx files into structured JSON used by the legal pages.
// Run from the site folder: node scripts/legal.mjs <privacy.docx> <terms.docx>
import fs from 'node:fs';
import zlib from 'node:zlib';

function readDocXml(file) {
  const buf = fs.readFileSync(file);
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  let p = buf.readUInt32LE(eocd + 16);
  const count = buf.readUInt16LE(eocd + 10);
  for (let i = 0; i < count; i++) {
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20);
    const nlen = buf.readUInt16LE(p + 28), xlen = buf.readUInt16LE(p + 30), clen = buf.readUInt16LE(p + 32);
    const lho = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nlen);
    if (name === 'word/document.xml') {
      const start = lho + 30 + buf.readUInt16LE(lho + 26) + buf.readUInt16LE(lho + 28);
      const data = buf.subarray(start, start + csize);
      return (method === 8 ? zlib.inflateRawSync(data) : data).toString('utf8');
    }
    p += 46 + nlen + xlen + clen;
  }
  throw new Error('document.xml not found in ' + file);
}

const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Returns { style, html, plain, allBold }
function para(xml) {
  const style = (xml.match(/<w:pStyle w:val="([^"]+)"/) || [])[1] || '';
  let html = '', plain = '', boldChars = 0, chars = 0;
  for (const r of xml.matchAll(/<w:r[ >][\s\S]*?<\/w:r>/g)) {
    const bold = /<w:b\/>|<w:b w:val="(1|true)"\/>/.test(r[0]);
    const t = [...r[0].matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>|<w:tab\/>|<w:br\/>/g)]
      .map((x) => (x[1] !== undefined ? decode(x[1]) : x[0] === '<w:br/>' ? '\n' : '\t'))
      .join('');
    if (!t) continue;
    plain += t;
    const n = t.replace(/\s/g, '').length;
    chars += n;
    if (bold) boldChars += n;
    const h = esc(t).replace(/\n/g, '<br />').replace(/\s*\t[\s\t]*| {3,}/g, ' &nbsp;·&nbsp; ');
    html += bold && t.trim() ? `<strong>${h}</strong>` : h;
  }
  html = html.replace(/<\/strong><strong>/g, '').trim();
  return { style, html, plain: plain.trim(), allBold: chars > 0 && boldChars === chars };
}

const slug = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const linkify = (h) =>
  h
    .replace(/\b([\w.+-]+@[\w-]+\.[\w.]+)\b/g, '<a href="mailto:$1">$1</a>')
    .replace(/\((\d{3})\) (\d{3})-(\d{4})/g, '<a href="tel:+1$1$2$3">($1) $2-$3</a>');

function convert(file) {
  const xml = readDocXml(file);
  const body = xml.slice(xml.indexOf('<w:body>'));
  const blocks = [];
  // walk top-level paragraphs and tables in order
  for (const m of body.matchAll(/<w:tbl>[\s\S]*?<\/w:tbl>|<w:p[ >][\s\S]*?<\/w:p>/g)) {
    if (m[0].startsWith('<w:tbl>')) {
      const rows = [...m[0].matchAll(/<w:tr[ >][\s\S]*?<\/w:tr>/g)].map((tr) =>
        [...tr[0].matchAll(/<w:tc>[\s\S]*?<\/w:tc>/g)].map((tc) =>
          [...tc[0].matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)].map((p) => para(p[0]).html.replace(/<\/?strong>/g, '')).filter(Boolean).join('<br />')
        )
      );
      blocks.push({ type: 'table', head: rows[0], rows: rows.slice(1) });
      continue;
    }
    const p = para(m[0]);
    if (!p.plain) continue;
    const isH1 = p.style === 'Heading1' || (p.allBold && /^\d+\.\s/.test(p.plain));
    const isH2 = p.style === 'Heading2' || (p.allBold && /^\d+\.\d+\s/.test(p.plain));
    if (isH1) blocks.push({ type: 'h2', text: p.plain, id: slug(p.plain) });
    else if (isH2) blocks.push({ type: 'h3', text: p.plain, id: slug(p.plain) });
    else if (/^\([a-z]{1,4}\)\s/.test(p.plain)) {
      const last = blocks[blocks.length - 1];
      const item = linkify(p.html.replace(/^\(([a-z]{1,4})\)\s*/, '<span class="legal-marker">($1)</span> '));
      if (last && last.type === 'list') last.items.push(item);
      else blocks.push({ type: 'list', items: [item] });
    } else blocks.push({ type: 'p', html: linkify(p.html) });
  }
  // first 3 paragraphs: title, company, website -> metadata
  const [title, company] = blocks.splice(0, 3);
  return { title: title.html.replace(/<\/?strong>/g, ''), company: company.html, blocks };
}

const [privacy, terms] = process.argv.slice(2);
fs.mkdirSync('src/data', { recursive: true });
for (const [name, file] of [['privacy', privacy], ['terms', terms]]) {
  const doc = convert(file);
  fs.writeFileSync(`src/data/${name}.json`, JSON.stringify(doc, null, 2));
  const types = doc.blocks.reduce((a, b) => ((a[b.type] = (a[b.type] || 0) + 1), a), {});
  console.log(name, doc.title, JSON.stringify(types));
}
