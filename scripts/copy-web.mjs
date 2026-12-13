import { mkdir, cp } from 'node:fs/promises';
await mkdir('www',{recursive:true});
await cp('public','www',{recursive:true,force:true});
console.log('Recursos web copiados a www/');
