import { getSite } from '@/lib/catalog'
export const dynamic='force-dynamic'
export async function GET(){
 const site=await getSite()
 const json=JSON.stringify(site).replace(/</g,'\\u003c')
 // The homepage background can start loading as soon as the Site config arrives,
 // without waiting for the whole Payload project catalog (data.js).
 const earlyHero=`;(()=>{const bg=document.getElementById('heroBg');if(!bg||bg.style.backgroundImage)return;const fromStudio=window.YRUZ_INITIAL_PAGE?.page?.heroImages?.find(item=>item&&item.url)?.url;const src=fromStudio||window.YRUZ_SITE_CONFIG?.homeImages?.[0];if(typeof src==='string'&&(['https://','http://','/api/media/','/assets/','assets/'].some(p=>src.startsWith(p))))bg.style.backgroundImage='url('+JSON.stringify(src)+')'})();`
 return new Response('window.YRUZ_SITE_CONFIG='+json+earlyHero, {headers:{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'}})
}
