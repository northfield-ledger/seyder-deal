// Téléchargé et lancé par le conteneur web : installe la dernière version publiée puis démarre le site.
const http=require('http'),fs=require('fs'),cp=require('child_process');
const D=process.env.SITE_DIR||'/srv/site';
const log=[];const L=m=>{log.push(new Date().toISOString()+' '+m);console.log(m)};
const srv=http.createServer((q,s)=>{s.writeHead(503,{'content-type':'text/plain; charset=utf-8','retry-after':'20'});s.end('Mise a jour en cours, revenez dans une minute.\n\n'+log.join('\n')+'\n')}).listen(3000,'0.0.0.0');
(async()=>{try{
  L('telechargement');
  const r=await fetch(process.env.SITE_DIST+'/site.tgz?t='+Date.now());
  if(!r.ok)throw new Error('HTTP '+r.status);
  fs.writeFileSync('/tmp/site.tgz',Buffer.from(await r.arrayBuffer()));
  L('recu '+fs.statSync('/tmp/site.tgz').size+' octets');
  fs.rmSync(D,{recursive:true,force:true});fs.mkdirSync(D,{recursive:true});
  cp.execSync('tar xzf /tmp/site.tgz -C '+D);
  L('extrait');
  srv.close(()=>{const c=cp.spawn('node',['run.mjs'],{cwd:D,stdio:'inherit'});c.on('exit',x=>process.exit(x==null?1:x))});
  if(srv.closeAllConnections)srv.closeAllConnections();
}catch(e){L('ERREUR '+(e&&e.stack||e)+' '+(e&&e.cause?(e.cause.code||e.cause.message):''));setTimeout(()=>process.exit(1),120000)}})();
