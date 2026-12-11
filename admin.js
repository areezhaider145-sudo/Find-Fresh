
const db=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY);
const $=id=>document.getElementById(id);
const money=n=>'Rs. '+Number(n||0).toLocaleString('en-PK',{minimumFractionDigits:2,maximumFractionDigits:2});
const categoryNames={banana:'Banana Chips',fast:'Frozen Fast Foods',traditional:'Frozen Traditional'};
let products=[],orders=[],customers=[];
function msg(id,t,bad=false){$(id).textContent=t;$(id).style.color=bad?'#ff9b8f':'#a5f56b';}
function node(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function show(on){$('loginPanel').classList.toggle('hidden',on);$('dashboard').classList.toggle('hidden',!on);$('logout').classList.toggle('hidden',!on);}
async function verifyAdmin(){
 const {data:{user},error}=await db.auth.getUser();if(error||!user){show(false);return;}
 const {data:member,error:me}=await db.from('admin_users').select('user_id').eq('user_id',user.id).maybeSingle();
 if(me||!member){await db.auth.signOut();show(false);msg('loginStatus','This account is not listed as an admin.',true);return;}
 show(true);await refreshAll();
}
$('loginForm').addEventListener('submit',async e=>{e.preventDefault();msg('loginStatus','Signing in…');const {error}=await db.auth.signInWithPassword({email:$('email').value,password:$('password').value});if(error){msg('loginStatus',error.message,true);return;}await verifyAdmin();});
$('logout').addEventListener('click',async()=>{await db.auth.signOut();show(false);});
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===b));['orders','customers','products'].forEach(k=>$('tab-'+k).classList.toggle('hidden',b.dataset.tab!==k));}));
async function refreshAll(){await Promise.all([loadOrders(),loadCustomers(),loadProducts()]);updateStats();}
async function loadOrders(){
 msg('ordersStatus','Loading orders…');
 const {data,error}=await db.from('orders').select('id,order_number,status,payment_status,payment_method,subtotal,delivery_fee,total,notes,created_at,customers(full_name,phone,email,address,city),order_items(product_name,quantity,unit_price,line_total)').order('created_at',{ascending:false}).limit(500);
 if(error){msg('ordersStatus',error.message,true);return;}
 orders=data||[];renderOrders();
}
function renderOrders(){
 const body=$('orderRows');body.replaceChildren();
 if(!orders.length){body.append(node('tr'));const tr=body.lastChild,td=node('td','No orders yet. Orders submitted from your storefront will appear here.','empty');td.colSpan=7;tr.append(td);}
 orders.forEach(o=>{
  const tr=node('tr'),c=o.customers||{},cust=node('td',undefined,'customer-cell');
  cust.append(node('strong',c.full_name||'Customer'));
  cust.append(node('div',c.phone||'No phone'));
  if(c.email)cust.append(node('div',c.email));
  cust.append(node('div',(c.address||'')+(c.city?', '+c.city:''),'small'));
  const orderCell=node('td',undefined);orderCell.append(node('strong','#'+o.order_number),node('div',new Date(o.created_at).toLocaleString(),'small'));
  const itemCell=node('td',undefined,'order-items');(o.order_items||[]).forEach(i=>itemCell.append(node('div',`${i.product_name} × ${i.quantity} — ${money(i.line_total)}`,'small')));
  const total=node('td',money(o.total));const payment=node('td',undefined);payment.append(node('div',o.payment_method==='cash_on_delivery'?'Cash on delivery':o.payment_method),node('span',o.payment_status,'pill'));
  const statusCell=node('td'),select=node('select',undefined,'status-select');['pending','confirmed','processing','shipped','delivered','cancelled'].forEach(s=>{const op=node('option',s);op.value=s;op.selected=o.status===s;select.append(op);});statusCell.append(select);
  const updateCell=node('td'),pay=node('select',undefined,'status-select');['pending','paid','refunded'].forEach(s=>{const op=node('option',s);op.value=s;op.selected=o.payment_status===s;pay.append(op);});
  const save=node('button','Save');save.className='secondary';save.addEventListener('click',async()=>{save.disabled=true;const {error}=await db.from('orders').update({status:select.value,payment_status:pay.value,updated_at:new Date().toISOString()}).eq('id',o.id);save.disabled=false;if(error){msg('ordersStatus',error.message,true);return;}msg('ordersStatus','Order #'+o.order_number+' updated.');await refreshAll();});
  const remove=node('button','Delete order','danger');remove.style.marginTop='7px';remove.addEventListener('click',async()=>{if(!confirm(`Delete order #${o.order_number}? Its order items will also be deleted. This cannot be undone.`))return;remove.disabled=true;const {error:delError}=await db.rpc('admin_delete_order',{p_order_id:o.id});if(delError){remove.disabled=false;msg('ordersStatus',delError.message,true);return;}msg('ordersStatus','Order #'+o.order_number+' deleted.');await refreshAll();});
  updateCell.append(pay,node('div'),save,remove);tr.append(orderCell,cust,itemCell,total,payment,statusCell,updateCell);body.append(tr);
 });
}
async function loadCustomers(){
 msg('customersStatus','Loading customers…');
 const {data,error}=await db.rpc('admin_customer_directory');
 if(error){msg('customersStatus',error.message,true);return;}
 customers=data||[];
 const body=$('customerRows');body.replaceChildren();
 if(!customers.length){const tr=node('tr'),td=node('td','No customers yet. Customer details are saved when an order is placed.','empty');td.colSpan=6;tr.append(td);body.append(tr);}
 customers.forEach(c=>{const tr=node('tr'),name=node('td',c.full_name),phone=node('td',c.phone),email=node('td',c.email||'—'),address=node('td',(c.address||'')+(c.city?', '+c.city:'')),count=node('td',String(c.order_count)),value=node('td',money(c.customer_value)),actions=node('td');
  const edit=node('button','Edit','secondary');edit.addEventListener('click',()=>fillCustomerForm(c));
  const del=node('button','Delete','danger');del.style.marginLeft='6px';del.disabled=Number(c.order_count)>0;del.title=del.disabled?'Customers with orders cannot be deleted; edit their details instead.':'';del.addEventListener('click',async()=>{if(!confirm(`Delete customer ${c.full_name}? This cannot be undone.`))return;del.disabled=true;const {error:delError}=await db.from('customers').delete().eq('id',c.id);if(delError){del.disabled=false;msg('customersStatus',delError.message,true);return;}msg('customersStatus','Customer deleted.');await loadCustomers();});
  actions.append(edit,del);tr.append(name,phone,email,address,count,value,actions);body.append(tr);});
 msg('customersStatus',customers.length+' customer record(s)');
}
async function loadProducts(){
 msg('productsStatus','Loading products…');
 const {data,error}=await db.from('products').select('*').order('created_at',{ascending:false});
 if(error){msg('productsStatus',error.message,true);return;}products=data||[];renderProducts();
}
function renderProducts(){
 const q=$('search').value.trim().toLowerCase(),body=$('productRows');body.replaceChildren();
 products.filter(p=>(p.name+' '+p.category).toLowerCase().includes(q)).forEach(p=>{
  const tr=node('tr'),imgCell=node('td');if(p.image_url){const img=document.createElement('img');img.src=p.image_url;img.alt=p.name;img.onerror=()=>img.remove();imgCell.append(img);}
  const vals=[p.name,categoryNames[p.category]||p.category,money(p.price),String(p.stock),p.active?'Active':'Inactive'];tr.append(imgCell);
  vals.forEach(v=>tr.append(node('td',v)));
  const actions=node('td'),edit=node('button','Edit','secondary'),del=node('button','Delete','danger');edit.addEventListener('click',()=>fillForm(p));del.addEventListener('click',()=>deleteProduct(p.id));actions.append(edit,del);tr.append(actions);body.append(tr);
 });
 msg('productsStatus',products.length+' product(s)');
}
async function updateStats(){
 const {data,error}=await db.rpc('admin_sales_summary');
 if(error){msg('ordersStatus','Could not load dashboard totals: '+error.message,true);return;}
 $('statOrders').textContent=Number(data.total_orders||0).toLocaleString();
 $('statPending').textContent=Number(data.pending_orders||0).toLocaleString();
 $('statOrderValue').textContent=money(data.total_order_value);
 $('statPaidSales').textContent=money(data.paid_sales);
}
function fillForm(p){
 $('productId').value=p.id;$('name').value=p.name;$('category').value=p.category;$('price').value=p.price;$('stock').value=p.stock;$('tag').value=p.tag||'';$('image_url').value=p.image_url||'';$('description').value=p.description||'';$('active').checked=p.active!==false;$('formHeading').textContent='Edit product';$('saveBtn').textContent='Save changes';$('cancelEdit').classList.remove('hidden');window.scrollTo({top:0,behavior:'smooth'});
}
function clearForm(){$('productForm').reset();$('productId').value='';$('stock').value=0;$('active').checked=true;$('formHeading').textContent='Add a product';$('saveBtn').textContent='Add product';$('cancelEdit').classList.add('hidden');msg('formStatus','');}
$('resetForm').addEventListener('click',clearForm);$('cancelEdit').addEventListener('click',clearForm);$('search').addEventListener('input',renderProducts);
$('productForm').addEventListener('submit',async e=>{
 e.preventDefault();const id=$('productId').value,btn=$('saveBtn');btn.disabled=true;msg('formStatus','Saving…');
 const payload={name:$('name').value.trim(),category:$('category').value,price:Number($('price').value),stock:Number($('stock').value),tag:$('tag').value.trim()||null,image_url:$('image_url').value.trim()||null,description:$('description').value.trim()||null,active:$('active').checked,updated_at:new Date().toISOString()};
 const {error}=id?await db.from('products').update(payload).eq('id',id):await db.from('products').insert(payload);
 btn.disabled=false;if(error){msg('formStatus',error.message,true);return;}msg('formStatus',id?'Product updated.':'Product added.');clearForm();await loadProducts();
});
async function deleteProduct(id){const p=products.find(x=>x.id===id);if(!p||!confirm(`Permanently delete "${p.name}"?`))return;const {error}=await db.from('products').delete().eq('id',id);if(error){msg('productsStatus',error.message,true);return;}await loadProducts();}

function fillCustomerForm(c){$('customerId').value=c.id;$('customerName').value=c.full_name||'';$('customerPhone').value=c.phone||'';$('customerEmail').value=c.email||'';$('customerAddress').value=c.address||'';$('customerCity').value=c.city||'';$('customerFormHeading').textContent='Edit customer';$('customerSave').textContent='Save customer';$('customerCancel').classList.remove('hidden');$('customerName').focus();}
function clearCustomerForm(){$('customerForm').reset();$('customerId').value='';$('customerFormHeading').textContent='Add customer';$('customerSave').textContent='Add customer';$('customerCancel').classList.add('hidden');msg('customerFormStatus','');}
$('customerCancel').addEventListener('click',clearCustomerForm);
$('customerForm').addEventListener('submit',async e=>{e.preventDefault();const id=$('customerId').value,btn=$('customerSave');btn.disabled=true;msg('customerFormStatus','Saving…');const payload={full_name:$('customerName').value.trim(),phone:$('customerPhone').value.trim(),email:$('customerEmail').value.trim()||null,address:$('customerAddress').value.trim(),city:$('customerCity').value.trim(),updated_at:new Date().toISOString()};const result=id?await db.from('customers').update(payload).eq('id',id):await db.from('customers').insert(payload);btn.disabled=false;if(result.error){msg('customerFormStatus',result.error.message,true);return;}msg('customerFormStatus',id?'Customer updated.':'Customer added.');clearCustomerForm();await loadCustomers();});

$('refreshOrders').addEventListener('click',loadOrders);$('refreshCustomers').addEventListener('click',loadCustomers);
verifyAdmin();
