
const siteLoader=document.getElementById('siteLoader');
function dismissSiteLoader(){if(siteLoader){siteLoader.classList.add('is-hidden');setTimeout(()=>siteLoader.remove(),900)}}
window.addEventListener('load',()=>setTimeout(dismissSiteLoader,3000));
setTimeout(dismissSiteLoader,4500);

const supabaseReady=!!(window.supabase&&window.SUPABASE_URL&&window.SUPABASE_ANON_KEY&&window.SUPABASE_URL!=='YOUR_SUPABASE_URL');
const db=supabaseReady?window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY):null;
const cart={};
const countEl=document.getElementById('count'),cartItemsEl=document.getElementById('cartItems'),
subtotalEl=document.getElementById('cartSubtotal'),bagSubtitle=document.getElementById('bagSubtitle'),
drawer=document.getElementById('cartDrawer'),checkoutPanel=document.getElementById('checkoutPanel');
const money=n=>'Rs. '+Number(n||0).toLocaleString('en-PK',{minimumFractionDigits:2,maximumFractionDigits:2});
const cartCount=()=>Object.values(cart).reduce((s,x)=>s+x.qty,0);
const cartTotal=()=>Object.values(cart).reduce((s,x)=>s+x.qty*x.price,0);
let currentSession=null,authMode='signup',pendingPhone=null;
const accountModal=document.getElementById('accountModal'),ordersModal=document.getElementById('ordersModal');
function showModal(id){document.getElementById(id).classList.add('open');}
function hideModal(id){document.getElementById(id).classList.remove('open');}
function updateAccountButton(){const b=document.getElementById('accountButton');b.textContent=currentSession?'👤 '+(currentSession.user.user_metadata?.username||'MY ACCOUNT'):'👤 CREATE ACCOUNT / SIGN IN';}
function setAuthMode(mode){authMode=mode;const signup=mode==='signup';document.getElementById('accountTitle').textContent=signup?'Create your account':'Welcome back';document.getElementById('accountIntro').textContent=signup?'Create an account to order and track your purchases from any device.':'Sign in to see your saved orders and continue shopping.';document.getElementById('usernameLabel').hidden=!signup;document.getElementById('accountUsername').required=signup;document.getElementById('accountPassword').autocomplete=signup?'new-password':'current-password';document.getElementById('accountSubmit').textContent=signup?'CREATE ACCOUNT':'SIGN IN';document.getElementById('switchAuth').textContent=signup?'Already have an account? Sign in':'New to FIND FRESH? Create an account';document.getElementById('accountMessage').textContent='';document.getElementById('phoneVerifyPanel').hidden=true;pendingPhone=null;}
function openAccount(){setAuthMode('signup');showModal('accountModal');}
async function syncSession(){if(!db)return;const {data}=await db.auth.getSession();currentSession=data?.session||null;updateAccountButton();}
document.getElementById('accountMethod').addEventListener('change',e=>{const phone=e.target.value==='phone',input=document.getElementById('accountIdentity'),label=document.getElementById('accountIdentityLabel');label.firstChild.textContent=phone?'Mobile number':'Email address';input.type=phone?'tel':'email';input.autocomplete=phone?'tel':'email';input.placeholder=phone?'+92 3XX XXXXXXX':'you@gmail.com';});
document.getElementById('switchAuth').addEventListener('click',()=>setAuthMode(authMode==='signup'?'signin':'signup'));
document.getElementById('accountButton').addEventListener('click',()=>{if(currentSession){const u=currentSession.user;document.getElementById('accountMessage').textContent='Signed in as '+(u.email||u.phone||'customer')+'.';setAuthMode('signin');showModal('accountModal');}else openAccount();});
document.getElementById('accountForm').addEventListener('submit',async e=>{e.preventDefault();const msg=document.getElementById('accountMessage'),btn=document.getElementById('accountSubmit');if(!db){msg.textContent='Account service is unavailable. Please try again later.';return;}const method=document.getElementById('accountMethod').value,identity=document.getElementById('accountIdentity').value.trim(),password=document.getElementById('accountPassword').value,username=document.getElementById('accountUsername').value.trim();btn.disabled=true;msg.textContent=authMode==='signup'?'Creating account…':'Signing in…';let result;
try{if(authMode==='signup'){const credentials={password,options:{data:{username},emailRedirectTo:window.location.origin}};if(method==='email')credentials.email=identity;else credentials.phone=identity;result=await db.auth.signUp(credentials);if(!result.error&&result.data.session){currentSession=result.data.session;updateAccountButton();msg.textContent='Account created. You are signed in.';setTimeout(()=>hideModal('accountModal'),900);}else if(!result.error){if(method==='phone'){pendingPhone=identity;document.getElementById('phoneVerifyPanel').hidden=false;msg.textContent='We sent an SMS verification code. Enter it below to activate your account.';}else{msg.textContent='Account created. Check your email to confirm, then sign in.';}}}
else{result=await db.auth.signInWithPassword(method==='email'?{email:identity,password}:{phone:identity,password});if(!result.error){currentSession=result.data.session;updateAccountButton();msg.textContent='You are signed in. Your orders are available on this device.';setTimeout(()=>hideModal('accountModal'),700);}}
if(result?.error)msg.textContent=result.error.message;
}catch(err){msg.textContent=err.message||'Could not complete account request.';}finally{btn.disabled=false;}});

document.getElementById('verifyPhoneButton').addEventListener('click',async()=>{const code=document.getElementById('phoneVerifyCode').value.trim(),msg=document.getElementById('accountMessage'),btn=document.getElementById('verifyPhoneButton');if(!pendingPhone||!code){msg.textContent='Enter the SMS code first.';return;}btn.disabled=true;const {data,error}=await db.auth.verifyOtp({phone:pendingPhone,token:code,type:'sms'});btn.disabled=false;if(error){msg.textContent=error.message;return;}currentSession=data.session;updateAccountButton();msg.textContent='Phone verified. Your account is ready.';setTimeout(()=>hideModal('accountModal'),800);});
document.querySelectorAll('[data-close-modal]').forEach(b=>b.addEventListener('click',()=>hideModal(b.dataset.closeModal)));
[accountModal,ordersModal].forEach(m=>m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('open')}));
function prettyStatus(s){return ({pending:'Pending',confirmed:'Confirmed',processing:'Processing',shipped:'On the way',delivered:'Delivered',cancelled:'Cancelled'})[s]||s;}
async function showCustomerOrders(){if(!db){alert('Order service is unavailable.');return;}await syncSession();if(!currentSession){setAuthMode('signin');showModal('accountModal');document.getElementById('accountMessage').textContent='Please sign in to see your orders.';return;}showModal('ordersModal');const list=document.getElementById('ordersList');list.innerHTML='<p>Loading your orders…</p>';const {data,error}=await db.from('orders').select('id,order_number,status,payment_status,payment_method,total,created_at,order_items(product_name,quantity,line_total)').order('created_at',{ascending:false}).limit(100);if(error){list.textContent='Could not load orders: '+error.message;return;}if(!data?.length){list.innerHTML='<p>You have no orders yet. Your orders will appear here after checkout.</p>';return;}list.replaceChildren();data.forEach(o=>{const card=document.createElement('article');card.className='order-card';const h=document.createElement('h3');h.textContent='Order '+o.order_number;const status=document.createElement('span');status.className='order-status';status.textContent=prettyStatus(o.status);const items=document.createElement('p');items.textContent=(o.order_items||[]).map(i=>i.product_name+' × '+i.quantity).join(', ');const total=document.createElement('p');total.textContent='Total: '+money(o.total);const pay=document.createElement('p');pay.textContent='Payment: '+(o.payment_status==='paid'?'Paid':o.payment_status==='refunded'?'Refunded':'Pending · Cash on delivery');const date=document.createElement('p');date.textContent=new Date(o.created_at).toLocaleString();card.append(h,status,items,total,pay,date);list.append(card);});}
document.getElementById('ordersButton').addEventListener('click',showCustomerOrders);

function renderCart(){
  const entries=Object.entries(cart);countEl.textContent=cartCount();
  subtotalEl.textContent=money(cartTotal());
  bagSubtitle.textContent=cartCount()+' item'+(cartCount()===1?'':'s')+' selected';
  cartItemsEl.replaceChildren();
  if(!entries.length){const empty=document.createElement('div');empty.className='cart-empty';empty.textContent='Your bag is empty. Add a few favourites to get started.';cartItemsEl.append(empty);return;}
  entries.forEach(([id,p])=>{
    const row=document.createElement('div');row.className='cart-row';
    const info=document.createElement('div'),name=document.createElement('h3'),price=document.createElement('small');
    name.textContent=p.name;price.textContent=money(p.price)+' each';info.append(name,price);
    const qty=document.createElement('div');qty.className='qty';
    const minus=document.createElement('button');minus.type='button';minus.textContent='−';minus.dataset.action='minus';minus.dataset.key=id;
    const amount=document.createElement('span');amount.textContent=p.qty;
    const plus=document.createElement('button');plus.type='button';plus.textContent='+';plus.dataset.action='plus';plus.dataset.key=id;
    qty.append(minus,amount,plus);row.append(info,qty);cartItemsEl.append(row);
  });
}
function openCart(){document.body.classList.add('cart-open');drawer.setAttribute('aria-hidden','false')}
function closeCart(){document.body.classList.remove('cart-open');drawer.setAttribute('aria-hidden','true')}
function setCheckout(show){checkoutPanel.hidden=!show;cartItemsEl.hidden=show;document.querySelector('#cartDrawer .subtotal').hidden=show;document.querySelector('#cartDrawer .note').hidden=show;document.getElementById('continueShopping').hidden=show;document.getElementById('checkoutStart').hidden=show;}
function categoryKey(v){
  const x=String(v||'').toLowerCase().trim();
  if(['banana','banana chips','banana chips'].includes(x))return 'banana';
  if(['fast','frozen fast','frozen fast foods','fast foods'].includes(x))return 'fast';
  if(['traditional','frozen traditional'].includes(x))return 'traditional';
  return null;
}
function makeCard(p){
  const category=categoryKey(p.category);if(!category)return;
  const card=document.createElement('article');card.className='card';card.dataset.category=category;card.dataset.name=p.name;
  const media=document.createElement('div');media.className='product-image '+(category==='banana'?'banana':category==='fast'?'samosa':'chicken');
  if(p.image_url){const img=document.createElement('img');img.src=p.image_url;img.alt=p.name;img.loading='lazy';media.append(img);}
  if(p.tag){const tag=document.createElement('span');tag.className='tag';tag.textContent=p.tag;media.append(tag);}
  const title=document.createElement('h3');title.textContent=p.name;
  const desc=document.createElement('p');desc.textContent=p.description||'A FIND FRESH favourite.';
  const bottom=document.createElement('div');bottom.className='bottom';
  const price=document.createElement('span');price.className='price';price.textContent=money(p.price);
  const add=document.createElement('button');add.className='add';add.type='button';add.textContent='ADD TO BAG +';add.dataset.productId=p.id;
  if(Number(p.stock)<=0){add.disabled=true;add.textContent='OUT OF STOCK';}
  bottom.append(price,add);card.append(media,title,desc,bottom);return card;
}
async function loadStoreProducts(){
  if(!supabaseReady)return;
  try{
    const {data,error}=await db.from('products').select('id,name,category,price,stock,tag,image_url,description,active').eq('active',true).order('created_at',{ascending:false});
    if(error)throw error;
    if(!data||!data.length)return;
    const groups={banana:[],fast:[],traditional:[]};
    data.forEach(p=>{const key=categoryKey(p.category);if(key)groups[key].push(p);});
    Object.entries(groups).forEach(([key,items])=>{
      const section=document.getElementById(key),grid=section?.querySelector('.grid');if(!grid)return;
      grid.replaceChildren();items.forEach(p=>{const card=makeCard(p);if(card)grid.append(card);});
    });
    document.querySelectorAll('.section-head,.card').forEach(el=>el.classList.add('reveal','visible'));
  }catch(e){console.error('Could not load catalogue:',e);}
}
document.addEventListener('click',e=>{
  const add=e.target.closest('.card .add');if(add){
    if(!supabaseReady){alert('The online catalogue is not configured yet. Please contact FIND FRESH.');return;}
    const id=add.dataset.productId;
    if(!id){alert('This product is not available for online ordering yet.');return;}
    const card=add.closest('.card');
    // Use the rendered catalogue data attributes populated from the trusted database response.
    const product=window.storeProductMap?.[id];
    if(!product){alert('Please refresh the page and try again.');return;}
    if(!cart[id])cart[id]={name:product.name,price:Number(product.price),qty:0};
    if(cart[id].qty>=Number(product.stock)){alert('Sorry, only '+product.stock+' item(s) are currently in stock.');return;}
    cart[id].qty++;renderCart();openCart();add.textContent='ADDED ✓';setTimeout(()=>add.textContent='ADD TO BAG +',800);
  }
});
window.storeProductMap={};
async function loadStoreProductsWithMap(){
  if(!supabaseReady)return;
  try{
    const {data,error}=await db.from('products').select('id,name,category,price,stock,tag,image_url,description,active').eq('active',true).order('created_at',{ascending:false});
    if(error)throw error;if(!data?.length){document.querySelectorAll('.card .add').forEach(b=>{b.disabled=true;b.textContent='COMING SOON';});return;}
    data.forEach(p=>window.storeProductMap[p.id]=p);
    const groups={banana:[],fast:[],traditional:[]};data.forEach(p=>{const k=categoryKey(p.category);if(k)groups[k].push(p);});
    Object.entries(groups).forEach(([key,items])=>{const grid=document.getElementById(key)?.querySelector('.grid');if(!grid)return;grid.replaceChildren();items.forEach(p=>{const c=makeCard(p);if(c)grid.append(c);});});
    document.querySelectorAll('.section-head,.card').forEach(el=>el.classList.add('reveal','visible'));
  }catch(e){console.error(e);}
}
cartItemsEl.addEventListener('click',e=>{
  const b=e.target.closest('button[data-action]');if(!b)return;const p=cart[b.dataset.key];if(!p)return;
  if(b.dataset.action==='plus'){const product=window.storeProductMap[b.dataset.key];if(product&&p.qty>=Number(product.stock)){alert('No more stock is available.');return;}p.qty++;}
  else p.qty--;if(p.qty<=0)delete cart[b.dataset.key];renderCart();
});
document.getElementById('bagButton').addEventListener('click',openCart);
document.getElementById('closeBag').addEventListener('click',closeCart);
document.getElementById('drawerBackdrop').addEventListener('click',closeCart);
document.getElementById('continueShopping').addEventListener('click',closeCart);
document.getElementById('checkoutStart').addEventListener('click',async()=>{if(!cartCount()){alert('Your bag is empty.');return;}await syncSession();if(!currentSession){openAccount();document.getElementById('accountMessage').textContent='Create an account or sign in before checkout.';return;}setCheckout(true);const u=currentSession.user,meta=u.user_metadata||{};const f=document.getElementById('checkoutForm');f.elements.username.value=meta.username||'';f.elements.full_name.value=meta.username||'';f.elements.email.value=u.email||'';f.elements.phone.value=u.phone||'';});
document.getElementById('backToBag').addEventListener('click',()=>setCheckout(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeCart();});
document.getElementById('checkoutForm').addEventListener('submit',async e=>{
  e.preventDefault();if(!db){document.getElementById('checkoutMessage').textContent='Online ordering is not configured yet.';return;}
  await syncSession();if(!currentSession){openAccount();document.getElementById('checkoutMessage').textContent='Please sign in before placing your order.';return;}if(!cartCount())return;
  const form=e.currentTarget,btn=document.getElementById('placeOrderBtn');btn.disabled=true;btn.textContent='PLACING ORDER…';
  const fd=new FormData(form);
  const customer={username:String(fd.get('username')).trim(),full_name:String(fd.get('full_name')).trim(),phone:String(fd.get('phone')).trim(),email:String(fd.get('email')).trim()||null,address:String(fd.get('address')).trim(),city:String(fd.get('city')).trim()};
  const items=Object.entries(cart).map(([product_id,p])=>({product_id,quantity:p.qty}));
  const {data,error}=await db.rpc('place_store_order',{p_customer:customer,p_items:items,p_notes:String(fd.get('notes')).trim()||null});
  btn.disabled=false;btn.textContent='PLACE ORDER';
  const msg=document.getElementById('checkoutMessage');
  if(error){msg.textContent=error.message;return;}
  const orderNo=data?.order_number||'received';
  msg.textContent='Thank you! Your order '+orderNo+' has been received. FIND FRESH will contact you to confirm delivery.';
  Object.keys(cart).forEach(k=>delete cart[k]);renderCart();form.reset();document.getElementById('ordersMessage').textContent='';setTimeout(()=>{setCheckout(false);closeCart();msg.textContent='';},5000);
});
const nav=document.getElementById('nav');
document.getElementById('menu').addEventListener('click',()=>nav.classList.toggle('open'));
nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>nav.classList.remove('open')));
document.querySelectorAll('.category').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('.category').forEach(b=>b.classList.remove('active'));btn.classList.add('active');const target=btn.dataset.filter==='all'?'banana':btn.dataset.filter;const el=document.getElementById(target);if(el)el.scrollIntoView({behavior:'smooth',block:'start'});}));
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');io.unobserve(e.target)}}),{threshold:.12});
document.querySelectorAll('.section-head,.card,.story-box').forEach(el=>el.classList.add('reveal'));
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
syncSession();if(db)db.auth.onAuthStateChange((_event,session)=>{currentSession=session;updateAccountButton();});
loadStoreProductsWithMap();
