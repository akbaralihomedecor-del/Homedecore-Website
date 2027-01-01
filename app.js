const nav=document.getElementById('nav');
document.getElementById('hamb').addEventListener('click',()=>nav.classList.toggle('open'));
let activeFilter='all';
function applyFilters(){
  const term=document.getElementById('search').value.trim().toLowerCase();
  let visible=0;document.querySelectorAll('#products .product').forEach(card=>{
    const typeMatch=activeFilter==='all'||card.dataset.categoryId===activeFilter;
    const textMatch=card.innerText.toLowerCase().includes(term);
    card.style.display=typeMatch&&textMatch?'':'none';if(typeMatch&&textMatch)visible++;
  });
  const count=document.getElementById('resultCount');if(count)count.textContent=`${visible} ${visible===1?'design':'designs'} found`;
  let empty=document.getElementById('productEmptyState');
  if(visible===0){
    if(!empty){empty=document.createElement('p');empty.className='empty-state';empty.id='productEmptyState';document.getElementById('products')?.append(empty);}
    const hasProductCards=!!document.querySelector('#products .product');
    empty.textContent=!hasProductCards?'Products are coming soon. Please check back later.':(activeFilter==='all'?'No matching designs found. Try another search.':'Products are coming soon in this category.');
    empty.hidden=false;
  }else if(empty){empty.hidden=true;}
}
document.getElementById('search').addEventListener('input',applyFilters);
function selectCategory(categoryId, options={}){
  activeFilter=categoryId;
  document.querySelectorAll('#productFilters .filter').forEach(btn=>btn.classList.toggle('active',btn.dataset.filter===categoryId));
  const shop=document.getElementById('shop');
  const heading=shop?.querySelector('.section-heading h2');
  const category=window.__storeCategories?.find(c=>String(c.id)===String(categoryId));
  if(heading){
    heading.innerHTML='';
    if(category){heading.append(document.createTextNode('Explore '));const em=document.createElement('em');em.textContent=category.name;heading.append(em);}
    else {heading.append(document.createTextNode('Discover the '));const em=document.createElement('em');em.textContent='Details';heading.append(em);}
  }
  applyFilters();
  if(options.enter){
    shop?.classList.remove('category-enter');
    void shop?.offsetWidth;
    shop?.classList.add('category-enter');
    shop?.scrollIntoView({behavior:'smooth',block:'start'});
  }
}
document.querySelectorAll('#nav a').forEach(a=>a.addEventListener('click',()=>nav.classList.remove('open')));
function wa(item,quantity=1){
  const text=encodeURIComponent(`Assalam-o-Alaikum, I would like to order ${item}. Quantity: ${quantity}. Please confirm availability, delivery charges and order details.`);
  window.open(`https://wa.me/923014763304?text=${text}`,'_blank','noopener');
}
document.querySelectorAll('.order').forEach(btn=>btn.addEventListener('click',()=>wa(btn.dataset.item)));

const statusEl=document.getElementById('account-status');
const setStatus=(el,msg)=>{if(el)el.textContent=msg;};
let sb=null, currentUser=null, isAdmin=false;
if(!window.supabase){
  setStatus(statusEl,'Supabase library did not load. Check your internet connection and refresh the page.');
}else if(!window.SUPABASE_URL || !window.SUPABASE_PUBLISHABLE_KEY){
  setStatus(statusEl,'Supabase configuration is missing. Check config.js.');
}else{
  sb=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_PUBLISHABLE_KEY);
  boot();
}

async function boot(){
  const {data:{session}}=await sb.auth.getSession();
  await updateSession(session);
  sb.auth.onAuthStateChange((_event,session)=>{setTimeout(()=>updateSession(session),0);});
  setStatus(statusEl,'Supabase connection ready.');
}
async function updateSession(session){
  currentUser=session?.user||null; isAdmin=false;
  if(currentUser){
    // Use the database-side security-definer function to verify admin role.
    // This avoids relying on direct profile-row visibility in the browser.
    const {data:adminCheck,error:adminCheckError}=await sb.rpc('is_admin');
    isAdmin=adminCheck===true;
    if(adminCheckError){
      console.error('Admin role check failed:',adminCheckError);
      setStatus(statusEl,`Signed in as ${currentUser.email} · Admin check error: ${adminCheckError.message}`);
    }
  }
  document.getElementById('logout-btn').hidden=!currentUser;
  document.getElementById('admin-area').hidden=!isAdmin;
  setStatus(statusEl,currentUser?`Signed in as ${currentUser.email}${isAdmin?' · Admin access enabled':''}`:'Not signed in.');
  // Public catalogue data must load for every visitor, not only admins.
  // Categories are independent of products, so empty categories remain visible.
  await loadCategories();
  await loadProducts();
  if(isAdmin){await loadAdminLists();await loadAdminProducts();await refreshAdminMetrics();}
}
document.getElementById('signup-form').addEventListener('submit',async e=>{
  e.preventDefault();const f=new FormData(e.currentTarget);
  const {data,error}=await sb.auth.signUp({email:f.get('email'),password:f.get('password'),options:{data:{full_name:f.get('full_name')}}});
  setStatus(statusEl,error?error.message:(data.session?'Account created and signed in.':'Account created. Check your email to confirm, then sign in.'));
  e.currentTarget.reset();
});
document.getElementById('login-form').addEventListener('submit',async e=>{
  e.preventDefault();const f=new FormData(e.currentTarget);
  const {error}=await sb.auth.signInWithPassword({email:f.get('email'),password:f.get('password')});
  setStatus(statusEl,error?error.message:'Login successful.');if(!error)e.currentTarget.reset();
});
document.getElementById('logout-btn').addEventListener('click',async()=>{
  const {error}=await sb.auth.signOut();setStatus(statusEl,error?error.message:'Signed out.');
});

async function loadCategories(){
  const {data,error}=await sb.from('categories').select('id,name,slug,image_url').order('name');
  if(error){setStatus(document.getElementById('admin-status'),error.message);return;}
  const categories=data||[];
  window.__storeCategories=categories;
  const select=document.getElementById('admin-category');
  select.innerHTML='';
  categories.forEach(c=>{const o=document.createElement('option');o.value=c.id;o.textContent=c.name;select.append(o);});
  const list=document.getElementById('category-list');list.innerHTML='';
  categories.forEach(c=>{const li=document.createElement('li');li.textContent=c.name;list.append(li);});

  // Build the public Our Collections cards directly from the categories table.
  const collectionGrid=document.getElementById('collectionGrid');
  if(collectionGrid){
    collectionGrid.innerHTML='';
    categories.forEach((c,index)=>{
      const card=document.createElement('a');card.className='collection-card';card.href='#shop';card.dataset.categoryId=c.id;
      const img=document.createElement('img');img.src=c.image_url||'assets/design-reference.png';img.alt=c.name;img.loading='lazy';
      const number=document.createElement('span');number.className='card-number';number.textContent=String(index+1).padStart(2,'0');
      const caption=document.createElement('span');caption.className='collection-caption';
      const small=document.createElement('small');small.textContent='EXPLORE CATEGORY';
      const name=document.createElement('b');name.textContent=c.name;
      const explore=document.createElement('i');explore.textContent='Explore designs ↗';
      caption.append(small,name,explore);card.append(img,number,caption);
      card.addEventListener('click',event=>{event.preventDefault();selectCategory(c.id,{enter:true});});collectionGrid.append(card);
    });
    const custom=document.createElement('a');custom.className='collection-card custom-card';custom.href='#custom';
    const pattern=document.createElement('div');pattern.className='custom-pattern';
    const number=document.createElement('span');number.className='card-number';number.textContent='✦';
    const caption=document.createElement('span');caption.className='collection-caption';
    caption.innerHTML='<small>MADE AROUND YOUR IDEA</small><b>Custom Designs</b><i>Start your project ↗</i>';
    custom.append(pattern,number,caption);collectionGrid.append(custom);
  }
  const filters=document.getElementById('productFilters');
  if(filters){
    filters.innerHTML='';
    const all=document.createElement('button');all.type='button';all.className='filter';all.dataset.filter='all';all.textContent='All Designs';
    all.addEventListener('click',()=>selectCategory('all'));filters.append(all);
    categories.forEach(c=>{const btn=document.createElement('button');btn.type='button';btn.className='filter';btn.dataset.filter=c.id;btn.textContent=c.name;btn.addEventListener('click',()=>selectCategory(c.id));filters.append(btn);});
    const selectedExists=categories.some(c=>c.id===activeFilter);
    if(activeFilter!=='all'&&!selectedExists)activeFilter='all';
    selectCategory(activeFilter);
  }
}
async function uploadCatalogImage(file,folder){
  if(!file||!file.size)return null;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>6*1024*1024)throw new Error('Choose a JPG, PNG or WEBP image up to 6 MB.');
  const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
  const path=`${folder}/${Date.now()}-${safeName}`;
  const {error}=await sb.storage.from('product-images').upload(path,file,{upsert:false,contentType:file.type});
  if(error)throw error;
  return sb.storage.from('product-images').getPublicUrl(path).data.publicUrl;
}
document.getElementById('category-form').addEventListener('submit',async e=>{
  e.preventDefault();if(!isAdmin)return;
  const f=new FormData(e.currentTarget),name=String(f.get('name')||'').trim();
  const slug=name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
  const button=e.currentTarget.querySelector('button[type="submit"]');button.disabled=true;
  try{
    const image_url=await uploadCatalogImage(f.get('category_image'),'categories');
    const {error}=await sb.from('categories').insert({name,slug,image_url});
    if(error)throw error;
    setStatus(document.getElementById('admin-status'),'Category added successfully.');e.currentTarget.reset();await loadCategories();await refreshAdminMetrics();
  }catch(error){setStatus(document.getElementById('admin-status'),`Category could not be saved: ${error.message}`);}
  finally{button.disabled=false;}
});
document.getElementById('product-form').addEventListener('submit',async e=>{
  e.preventDefault();if(!isAdmin)return;
  const f=new FormData(e.currentTarget),button=e.currentTarget.querySelector('button[type="submit"]');button.disabled=true;
  try{
    const files=Array.from(f.getAll('product_images')).filter(file=>file&&file.size);
    if(files.length>4)throw new Error('Please select a maximum of 4 photos for one product.');
    const uploadedUrls=[];
    for(const file of files)uploadedUrls.push(await uploadCatalogImage(file,'products'));
    const row={name:String(f.get('name')||'').trim(),description:f.get('description'),price:f.get('price')?Number(f.get('price')):null,image_url:uploadedUrls[0]||f.get('image_url')||null,category_id:f.get('category_id')||null,is_active:true};
    const {data:created,error}=await sb.from('products').insert(row).select('id').single();if(error)throw error;
    if(uploadedUrls.length>1){
      const galleryRows=uploadedUrls.slice(1).map((image_url,index)=>({product_id:created.id,image_url,display_order:index+1}));
      const {error:galleryError}=await sb.from('product_images').insert(galleryRows);
      if(galleryError)throw new Error(`Product was created, but gallery photos could not be saved. Run the supplied gallery SQL in Supabase, then add the photos again. Details: ${galleryError.message}`);
    }
    setStatus(document.getElementById('admin-status'),`Product saved successfully with ${uploadedUrls.length||1} photo(s).`);e.currentTarget.reset();await loadProducts();await loadAdminProducts();await refreshAdminMetrics();
  }catch(error){setStatus(document.getElementById('admin-status'),`Product could not be saved: ${error.message}`);}
  finally{button.disabled=false;}
});
async function loadProducts(){
  const {data,error}=await sb.from('products').select('id,name,description,price,image_url,category_id,categories(name)').eq('is_active',true).order('created_at',{ascending:false});
  if(error){console.warn('Products could not load:',error.message);return;}
  const products=data||[];
  let galleryByProduct={};
  if(products.length){
    const {data:gallery,error:galleryError}=await sb.from('product_images').select('id,product_id,image_url,display_order').in('product_id',products.map(p=>p.id)).order('display_order');
    if(galleryError)console.warn('Product gallery unavailable. Run the gallery SQL migration:',galleryError.message);
    else (gallery||[]).forEach(item=>{(galleryByProduct[item.product_id]??=[]).push(item.image_url);});
  }
  const grid=document.getElementById('products');grid.innerHTML='';
  const categoryCounts={};
  products.forEach(p=>{if(p.category_id)categoryCounts[p.category_id]=(categoryCounts[p.category_id]||0)+1;});
  // Keep the admin-selected category thumbnail; product photos must not replace it.
  document.querySelectorAll('#collectionGrid .collection-card[data-category-id]').forEach(card=>{
    const count=categoryCounts[card.dataset.categoryId]||0;
    const note=card.querySelector('.collection-caption i');
    if(note)note.textContent=count?`${count} ${count===1?'design':'designs'} available ↗`:'Coming soon ↗';
  });
  if(!products.length){
    const empty=document.createElement('p');empty.className='empty-state';empty.id='productEmptyState';
    empty.textContent='Products are coming soon. Please check back later.';grid.append(empty);
    applyFilters();return;
  }
  products.forEach(p=>{
    const card=document.createElement('article');card.className='product';card.dataset.categoryId=p.category_id||'';
    const photos=[p.image_url,...(galleryByProduct[p.id]||[])].filter(Boolean).slice(0,4);
    const media=document.createElement('div');media.className='product-media';
    const img=document.createElement('img');img.className='product-main-image';img.src=photos[0]||'assets/design-reference.png';img.alt=p.name;img.loading='lazy';media.append(img);
    if(photos.length>1){
      const thumbs=document.createElement('div');thumbs.className='product-thumbnails';
      photos.forEach((src,index)=>{const thumb=document.createElement('button');thumb.type='button';thumb.className='product-thumb'+(index===0?' active':'');thumb.setAttribute('aria-label',`View photo ${index+1} of ${p.name}`);const timg=document.createElement('img');timg.src=src;timg.alt='';timg.loading='lazy';thumb.append(timg);thumb.addEventListener('click',()=>{img.src=src;thumbs.querySelectorAll('.product-thumb').forEach(el=>el.classList.remove('active'));thumb.classList.add('active');});thumbs.append(thumb);});
      media.append(thumbs);
    }
    const info=document.createElement('div');info.className='product-info';
    const small=document.createElement('small');small.textContent=p.categories?.name||'METAL DECOR';
    const h=document.createElement('h3');h.textContent=p.name;
    const desc=document.createElement('p');desc.textContent=p.description||'Ask us for details.';
    const price=document.createElement('div');price.className='product-price';price.textContent=p.price!==null&&p.price!==undefined?`PKR ${Number(p.price).toLocaleString('en-PK')}`:'Price on request';
    const buyRow=document.createElement('div');buyRow.className='buy-row';
    const qtyWrap=document.createElement('label');qtyWrap.className='qty-wrap';qtyWrap.textContent='QTY';
    const qty=document.createElement('input');qty.type='number';qty.min='1';qty.max='99';qty.value='1';qty.setAttribute('aria-label',`Quantity for ${p.name}`);qtyWrap.append(qty);
    const button=document.createElement('button');button.className='order';button.textContent='Buy Now ↗';button.addEventListener('click',()=>wa(p.name,Math.max(1,Math.min(99,Number(qty.value)||1))));
    buyRow.append(qtyWrap,button);info.append(small,h,desc,price,buyRow);card.append(media,info);grid.append(card);
  });
  applyFilters();
}
async function loadAdminProducts(){
  const list=document.getElementById('admin-product-list');
  if(!list)return;
  list.innerHTML='';
  const {data,error}=await sb.from('products')
    .select('id,name,is_active,categories(name)')
    .order('created_at',{ascending:false});
  if(error){
    const li=document.createElement('li');li.textContent=`Could not load products: ${error.message}`;list.append(li);return;
  }
  if(!data?.length){
    const li=document.createElement('li');li.textContent='No products have been added yet.';list.append(li);return;
  }
  data.forEach(product=>{
    const li=document.createElement('li');li.className='admin-product-row';
    const details=document.createElement('span');
    details.textContent=`${product.name} · ${product.categories?.name||'Uncategorised'}${product.is_active===false?' · Hidden':''}`;
    const photoTools=document.createElement('div');photoTools.className='admin-photo-tools';
    const photoInput=document.createElement('input');photoInput.type='file';photoInput.accept='image/png,image/jpeg,image/webp';photoInput.multiple=true;photoInput.setAttribute('aria-label',`Add photos for ${product.name}`);
    const addPhotos=document.createElement('button');addPhotos.type='button';addPhotos.className='add-photos-btn';addPhotos.textContent='Add photos';
    addPhotos.addEventListener('click',async()=>{
      if(!isAdmin)return;
      const files=Array.from(photoInput.files||[]).filter(file=>file.size);
      if(!files.length){setStatus(document.getElementById('admin-status'),'Choose one or more photos first.');return;}
      if(files.length>4){setStatus(document.getElementById('admin-status'),'Choose a maximum of 4 photos.');return;}
      addPhotos.disabled=true;
      try{
        const {count,error:countError}=await sb.from('product_images').select('id',{count:'exact',head:true}).eq('product_id',product.id);
        if(countError)throw countError;
        const {data:base,error:baseError}=await sb.from('products').select('image_url').eq('id',product.id).single();
        if(baseError)throw baseError;
        const currentTotal=(base?.image_url?1:0)+(count||0);
        if(currentTotal+files.length>4)throw new Error(`This product already has ${currentTotal} photo(s). You can add only ${4-currentTotal} more.`);
        const urls=[];for(const file of files)urls.push(await uploadCatalogImage(file,'products'));
        const rows=urls.map((image_url,index)=>({product_id:product.id,image_url,display_order:(count||0)+index+1}));
        const {error:saveError}=await sb.from('product_images').insert(rows);if(saveError)throw saveError;
        photoInput.value='';setStatus(document.getElementById('admin-status'),`Added ${urls.length} photo(s) to ${product.name}.`);await loadProducts();
      }catch(error){setStatus(document.getElementById('admin-status'),`Photos could not be added: ${error.message}`);}
      finally{addPhotos.disabled=false;}
    });
    photoTools.append(photoInput,addPhotos);
    const remove=document.createElement('button');
    remove.type='button';remove.className='delete-product-btn';remove.textContent='Delete';
    remove.addEventListener('click',async()=>{
      if(!isAdmin)return;
      if(!window.confirm(`Delete "${product.name}"? This cannot be undone.`))return;
      remove.disabled=true;
      const {error:deleteError}=await sb.from('products').delete().eq('id',product.id);
      if(deleteError){
        setStatus(document.getElementById('admin-status'),`Delete failed: ${deleteError.message}`);
        remove.disabled=false;return;
      }
      setStatus(document.getElementById('admin-status'),`"${product.name}" deleted.`);
      await loadAdminProducts();
      await loadProducts();
    });
    li.append(details,photoTools,remove);list.append(li);
  });
}
async function loadAdminLists(){
  const [enquiries,requests]=await Promise.all([
    sb.from('enquiries').select('name,email,message,created_at').order('created_at',{ascending:false}).limit(10),
    sb.from('custom_requests').select('customer_name,email,details,status,created_at').order('created_at',{ascending:false}).limit(10)
  ]);
  const fill=(id,rows,fields)=>{const ul=document.getElementById(id);ul.innerHTML='';if(rows.error){const li=document.createElement('li');li.textContent=rows.error.message;ul.append(li);return;}
    (rows.data||[]).forEach(r=>{const li=document.createElement('li');li.textContent=fields.map(k=>r[k]).filter(Boolean).join(' — ');ul.append(li);});
  };
  fill('enquiry-list',enquiries,['name','email','message']);
  fill('request-list',requests,['customer_name','email','details','status']);
}
async function refreshAdminMetrics(){
  if(!isAdmin||!sb)return;
  const [products,categories,requests]=await Promise.all([
    sb.from('products').select('id',{count:'exact',head:true}),
    sb.from('categories').select('id',{count:'exact',head:true}),
    sb.from('custom_requests').select('id',{count:'exact',head:true})
  ]);
  const put=(id,value)=>{const el=document.getElementById(id);if(el)el.textContent=value??'—';};
  put('metricProducts',products.error?'—':products.count);put('metricCategories',categories.error?'—':categories.count);put('metricRequests',requests.error?'—':requests.count);
}

document.getElementById('custom-request-form').addEventListener('submit',async e=>{
  e.preventDefault();const f=new FormData(e.currentTarget);let image_url=null;
  const file=f.get('design_file');
  if(file&&file.size){
    if(!currentUser){setStatus(document.getElementById('custom-status'),'Please sign in before uploading a reference image.');return;}
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){setStatus(document.getElementById('custom-status'),'Use a JPG, PNG or WEBP image up to 5 MB.');return;}
    const path=`${currentUser.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;
    const {error:uploadError}=await sb.storage.from('custom-designs').upload(path,file,{upsert:false});
    if(uploadError){setStatus(document.getElementById('custom-status'),uploadError.message);return;}
    image_url=path;
  }
  const row={customer_id:currentUser?.id||null,customer_name:f.get('customer_name'),email:f.get('email'),details:f.get('details'),image_url};
  const {error}=await sb.from('custom_requests').insert(row);
  setStatus(document.getElementById('custom-status'),error?error.message:'Request submitted. We will contact you soon.');
  if(!error)e.currentTarget.reset();
});
