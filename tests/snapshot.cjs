const {spawn}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'journal-snapshot-')),port=31991,base=`http://127.0.0.1:${port}/api/`;
const child=spawn(process.execPath,['server/index.cjs'],{env:{...process.env,PORT:String(port),DATA_DIR:dir,APP_PASSWORD:'123456'},stdio:['ignore','pipe','pipe']});
(async()=>{
 await new Promise((resolve,reject)=>{child.stdout.once('data',resolve);child.once('exit',code=>reject(Error('server exited '+code)))});
 const login=await fetch(base+'login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:'123456'})});
 const cookie=login.headers.get('set-cookie').split(';')[0],headers={'Content-Type':'application/json',Cookie:cookie};
 const snap=base+'journal/snapshot',other=base+'moving-journal/snapshot';
 assert.equal((await fetch(snap)).status,401);
 assert.equal((await fetch(snap,{headers})).status,404);
 const data={food:[{title:'快照',done:false}],place:[]};
 assert.equal((await fetch(snap,{method:'PUT',headers,body:JSON.stringify({data})})).status,200);
 assert.deepEqual((await (await fetch(snap,{headers})).json()).data,data);
 assert.equal((await fetch(other,{headers})).status,404);
 assert.equal((await fetch(snap,{method:'PUT',headers,body:JSON.stringify({data:{food:[{}],place:[]}})})).status,400);
 assert.deepEqual((await (await fetch(snap,{headers})).json()).data,data);
 assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir,'journal.json.snapshot'),'utf8')).data,data);
 console.log('PASS: snapshot authentication, persistence, validation and chapter isolation');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await new Promise(resolve=>{child.once('exit',resolve);child.kill()});fs.rmSync(dir,{recursive:true,force:true})});
