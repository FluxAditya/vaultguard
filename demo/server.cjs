const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID, randomBytes, scryptSync, timingSafeEqual } = require('node:crypto');
const users = new Map(); const sessions = new Map();
const assets = { '/': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'], '/style.css': ['style.css', 'text/css'] };
function reply(res, status, data) { res.writeHead(status, {'Content-Type':'application/json'}); res.end(JSON.stringify(data)); }
function snapshot(user) { return { name:user.name, accounts:user.accounts, transactions:user.transactions }; }
http.createServer(async (req,res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'GET' && assets[url.pathname]) {
    const [file,type] = assets[url.pathname]; res.writeHead(200, {'Content-Type':type+'; charset=utf-8'});
    fs.createReadStream(path.join(__dirname,'public',file)).pipe(res); return;
  }
  if (url.pathname === '/api/health') return reply(res,200,{status:'ok'});
  let data={};
  if (req.method === 'POST') {
    try { let body=''; for await (const chunk of req) { body+=chunk; if(body.length>10000) return reply(res,413,{error:'Request too large'}); } data=JSON.parse(body || '{}'); if (!data || typeof data !== 'object') throw new Error(); }
    catch { return reply(res,400,{error:'Invalid JSON'}); }
  }
  if (req.method==='POST' && url.pathname==='/api/register') {
    if(typeof data.email!=='string' || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email) || typeof data.password!=='string' || data.password.length<10 || typeof data.name!=='string' || !data.name.trim()) return reply(res,422,{error:'Name, valid email, and password of at least 10 characters required'});
    const email=data.email.toLowerCase(); if(users.has(email)) return reply(res,409,{error:'Email already registered'});
    const salt=randomBytes(16).toString('hex');
    users.set(email,{name:data.name.trim(), salt, hash:scryptSync(data.password,salt,64), accounts:[{id:randomUUID(),name:'Checking',balance:100000},{id:randomUUID(),name:'Savings',balance:50000}], transactions:[], keys:new Map()});
    return reply(res,201,{message:'Account created'});
  }
  if(req.method==='POST' && url.pathname==='/api/login') {
    const user=users.get(String(data.email).toLowerCase());
    if(!user || typeof data.password!=='string' || !timingSafeEqual(user.hash,scryptSync(data.password,user.salt,64))) return reply(res,401,{error:'Invalid email or password'});
    const token=randomUUID(); sessions.set(token,user); res.setHeader('Set-Cookie',`session=${token}; HttpOnly; SameSite=Strict; Path=/`); return reply(res,200,snapshot(user));
  }
  const token=(req.headers.cookie || '').split(';').map(x=>x.trim()).find(x=>x.startsWith('session='))?.slice(8);
  const user=sessions.get(token);
  if(!user) return reply(res,401,{error:'Please sign in'});
  if(req.method==='POST' && url.pathname==='/api/logout') {sessions.delete(token); res.setHeader('Set-Cookie','session=; Max-Age=0; HttpOnly; SameSite=Strict; Path=/'); return reply(res,200,{message:'Signed out'});}
  if(req.method==='GET' && url.pathname==='/api/accounts') return reply(res,200,snapshot(user));
  if(req.method==='POST' && url.pathname==='/api/transfers') {
    const key=req.headers['idempotency-key'];
    if(typeof key!=='string' || !key.trim()) return reply(res,422,{error:'Idempotency key required'});
    const signature=JSON.stringify([data.from,data.to,data.amount]);
    const old=user.keys.get(key);
    if(old) return old.signature===signature ? reply(res,200,old.result) : reply(res,409,{error:'Key already used for another transfer'});
    const from=user.accounts.find(a=>a.id===data.from), to=user.accounts.find(a=>a.id===data.to);
    if(!from || !to) return reply(res,404,{error:'Account not found'});
    if(from===to || !Number.isSafeInteger(data.amount) || data.amount<=0) return reply(res,422,{error:'Choose different accounts and a positive amount in cents'});
    if(from.balance<data.amount) return reply(res,409,{error:'Insufficient funds'});
    // No await between validation and mutation: this local process applies transfers atomically.
    from.balance-=data.amount; to.balance+=data.amount;
    const transaction={id:randomUUID(),from:from.name,to:to.name,amount:data.amount,createdAt:new Date().toISOString()};
    user.transactions.unshift(transaction); const result={transaction,...snapshot(user)};
    user.keys.set(key,{signature,result}); return reply(res,201,result);
  }
  reply(res,404,{error:'Not found'});
}).listen(4190,process.env.HOST || '127.0.0.1',()=>console.log('VaultGuard: http://127.0.0.1:4190'));
