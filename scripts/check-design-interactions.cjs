const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs=require('fs');
const out='openspec/changes/archive/2026-11-16-align-telegram-design/evidence';fs.mkdirSync(out,{recursive:true});
const user={id:'u1',firstName:'Test',lastName:null,username:'test',photoUrl:null};
const notes=['text','todo','finance'].map(kind=>({id:kind,kind,title:'Планы · Long title '+ 'abcdefghij'.repeat(6),preview:'Личный текст не переводится',role:'owner',ownerId:'u1',memberCount:1,settings:{currency:'RUB'},content:{type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'Личный текст не переводится'}]}]},members:[{userId:'u1',role:'owner',...user}],reminders:[],createdAt:'2026-11-10T10:00:00Z',updatedAt:'2026-11-10T10:00:00Z'}));

const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,ignoreDefaultArgs:['--hide-scrollbars']});const c=await b.newContext({viewport:{width:375,height:812},locale:'en'});
 await c.addCookies([{name:'NEXT_LOCALE',value:'en',domain:'localhost',path:'/'}]);
 await c.addInitScript(()=>{if(!localStorage.getItem('theme'))localStorage.setItem('theme','light');const events={};window.__hostEvents=events;window.Telegram={WebApp:{initData:'fixture',ready(){},expand(){},colorScheme:'dark',themeParams:{secondary_bg_color:'#111122',section_bg_color:'#223344',link_color:'#aabbcc',button_color:'#eeeeee',button_text_color:'#ffffff',destructive_text_color:'#ee6666'},onEvent(e,f){(events[e]??=[]).push(f)},offEvent(e,f){events[e]=(events[e]??=[]).filter(x=>x!==f)},setHeaderColor(v){window.__header=v},setBackgroundColor(v){window.__background=v},setBottomBarColor(v){window.__bottom=v}}};});
 await c.route('https://telegram.org/**',r=>r.abort());
 const p=await c.newPage();let fail=true,posts=[];
 await p.route('**/api/**',async r=>{const u=new URL(r.request().url());let data={};let status=200;
 if(u.pathname.includes('/auth/'))data={user};
 else if(u.pathname==='/api/notes'&&r.request().method()==='POST'){posts.push(r.request().postDataJSON());await new Promise(r=>setTimeout(r,400));status=fail?500:200;data=fail?{error:'Fixture failure'}:{note:{...notes[0],...posts.at(-1),id:'created'}};}
 else if(u.pathname==='/api/notes')data={notes};
 else if(/^\/api\/notes\/[^/]+$/.test(u.pathname))data={note:{...(notes.find(n=>u.pathname.endsWith(n.id))??notes[0]),id:u.pathname.split('/').at(-1)}};
 else if(u.pathname.endsWith('/summary'))data={summary:{total:100,count:2,byCategory:[{categoryId:null,total:100,count:2}],byMember:[],byAccount:[],buckets:[{period:'2026-11-09',total:40,count:1},{period:'2026-11-10',total:60,count:1}]}};
 else if(u.pathname.endsWith('/invites')&&r.request().method()==='POST'){await new Promise(r=>setTimeout(r,600));status=500;data={error:'Fixture failure'};}
 else data={items:[],categories:[],accounts:[],records:[],invites:[],people:[],reminders:[]};
 await r.fulfill({status,json:data});});
 const report={};await p.goto('http://localhost:3100');await p.getByRole('button',{name:'New note',exact:true}).waitFor();
 await p.getByRole('button',{name:'Open menu',exact:true}).click();const dialog=p.getByRole('dialog');await dialog.waitFor();
 for(let i=0;i<15;i++){await p.keyboard.press('Tab');assert(await p.evaluate(()=>!!document.activeElement.closest('[role="dialog"]')));}
 await p.getByRole('button',{name:'Auto',exact:true}).click();await p.waitForTimeout(100);
 report.host=await p.evaluate(()=>{const s=getComputedStyle(document.documentElement);return Object.fromEntries(['--background','--surface','--link','--accent','--accent-foreground','--danger'].map(k=>[k,s.getPropertyValue(k).trim()]))});assert.equal(report.host['--accent-foreground'],'#000000');assert.equal(report.host['--surface'],'#223344');
 report.native=await p.evaluate(()=>({header:window.__header,background:window.__background,bottom:window.__bottom}));assert.equal(report.native.header,'#223344');assert.equal(report.native.background,'#111122');
 await p.evaluate(()=>{window.Telegram.WebApp.safeAreaInset={top:20,bottom:10};window.Telegram.WebApp.contentSafeAreaInset={top:12,bottom:4};window.__hostEvents.safeAreaChanged.forEach(f=>f());});
 report.safeArea=await p.locator('body > div').first().evaluate(()=>{const root=document.querySelector('[style*=bottom-bar]');return {top:getComputedStyle(root).paddingTop,bottom:getComputedStyle(root).paddingBottom}});assert.equal(report.safeArea.top,'32px');assert.equal(report.safeArea.bottom,'14px');
 await p.evaluate(()=>{window.Telegram.WebApp.safeAreaInset=undefined;window.Telegram.WebApp.contentSafeAreaInset=undefined;window.__hostEvents.contentSafeAreaChanged.forEach(f=>f());});

 await p.getByRole('button',{name:'Dark',exact:true}).click();await p.getByRole('button',{name:'Light',exact:true}).click();await p.getByRole('button',{name:'Auto',exact:true}).click();
 await p.evaluate(()=>{window.Telegram.WebApp.themeParams={button_color:'#abcdef'};window.__hostEvents.themeChanged.forEach(f=>f());});await p.waitForTimeout(100);report.reset=await p.evaluate(()=>({surface:document.documentElement.style.getPropertyValue('--surface'),accent:document.documentElement.style.getPropertyValue('--accent')}));assert.equal(report.reset.surface,'');assert.equal(report.reset.accent,'#abcdef');
 await p.evaluate(()=>{window.Telegram.WebApp.colorScheme='light';window.Telegram.WebApp.themeParams={button_color:'#eeeeee'};window.__hostEvents.themeChanged.forEach(f=>f());});await p.waitForTimeout(100);assert.equal(await p.evaluate(()=>document.documentElement.style.getPropertyValue('--accent-foreground')),'#000000');report.shortHexFallback=true;

 await p.getByRole('button',{name:'Dark',exact:true}).click();await p.reload();await p.getByRole('button',{name:'Open menu',exact:true}).click();assert.equal(await p.getByRole('button',{name:'Dark',exact:true}).getAttribute('aria-pressed'),'true');
 await p.keyboard.press('Escape');await p.waitForTimeout(300);assert.equal(await p.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Open menu');report.menuFocus=true;
 await p.getByRole('button',{name:'New note',exact:true}).click();await dialog.waitFor();assert.equal(await dialog.locator('li').count(),9);
 for(let i=0;i<14;i++){await p.keyboard.press('Tab');assert(await p.evaluate(()=>!!document.activeElement.closest('[role="dialog"]')));}
 await p.keyboard.press('Escape');await p.waitForTimeout(300);assert.equal(await p.evaluate(()=>document.activeElement.textContent.trim()),'New note');
 await p.getByRole('button',{name:'New note',exact:true}).click();await dialog.locator('li button').first().click();assert(await dialog.locator('li button').last().isDisabled());await dialog.getByRole('alert').waitFor();assert.equal(posts.length,1);report.failure=true;
 fail=false;await dialog.locator('li button').first().click();await p.waitForURL('**/notes/created');assert.equal(posts[1].title,'New note');report.creation=true;
 await p.getByRole('button',{name:'Invite',exact:true}).click();await dialog.waitFor();const input=dialog.getByRole('textbox');await input.fill('orientation test');await p.setViewportSize({width:812,height:375});assert.equal(await input.inputValue(),'orientation test');await p.setViewportSize({width:320,height:400});assert.equal(await input.inputValue(),'orientation test');report.resize=true;
 await p.keyboard.press('Escape');await p.waitForTimeout(300);
 await p.getByRole('button',{name:'Delete',exact:true}).click();await p.getByRole('alertdialog').waitFor();await p.waitForTimeout(400);await p.screenshot({path:out+'/confirmation-320.png'});await p.keyboard.press('Escape');

 await p.setViewportSize({width:1024,height:850});await p.goto('http://localhost:3100');
 report.contrast=[];
 for(const mode of ['light','dark']){
 await p.getByRole('button',{name:mode==='light'?'Light':'Dark',exact:true}).click();
 await p.waitForTimeout(100);
 report.contrast.push(await p.evaluate(mode=>{
 const s=getComputedStyle(document.documentElement);const token=k=>s.getPropertyValue(k).trim();
 const lum=h=>{if(h.length===4)h='#'+[...h.slice(1)].map(c=>c+c).join('');const a=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return a[0]*.2126+a[1]*.7152+a[2]*.0722};
 const ratio=(a,b)=>{a=lum(token(a));b=lum(token(b));return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
 return {mode,text:ratio('--foreground','--background'),muted:ratio('--muted','--background'),surfaceMuted:ratio('--muted','--surface'),cta:ratio('--accent','--accent-foreground')};
 },mode));}
 for(const row of report.contrast)for(const key of ['text','muted','surfaceMuted','cta'])assert(row[key]>=4.5);
 for(const width of [320,375]){await p.setViewportSize({width,height:812});report['targets'+width]=await p.locator('main button').evaluateAll(nodes=>nodes.map(n=>({name:n.textContent.trim(),width:n.getBoundingClientRect().width,height:n.getBoundingClientRect().height})));for(const r of report['targets'+width])assert(r.width>=44&&r.height>=44);}
 await p.setViewportSize({width:1024,height:850});await p.getByRole('button',{name:'RU',exact:true}).click();await p.getByRole('button',{name:'Новая заметка',exact:true}).waitFor();assert((await c.cookies()).some(x=>x.name==='NEXT_LOCALE'&&x.value==='ru'));assert((await p.locator('main').textContent()).includes('Личный текст не переводится'));report.locale=true;
 await p.emulateMedia({reducedMotion:'reduce'});report.motion=await p.locator('[role="group"] > span').first().evaluate(n=>getComputedStyle(n).transitionDuration);assert(parseFloat(report.motion)<.001);
 await p.emulateMedia({forcedColors:'active'});report.forcedColors=await p.evaluate(()=>getComputedStyle(document.body).scrollbarColor);assert.equal(report.forcedColors,'auto');

 await p.emulateMedia({forcedColors:'none'});

 await p.setViewportSize({width:375,height:650});await p.goto('http://localhost:3100');await p.getByRole('button',{name:'Новая заметка',exact:true}).click();await p.waitForTimeout(300);
 const backgroundY=await p.evaluate(()=>scrollY);await p.mouse.move(1,1);await p.mouse.wheel(0,500);assert.equal(await p.evaluate(()=>scrollY),backgroundY);report.backgroundLocked=true;
 const body=p.locator('.modal__body');report.scrollbar=await body.evaluate(n=>({size:getComputedStyle(n,'::-webkit-scrollbar').width,scroll:n.scrollHeight>n.clientHeight}));assert.equal(report.scrollbar.size,'6px');assert(report.scrollbar.scroll);
 await body.locator('button').first().focus();await p.keyboard.press('PageDown');await p.waitForTimeout(200);assert(await body.evaluate(n=>n.scrollTop>0));report.scrollbar.keyboard=true;
 await body.evaluate(n=>n.scrollTop=0);const box=await body.boundingBox();await p.mouse.move(box.x+box.width-3,box.y+20);await p.mouse.down();await p.mouse.move(box.x+box.width-3,box.y+box.height-20,{steps:10});await p.mouse.up();report.scrollbar.drag=await body.evaluate(n=>n.scrollTop>0);assert(report.scrollbar.drag);
 await p.keyboard.press('Escape');await p.setViewportSize({width:1024,height:850});
 report.templates=[];
 for(const language of ['ru','en']){
 await c.addCookies([{name:'NEXT_LOCALE',value:language,domain:'localhost',path:'/'}]);
 const messages=require('../apps/web/src/shared/i18n/messages/'+language+'.json');
 for(const [kind,labels] of Object.entries(messages.notes.kinds)){
 await p.goto('http://localhost:3100');await p.getByRole('button',{name:messages.notes.list.new,exact:true}).click();
 await p.getByRole('dialog').getByRole('button',{name:labels.name+' '+labels.description,exact:true}).click();
 await p.waitForURL('**/notes/created');assert.equal(posts.at(-1).title,labels.defaultTitle);assert.equal(posts.at(-1).kind,kind);report.templates.push(language+':'+kind);
 }}
 await p.goto('http://localhost:3100/notes/finance');await p.locator('.recharts-cartesian-grid-horizontal line').first().waitFor({state:'attached'});
 await p.evaluate(()=>{const r=document.documentElement;r.style.setProperty('--muted','#cc88aa');r.style.setProperty('--separator','#557799');r.style.setProperty('--surface','#223344');r.style.setProperty('--foreground','#eeeeee')});await p.waitForTimeout(100);
 assert.equal(await p.locator('.recharts-cartesian-grid-horizontal line').first().getAttribute('stroke'),'#557799');assert.equal(await p.locator('.recharts-cartesian-axis-tick-value').first().getAttribute('fill'),'#cc88aa');
 await p.locator('.recharts-bar-rectangle').first().hover();await p.waitForTimeout(100);report.chart={grid:await p.locator('.recharts-cartesian-grid-horizontal line').first().getAttribute('stroke'),tooltip:await p.locator('.recharts-default-tooltip').last().evaluate(n=>getComputedStyle(n).backgroundColor)};assert.equal(report.chart.tooltip,'rgb(34, 51, 68)');
 await p.screenshot({path:out+'/chart-inline-theme.png',fullPage:true});

 await p.getByRole('button',{name:'Categories',exact:true}).click();await p.getByRole('dialog').getByRole('button',{name:'Income',exact:true}).click();assert.equal(await p.getByRole('dialog').getByRole('button',{name:'Income',exact:true}).getAttribute('aria-pressed'),'true');await p.keyboard.press('Escape');
 await p.getByRole('button',{name:'Accounts',exact:true}).click();await p.getByRole('dialog').getByRole('button',{name:'Deposit',exact:true}).click();await p.getByRole('dialog').getByRole('button',{name:'Every month',exact:true}).click();assert.equal(await p.getByRole('dialog').getByRole('button',{name:'Every month',exact:true}).getAttribute('aria-pressed'),'true');
 await p.setViewportSize({width:320,height:400});await p.getByRole('dialog').getByRole('button',{name:'At term end',exact:true}).click();await p.getByRole('dialog').getByRole('button',{name:'Close',exact:true}).click();
 await p.getByRole('button',{name:'Invite',exact:true}).click();await p.getByRole('dialog').getByRole('button',{name:'viewer',exact:true}).click();await p.getByRole('dialog').getByRole('button',{name:'Copy link',exact:true}).click();assert(await p.getByRole('dialog').getByRole('button',{name:'viewer',exact:true}).isDisabled());await p.waitForTimeout(700);assert(!(await p.getByRole('dialog').getByRole('button',{name:'viewer',exact:true}).isDisabled()));await p.keyboard.press('Escape');report.sharedControls=true;
 await p.setViewportSize({width:375,height:650});await p.getByRole('button',{name:'Delete',exact:true}).click();await p.getByRole('alertdialog').waitFor();await p.waitForTimeout(300);await p.screenshot({path:out+'/confirmation-375.png'});await p.keyboard.press('Escape');
 const coarse=await b.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true});const touch=await coarse.newPage();await touch.route('**/api/**',r=>r.fulfill({json:{user:null}}));await touch.goto('http://localhost:3100/login');report.coarseScrollbar=await touch.evaluate(()=>({coarse:matchMedia('(pointer:coarse)').matches,width:getComputedStyle(document.body).scrollbarWidth,color:getComputedStyle(document.body).scrollbarColor}));assert.equal(report.coarseScrollbar.width,'auto');await coarse.close();
 report.browser=b.version();fs.writeFileSync(out+'/interactions.json',JSON.stringify(report,null,2));await b.close();console.log(report);
})().catch(e=>{console.error(e);process.exit(1)});
