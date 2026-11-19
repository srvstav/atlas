const assets=/*assets*/{},covers=/*covers*/{},version='COVER_VERSION';
export default {async fetch(request,env,ctx){
  const url=new URL(request.url),path=url.pathname;
  if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405});
  const entry=assets[path];
  if(Array.isArray(entry)){
    return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(entry[1]),c=>c.charCodeAt(0)),{headers:{'content-type':entry[0],'cache-control':path==='/'?'private,no-cache':'private,max-age=31536000,immutable'}});
  }
  const prefix='/thumb/'+version+'/';
  if(!path.startsWith(prefix))return new Response(null,{status:404});
  const origin=covers[path.slice(prefix.length)];
  if(typeof origin!=='string')return new Response(null,{status:404});
  const wide=url.searchParams.get('size')==='small'?320:640;
  const key=new Request(url.origin+path+'?size='+wide);
  const cache=caches.default;
  let photo=await cache.match(key);
  if(!photo){
    try{
      const result=await fetch(origin,{signal:AbortSignal.timeout(8000),cf:{image:{width:wide,height:Math.round(wide*.8),fit:'cover',quality:77,format:'webp'},cacheEverything:true,cacheTtl:604800}});
      if(!result.ok||!result.headers.get('content-type')?.startsWith('image/'))return new Response(null,{status:502});
      photo=new Response(result.body,{headers:{'content-type':result.headers.get('content-type'),'cache-control':'public,max-age=604800'}});
      ctx.waitUntil(cache.put(key,photo.clone()).catch(()=>{}));
    }catch{return new Response(null,{status:502})}
  }
  const headers=new Headers(photo.headers);
  headers.set('cache-control','private,max-age=604800,immutable');
  return new Response(request.method==='HEAD'?null:photo.body,{headers});
}};
