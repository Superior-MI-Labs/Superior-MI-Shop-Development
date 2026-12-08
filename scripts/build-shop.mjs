// Generate the separate preview shell from the canonical artwork shell.
// No duplicated engine or manually synchronized control markup.
import {readFileSync,writeFileSync} from 'node:fs';
import {chambers,shopOrigin} from '../shop/chambers.js';
const src=new URL('../art/index.html',import.meta.url),out=new URL('../shop/index.html',import.meta.url);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const nav=chambers.map(c=>'<a data-collection="'+esc(c.handle)+'" href="'+esc(c.url)+'">'+esc(c.name)+'</a>').join('');
const host='<aside id="shop-navigation" data-host-ui aria-label="Shop navigation"><p class="preview-label">SPATIAL STOREFRONT STUDY · COLLECTION LINKS</p><nav id="collection-rail" aria-label="Collections">'+nav+'</nav><div class="shop-actions"><a href="'+shopOrigin+'/collections/all">All products</a><a href="'+shopOrigin+'/search">Search</a><a href="'+shopOrigin+'/cart">Cart</a><a href="../art/">Standalone art</a></div></aside><section id="chamber" data-host-ui hidden aria-label="Collection chamber"><div class="eyebrow">MATERIALIZATION / COLLECTION</div><h2 id="chamber-title"></h2><p id="chamber-desc"></p><a id="collection-link" href="'+shopOrigin+'/collections/all">Browse collection</a><p class="preview-label">Preview chamber · live catalog opens in Shopify</p></section><aside id="shop-fallback" data-host-ui hidden>Spatial rendering unavailable. Use the collection links above to continue shopping.</aside>';
const html=readFileSync(src,'utf8').replace('<title>SUBSTRATE — A mathematical dream</title>','<title>SUPERIOR MI / SUBSTRATE — Spatial storefront study</title>').replace('href="style.css"','href="../art/style.css"><link rel="stylesheet" href="style.css"').replace('<body>','<body class="shop-preview">').replace('<h1>SUBSTRATE</h1>','<h1>SUPERIOR MI</h1>').replace('A MATHEMATICAL DREAM','SUBSTRATE / SPATIAL STOREFRONT').replace('</main><div id="discovery-hint"','</main>'+host+'<div id="discovery-hint"');
if(!html.includes('id="chamber"')||!html.includes('../art/style.css'))throw Error('Artwork shell contract changed');
writeFileSync(out,html);
