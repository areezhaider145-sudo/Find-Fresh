from pathlib import Path
p=Path('/mnt/data/findfresh_work/index.html')
s=p.read_text()
css='''
/* Customer account and cross-device order tracking */
.customer-actions{position:fixed;right:22px;bottom:94px;z-index:36;display:flex;flex-direction:column;gap:9px;align-items:flex-end}
.customer-action{border:1px solid #9be96d;border-radius:26px;padding:12px 17px;background:#0b1b10;color:#efffe8;font-size:11px;font-weight:900;box-shadow:0 8px 24px #0009;letter-spacing:.3px}
.customer-action.primary{background:linear-gradient(135deg,#a8f66a,#39b83d);color:#071108}
.customer-modal{position:fixed;inset:0;z-index:80;background:#000c;display:none;align-items:center;justify-content:center;padding:18px}
.customer-modal.open{display:flex}
.customer-dialog{width:min(520px,100%);max-height:88vh;overflow:auto;background:#0b1b10;border:1px solid #72c94a;border-radius:20px;padding:24px;box-shadow:0 25px 80px #000c}
.customer-dialog h2{font:700 27px 'Lora';margin:0 0 8px}.customer-dialog p{color:#b8c9b4;font-size:12px;line-height:1.6}
.customer-dialog label{display:block;margin:12px 0;color:#eaf5e5;font-size:12px}
.customer-dialog input,.customer-dialog select{display:block;width:100%;margin-top:6px;padding:12px;border:1px solid #426b3b;border-radius:9px;background:#07140b;color:#f5f8f2;font:inherit;min-height:44px}
.customer-dialog button{font:inherit;cursor:pointer}.customer-dialog .modal-submit{width:100%;padding:13px;border:0;border-radius:24px;background:linear-gradient(135deg,#a8f66a,#39b83d);color:#071108;font-weight:900;margin-top:10px}
.customer-dialog .modal-close{float:right;background:transparent;border:0;color:white;font-size:25px}.customer-dialog .switch-auth{border:0;background:none;color:#a5f56b;text-decoration:underline;padding:10px 0}
.customer-message{font-size:12px;line-height:1.5;color:#c9efb7;min-height:18px}.order-card{border:1px solid #365a31;border-radius:12px;padding:14px;margin:12px 0;background:#102317}.order-card h3{margin:0 0 6px;font-size:14px}.order-card p{margin:4px 0}.order-status{display:inline-block;border-radius:20px;padding:5px 9px;background:#254b2b;color:#c9ffac;font-size:10px;font-weight:800;text-transform:uppercase}
@media(max-width:600px){.customer-actions{right:12px;bottom:88px}.customer-action{padding:11px 13px;font-size:10px}.customer-dialog{padding:19px}}
'''
s=s.replace('</style>',css+'\n</style>',1)
s=s.replace('<button aria-label="Open shopping bag" class="bag" id="bagButton" type="button">🛍 BAG <b id="count">0</b></button>', '''<div class="customer-actions">
<button class="customer-action" id="accountButton" type="button">👤 MY ACCOUNT</button>
<button class="customer-action primary" id="ordersButton" type="button">📦 SEE YOUR ORDER</button>
</div>
<button aria-label="Open shopping bag" class="bag" id="bagButton" type="button">🛍 BAG <b id="count">0</b></button>''')
# Add username to checkout profile fields
s=s.replace('<label>Full name<input autocomplete="name" maxlength="120" name="full_name" required=""/></label>', '<label>Username<input autocomplete="nickname" maxlength="40" name="username" required=""/></label>\n<label>Full name<input autocomplete="name" maxlength="120" name="full_name" required=""/></label>')
# Add account and order modals before footer
needle='<footer><span>© 2026 FIND FRESH. All rights reserved.</span>'
modals='''<section aria-label="Customer account" aria-modal="true" class="customer-modal" id="accountModal" role="dialog">
<div class="customer-dialog"><button class="modal-close" data-close-modal="accountModal" aria-label="Close">×</button><h2 id="accountTitle">Create your account</h2><p id="accountIntro">Create an account to order and track your purchases from any device.</p>
<form id="accountForm">
<label>Sign in / register using<select id="accountMethod"><option value="email">Gmail / Email</option><option value="phone">Mobile number</option></select></label>
<label id="accountIdentityLabel">Email address<input id="accountIdentity" autocomplete="username" type="email" placeholder="you@gmail.com" required></label>
<label id="usernameLabel">Username<input id="accountUsername" autocomplete="nickname" maxlength="40" placeholder="Choose a username" required></label>
<label>Password<input id="accountPassword" autocomplete="new-password" type="password" minlength="8" required placeholder="At least 8 characters"></label>
<button class="modal-submit" id="accountSubmit" type="submit">CREATE ACCOUNT</button></form>
<button class="switch-auth" id="switchAuth" type="button">Already have an account? Sign in</button><p class="customer-message" id="accountMessage" aria-live="polite"></p>
</div></section>
<section aria-label="Your orders" aria-modal="true" class="customer-modal" id="ordersModal" role="dialog">
<div class="customer-dialog"><button class="modal-close" data-close-modal="ordersModal" aria-label="Close">×</button><h2>Your orders</h2><p>Order history and live status linked to your account.</p><div id="ordersList"><p>Loading your orders…</p></div><p class="customer-message" id="ordersMessage" aria-live="polite"></p></div></section>
'''
s=s.replace(needle,modals+needle,1)
# Insert auth/tracking helpers after cart total declarations
needle="const cartTotal=()=>Object.values(cart).reduce((s,x)=>s+x.qty*x.price,0);"
js='''
let currentSession=null,authMode='signup';
const accountModal=document.getElementById('accountModal'),ordersModal=document.getElementById('ordersModal');
function showModal(id){document.getElementById(id).classList.add('open');}
function hideModal(id){document.getElementById(id).classList.remove('open');}
function updateAccountButton(){const b=document.getElementById('accountButton');b.textContent=currentSession?'👤 '+(currentSession.user.user_metadata?.username||'MY ACCOUNT'):'👤 CREATE ACCOUNT / SIGN IN';}
function setAuthMode(mode){authMode=mode;const signup=mode==='signup';document.getElementById('accountTitle').textContent=signup?'Create your account':'Welcome back';document.getElementById('accountIntro').textContent=signup?'Create an account to order and track your purchases from any device.':'Sign in to see your saved orders and continue shopping.';document.getElementById('usernameLabel').hidden=!signup;document.getElementById('accountUsername').required=signup;document.getElementById('accountPassword').autocomplete=signup?'new-password':'current-password';document.getElementById('accountSubmit').textContent=signup?'CREATE ACCOUNT':'SIGN IN';document.getElementById('switchAuth').textContent=signup?'Already have an account? Sign in':'New to FIND FRESH? Create an account';document.getElementById('accountMessage').textContent='';}
function openAccount(){setAuthMode('signup');showModal('accountModal');}
async function syncSession(){if(!db)return;const {data}=await db.auth.getSession();currentSession=data?.session||null;updateAccountButton();}
document.getElementById('accountMethod').addEventListener('change',e=>{const phone=e.target.value==='phone',input=document.getElementById('accountIdentity'),label=document.getElementById('accountIdentityLabel');label.firstChild.textContent=phone?'Mobile number':'Email address';input.type=phone?'tel':'email';input.autocomplete=phone?'tel':'email';input.placeholder=phone?'+92 3XX XXXXXXX':'you@gmail.com';});
document.getElementById('switchAuth').addEventListener('click',()=>setAuthMode(authMode==='signup'?'signin':'signup'));
document.getElementById('accountButton').addEventListener('click',()=>{if(currentSession){const u=currentSession.user;document.getElementById('accountMessage').textContent='Signed in as '+(u.email||u.phone||'customer')+'.';setAuthMode('signin');showModal('accountModal');}else openAccount();});
document.getElementById('accountForm').addEventListener('submit',async e=>{e.preventDefault();const msg=document.getElementById('accountMessage'),btn=document.getElementById('accountSubmit');if(!db){msg.textContent='Account service is unavailable. Please try again later.';return;}const method=document.getElementById('accountMethod').value,identity=document.getElementById('accountIdentity').value.trim(),password=document.getElementById('accountPassword').value,username=document.getElementById('accountUsername').value.trim();btn.disabled=true;msg.textContent=authMode==='signup'?'Creating account…':'Signing in…';let result;
try{if(authMode==='signup'){const credentials={password,options:{data:{username}}};if(method==='email')credentials.email=identity;else credentials.phone=identity;result=await db.auth.signUp(credentials);if(!result.error&&result.data.session){currentSession=result.data.session;updateAccountButton();msg.textContent='Account created. You are signed in.';setTimeout(()=>hideModal('accountModal'),900);}else if(!result.error){msg.textContent=method==='email'?'Account created. Check your email to confirm, then sign in.':'Account created. Complete the phone verification if requested, then sign in.';}}
else{result=await db.auth.signInWithPassword(method==='email'?{email:identity,password}:{phone:identity,password});if(!result.error){currentSession=result.data.session;updateAccountButton();msg.textContent='You are signed in. Your orders are available on this device.';setTimeout(()=>hideModal('accountModal'),700);}}
if(result?.error)msg.textContent=result.error.message;
}catch(err){msg.textContent=err.message||'Could not complete account request.';}finally{btn.disabled=false;}});
document.querySelectorAll('[data-close-modal]').forEach(b=>b.addEventListener('click',()=>hideModal(b.dataset.closeModal)));
[accountModal,ordersModal].forEach(m=>m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('open')}));
function prettyStatus(s){return ({pending:'Pending',confirmed:'Confirmed',processing:'Processing',shipped:'On the way',delivered:'Delivered',cancelled:'Cancelled'})[s]||s;}
async function showCustomerOrders(){if(!db){alert('Order service is unavailable.');return;}await syncSession();if(!currentSession){setAuthMode('signin');showModal('accountModal');document.getElementById('accountMessage').textContent='Please sign in to see your orders.';return;}showModal('ordersModal');const list=document.getElementById('ordersList');list.innerHTML='<p>Loading your orders…</p>';const {data,error}=await db.from('orders').select('id,order_number,status,payment_status,payment_method,total,created_at,order_items(product_name,quantity,line_total)').order('created_at',{ascending:false}).limit(100);if(error){list.textContent='Could not load orders: '+error.message;return;}if(!data?.length){list.innerHTML='<p>You have no orders yet. Your orders will appear here after checkout.</p>';return;}list.replaceChildren();data.forEach(o=>{const card=document.createElement('article');card.className='order-card';const h=document.createElement('h3');h.textContent='Order '+o.order_number;const status=document.createElement('span');status.className='order-status';status.textContent=prettyStatus(o.status);const items=document.createElement('p');items.textContent=(o.order_items||[]).map(i=>i.product_name+' × '+i.quantity).join(', ');const total=document.createElement('p');total.textContent='Total: '+money(o.total);const pay=document.createElement('p');pay.textContent='Payment: '+(o.payment_status==='paid'?'Paid':o.payment_status==='refunded'?'Refunded':'Pending · Cash on delivery');const date=document.createElement('p');date.textContent=new Date(o.created_at).toLocaleString();card.append(h,status,items,total,pay,date);list.append(card);});}
document.getElementById('ordersButton').addEventListener('click',showCustomerOrders);
'''
s=s.replace(needle,needle+js,1)
# Gate checkout and populate details from session metadata
s=s.replace("document.getElementById('checkoutStart').addEventListener('click',()=>{if(!cartCount()){alert('Your bag is empty.');return;}setCheckout(true);});", "document.getElementById('checkoutStart').addEventListener('click',async()=>{if(!cartCount()){alert('Your bag is empty.');return;}await syncSession();if(!currentSession){openAccount();document.getElementById('accountMessage').textContent='Create an account or sign in before checkout.';return;}setCheckout(true);const u=currentSession.user,meta=u.user_metadata||{};const f=document.getElementById('checkoutForm');f.elements.username.value=meta.username||'';f.elements.full_name.value=meta.username||'';f.elements.email.value=u.email||'';f.elements.phone.value=u.phone||'';});")
# Checkout: ensure session, include username
s=s.replace("e.preventDefault();if(!db){document.getElementById('checkoutMessage').textContent='Online ordering is not configured yet.';return;}\n  if(!cartCount())return;", "e.preventDefault();if(!db){document.getElementById('checkoutMessage').textContent='Online ordering is not configured yet.';return;}\n  await syncSession();if(!currentSession){openAccount();document.getElementById('checkoutMessage').textContent='Please sign in before placing your order.';return;}if(!cartCount())return;")
s=s.replace("const customer={full_name:String(fd.get('full_name')).trim(),phone:", "const customer={username:String(fd.get('username')).trim(),full_name:String(fd.get('full_name')).trim(),phone:")
s=s.replace("Object.keys(cart).forEach(k=>delete cart[k]);renderCart();form.reset();setTimeout", "Object.keys(cart).forEach(k=>delete cart[k]);renderCart();form.reset();document.getElementById('ordersMessage').textContent='';setTimeout")
# auth session state and auth changes before initial product load
s=s.replace("loadStoreProductsWithMap();", "syncSession();if(db)db.auth.onAuthStateChange((_event,session)=>{currentSession=session;updateAccountButton();});\nloadStoreProductsWithMap();",1)
p.write_text(s)
