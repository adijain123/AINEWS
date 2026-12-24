const people={elonmusk:'Elon Musk',sama:'Sam Altman',sundarpichai:'Sundar Pichai',satyanadella:'Satya Nadella',karpathy:'Andrej Karpathy',ylecun:'Yann LeCun',demishassabis:'Demis Hassabis',simonw:'Simon Willison'}
const feeds={
Global:'https://news.google.com/rss/search?q=%22artificial+intelligence%22+when:3d&hl=en-US&gl=US&ceid=US:en',
Asia:'https://news.google.com/rss/search?q=AI+technology+when:3d&hl=en-IN&gl=IN&ceid=IN:en',
Europe:'https://news.google.com/rss/search?q=artificial+intelligence+when:3d&hl=en-GB&gl=GB&ceid=GB:en',
Africa:'https://news.google.com/rss/search?q=artificial+intelligence+when:7d&hl=en-ZA&gl=ZA&ceid=ZA:en',
Oceania:'https://news.google.com/rss/search?q=artificial+intelligence+when:3d&hl=en-AU&gl=AU&ceid=AU:en',
MIT:'https://news.mit.edu/rss/topic/artificial-intelligence2',
Models:'https://openrouter.ai/api/v1/models',
Papers:'https://huggingface.co/api/daily_papers',
Launches:'https://news.google.com/rss/search?q=%22AI+model%22+launches+OR+releases+when:7d&hl=en-US&gl=US&ceid=US:en',
Offers:'https://news.google.com/rss/search?q=%22free+tier%22+AI+OR+%22free+plan%22+AI+when:30d&hl=en-US&gl=US&ceid=US:en'
}
for(let n of Object.keys(people))feeds[n]='https://hn.algolia.com/api/v1/search_by_date?tags=story&restrictSearchableAttributes=url&hitsPerPage=50&query='+n+'%20status'
feeds.Markets='https://news.google.com/rss/search?q=AI+chip+stocks+when:7d&hl=en-US&gl=US&ceid=US:en'
const clean=s=>s.replace(/<!\[CDATA\[|\]\]>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(n)).replace(/\s+/g,' ').trim()
async function read(k){
let r=await fetch(feeds[k],{headers:{'User-Agent':'Mozilla/5.0 (compatible; SignalAtlas/1.0)'},signal:AbortSignal.timeout(9000),cf:{cacheEverything:true,cacheTtl:600}})
if(!r.ok)throw Error(r.status)
if(Object.hasOwn(people,k)){
let posts=[],ids=new Set()
for(let hit of (await r.json()).hits){
let match=hit.url?.match(/^https?:\/\/(?:www\.|mobile\.)?(?:twitter|x)\.com\/(\w+)\/status\/(\d{17,20})(?:[/?#]|$)/i)
if(!match||match[1].toLowerCase()!==k||ids.has(match[2])||!/(\bai\b|llm|model|grok|gemini|chatgpt|openai|tech|chip|gpu|inference|robot|tesla|spacex|starlink|software|code|coding|data|cloud|intelligence|google|microsoft|algorithm|feed|platform|bot|neural|computer|deepmind|agent|python|machine learning|gpt|internet|hardware|api\b|satellite|rocket|linux|browser)/i.test(hit.title))continue
let id=match[2],time=Number(BigInt(id)>>22n)+1288834974657
if(time>Date.now()+60000||time<Date.now()-15552000000)continue
ids.add(id);posts.push({title:hit.title,source:people[k]+' · @'+k,cat:'Tech on X',time,url:'https://x.com/'+k+'/status/'+id,id})
}
return posts}
if(k==='Models')return (await r.json()).data.filter(m=>m.id.includes('/')&&!m.id.startsWith('openrouter/')).map(m=>({title:m.name,url:'https://openrouter.ai/'+m.id,time:m.created*1000,source:'OpenRouter',cat:+m.pricing.prompt===0&&+m.pricing.completion===0?'Free API':'Models',desc:'Catalog listing · '+m.context_length.toLocaleString('en-US')+' tokens of context. '})).sort((a,b)=>b.time-a.time).filter((m,i)=>i<40||m.cat==='Free API')
if(k==='Papers')return (await r.json()).map(({paper:p})=>({title:p.title,time:Date.parse(p.publishedAt),url:'https://huggingface.co/papers/'+p.id,source:'Hugging Face',cat:'Research',desc:''}))
return (await r.text()).split(/<item\b/).slice(1,31).map(x=>{
let tag=t=>clean(x.match(new RegExp('<'+t+'[^>]*>([\\s\\S]*?)</'+t+'>','i'))?.[1]||''),source=tag('source')||k,title=tag('title').replace(' - '+source,'')
return {title,source,url:tag('link'),time:Date.parse(tag('pubDate')),cat:({Markets:'Markets',MIT:'Research',Offers:'Free plans',Launches:'Models'})[k]||'World',desc:'',edition:k}
})}
export default {async fetch(req,env={}){
let u=new URL(req.url),k=u.searchParams.get('feed')
if(u.pathname==='/api'&&Object.hasOwn(feeds,k)){
try{let rows=(await read(k)).filter(x=>x.title&&x.time&&/^https:\/\//.test(x.url))
if(rows.length||Object.hasOwn(people,k))return Response.json(rows,{headers:{'Cache-Control':'public,max-age=600'}})}catch{}
return Response.json([],{status:503})}
return page(u,env)
}}
const pages={

'/':['Latest','AI News Today','Track AI model releases, research papers, free tools and AI market news in one daily briefing.',['Global','Papers','Launches']],
'/world-ai-news':['World','World AI News','Explore AI policy, investment and adoption through regional news editions.',['Global','Asia','Europe','Africa','Oceania']],
'/ai-models':['Models','New AI Models','Compare new model listings, context windows and launch coverage.',['Models','Launches']],
'/ai-research':['Research','AI Research Papers','Find recent papers and research reports from Hugging Face and MIT.',['Papers','MIT']],
'/free-ai-tools':['Free plans','Free AI Tools & APIs','Find zero-priced API listings, plan changes and official pricing pages.',['Models','Offers']],
'/tech-on-x':['Tech on X','Tech on X','Recent tech posts from Elon Musk, Sam Altman, Sundar Pichai and more.',Object.keys(people)],
'/ai-stocks':['Markets','AI Market News','Follow chip and platform companies through recent market reporting.',['Markets']]
}
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const reply=(body,type,status=200)=>new Response(body,{status,headers:{'Content-Type':type+'; charset=utf-8','Cache-Control':'public,max-age=300'}})
const email='jainadi313@gmail.com'
const contact='<a href="mailto:'+email+'">'+email+'</a>'
const info={
'/api-cost-calculator':['AI API cost calculator','Estimate the cost of a month of AI requests, then see which part of the workload drives the bill.',`<form id="calc">
<label>Requests per day<input type="number" min="0" value="200"></label>
<label>Days per month<input type="number" min="1" max="31" value="30"></label>
<label>Input tokens per request<input type="number" min="0" value="1500"></label>
<label>Output tokens per request<input type="number" min="0" value="350"></label>
<label>Input USD per million tokens<input type="number" min="0" step="any" value="1"></label>
<label>Output USD per million tokens<input type="number" min="0" step="any" value="4"></label>
</form><output id="total" aria-live="polite"></output>
<script>
const form=document.querySelector('#calc')
form.onsubmit=e=>e.preventDefault()
form.oninput=()=>{
let [n,d,i,o,a,b]=Array.from(form.elements,e=>e.valueAsNumber)
let x=n*d*i*a/1e6,y=n*d*o*b/1e6
document.querySelector('#total').textContent=form.checkValidity()&&Number.isFinite(x+y)?'$'+(x+y).toFixed(2)+' / month · $'+x.toFixed(2)+' input + $'+y.toFixed(2)+' output':'Enter valid values in all six fields.'}
form.oninput()
</script>
<h2>Where the money goes</h2>
<p>The starting rates are examples. Replace them with the two prices on your provider’s rate card. At 200 requests a day for 30 days, the example uses 9 million input tokens and 2.1 million output tokens. Input costs $9.00 and output costs $8.40. Output accounts for less than a fifth of the tokens but nearly half the bill.</p>
<h2>Which change saves more?</h2><p>Suppose you can shorten the prompt by 300 tokens or shorten the answer by 100. In the example, trimming the prompt saves $1.80 per month. Shortening the answer saves $2.40. Try both changes with your own rates before cutting context that could improve answer quality.</p>
<h2>Check the estimate against real usage</h2><p>Pick ten typical conversations. Include follow-up requests and retries. Divide the total billed tokens by the number of requests, separately for input and output. A long conversation can resend its history on each turn, so counting only the newest message can underestimate costs.</p><p>Calculate cached input, audio, tools, taxes and minimum fees separately. For tiered pricing, run each tier separately and add the totals. All calculations stay in this browser.</p>`],
'/compare-ai-models':['How to compare AI models','Test two models against your own workload with a small, repeatable experiment.',`<h2>Start with a decision</h2><p>Imagine you need to turn customer emails into support tickets. A fluent response is easy to admire and hard to measure. Instead, specify three required fields: order number, issue and requested action. A missing order number must stay blank. Inventing one is an automatic failure.</p>
<h2>Build a balanced sample</h2><p>Take 12 examples with identifying details removed. Use four straightforward requests, four with missing information and four with conflicting details. Write down the correct fields before generating answers. Save two further examples for checking any prompt changes.</p>
<h2>Try this difficult case</h2><p>“I mentioned order 431 yesterday. That one arrived. My second order is still missing and I don’t have its number. Please check delivery.”</p><p>The correct ticket has a blank number, a missing delivery and a request to investigate. A model that extracts 431 has confused the resolved issue with the current one. Count this error even if the rest of the answer reads perfectly.</p>
<h2>Calculate cost per accepted ticket</h2><p>Use the same instructions, tools and limits for both models. Hide their names when scoring. Count a pass only when all three fields are correct. Record total spend including retries and divide by successful tickets.</p><p>If A costs $0.12 and passes 8 cases, each accepted ticket costs 1.5 cents. If B costs $0.15 and passes 11, each costs about 1.36 cents. B is cheaper per usable result in this small trial. Check whether the remaining failures require expensive manual review before choosing.</p>
<p>Repeat the experiment on a larger sample before rollout. Keep a record of model versions, dates and settings so a future change in performance can be investigated.</p>`],
'/read-ai-research':['How to check an AI benchmark claim','Read past the headline by checking the baseline, test conditions and size of the reported improvement.',`<h2>Translate percentages into cases</h2><p>Consider a hypothetical report that a model reduced errors by 25%. If the old system made 20 errors in 100 tests and the new one made 15, five additional cases now pass. Accuracy rose from 80% to 85%, a change of five percentage points. Both descriptions are correct, but the second makes the practical effect easier to judge.</p>
<h2>Look for a fair comparison</h2><p>Find the experimental setup and ask how many attempts each system received. A model given eight attempts and a separate answer checker has a different task from a model answering once. Check whether the strongest baseline had access to the same tools, retrieved documents and time budget.</p>
<h2>Check what the average hides</h2><p>Suppose a benchmark has 90 English tasks and 10 Hindi tasks. A model gains six English answers and loses one Hindi answer. Overall accuracy rises five points while Hindi accuracy falls ten points. For a Hindi application, the headline points in the wrong direction.</p>
<h2>Write a one-sentence verdict</h2><p>Record the task, baseline, change and biggest uncertainty. For the example above: “The system solved five extra cases per hundred, but lost one of ten Hindi cases, so we need a larger Hindi test.” Keep results provisional if the authors provide no variability estimates or independent replication.</p><p>Use the research feed to find the original paper. Look for limitations, appendices and evaluation code before relying on the abstract.</p>`],
'/about':['About Signal Atlas','Signal Atlas is an automated index of AI news, research, model releases and technology discussions.',`<h2>How the feed works</h2><p>Regional searches surface links via Google News. Research links come from MIT News and Hugging Face. Model listings use OpenRouter. Tech on X uses links submitted to Hacker News and displays community headlines. The site checks sources on visits and every 15 minutes while open. Caching, outages and incomplete feeds can delay updates.</p><p>Automated rules group headlines, match keywords and remove duplicates. Individual stories are not manually verified. Original guides and worked examples were prepared with AI assistance. Market links are for information only.</p><h2>Corrections, rights and contact</h2><p>Email ${contact} with the Signal Atlas page, original link and details of any error or rights concern. Include the correction or removal you are requesting. For publisher and privacy enquiries, use the same address.</p>`],
'/privacy':['Privacy & cookies','How Signal Atlas handles browsing, saved items and messages.',`<h2>Your browser</h2><p>Search and calculator inputs are processed in the page. Saving a story stores its details in local storage under atlasPins on this device. Remove it in Saved or clear the site’s stored data. Other people using this browser profile may see your bookmarks.</p><h2>Hosting and external sites</h2><p>Our hosting provider processes network requests, which can include your IP address, browser details and requested URLs, to deliver and protect the site. See the <a href="https://openai.com/policies/privacy-policy/">host’s privacy policy</a>. External links open independent sites with their own data practices. Signal Atlas loads Google Tag Manager. This sends request information, including your IP address and browser details, to Google. Depending on the tags enabled, Google Analytics may use cookies to measure visits and interactions. See <a href="https://policies.google.com/technologies/partner-sites">how Google uses information from partner sites</a>.</p><h2>Contact</h2><p>If you email us, your address and message are used to handle your enquiry. For privacy requests, contact ${contact}. Please avoid sending passwords or payment details.</p>`]
}
const guideLinks=Object.entries(info).slice(0,3).map(([p,[t]])=>'<a class=side href="'+p+'">'+t+'</a>').join('')
const foot='<footer class=meta><a href="/about">About & contact</a> · <a href="/privacy">Privacy & cookies</a> · <a href="/">Signal Atlas</a></footer>'
function articlePage(p,base,verify){
let [t,d,body]=info[p]
return reply(`<!doctype html><html lang=en><head>
<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-MVPPGK2Q"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
</script><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>${t} | Signal Atlas</title><meta name=description content="${safe(d)}"><link rel=canonical href="${base+p}">${verify}<style>body{margin:auto;padding:30px 6%;max-width:740px;background:#f8f8f5;color:#172431;font:18px/1.65 Arial}a{color:#a5351c}header,h1,h2{font-family:Georgia;line-height:1.15}header{font-size:26px;border-bottom:1px solid #ccd3db;padding-bottom:20px}h1{font-size:clamp(36px,6vw,56px)}h2{margin-top:36px}form{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}label,footer{font-size:15px}input{display:block;width:100%;box-sizing:border-box;padding:12px;font-size:18px;border:1px solid #aab7c4;border-radius:8px}output{display:block;background:#101f31;color:white;padding:20px;border-radius:10px;margin-top:16px}.side{display:block;padding:8px 0}footer{margin:40px 0}</style></head><body><header><a href="/">Signal Atlas</a></header><main><h1>${t}</h1><p>${d}</p>${body}<h2>Tools & guides</h2>${guideLinks}</main>${foot}</body></html>`,'text/html')}

async function page(u,env){
let p=u.pathname,base=u.origin
const pub=/^pub-[0-9]{16}$/.test(env.ADSENSE_PUBLISHER_ID||'')?env.ADSENSE_PUBLISHER_ID:''
const verify=pub?'<meta name="google-adsense-account" content="ca-'+pub+'">':''
if(p==='/ads.txt'&&pub)return reply('google.com, '+pub+', DIRECT, f08c47fec0942fa0\n','text/plain')
if(Object.hasOwn(info,p))return articlePage(p,base,verify)
if(p==='/robots.txt')return reply('User-agent: *\nAllow: /\nDisallow: /api?\nSitemap: '+base+'/sitemap.xml\n','text/plain')
if(p==='/sitemap.xml')return reply('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+Object.keys({...pages,...info}).map(t=>'<url><loc>'+base+t+'</loc></url>').join('')+'</urlset>','application/xml')
if(!Object.hasOwn(pages,p))return reply('Page not found','text/plain',404)
let [tab,name,desc,sources]=pages[p],title=name+' | Signal Atlas',url=base+p
let seed=Object.fromEntries((await Promise.all(sources.map(async k=>{
try{let a=(await read(k)).filter(x=>x.title&&x.time&&/^https:\/\//.test(x.url)&&!/4K UHD|Blu-ray/i.test(x.title)&&(x.cat!=='Free plans'||/free|no.cost/i.test(x.title)));return a.length?[k,a]:null}catch{return null}
}))).filter(Boolean))
let rows=Object.values(seed).flat().filter(x=>tab!=='Free plans'||x.cat.startsWith('Free')).sort((a,b)=>a.price?b.change-a.change:b.time-a.time)
let stats=tab==='Tech on X'?'Selected posts linked by Hacker News readers in the last 180 days. Headlines are community submissions, not quotes. Dates refer to the original posts.':tab==='Markets'?'Market news is informational. Open a ticker to check prices at the source.':tab==='Free plans'?rows.filter(x=>x.cat==='Free API').length+' listings show zero input and output token prices. Check request limits before choosing a provider.':tab==='Models'?'Catalog dates can differ from release dates. Context size measures how much text a model can process in one request.':tab==='Research'?'Paper abstracts describe the authors’ findings. Inclusion here does not establish peer review.':tab==='World'?'Regional labels identify the news edition that surfaced a story. The event may have happened elsewhere.':'Stories are sorted by publication time. Model dates reflect catalog listings.'
let items=rows.slice(0,15).map(x=>'<article><small>'+safe(x.source)+'</small><h3><a href="'+safe(x.url)+'">'+safe(x.title)+'</a></h3>'+(x.price?'$'+x.price.toFixed(2)+' · '+x.change.toFixed(2)+'%':'')+'<time datetime="'+new Date(x.time).toISOString()+'">'+new Date(x.time).toUTCString()+'</time></article>').join('')
let meta=verify+'<meta name="google-site-verification" content="Usvt-oZJRnnvCe-VVPTT8hfe-ZdwetGlvhErYDJaFQM" />'+'<title>'+safe(title)+'</title><meta name="description" content="'+safe(desc)+'"><link rel="canonical" href="'+url+'"><meta property="og:title" content="'+safe(title)+'"><meta property="og:description" content="'+safe(desc)+'"><meta property="og:url" content="'+url+'"><meta property="og:type" content="website"><script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@type':p==='/'?'WebSite':'CollectionPage',name:p==='/'?'Signal Atlas':name,url,description:desc})+'</script>'
let nav=Object.entries(pages).map(([path,[label]])=>'<a href="'+path+'">'+label+'</a>').join('')
let out=html.replace(/<title>.*?<style>/,()=>meta+'<style>').replace('The AI Brief',safe(name)).replace('Global headlines, new models and the research behind them.',desc).replace('<nav id=tabs></nav>','<nav id=tabs>'+nav+'</nav>').replace('<h2 id=title></h2>','<h2 id=title>Latest updates</h2>').replace('<div id=list></div>',()=>'<p class=meta>'+safe(stats)+'</p><div id=list>'+items+'</div>').replace('let data={}',()=> 'let data='+JSON.stringify(seed).replaceAll('<','\\u003c')).replace("tab='Latest'","tab='"+tab+"'")
return reply(out,'text/html')
}
const html=`<!doctype html><html lang=en><head>
<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-MVPPGK2Q"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
</script><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Signal Atlas — AI news, models & markets</title><meta name=description content="Track global AI headlines, research papers, model launches, free access and semiconductor stocks."><style>
*{box-sizing:border-box}body{margin:0;background:#f8f8f5;color:#172431;font:16px Arial,sans-serif}main,header{max-width:1280px;padding:0 4%;margin:auto}header,.row,nav,.quote{display:flex;align-items:center;gap:14px}header{height:80px}b.logo{font: bold 29px Georgia;letter-spacing:-1.3px;margin-right:auto}svg{vertical-align:middle}button,input{font:inherit;color:inherit;background:none;border:0}button,a{cursor:pointer}a{text-decoration:none;color:inherit}button:hover,a:hover,button.active{color:#c44120}input,.btn{background:white;border:1px solid #d7dad9;border-radius:8px;padding:10px 14px;font-size:14px}input{width:230px}section{background:#101f31;color:white;overflow:hidden;position:relative;border-radius:16px;padding:38px 4%}canvas{width:55%;height:100%;position:absolute;right:0;top:0}section div{position:relative}h1{font:normal clamp(43px,5vw,76px)/1 Georgia;letter-spacing:-.05em;margin:18px 0}p{line-height:1.5;margin:6px 0;color:#52606c}section p{color:#d3dce5}small,.label{font:12px monospace;text-transform:uppercase;letter-spacing:1px}.label{color:#ff926f}nav{margin:20px 0 26px;border-bottom:1px solid #ccd1d4;overflow:auto;gap:26px}nav a{text-decoration:none;font-size:15px;padding:14px 0;white-space:nowrap;border-bottom:3px solid transparent;font-weight:bold}nav a.active{border-color:#ea592f}.grid{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:5%}h2{font: bold 31px Georgia;letter-spacing:-1px;margin:0 auto 0 0}article{padding:24px 0;border-bottom:1px solid #d6dadd}article small{color:#b24424;font-weight:bold}time,.meta{color:#596874;font-size:13px}h3{font: bold 24px/1.2 Georgia;letter-spacing:-.45px;margin:10px 0;overflow-wrap:anywhere}article:first-child h3{font-size:33px}article button{margin-left:auto}aside>div,.box{border:1px solid #d7dcdf;background:white;padding:21px;border-radius:13px;margin-bottom:20px}aside h2{font-size:23px;margin-bottom:9px}.quote{padding:14px 0;border-bottom:1px solid #eee;font-size:14px;justify-content:space-between}.quote b{width:60px}.quote span{min-width:63px;text-align:right}.up{color:#087653}.down{color:#c4432e}footer{margin:40px 0}.meta{line-height:1.6}.side{display:block;padding:12px 0;border-top:1px solid #eee;font-weight:bold;line-height:1.35}#state{margin:12px 0}.box{margin-top:18px}.box a{display:inline-block;padding:7px;color:#b24424}
@media(max-width:850px){.grid{display:block}aside{margin-top:24px}header{flex-wrap:wrap;height:auto;padding-block:14px}input{order:3;width:100%}canvas{opacity:.5;width:70%;right:-20%}section{padding:32px 18px}section p{max-width:70%;font-size:14px}nav{gap:19px}article:first-child h3{font-size:26px}.row{flex-wrap:wrap;gap:8px}b.logo{font-size:24px}}
</style></head><body><header><b class=logo><svg width="37" height="37" viewBox="0 0 40 40"><circle cx="19" cy="19" r="15" fill="#ed5a32"/><path stroke="#f8f8f5" stroke-width="3" d="M0 31L39 7M2 37L41 13"/></svg> Signal Atlas</b><input id=q type=search placeholder="Search news, models, stocks" aria-label="Search this section"><button class=btn id=saved>☆ Saved</button></header>
<main><section><canvas id=globe></canvas><div class=label id=day></div><div><h1>The AI Brief</h1><p>Global headlines, new models and the research behind them.</p></div></section>
<nav id=tabs></nav><div class=grid><div><div class=row><h2 id=title></h2><button class=btn id=refresh>↻ Refresh</button></div><div class=meta id=state></div><div id=links></div><div id=list></div><button class=btn id=more>Show more</button></div><aside><div><h2>Tools & guides</h2>${guideLinks}<h2 style="margin-top:20px">Market watch</h2><div class=meta>Check quotes on Nasdaq</div><p>${["NVDA","AMD","MSFT","GOOGL","AVGO","TSM","META","AMZN"].map(s=>'<a style="display:inline-block;padding:7px" href="https://www.nasdaq.com/market-activity/stocks/'+s.toLowerCase()+'">'+s+'</a>').join('')}</p></div><div><h2>Free API access</h2><div id=free></div><button id=offers>Explore free plans</button></div></aside></div><footer class=meta>Signal Atlas · Headlines link to original reporting. API listings via OpenRouter. Research via MIT and Hugging Face. Market headlines are informational.</footer>${foot}</main>
<script>
const $=id=>document.getElementById(id),ctx=$('globe').getContext('2d')
ctx.canvas.width=1200;ctx.canvas.height=500;ctx.scale(2,2)
for(let i=0;i<4500;i++){
let y=1-i/2250,r=Math.sqrt(1-y*y),x=r*Math.cos(i*2.4),z=r*Math.sin(i*2.4)
if(z<0)continue
ctx.fillStyle='rgba(129,188,222,'+(.2+.7*z)+')';ctx.beginPath();ctx.arc(364+x*198,157+y*198,1.35,0,7);ctx.fill()}
for(let i=0;i<3;i++){ctx.strokeStyle=['#ff754a','#7ca7c399','#ffffff66'][i];ctx.lineWidth=1.3;ctx.beginPath();ctx.ellipse(364,157,308,60+i*17,-.36+i*.39,0,7);ctx.stroke()}
for(let [x,y] of [[220,149],[472,50],[390,209]]){ctx.fillStyle='#ff7948';ctx.shadowColor='orange';ctx.shadowBlur=20;ctx.beginPath();ctx.arc(x,y,5,0,7);ctx.fill()}
$('day').textContent=new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'})
const people=${JSON.stringify(people)},routes=${JSON.stringify(Object.fromEntries(Object.entries(pages).map(([path,[t]])=>[t,path])))},keys=${JSON.stringify(Object.keys(feeds))},cats=['Latest','World','Models','Research','Free plans','Markets','Tech on X'],esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let data={},pins=JSON.parse(localStorage.getItem('atlasPins')||'[]').filter(m=>!m.price),tab='Latest',limit=15,busy=false,failed=[],checked='',visible=[]
function select(t){if(routes[t]){location.href=routes[t];return}tab=t;limit=15;$('q').value='';render()}
function quote(m){
let color=m.change>=0?'up':'down',lo=Math.min(...m.prices),range=Math.max(...m.prices)-lo||1
return '<a class=quote target=_blank rel=noopener href="'+esc(m.url)+'"><b>'+esc(m.title)+'</b><svg width="66" height="25" class='+color+'><polyline fill="none" stroke="currentColor" stroke-width="2" points="'+m.prices.map((p,i)=>i*15+','+(22-19*(p-lo)/range)).join(' ')+'"/></svg><span>$'+m.price.toFixed(2)+'</span><span class='+color+'>'+(m.change>=0?'+':'')+m.change.toFixed(2)+'%</span></a>'}
function anchor(m){return '<a target="_blank" rel="noopener noreferrer" href="'+esc(m.url)+'">'+esc(m.title)+'</a>'}
function render(){
let all=Object.values(data).flat().sort((a,b)=>b.time-a.time).filter(m=>!/4K UHD|Blu-ray/i.test(m.title)&&(m.cat!=='Free plans'||/free|no.cost/i.test(m.title))),stocks=all.filter(m=>m.price).sort((a,b)=>b.change-a.change),seen=new Set()
$('tabs').innerHTML=Object.entries(routes).map(([t,path])=>'<a href="'+path+'" class="'+(tab===t?'active':'')+'">'+t+'</a>').join('')
$('saved').classList.toggle('active',tab==='Saved')
$('title').textContent=({'Latest':'Latest stories','World':'World news','Models':'Launches & listings','Markets':'Market news','Free plans':'Free plans & APIs'})[tab]||tab
$('state').textContent=busy?'Checking feeds…':checked+' · Refreshes every 15 min'+(failed.length?' · Unavailable: '+failed.join(', '):'')


$('free').innerHTML=all.filter(m=>m.cat==='Free API').slice(0,4).map(m=>'<div class=side>'+anchor(m)+'</div>').join('')||(busy?'Loading…':'No listings available')
$('links').innerHTML=tab==='Free plans'?'<div class=box>Check official plans for limits and eligibility.<p><a href="https://chatgpt.com/pricing/" target=_blank>ChatGPT</a><a href="https://claude.com/pricing" target=_blank>Claude</a><a href="https://ai.google.dev/gemini-api/docs/pricing" target=_blank>Gemini API</a></p>Free API means zero listed input and output token prices. Quotas may apply. Dates show when models were listed.</div>':''
if(tab==='Tech on X')$('links').innerHTML='<div class=box><p class=meta><a target=_blank rel=noopener href="https://x.com/search?f=live&q='+encodeURIComponent('('+Object.keys(people).map(k=>'from:'+k).join(' OR ')+') (AI OR technology OR software OR robotics OR chips OR SpaceX OR Tesla OR Grok)')+'">Latest tech search on X</a></p></div>'
let filtered=(tab==='Saved'?pins:all.filter(m=>tab==='Latest'?!m.price:tab===m.cat||m.cat==='Free API'&&['Models','Free plans'].includes(tab))).filter(m=>{
let key=m.title.toLowerCase().replace(/[^a-z0-9]/g,'')
if(seen.has(key)||![m.title,m.source,m.edition,m.desc].join(' ').toLowerCase().includes($('q').value.toLowerCase()))return false
seen.add(key);return true})
visible=filtered.slice(0,limit)
$('list').innerHTML=visible.map((m,i)=>m.price?quote(m)+'<time>'+new Date(m.time).toLocaleString()+'</time>':'<article><div class=row><small>'+esc(m.cat==='World'?m.edition:m.id?m.source:m.cat)+'</small><time>'+new Date(m.time).toLocaleString(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})+'</time><button data-i="'+i+'" aria-label="Toggle saved story">'+(pins.some(a=>a.url===m.url)?'★ Saved':'☆ Save')+'</button></div><h3>'+anchor(m)+'</h3>'+(m.desc?'<p>'+esc(m.desc)+'</p>':'')+'<div class=meta>'+(m.id?'Hacker News headline · <a href="'+esc(m.url)+'" target=_blank rel=noopener>Original on X</a>':esc(m.source))+'</div>'+'</article>').join('')||'<p>'+(tab==='Saved'&&!pins.length?'Save a story to read it later on this device.':busy?'Loading…':'No matching results.')+'</p>'

$('more').hidden=limit>=filtered.length}
let first=true;async function update(){
if(busy)return
busy=true;failed=[];render()
await Promise.all(keys.map(async k=>{if(first&&data[k]||people[k]&&tab!=='Tech on X')return;try{let r=await fetch('/api?feed='+k);if(!r.ok)throw Error();data[k]=await r.json()}catch{failed.push(k);delete data[k]}render()}))
first=false;busy=false;checked='Checked '+new Date().toLocaleTimeString();render()}
$('list').onclick=e=>{if(e.target.dataset.i==null)return;let m=visible[e.target.dataset.i];pins=pins.some(a=>a.url===m.url)?pins.filter(a=>a.url!==m.url):[m,...pins];localStorage.setItem('atlasPins',JSON.stringify(pins));render()}
$('tabs').onclick=e=>{if(e.target.tagName==='BUTTON')select(e.target.textContent)}
$('saved').onclick=()=>select('Saved')

$('offers').onclick=()=>{select('Free plans');$('tabs').scrollIntoView()}
$('q').oninput=()=>{limit=15;render()}
$('more').onclick=()=>{limit+=15;render()}
$('refresh').onclick=update;update();setInterval(update,900000)
</script></body></html>`
