import { jsPDF } from 'jspdf';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
pdfjs.GlobalWorkerOptions.workerSrc='./pdf.worker.mjs';
import { Capacitor } from '@capacitor/core';
import { SpeechRecognition } from '@capacitor-community/speech-recognition';
import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';

if(!Capacitor.isNativePlatform() && 'serviceWorker' in navigator && location.protocol.startsWith('http')){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}
const $=id=>document.getElementById(id),KEY='quality-report-simple-v2';let reports=[],index=0,photo='',lastPdf=null;
function msg(t){$('status').textContent=t}function persist(){try{localStorage.setItem(KEY,JSON.stringify(reports))}catch(e){msg('Memoria llena. Reduce el tamaño de las fotografías.')}}
function nowStamp(){return new Date().toISOString()}function stampText(r){if(!r.createdAt)return (r.date||'')+' (hora no registrada)';let d=new Date(r.createdAt);return d.toLocaleDateString('es-PE')+' '+d.toLocaleTimeString('es-PE',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})}
function saveCurrent(){if(!reports[index])reports[index]={createdAt:nowStamp()};reports[index]={...reports[index],createdAt:reports[index].createdAt||nowStamp(),photo,aircraft:$('aircraft').value.trim(),hangar:$('hangar').value.trim(),description:$('description').value.trim(),author:$('author').value.trim(),date:reports[index].date||new Date().toLocaleDateString('es-PE')};persist();$('counter').textContent='Reporte '+(index+1)+' de '+reports.length;lastPdf=null}
function show(){if($('aiPanel')){$('aiPanel').hidden=true;aiRequestId++;}let r=reports[index]||{};photo=r.photo||'';$('aircraft').value=r.aircraft||'';$('hangar').value=r.hangar||'';$('description').value=r.description||'';$('author').value=r.author||'';$('photoBox').innerHTML=photo?'<img alt="Fotografía del reporte" src="'+photo+'">':'<span class="placeholder">📷<br><br>Tomar o seleccionar foto</span>';$('counter').textContent='Reporte '+(index+1)+' de '+Math.max(reports.length,1);lastPdf=null}
function fresh(){saveCurrent();reports.push({photo:'',aircraft:$('aircraft').value,hangar:$('hangar').value,description:'',author:$('author').value,date:new Date().toLocaleDateString('es-PE'),createdAt:nowStamp()});index=reports.length-1;show();msg('Nuevo reporte listo.')}
function compress(file){return new Promise((resolve,reject)=>{let fr=new FileReader();fr.onload=()=>{let im=new Image();im.onload=()=>{let s=Math.min(1,1400/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);resolve(c.toDataURL('image/jpeg',.76))};im.onerror=reject;im.src=fr.result};fr.onerror=reject;fr.readAsDataURL(file)})}
$('photoInput').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{photo=await compress(f);$('photoBox').innerHTML='<img alt="Fotografía del reporte" src="'+photo+'">';saveCurrent();msg('Fotografía agregada.')}catch(err){msg('No se pudo cargar la fotografía.')}e.target.value=''};
$('aircraft').oninput=saveCurrent;$('hangar').oninput=saveCurrent;$('description').oninput=saveCurrent;$('author').oninput=saveCurrent;
$('dictate').onclick=async()=>{try{if(Capacitor.isNativePlatform()){let p=await SpeechRecognition.checkPermissions();if(p.speechRecognition!=='granted')p=await SpeechRecognition.requestPermissions();if(p.speechRecognition && p.speechRecognition!=='granted'){msg('Debes permitir el acceso al micrófono para dictar.');return}const a=await SpeechRecognition.available();if(!a.available){msg('El servicio de reconocimiento de voz no está disponible en este dispositivo.');return}msg('Escuchando… habla ahora.');const out=await SpeechRecognition.start({language:'es-PE',maxResults:1,partialResults:false,popup:true});const spoken=(out.matches||[])[0];if(spoken){$('description').value+=($('description').value.trim()?' ':'')+spoken;saveCurrent();msg('Dictado agregado. Puedes corregirlo con el teclado.')}else msg('No se reconoció voz. Inténtalo nuevamente.');return}let SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){msg('Dictado no disponible en este navegador. Usa el micrófono del teclado o instala la versión Android actualizada.');return}let rec=new SR();rec.lang='es-PE';rec.interimResults=false;rec.onstart=()=>msg('Escuchando…');rec.onresult=e=>{$('description').value+=($('description').value?' ':'')+e.results[0][0].transcript;saveCurrent();msg('Dictado listo. Puedes corregirlo con el teclado.')};rec.onerror=e=>msg('Error de dictado: '+(e.error||'revisa el permiso del micrófono'));rec.start()}catch(e){msg('Error de micrófono: '+(e.message||String(e)));$('description').focus()}};

let aiRequestId=0;
const aiStatus=document.createElement('div');
aiStatus.setAttribute('role','status');aiStatus.setAttribute('aria-live','polite');
aiStatus.style.cssText='margin:8px 0;font-size:14px;white-space:pre-wrap';
$('aiImprove').after(aiStatus);
function aiMsg(t){aiStatus.textContent=t;msg(t)}
$('aiImprove').onclick=async()=>{
  saveCurrent();
  const description=$('description').value.trim(), originalPhoto=photo;
  if(!description&&!photo){aiMsg('Escribe una observación o adjunta una fotografía.');return}
  const requestId=++aiRequestId;
  $('aiImprove').disabled=true;
  $('aiImprove').textContent='Mejorando reporte…';
  $('aiPanel').hidden=true;
  aiMsg('Conectando con el servicio de IA…');
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),45000);
  try{
    const endpoint=Capacitor.isNativePlatform()?'https://quality-report-app.gorbegozom212.workers.dev/api/improve-report':'/api/improve-report';
    const response=await fetch(endpoint,{signal:controller.signal,method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({description,image:originalPhoto||null})});
    const data=await response.json().catch(()=>{throw new Error('Respuesta no válida del servidor (HTTP '+response.status+').')});
    if(!response.ok)throw new Error(data.error||'Servicio no disponible (HTTP '+response.status+').');
    if(requestId!==aiRequestId||description!==$('description').value.trim()||originalPhoto!==photo)return;
    if(typeof data.suggestion!=='string'||!data.suggestion.trim())throw new Error('El servidor no devolvió una sugerencia.');
    $('aiSuggestion').value=data.suggestion.trim();
    $('aiPanel').hidden=false;
    aiMsg('Sugerencia lista. Revisa y acepta si corresponde al hallazgo.');
    $('aiPanel').scrollIntoView({block:'nearest',behavior:'smooth'});
  }catch(error){if(requestId===aiRequestId)aiMsg('No se pudo mejorar con IA: '+(error.name==='AbortError'?'Tiempo de espera agotado. Intenta nuevamente.':error.message)+' El texto original se conserva.')}
  finally{clearTimeout(timeout);$('aiImprove').disabled=false;$('aiImprove').textContent='✨ Mejorar con IA (texto y fotografía)'}
};
$('aiAccept').onclick=()=>{if(!$('aiSuggestion').value.trim())return;$('description').value=$('aiSuggestion').value.trim();$('aiPanel').hidden=true;saveCurrent();aiMsg('Redacción aprobada y guardada.')};
$('aiReject').onclick=()=>{$('aiPanel').hidden=true;aiMsg('Sugerencia descartada; texto original conservado.')};
$('description').addEventListener('input',()=>{$('aiPanel').hidden=true;aiRequestId++;aiStatus.textContent='';});
$('photoInput').addEventListener('change',()=>{$('aiPanel').hidden=true;aiRequestId++;aiStatus.textContent='';});

$('new').onclick=fresh;$('prev').onclick=()=>{saveCurrent();if(index>0){index--;show();msg('Reporte anterior.')}};$('next').onclick=()=>{saveCurrent();if(index<reports.length-1){index++;show();msg('Siguiente reporte.')}};
$('pdfBtn').onclick=async()=>{saveCurrent();let list=reports.filter(r=>r.photo||r.description?.trim());if(!list.length){msg('Agrega una fotografía o descripción.');return}let pdf=new jsPDF({unit:'mm',format:'a4'}),m=12,w=186,h=83,g=7,top=20;
for(let i=0;i<list.length;i++){if(i&&i%3===0)pdf.addPage();let slot=i%3,y=top+slot*(h+g),r=list[i];if(slot===0){pdf.setFillColor(16,43,70);pdf.rect(0,0,210,13,'F');pdf.setTextColor(255,255,255);pdf.setFont('helvetica','bold');pdf.setFontSize(10);pdf.text('SEMAN  |  QUALITY REPORT APP',m,9);pdf.setTextColor(25,40,55)}
pdf.setDrawColor(175,185,195);pdf.roundedRect(m,y,w,h,2,2);pdf.setFont('helvetica','bold');pdf.setFontSize(10);pdf.text('REPORTE '+(i+1),m+5,y+8);
if(r.photo){try{let im=pdf.getImageProperties(r.photo);let photoW=96,photoH=68;let s=Math.min(photoW/im.width,photoH/im.height),iw=im.width*s,ih=im.height*s;pdf.addImage(r.photo,'JPEG',m+3+(photoW-iw)/2,y+12+(photoH-ih)/2,iw,ih)}catch(e){}}
let tx=m+103,tw=w-108;pdf.setFont('helvetica','normal');pdf.setFontSize(10);pdf.setTextColor(25,35,45);pdf.setFontSize(8);pdf.text('Aeronave: '+(r.aircraft||'No indicada'),tx,y+17);pdf.text('Hangar: '+(r.hangar||'No indicado'),tx,y+25);pdf.setFontSize(10);const lines=pdf.splitTextToSize(r.description||'Sin descripción',tw);if(lines.length>6){msg('Reporte '+(i+1)+': divide la descripción para evitar recortes.');return;}pdf.text(lines,tx,y+36);pdf.setFontSize(8);pdf.setTextColor(70,80,90);pdf.text('Generado por: '+(r.author||'No indicado'),tx,y+66);pdf.text('Fecha y hora: '+stampText(r),tx,y+75)}
let pages=pdf.getNumberOfPages();for(let p=1;p<=pages;p++){pdf.setPage(p);pdf.setFontSize(7);pdf.setTextColor(110,120,130);pdf.text('Página '+p+' de '+pages,198,290,{align:'right'})}
lastPdf=pdf.output('blob');if(Capacitor.isNativePlatform()){const data=pdf.output('datauristring').split(',')[1];const saved=await Filesystem.writeFile({path:'Quality-Report-'+Date.now()+'.pdf',data,directory:Directory.Cache});msg('PDF generado. Usa Compartir para guardarlo o enviarlo.');}else msg('PDF generado correctamente.')};
$('shareBtn').onclick=async()=>{try{saveCurrent();if(!lastPdf){await $('pdfBtn').onclick()}if(!lastPdf){msg('No se pudo preparar el PDF.');return}if(Capacitor.isNativePlatform()){const base64=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=reject;reader.readAsDataURL(lastPdf)});const saved=await Filesystem.writeFile({path:'Quality-Report-'+Date.now()+'.pdf',data:base64,directory:Directory.Cache});await Share.share({title:'Quality Report',files:[saved.uri],dialogTitle:'Compartir reporte'});msg('Selecciona la aplicación con la que deseas compartir el PDF.');return}const file=new File([lastPdf],'Quality-Report.pdf',{type:'application/pdf'});if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Quality Report',text:'Reporte fotográfico'});msg('Selecciona la aplicación con la que deseas compartir el PDF.')}else{const u=URL.createObjectURL(lastPdf),a=document.createElement('a');a.href=u;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),30000);msg('PDF descargado. Puedes compartirlo desde tus archivos.')}}catch(e){if(e.name!=='AbortError')msg('No se pudo compartir el PDF: '+(e.message||'intenta nuevamente'));}};
try{reports=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){reports=[]}if(!reports.length)reports=[{photo:'',aircraft:'',hangar:'',description:'',author:'',date:new Date().toLocaleDateString('es-PE'),createdAt:nowStamp()}];show();

$('closePreview').onclick=()=>$('preview').close();
$('previewBtn').onclick=async()=>{try{await $('pdfBtn').onclick();if(!lastPdf)return;const doc=await pdfjs.getDocument({data:new Uint8Array(await lastPdf.arrayBuffer())}).promise;const host=$('previewPages');host.replaceChildren();$('preview').showModal();for(let i=1;i<=doc.numPages;i++){const page=await doc.getPage(i),viewport=page.getViewport({scale:1.5}),canvas=document.createElement('canvas');canvas.width=viewport.width;canvas.height=viewport.height;canvas.style.cssText='width:100%;height:auto;display:block;margin-top:8px';host.append(canvas);await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;}await doc.destroy();}catch(e){msg('Error de vista previa: '+e.message);if($('preview').open)$('preview').close();}};

