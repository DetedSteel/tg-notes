const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs=require('fs');
const out='openspec/changes/archive/2026-11-16-align-telegram-design/evidence';fs.mkdirSync(out,{recursive:true});
const user={id:'u1',firstName:'Test',lastName:null,username:'test',photoUrl:null};
const notes=['text','todo','finance'].map(kind=>({id:kind,kind,title:'Планы · Long title '+ 'abcdefghij'.repeat(6),preview:'Личный текст не переводится',role:'owner',ownerId:'u1',memberCount:1,settings:{currency:'RUB'},content:{type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'Личный текст не переводится'}]}]},members:[{userId:'u1',role:'owner',...user}],reminders:[],createdAt:'2026-11-10T10:00:00Z',updatedAt:'2026-11-10T10:00:00Z'}));
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});const results=[];
for(const locale of ['ru','en'])for(const theme of ['light','dark'])for(const width of [320,375,768,1024,1440]){
 const c=await b.newContext({viewport:{width,height:850},locale});await c.addCookies([{name:'NEXT_LOCALE',value:locale,domain:'localhost',path:'/'}]);await c.addInitScript(t=>localStorage.setItem('theme',t),theme);
 const p=await c.newPage();let logged=true;let errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/api/**',async r=>{const u=new URL(r.request().url());let data={};let status=200;
 if(u.pathname==='/api/auth/me')data={user:logged?user:null};
 else if(u.pathname==='/api/notes')data={notes};
 else if(/^\/api\/notes\/(text|todo|finance)$/.test(u.pathname))data={note:notes.find(n=>u.pathname.endsWith(n.id))};
 else if(u.pathname.endsWith('/summary'))data={summary:{total:100,count:1,byCategory:[{categoryId:null,total:100,count:1}],byMember:[],byAccount:[],buckets:[{period:'2026-11-09',total:40,count:1},{period:'2026-11-10',total:60,count:1}]}};
 else data={items:[],categories:[],accounts:[],records:[],invites:[],people:[],reminders:[],balances:[]};
 await r.fulfill({status,json:data});});
 for(const screen of ['list','text','todo','finance','invite','templates','login']){
  if(screen==='login')logged=false;
  if(screen==='invite') {await p.goto('http://localhost:3100/notes/text');await p.getByRole('button',{name:locale==='ru'?'Пригласить':'Invite',exact:true}).click();}
  else if(screen==='templates'){await p.goto('http://localhost:3100/');await p.getByRole('button',{name:locale==='ru'?'Новая заметка':'New note',exact:true}).click();}
  else await p.goto('http://localhost:3100/'+(screen==='list'?'':screen==='login'?'login':'notes/'+screen));
  await p.waitForTimeout(700);
  const dimensions=await p.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,dialog:[...document.querySelectorAll('[role="dialog"]')].map(x=>({width:x.getBoundingClientRect().width,height:x.getBoundingClientRect().height})),theme:document.documentElement.dataset.theme}));
  if(screen==='templates'){dimensions.templates=await p.locator('[role="dialog"] li').count();await p.locator('[role="dialog"] li').last().scrollIntoViewIfNeeded();}
  await p.screenshot({path:`${out}/${locale}-${theme}-${width}-${screen}.png`,fullPage:true});results.push({locale,theme,width,screen,...dimensions,errors:[...errors]});errors=[];
 }
 fs.writeFileSync(`${out}/matrix.json`,JSON.stringify({browser:b.version(),results},null,2));await c.close();console.log(locale,theme,width);
}
fs.writeFileSync(`${out}/matrix.json`,JSON.stringify({browser:b.version(),results},null,2));await b.close();const failures=results.filter(r=>r.overflow||r.errors.length||(r.screen==='templates'&&r.templates!==9));if(failures.length)throw new Error(JSON.stringify(failures));})().catch(e=>{console.error(e);process.exit(1)});
