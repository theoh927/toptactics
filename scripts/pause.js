// Take one kind of answer off the live site while it is being fixed, or put it back. Then commit status.json and push.
//   node scripts/pause.js 2 "We are double-checking our 2-point numbers. Everything else is up to date."
//   node scripts/pause.js off
const fs = require('fs'), a = process.argv.slice(2), S = JSON.parse(fs.readFileSync('status.json')); if (!a.length) { console.log(S); process.exit() }
if (a[0] === 'off') { S.note = ''; S.pause = [] } else { const n = a.length > 1 ? a.pop() : S.note; for (const x of a) if (!/^(4|2|pen|clock|\d{4}_.+|\d+-.+)$/.test(x)) throw Error('Pause 4, 2, pen, clock or the id of one play'); S.pause = [...new Set([...S.pause, ...a])]; S.note = n }
fs.writeFileSync('status.json', JSON.stringify(S) + '\n'); console.log(S);
