let session,processing=false
function canvas(w,h){
 const obj=document.createElement('canvas')
 obj.width=w;obj.height=h
 return obj.getContext('2d',{willReadFrequently:true})
}
async function cutout(img){
 const scale=Math.min(1,1200/Math.max(img.naturalWidth,img.naturalHeight))
 const w=Math.max(1,Math.round(img.naturalWidth*scale)),h=Math.max(1,Math.round(img.naturalHeight*scale))
 const out=canvas(w,h)
 out.drawImage(img,0,0,w,h)
 const pixels=out.getImageData(0,0,w,h).data
 let clear=0
 for(let i=3;i<pixels.length;i+=4)if(pixels[i]<20)clear++
 if(clear>w*h*.04)return out.canvas
 ort.env.wasm.numThreads=1
 ort.env.wasm.wasmPaths=new URL('assets/',document.baseURI).href
 session??=ort.InferenceSession.create('assets/u2netp.onnx',{executionProviders:['wasm']})
 const net=await session
 const input=canvas(320,320),N=320*320
 input.drawImage(img,0,0,320,320)
 const frame=input.getImageData(0,0,320,320),rgba=frame.data
 const x=new Float32Array(3*N)
 for(let i=0;i<N;i++){
  x[i]=(rgba[i*4]/255-.485)/.229
  x[i+N]=(rgba[i*4+1]/255-.456)/.224
  x[i+2*N]=(rgba[i*4+2]/255-.406)/.225
 }
 const result=await net.run({[net.inputNames[0]]:new ort.Tensor('float32',x,[1,3,320,320])})
 const mask=result[net.outputNames[0]].data
 let area=0
 for(let i=0;i<N;i++){
  rgba[i*4+3]=255*(mask[i]-.08)/.84
  area+=mask[i]>.5
 }
 Object.values(result).forEach(t=>t.dispose())
 if(area<N*.005||area>N*.997)throw Error('mask')
 input.putImageData(frame,0,0)
 out.globalCompositeOperation='destination-in'
 out.imageSmoothingQuality='high'
 out.drawImage(input.canvas,0,0,w,h)
 return out.canvas
}
function statusText(text){
 document.querySelectorAll('.progress').forEach(el=>el.textContent=text)
}
async function processFiles(files){
 if(processing||!files.length)return
 processing=true;updateHistory();syncSide()
 $('files').disabled=true
 $('design').querySelector('.primary').disabled=true
 statusText('กำลังอ่านรูป…')
 try{
 const start=layers.length
 await importFiles(files)
 const batch=layers.slice(start)
 let failed=0
 for(const [index,l] of batch.entries()){
  statusText('กำลังลบพื้นหลัง '+(index+1)+' / '+batch.length+' • ครั้งแรกอาจใช้เวลาสักครู่')
  try{l.cut=await cutout(l.img);l.clean=true}
  catch(e){console.warn(e);failed++;session=null}
  syncTools()
 }
 statusText(failed?'บางภาพแยกพื้นหลังไม่ได้ จึงใช้ต้นฉบับแทน':'')
 }finally{
 processing=false;updateHistory();syncSide();refreshProofs()
 $('files').disabled=false
 $('design').querySelector('.primary').disabled=false
 }
}
