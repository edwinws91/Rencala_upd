/* Pembersih data masuk (anti-XSS). Field yang dipakai mentah di atribut/style HTML
   dipaksa ke format aman. Teks bebas (nama, catatan, dll.) TIDAK diubah: tetap di-escape saat tampil. */
(function(){
  const ID=/^(id|pid|parentId|parent|cur)$/;
  const ENUM=/^(stat|status|type|kind|pri|sa)$/;
  const NUM=/^(prog|n)$/;
  const HEX=/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
  function clean(v,k,d){
    if(d>40)return null;
    if(Array.isArray(v))return v.map(x=>clean(x,k,d+1));
    if(v&&typeof v==='object'){
      const o={};
      for(const key of Object.keys(v)){
        if(key==='__proto__'||key==='constructor'||key==='prototype')continue;
        o[key]=clean(v[key],key,d+1);
      }
      return o;
    }
    if(k==='color'&&v)return HEX.test(v)?v:'#64748B';
    if(typeof v!=='string')return v;
    if(ID.test(k))return v.replace(/[^A-Za-z0-9_.:-]/g,'');
    if(ENUM.test(k))return v.replace(/[^A-Za-z0-9_ .-]/g,'');
    if(NUM.test(k)&&v!=='')return Number.isFinite(+v)?+v:0;
    return v;
  }
  window.rcClean=v=>clean(v,'',0);
})();
