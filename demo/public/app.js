const $=selector=>document.querySelector(selector);
const money=cents=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
const message=text=>$('#message').textContent=text;
async function api(path,data,key) {
 const response=await fetch('/api/'+path,{method:data?'POST':'GET',headers:{'Content-Type':'application/json',...(key?{'Idempotency-Key':key}:{})},...(data?{body:JSON.stringify(data)}:{})});
 const result=await response.json(); if(!response.ok) throw new Error(result.error || 'Request failed'); return result;
}
function render(data) {
 $('#auth').hidden=true; $('#dashboard').hidden=false; $('#welcome').textContent='Welcome, '+data.name;
 $('#accounts').replaceChildren(); const from=$('[name="from"]'),to=$('[name="to"]'); from.replaceChildren();to.replaceChildren();
 data.accounts.forEach(account=>{const card=document.createElement('article');card.className='account';card.setAttribute('aria-label',account.name+' account');const h=document.createElement('h2');h.textContent=account.name;const balance=document.createElement('p');balance.className='balance';balance.textContent=money(account.balance);card.append(h,balance);$('#accounts').append(card);for(const select of [from,to]){const option=document.createElement('option');option.value=account.id;option.textContent=account.name;select.append(option);}});to.selectedIndex=1;
 $('#history').replaceChildren(); if(!data.transactions.length){const item=document.createElement('li');item.textContent='No transactions yet';$('#history').append(item);}
 data.transactions.forEach(t=>{const item=document.createElement('li');item.textContent=`${t.from} ? ${t.to}: ${money(t.amount)}`;$('#history').append(item);});
}
for(const action of ['register','login']) $('#'+action).addEventListener('submit',async event=>{event.preventDefault();const form=event.currentTarget;const button=form.querySelector('button');button.disabled=true;try{const result=await api(action,Object.fromEntries(new FormData(form)));if(action==='login'){render(result);message('Signed in successfully');}else{message('Account created. You can sign in now.');form.reset();}}catch(error){message(error.message);}finally{button.disabled=false;}});
let pending=null;
$('#transfer').addEventListener('submit',async event=>{event.preventDefault();const form=event.currentTarget;const button=form.querySelector('button');const fields=Object.fromEntries(new FormData(form));if(!/^\d+(\.\d{1,2})?$/.test(fields.amount)){message('Enter an amount with at most two decimal places');return;}const data={from:fields.from,to:fields.to,amount:Math.round(Number(fields.amount)*100)};const signature=JSON.stringify(data);if(!pending || pending.signature!==signature)pending={signature,key:crypto.randomUUID()};button.disabled=true;try{render(await api('transfers',data,pending.key));pending=null;form.reset();$('[name="to"]').selectedIndex=1;message('Transfer completed');}catch(error){message(error.message);}finally{button.disabled=false;}});
$('#logout').addEventListener('click',async()=>{try{await api('logout',{});pending=null;$('#dashboard').hidden=true;$('#auth').hidden=false;$('#login').reset();message('Signed out');}catch(error){message(error.message);}});
api('accounts').then(render).catch(()=>{});
