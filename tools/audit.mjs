import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import path from 'node:path';
import {gzipSync} from 'node:zlib';
const device=process.argv[2],run=promisify(execFile),root=path.resolve('_site');
await mkdir('reports',{recursive:true});
const mime={'.html':'text/html','.webp':'image/webp','.woff':'font/woff','.json':'application/json'};
const server=createServer(async(req,res)=>{
 try{
  const pathname=new URL(req.url,'http://localhost').pathname;
  const file=path.join(root,pathname==='/'?'index.html':pathname);
  if(!file.startsWith(root+'/'))throw Error();
  let data=await readFile(file);
  const ext=path.extname(file);
  const headers={'Content-Type':mime[ext]||'application/octet-stream','Cache-Control':ext==='.html'?'no-cache':'private,max-age=604800'};
  if((ext==='.html'||ext==='.json')&&req.headers['accept-encoding']?.includes('gzip')){data=gzipSync(data);headers['Content-Encoding']='gzip'}
  res.writeHead(200,headers);res.end(data);
 }catch{res.writeHead(404);res.end()}
});
await new Promise(resolve=>server.listen(4173,'127.0.0.1',resolve));
try{
 for(let i=0;i<3;i++){
  const out=path.resolve('reports',device+'-'+(i+1)+'.json');
  const args=['http://127.0.0.1:4173/','--quiet','--output=json','--only-categories=performance','--output-path='+out,'--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage'];
  if(device==='desktop')args.push('--preset=desktop');
  await run('/tmp/lh/node_modules/.bin/lighthouse',args,{timeout:150000});
  const r=JSON.parse(await readFile(out));
  if(r.runtimeError||r.categories.performance.score===null)throw Error(JSON.stringify(r.runtimeError));
  console.log('MEASURE',JSON.stringify({device,run:i+1,score:Math.round(r.categories.performance.score*100),lcp:r.audits['largest-contentful-paint'].numericValue,cls:r.audits['cumulative-layout-shift'].numericValue,tbt:r.audits['total-blocking-time'].numericValue}));
 }
}finally{server.close()}
