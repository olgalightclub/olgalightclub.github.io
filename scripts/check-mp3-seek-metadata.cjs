// Review only: no application JS, auth, paid media, webhooks or mutations.
// This compares the already-public excerpt against local packet-copy remuxes
// and a synthetic MP3. Audio exists only in a temporary directory and on
// loopback; no file/upload/artifact is retained. Never publish a candidate.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const {spawnSync} = require('node:child_process');
const {webkit} = require('playwright');

const URL = 'https://olga-med-audio.ol-de2.workers.dev/preview/proshchenie-i-prinyatie-roditeley';
const EXPECTED = 17749292;
const DURATION = 554.64;
const temp = fs.mkdtempSync(path.join(os.tmpdir(),'public-mp3-qa-'));
const files = new Map();
function command(name,args){
  const r=spawnSync(name,args,{encoding:'utf8',maxBuffer:2*1024*1024,timeout:90000});
  if(r.status!==0)throw Error(name+' failed '+(r.error?.code||r.signal||r.status)+'; stage '+(args.includes('-write_xing')?'mux':args.includes('-f')?args[args.lastIndexOf('-f')+1]:'probe')+'; '+String(r.stderr||'').replaceAll(temp,'[tmp]').slice(0,300));
  return r.stdout.trim();
}
function initialFrameInfo(bytes){
  // Skip a leading ID3v2 tag if present. Read MPEG-1/2 Layer III frame
  // mode, CRC and side information to find the actual Xing/Info header.
  let offset=0;
  if(bytes.subarray(0,3).toString()==='ID3'){
    offset=10+((bytes[6]&127)<<21)+((bytes[7]&127)<<14)+((bytes[8]&127)<<7)+(bytes[9]&127);
    if(bytes[5]&16)offset+=10;
  }
  for(let i=offset;i<Math.min(bytes.length-64,offset+4096);i++){
    const a=bytes[i],b=bytes[i+1],c=bytes[i+2],d=bytes[i+3];
    if(a!==255||(b&224)!==224||((b>>1)&3)!==1||((b>>3)&3)===1||!(c>>4)||(c>>4)===15||((c>>2)&3)===3)continue;
    const mpeg1=((b>>3)&3)===3,mono=(d>>6)===3,crc=(b&1)===0;
    const at=i+4+(crc?2:0)+(mpeg1?(mono?17:32):(mono?9:17));
    const tag=bytes.subarray(at,at+4).toString('ascii');
    const vbri=bytes.subarray(i+36,i+40).toString('ascii');
    const flags=(tag==='Xing'||tag==='Info')?bytes.readUInt32BE(at+4):0;
    return {frameOffset:i,version:mpeg1?'MPEG1':'MPEG2/2.5',mono,crc,index:tag==='Xing'||tag==='Info'?tag:vbri==='VBRI'?'VBRI':'none',indexFlags:flags,hasToc:!!(flags&4)};
  }
  return {index:'no-frame-found'};
}
function metadata(file){
  const data=JSON.parse(command('ffprobe',['-v','error','-select_streams','a:0','-show_entries','stream=codec_name,sample_rate,channels,bit_rate,duration:format=duration,size,bit_rate','-of','json',file]));
  // Only compare hashes, not the content or private/user metadata.
  const packets=command('ffmpeg',['-v','error','-i',file,'-map','0:a:0','-c:a','copy','-f','streamhash','-hash','sha256','-']);
  const pcm=command('ffmpeg',['-v','error','-i',file,'-map','0:a:0','-c:a','pcm_s16le','-f','hash','-hash','sha256','-']);
  return {stream:data.streams[0],format:data.format,firstFrame:initialFrameInfo(fs.readFileSync(file)),packets,pcm};
}
function serveRange(req,res,bytes){
  const size=bytes.length,headers={'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Cache-Control':'no-store'};
  let start=0,end=size-1,status=200;
  if(req.headers.range){
    const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    if(!m||(!m[1]&&!m[2]))return res.writeHead(416,{'Content-Range':'bytes */'+size}).end();
    if(!m[1])start=Math.max(0,size-Number(m[2]));
    else{start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]));}
    if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=size||start>end)return res.writeHead(416,{'Content-Range':'bytes */'+size}).end();
    status=206;headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
  }
  headers['Content-Length']=end-start+1;
  res.writeHead(status,headers);
  res.end(req.method==='HEAD'?undefined:bytes.subarray(start,end+1));
}
const server=http.createServer((req,res)=>{
  const m=/^\/(page|media)\/([a-z-]+)$/.exec(req.url);
  if(!m||!files.has(m[2])||!['GET','HEAD'].includes(req.method))return res.writeHead(404).end();
  if(m[1]==='media')return serveRange(req,res,files.get(m[2]));
  res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'}).end(
    '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><audio controls preload="none" src="/media/'+m[2]+'"></audio><button id="play">Play</button>');
});
async function check(browser,origin,kind,mode='pause'){
  const ctx=await browser.newContext({viewport:{width:390,height:900},hasTouch:true,isMobile:true});
  const page=await ctx.newPage();let phase='setup';
  try{
    await page.goto(origin+'/page/'+kind);
    await page.evaluate(()=>{
      const a=document.querySelector('audio');window.events=[];window.n=0;
      for(const name of ['loadedmetadata','canplay','playing','waiting','stalled','seeking','seeked','error'])
        a.addEventListener(name,()=>{if(window.events.length<40)window.events.push({name,ready:a.readyState,time:a.currentTime});});
      document.querySelector('button').onclick=()=>{
        const n=++window.n;window.result={n,status:'pending'};
        a.play().then(()=>{window.result={n,status:'resolved'};},e=>{window.result={n,status:'rejected',error:e.name};});
      };
    });
    async function play(n,from){
      await page.locator('#play').click();
      await page.waitForFunction(n=>window.result?.n===n&&window.result.status!=='pending',n,{timeout:15000});
      assert.deepEqual(await page.evaluate(()=>window.result),{n,status:'resolved'});
      await page.waitForFunction(t=>{const a=document.querySelector('audio');return !a.paused&&!a.seeking&&a.readyState>=3&&a.currentTime>t+.3;},from,{timeout:10000});
    }
    phase='initial';await play(1,0);
    const duration=await page.locator('audio').evaluate(a=>a.duration);
    assert.ok(Math.abs(duration-DURATION)<1);
    for(const [i,seek] of [300,548].entries()){
      phase='seek-'+seek;
      await page.locator('audio').evaluate((a,{seek,mode})=>{if(mode==='pause')a.pause();a.currentTime=seek;},{seek,mode});
      await page.waitForFunction(t=>{const a=document.querySelector('audio');return !a.seeking&&Math.abs(a.currentTime-t)<1&&a.readyState>=2;},seek,{timeout:15000});
      if(mode==='pause')await play(i+2,seek);
      else await page.waitForFunction(t=>{const a=document.querySelector('audio');return !a.paused&&!a.seeking&&a.readyState>=3&&a.currentTime>t+.3;},seek,{timeout:15000});
    }
    assert.equal(await page.locator('audio').evaluate(a=>a.error?.code||0),0);
    return {kind,mode,pass:true,duration};
  }catch(e){
    const state=await page.evaluate(()=>{const a=document.querySelector('audio');return a?{ready:a.readyState,network:a.networkState,paused:a.paused,time:a.currentTime,error:a.error?.code||0,result:window.result,events:window.events}:null;}).catch(()=>null);
    return {kind,mode,pass:false,phase,error:e.name,state};
  }finally{await ctx.close();}
}
(async()=>{
  let browser;
  try{
    const r=await fetch(URL,{redirect:'error',signal:AbortSignal.timeout(30000)});
    assert.equal(r.status,200);assert.equal(r.headers.get('content-length'),String(EXPECTED));assert.ok(r.headers.get('content-type').startsWith('audio/mpeg'));
    const bytes=Buffer.from(await r.arrayBuffer());assert.equal(bytes.length,EXPECTED);
    const source=path.join(temp,'original.mp3');
    fs.writeFileSync(source,bytes,{mode:0o600});
    const variants={original:source,'copy-index':path.join(temp,'copy-index.mp3'),'copy-no-index':path.join(temp,'copy-no-index.mp3'),synthetic:path.join(temp,'synthetic.mp3')};
    for(const [kind,index] of [['copy-index','1'],['copy-no-index','0']])
      command('ffmpeg',['-v','error','-i',source,'-map','0:a:0','-map_metadata','-1','-c:a','copy','-write_xing',index,variants[kind]]);
    const original=metadata(source);
    command('ffmpeg',['-v','error','-f','lavfi','-i','sine=frequency=440:sample_rate='+original.stream.sample_rate,'-t',String(DURATION),'-ac',String(original.stream.channels),'-c:a','libmp3lame','-b:a','256k','-write_xing','1',variants.synthetic]);
    for(const [kind,file] of Object.entries(variants)){
      const m=kind==='original'?original:metadata(file);
      console.log('FORMAT '+JSON.stringify({kind,stream:m.stream,format:m.format,firstFrame:m.firstFrame,samePackets:m.packets===original.packets,sameDecodedPcm:m.pcm===original.pcm}));
      files.set(kind,fs.readFileSync(file));
    }
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    browser=await webkit.launch({headless:true});
    const origin='http://127.0.0.1:'+server.address().port;
    const results=[];
    // Sequential controls: avoid concurrent playback contention.
    for(const kind of Object.keys(variants)){
      const result=await check(browser,origin,kind);
      console.log('CONTROL '+JSON.stringify(result));results.push(result);
    }
    const continuous=await check(browser,origin,'original','continuous');
    console.log('CONTROL '+JSON.stringify(continuous));results.push(continuous);
    console.log('MP3_MATRIX '+JSON.stringify(results.map(({kind,mode,pass,phase})=>({kind,mode,pass,phase}))));
    // Do not mask the original failure, even if a candidate passes.
    if(!results[0].pass)process.exitCode=1;
  }finally{
    if(browser)await browser.close();server.close();files.clear();fs.rmSync(temp,{recursive:true,force:true});
  }
})().catch(e=>{console.error('diagnostic setup error: '+e.name+' '+e.message);process.exitCode=1;});
