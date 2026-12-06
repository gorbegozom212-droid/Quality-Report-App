(function(){
'use strict';
const $=id=>document.getElementById(id), KEY='quality-report-v7';
let reports=[],pos=0,recognition=null,generated=null;
const fresh=()=>({aircraft:'',hangar:'',description:'',author:'',photo:'',created:new Date().toISOString()});
try{const old=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(old))reports=old;}catch(e){}
if(!reports.length)reports=[fresh()];
const fields=['aircraft','hangar','description','author'];
const status=s=>{$('status').textContent=s;};
function persist(){try{localStorage.setItem(KEY,JSON.stringify(reports));}catch(e){status('No se pudo guardar la foto: almacenamiento lleno.');}}
function save(){const r=reports[pos];fields.forEach(k=>r[k]=$(k).value);persist();}
function show(){const r=reports[pos];fields.forEach(k=>$(k).value=r[k]||'');$('photoBox').innerHTML=r.photo?'<img alt="Fotografía del reporte" src="'+r.photo+'">':'<span class="placeholder">📷<br><br>Tomar o seleccionar foto</span>';$('counter').textContent='Reporte '+(pos+1)+' de '+reports.length;$('prev').disabled=pos===0;$('next').disabled=pos===reports.length-1;}
fields.forEach(k=>$(k).addEventListener('input',save));
$('photoInput').addEventListener('change',async e=>{const f=e.target.files[0],target=reports[pos];if(!f)return;try{const img=await createImageBitmap(f);const c=document.createElement('canvas'),max=1100,scale=Math.min(1,max/Math.max(img.width,img.height));c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext('2d').drawImage(img,0,0,c.width,c.height);target.photo=c.toDataURL('image/jpeg',.73);persist();show();status('Fotografía incorporada.');}catch(err){status('No se pudo leer la fotografía.');}e.target.value='';});
$('prev').onclick=()=>{save();if(pos>0){pos--;show();}};
$('next').onclick=()=>{save();if(pos<reports.length-1){pos++;show();}};
$('new').onclick=()=>{save();const previous=reports[pos];reports.push({...fresh(),aircraft:previous.aircraft,hangar:previous.hangar,author:previous.author});pos=reports.length-1;persist();show();status('Nuevo reporte creado.');};
$('dictate').onclick=()=>{
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
if(!SR){$('description').focus();status('Usa el micrófono del teclado Android para dictar: este entorno no admite reconocimiento de voz directo.');return;}
if(recognition){recognition.stop();return;}
const target=reports[pos];const rec=new SR();recognition=rec;rec.lang='es-PE';rec.interimResults=false;rec.continuous=false;
rec.onresult=e=>{let words='';for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)words+=e.results[i][0].transcript+' ';if(words){target.description=(target.description.trim()+' '+words.trim()).trim();if(reports[pos]===target)$('description').value=target.description;persist();}};
rec.onerror=e=>{const messages={'not-allowed':'Permiso de micrófono denegado.','audio-capture':'No se detectó entrada de audio.','network':'El servicio de voz no tiene conexión.','no-speech':'No se detectó voz. Pulsa el micrófono para reintentar.','service-not-allowed':'El servicio de reconocimiento no está disponible.'};status(messages[e.error]||('Micrófono: '+e.error));};
rec.onend=()=>{recognition=null;$('dictate').textContent='🎙';};
try{rec.start();$('dictate').textContent='⏹';status('Escuchando... pulsa de nuevo para detener.');}catch(e){recognition=null;status('No se pudo iniciar el micrófono.');}
};
function pdf(){save();const api=window.jspdf;if(!api||!api.jsPDF)throw Error('No se cargó la biblioteca PDF. Comprueba tu conexión.');const doc=new api.jsPDF({orientation:'portrait',unit:'mm',format:'a4'});const W=210,H=297,margin=11,slot=91;
reports.forEach((r,i)=>{if(i&&i%3===0)doc.addPage();const y=12+(i%3)*slot;doc.setDrawColor(195);doc.rect(margin,y,W-2*margin,slot-3);doc.setFont('helvetica','bold');doc.setFontSize(11);doc.text('SEMAN SAC  |  REPORTE FOTOGRÁFICO',margin+3,y+7);doc.setFontSize(8);doc.text('Aeronave: '+(r.aircraft||'-').slice(0,45),margin+3,y+14);doc.text('Hangar: '+(r.hangar||'-').slice(0,45),margin+3,y+19);const dt=new Date(r.created||Date.now());doc.text('Fecha y hora: '+dt.toLocaleString('es-PE',{timeZone:'America/Lima',hour12:false}),margin+3,y+24);const photoX=margin+3,photoY=y+29,photoW=78,photoH=46;doc.setDrawColor(220);doc.rect(photoX,photoY,photoW,photoH);if(r.photo){try{const prop=doc.getImageProperties(r.photo),ratio=Math.min(photoW/prop.width,photoH/prop.height);doc.addImage(r.photo,'JPEG',photoX+(photoW-prop.width*ratio)/2,photoY+(photoH-prop.height*ratio)/2,prop.width*ratio,prop.height*ratio);}catch(e){}}doc.setFont('helvetica','bold');doc.text('REPORTE',margin+85,y+32);doc.setFont('helvetica','normal');const lines=doc.splitTextToSize(r.description||'Sin descripción',93);if(lines.length>17)throw Error('El reporte '+(i+1)+' excede el espacio disponible en A4. Acorta el texto o divídelo en dos reportes para evitar pérdida de información.');doc.text(lines,margin+85,y+38);doc.setFontSize(8);doc.text('Generado por: '+(r.author||'-').slice(0,70),margin+3,y+83);});
return doc;
}
function filename(){const d=new Date();const p=n=>String(n).padStart(2,'0');return 'Quality_Report_'+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'_'+p(d.getHours())+p(d.getMinutes())+'.pdf';}
$('pdfBtn').onclick=()=>{try{const doc=pdf();generated=doc;const url=URL.createObjectURL(doc.output('blob'));const tab=window.open(url,'_blank');if(!tab){doc.save(filename());status('Vista previa bloqueada; PDF descargado para abrirlo.');}else{status('Vista preliminar abierta. Puedes guardar el PDF desde el visor.');}}catch(e){status(e.message);}};
$('shareBtn').onclick=async()=>{try{const doc=pdf(),name=filename(),file=new File([doc.output('blob')],name,{type:'application/pdf'});if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Reporte fotográfico'});status('Menú de compartir abierto.');}else{doc.save(name);status('PDF descargado. Ábrelo desde Archivos para compartir.');}}catch(e){if(e.name!=='AbortError')status('No se pudo compartir: '+e.message);}};
show();
})();