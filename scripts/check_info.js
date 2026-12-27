// Is every page explained? Run it any time:  node scripts/check_info.js   Add  list  to see where everything is
// Fails if a page has no "What is this page?", or if an explanation is written but never shown
const fs = require('fs'), INFO = require('../info.js'), src = fs.readFileSync('src/app.html', 'utf8'), bad = [];
const code = { 'src/app.html': src }; for (const f of ['app.js', 'more.js', 'tools.js', 'two.js', 'flags.js', 'team.js', 'home.js', 'live.js', 'career.js', 'swings.js', 'strip.js', 'burns.js', 'burns.js', 'scripts/two_page.js', 'scripts/acc_page.js', 'scripts/trend_page.js']) code[f] = fs.readFileSync(f, 'utf8');
const at = {}, page = {}; for (const [f, s] of Object.entries(code)) { for (const m of s.matchAll(/\[\[i:(\w+)\]\]|INFO\.at\('(\w+)'\)/g)) (at[m[1] || m[2]] ??= []).push(f); for (const m of s.matchAll(/\[\[page:(\w+)\]\]|INFO\.page\('(\w+)'/g)) (page[m[1] || m[2]] ??= []).push(f) }
// a lesson is already the answer to a question. The penalties page opens its own, longer explanation
// sections of Penalties and the 2-point view share a button that follows what is open
for (const v of fs.readFileSync('flags.js', 'utf8').match(/VW = \[(.*?)\]/)[1].match(/\w+/g).concat('one')) if (v !== 'about') page['pd_' + v] = ['flags.js']; page.lab2 = ['app.js'];
const own = { lesson: 'each one answers its own title', penalties: 'has its own' };
for (const [, id] of src.matchAll(/<section id="(\w+)"/g)) if (!page[id] && !own[id]) bad.push(`the ${id} page has no "What is this page?"`);
if (!src.includes('id="ab-b"')) bad.push('the penalties page lost its "What is this page?"');
if (/class="ib"/.test(src)) bad.push('src/app.html has an icon typed by hand. Use [[i:name]]');
for (const [n, have, used] of [['icon', INFO.D, at], ['page', INFO.W, page]]) { for (const k in have) if (!used[k]) bad.push(`${n} explanation "${k}" is never shown`); for (const k in used) if (!have[k]) bad.push(`${n} "${k}" is used but not written`) }
for (const [k, d] of Object.entries(INFO.D)) if (d[1].length > 420) bad.push(`"${k}" is too long for a small popup`);
for (const t of [...Object.values(INFO.W), ...Object.values(INFO.D).map(d => `href="${d[2] || '/'}"`)]) for (const [, u] of t.matchAll(/href="(\/[^"#]*)/g)) if (!['', '.html', 'index.html'].some(x => u === '/' || fs.existsSync('.' + u + x) && fs.statSync('.' + u + x).isFile())) bad.push('dead link ' + u);
if (process.argv[2] === 'list') { console.log('Pages:', Object.keys(page).join(', ')); for (const k in at) console.log(`${INFO.D[k]?.[0]}  (${k}): ${[...new Set(at[k])].join(', ')}`) }
if (bad.length) { console.error(bad.join('\n')); process.exit(1) } console.log(`${Object.keys(page).length + 1} page explanations and ${Object.keys(INFO.D).length} icon explanations, all in place`);
