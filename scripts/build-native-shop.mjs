// Build an additive Shopify theme overlay from the same canonical art + shop source.
// No Admin token, network call, theme mutation, or duplicated renderer.
// Run build:shop first. Fingerprinted filenames keep cross-module cache versions coherent.
import {readFileSync,writeFileSync,mkdirSync,readdirSync,rmSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {chambers,shopOrigin} from '../shop/chambers.js';
const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8');
const dirs=['art','shop'],sources=dirs.flatMap(dir=>readdirSync(new URL(dir+'/',root)).filter(n=>n.endsWith('.js')||n.endsWith('.css')).map(n=>dir+'/'+n)).sort();
const html=read('shop/index.html'),hash=createHash('sha256');for(const p of sources)hash.update(p).update(read(p));hash.update(html).update(read('scripts/build-native-shop.mjs'));const version=hash.digest('hex').slice(0,12);
const output=new URL('dist/shopify-substrate/',root);rmSync(output,{recursive:true,force:true});for(const d of ['assets','layout','templates','snippets'])mkdirSync(new URL(d+'/',output),{recursive:true});
const filename=p=>'substrate-'+version+'-'+p.replace('/','-');
const write=(p,s)=>writeFileSync(new URL(p,output),s);
for(const path of sources){let body=read(path);if(path.endsWith('.js'))body=body.replace(/(from\s*['"])(\.{1,2}\/[^'"]+)(['"])/g,(_,start,rel,end)=>{const resolved=new URL(rel,new URL(path,root)).href.slice(root.href.length);if(!sources.includes(resolved))throw Error('Unresolved module '+resolved);return start+'./'+filename(resolved)+end});write('assets/'+filename(path),body)}
const asset=p=>"{{ '"+filename(p)+"' | asset_url }}";
const bodyMatch=html.match(/<body[^>]*>([\s\S]*?)<\/body>/);if(!bodyMatch)throw Error('Missing shop body');
let body=bodyMatch[1].replace(/<noscript>[\s\S]*?<\/noscript>/,'');
for(const c of chambers)body=body.replaceAll('href="'+c.url+'"','href="{{ collections[\''+c.handle+'\'].url | default: routes.all_products_collection_url | escape }}"');
for(const [url,route] of [['/collections/all','routes.all_products_collection_url'],['/search','routes.search_url'],['/cart','routes.cart_url']])body=body.replaceAll('href="'+shopOrigin+url+'"','href="{{ '+route+' | escape }}"');
body=body.replace('href="../art/"','href="https://superior-mi-labs.github.io/Superior-MI-Shop-Development/art/"').replace('href="../substrate/"','href="{{ routes.root_url | escape }}"').replace('Previous study','Store home').replace('SPATIAL STOREFRONT STUDY · COLLECTION LINKS','SUPERIOR MI / SPATIAL STOREFRONT');
const handles=chambers.map(c=>c.handle).join(',');
const provider=`{% doc %}
Renders the published catalog for the immersive storefront and its native fallback.
{% enddoc %}
{% assign substrate_handles = '${handles}' | split: ',' %}
<div id="substrate-catalog" hidden>
{% for substrate_handle in substrate_handles %}
  {% assign substrate_collection = collections[substrate_handle] %}
  {% if substrate_collection != blank %}
    <div data-catalog-collection="{{ substrate_handle | escape }}" data-catalog-state="ready">
      {% for item in substrate_collection.products limit: 3 %}
        <span data-product-id="{{ item.id }}" data-product-title="{{ item.title | escape }}" data-product-url="{{ item.url | escape }}" data-product-available="{{ item.available }}" {% if item.featured_image %}data-product-image="{{ item.featured_image | image_url: width: 900 | escape }}" data-product-alt="{{ item.featured_image.alt | default: item.title | escape }}"{% endif %} data-product-price="{% if item.price_varies %}From {% endif %}{{ item.price | money_with_currency | escape }}" data-product-description="{{ item.description | strip_html | truncate: 750 | escape }}"></span>
      {% endfor %}
    </div>
  {% endif %}
{% endfor %}
</div>
<main id="native-catalog-fallback" data-host-ui>
  <h1>{{ shop.name | escape }}</h1>
  <nav aria-label="Store navigation"><a href="{{ routes.root_url }}">Store home</a><a href="{{ routes.all_products_collection_url }}">All products</a><a href="{{ routes.search_url }}">Search</a><a href="{{ routes.cart_url }}">Cart</a></nav>
  {% for substrate_handle in substrate_handles %}
    {% assign substrate_collection = collections[substrate_handle] %}
    {% if substrate_collection != blank %}
      <section><h2><a href="{{ substrate_collection.url | escape }}">{{ substrate_collection.title | escape }}</a></h2>
        {% if substrate_collection.products_count == 0 %}<p>This collection is currently empty.</p>{% else %}
          <div class="native-products">
            {% for item in substrate_collection.products limit: 3 %}
              <a class="native-product" href="{{ item.url | escape }}">
                {% if item.featured_image %}{% if forloop.first %}{% assign loading_mode = 'eager' %}{% else %}{% assign loading_mode = 'lazy' %}{% endif %}{{ item.featured_image | image_url: width: 480 | image_tag: loading: loading_mode, widths: '240,360,480', sizes: '(max-width: 600px) 45vw, 240px' }}{% endif %}
                <span>{{ item.title | escape }}</span><span>{% if item.price_varies %}From {% endif %}{{ item.price | money_with_currency }}</span>{% unless item.available %}<span>Unavailable</span>{% endunless %}
              </a>
            {% endfor %}
          </div>
        {% endif %}
      </section>
    {% endif %}
  {% endfor %}
</main>`;
write('snippets/substrate-catalog.liquid',provider);
write('layout/substrate.liquid',`<!doctype html>
<html lang="{{ request.locale.iso_code }}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>{{ shop.name | escape }} — Substrate</title>
<link rel="canonical" href="{{ canonical_url }}">
<link rel="stylesheet" href="${asset('art/style.css')}">
<link rel="stylesheet" href="${asset('shop/style.css')}">
{{ content_for_header }}
<script type="module" src="${asset('shop/main.js')}"></script>
</head><body class="shop-preview" data-native-store="true">{{ content_for_layout }}</body></html>`);
write('templates/index.substrate.liquid',"{% layout 'substrate' %}\n"+body+"\n{% render 'substrate-catalog' %}\n");
write('manifest.json',JSON.stringify({version,entry:'/?view=substrate',files:[...sources.map(p=>'assets/'+filename(p)),'snippets/substrate-catalog.liquid','layout/substrate.liquid','templates/index.substrate.liquid'],notes:'Additive overlay for an unpublished copy of the existing theme. Do not overwrite the default index or layout. No credentials or inventory snapshots.'},null,2));
console.log('Native Shopify overlay generated: '+version);
