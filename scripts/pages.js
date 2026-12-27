// Builds every page of the site from src/app.html. Run from the project folder after the data is ready:  node scripts/pages.js
// Each page gets its own address, title and description, and only its own section, so search engines see one topic per page.
const fs=require('fs'),crypto=require('crypto'),SITE='https://thetoptactics.com';
const INFO=require('../info.js'),src=fs.readFileSync('src/app.html','utf8').replace(/\[\[i:(\w+)\]\]/g,(m,k)=>INFO.at(k)).replace(/\[\[page:(\w+)\]\]/g,(m,k)=>INFO.page(k)),T=JSON.parse(fs.readFileSync('src/pages.json')),TEAM=require('../team.js'),TP=JSON.parse(fs.readFileSync('teampages.json'));
const esc=s=>String(s).replace(/&(?!#?\w+;)/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),plain=h=>h.replace(/<[^>]+>/g,' ').replace(/&times;/g,'x').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
const ver=f=>crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex').slice(0,8);
const mi=src.indexOf('<main class="w">')+'<main class="w">'.length,fi=src.indexOf('<footer',mi),main=src.slice(mi,fi),first=main.indexOf('<section '),lead=main.slice(0,first);
require('./two_points.js')();const S={};for(const x of main.slice(first).split(/(?=<section id=")/)){const id=x.match(/^<section id="(\w+)"/)[1];S[id]=x.trim()}
S.accuracy=S.accuracy.replace('<div id="acc"></div>',()=>require('./acc_page.js')(JSON.parse(fs.readFileSync('accuracy.json'))));
const CA=require('../career.js'),CD=require('./careers.js')();S.careers=S.careers.replace('class="crl"></ol>',()=>'class="crl">'+CA.list(CD,false,'bold')+'</ol>');S.learn=S.learn.replace('<div id="wt2"></div>',()=>require('./two_page.js')());
S.trend=S.trend.replace('<div id="cmb"></div>',()=>require('./trend_page.js')());
{const J=f=>JSON.parse(fs.readFileSync(f));S.home=require('../home.js').html({acc:J('accuracy.json'),n:J('season.json').weeks.reduce((a,w)=>a+J(`weeks/${w}.json`).length,0)})}
let head=src.slice(0,mi),foot=src.slice(fi);
const views=JSON.stringify({titles:Object.fromEntries(Object.entries(T).map(([k,v])=>[k,v[0]])),sections:S});fs.writeFileSync('views.json',views);
const stamp=h=>h.replace(/(src|href)="([\w.-]+\.(?:js|css))(?:\?v=[^"]*)?"/g,(m,a,f)=>`${a}="${f}?v=${f==='app.js'?APP:ver(f)}"`),app=(fs.writeFileSync('team.js',fs.readFileSync('team.js','utf8').replace(/(teampages\.json\?v=)\w+/,'$1'+ver('teampages.json'))),fs.readFileSync('app.js','utf8')).replace(/views\.json\?v=\w+/,'views.json?v='+ver('views.json')).replace(/careers\.json\?v=\w+/,'careers.json?v='+ver('teams/careers.json')).replace(/CPAGE=\[[^\]]*\]/,()=>'CPAGE='+JSON.stringify([...new Set([...CD.now.map(CA.slug),...(fs.existsSync('coaches')?fs.readdirSync('coaches').map(f=>f.replace('.html','')).filter(x=>x!=='index'):[])])]));fs.writeFileSync('app.js',app);const APP=ver('app.js');
const day=new Date().toISOString().slice(0,10),urls=[];
function page(file,url,[title,desc],id,html,index=true){const full=title.includes('Top Tactics')?title:title+' | Top Tactics';
 const h=`<title>${esc(full)}</title>\n<meta name="description" content="${esc(desc)}">\n<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">${index?`<link rel="canonical" href="${SITE+url}"><meta property="og:url" content="${SITE+url}">`:'<meta name="robots" content="noindex">'}`;
 const wait=['lab','live','calls','you','twopt'].includes(id),out=stamp(head.replace('<!--HEAD-->',h)+(wait?lead:lead.replace('<p id="load"','<p id="load" hidden'))+(html||S[id])+'\n'+foot).replace(wait?/^$/:new RegExp(`(<section id="${id}"[^>]*?) hidden`),'$1');
 fs.mkdirSync(require('path').dirname(file),{recursive:true});if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==out)fs.writeFileSync(file,out);if(index)urls.push(url)}
const F={live:'live',calls:'calls',lab:'fourth-down',worst:'worst-calls',averages:'averages',twopt:'two-point',overtime:'overtime',clock:'end-of-half',penalties:'penalties',timeouts:'timeouts',math:'math',tested:'what-matters',accuracy:'accuracy',trend:'coaches-and-the-math',swings:'biggest-flags'};
page('index.html','/',T.home,'home');
for(const [id,f] of Object.entries(F))page(f+'.html','/'+f,T[id],id);
page('record.html','/record',T.you,'you',null,false);
page('teams/index.html','/teams/',T.coaches,'coaches');page('learn/index.html','/learn/',T.learn,'learn');
// one page per lesson
const L=S.learn.split(/(?=<details id="learn-)/).slice(1).map(x=>{let n=0,e=0;for(const m of x.matchAll(/<(\/?)details\b[^>]*>/g)){n+=m[1]?-1:1;if(!n){e=m.index;break}}const y=x.slice(0,e),m=y.match(/^<details id="learn-(\w+)"[^>]*data-l="(\d)"[^>]*><summary>(.*?)<\/summary>/);return{id:m[1],l:m[2],q:m[3],b:y.slice(m[0].length)}});
for(const x of L){const t=plain(x.b),d=t.length>155?t.slice(0,t.lastIndexOf(' ',152)).replace(/[,.;:]$/,'')+'...':t;
 page(`learn/${x.id}.html`,'/learn/'+x.id,[plain(x.q),d],'lesson',S.lesson.replace('<div id="ls-b"></div>',`<div id="ls-b"><h2>${x.q}</h2><div class="ls">${x.b.replace(/ id="[^"]*"/g,'')}</div></div>`))}
// one page per team
for(const tm of TEAM.LIVE){const d=TP.teams[tm];page(`teams/${TEAM.SLUG[tm]}.html`,'/teams/'+TEAM.SLUG[tm],TEAM.meta(d,TP),'team',`<section id="team" data-tm="${tm}" hidden>${TEAM.html(d,TP)}</section>`)}
// one page per coach: everyone coaching this season, and anyone who already has a page
const CP=[...new Set([...CD.now,...(fs.existsSync('coaches')?fs.readdirSync('coaches'):[]).map(f=>CA.find(CD,f.replace('.html',''))).filter(Boolean)])];
page('coaches/index.html','/coaches/',T.careers,'careers');for(const c of CP)page(`coaches/${CA.slug(c)}.html`,CA.link(c),CA.meta(c,CD),'career',`<section id="career" data-c="${CA.slug(c)}" hidden>${CA.html(c,CD)}</section>`);
page('404.html','/404',['Page not found','That page does not exist.'],'x404','<section id="x404" hidden><h2>That page is not here</h2><p class="gap">It may have moved. Try <a href="/calls">this season\'s calls</a>, the <a href="/fourth-down">4th down calculator</a> or <a href="/learn/">the lessons</a>.</p></section>',false);
fs.writeFileSync('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>`<url><loc>${SITE+u}</loc></url>`).join('\n')+'\n</urlset>\n');
// open pages compare this with the one they started on, so nobody keeps looking at old numbers
{const s=JSON.parse(fs.readFileSync('status.json')),b=crypto.createHash('md5').update(fs.readFileSync('index.html')).update(APP).update(ver('season.json')+ver('accuracy.json')).digest('hex').slice(0,8);if(s.build!==b)fs.writeFileSync('status.json',JSON.stringify({...s,build:b})+'\n')}
console.log('pages',urls.length,'lessons',L.length,'teams',TEAM.LIVE.length);
