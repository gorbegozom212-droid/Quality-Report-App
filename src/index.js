export default {
  async fetch(request, env) {
    const url=new URL(request.url);
    if(url.pathname==='/api/improve-report'){
      const origin=request.headers.get('Origin');
      const cors=origin==='https://localhost'||origin==='http://localhost'||origin==='capacitor://localhost'?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Vary':'Origin'}:{};
      const json=(body,init={})=>Response.json(body,{...init,headers:{...init.headers,...cors}});
      if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
      if(request.method!=='POST')return new Response('Method Not Allowed',{status:405});
      if(!env.OPENAI_API_KEY)return json({error:'Falta configurar OPENAI_API_KEY en Cloudflare Workers.'},{status:503});
      try{
        if(Number(request.headers.get('content-length')||0)>4500000)return json({error:'Imagen demasiado grande.'},{status:413});
        const body=await request.json();
        const description=String(body.description||'').slice(0,5000);
        const image=body.image;
        if(!description&&!image)return json({error:'Falta texto o fotografía.'},{status:400});
        if(image&&(!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image)||image.length>4000000))return json({error:'Formato o tamaño de imagen no permitido.'},{status:400});
        const content=[{type:'input_text',text:'Observación del inspector: '+(description||'(Sin descripción escrita)')}];
        if(image)content.push({type:'input_image',image_url:image});
        const upstream=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+env.OPENAI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:'gpt-4.1-mini',max_output_tokens:450,instructions:'Eres un asistente de redacción de discrepancias de mantenimiento aeronáutico. Redacta en español técnico claro y conciso. Usa solamente la observación proporcionada y rasgos realmente visibles de la fotografía. No inventes tipo de daño, material, ubicación, causa, magnitud, inspecciones, límites SRM, cumplimiento normativo ni recomendaciones de aeronavegabilidad. Si la fotografía no permite identificar una condición, no la afirmes. Evita diagnósticos; cuando corresponda, indica que requiere verificación del inspector. Devuelve exclusivamente una redacción propuesta de 1 a 3 oraciones, sin encabezados.',input:[{role:'user',content}]})});
        if(!upstream.ok)return json({error:'El servicio de IA no respondió correctamente.'},{status:502});
        const result=await upstream.json();
        const suggestion=(result.output||[]).flatMap(o=>o.content||[]).filter(c=>c.type==='output_text').map(c=>c.text).join('\n').trim();
        if(!suggestion)return json({error:'No se recibió una sugerencia.'},{status:502});
        return json({suggestion},{headers:{'Cache-Control':'no-store'}});
      }catch(e){return json({error:'No se pudo procesar la solicitud.'},{status:500})}
    }
    return env.ASSETS.fetch(request);
  }
};