/* Registro de estudo compartilhado pelas páginas. Tudo fica no localStorage deste navegador. */
(function(){
  const KEY='estudo-mat-v1', ANTIGA='vga-progress-v1';
  const vazio=()=>({v:1,topicos:{},tempo:{},meta:30,ultimo:null});
  let memoria=null; // usada se o navegador bloquear o localStorage

  const hoje=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  function valido(o){return o&&typeof o==='object'&&o.topicos&&typeof o.topicos==='object'&&o.tempo&&typeof o.tempo==='object';}
  function ler(){
    try{
      const o=JSON.parse(localStorage.getItem(KEY));
      if(valido(o))return Object.assign(vazio(),o);
      const novo=vazio(), velho=JSON.parse(localStorage.getItem(ANTIGA)||'null');
      if(velho)Object.keys(velho).forEach(id=>{if(velho[id])novo.topicos[id]={feito:true,quando:null};});
      return novo;
    }catch(e){return memoria||vazio();}
  }
  function gravar(o){memoria=o;try{localStorage.setItem(KEY,JSON.stringify(o));}catch(e){}}
  function mudar(fn){const o=ler();fn(o);gravar(o);document.dispatchEvent(new Event('estudo'));}

  function marcar(id,campo,valor){mudar(o=>{
    const t=o.topicos[id]||{};
    t[campo]=valor;
    if(campo==='feito'){t.quando=valor?hoje():null;if(valor)t.preciso=false;}
    if(campo==='preciso'&&valor){t.feito=false;t.quando=null;}
    if(!t.feito&&!t.preciso)delete o.topicos[id];else o.topicos[id]=t;
  });}
  const segDia=(o,d)=>Object.values(o.tempo[d]||{}).reduce((a,b)=>a+b,0);
  function fmt(s){
    s=Math.floor(s);if(s<60)return s+' s';
    const h=Math.floor(s/3600),m=Math.floor(s%3600/60);
    return h?h+' h '+String(m).padStart(2,'0')+' min':m+' min';
  }

  /* Controles "Estudado" e "Preciso estudar" */
  function controles(id){
    const box=document.createElement('span');box.className='marks';
    box.innerHTML='<label class="done-toggle"><input type="checkbox" id="chk-'+id+'" data-c="feito"> Estudado</label>'+
      '<label class="done-toggle need"><input type="checkbox" id="need-'+id+'" data-c="preciso"> Preciso estudar</label>';
    const pintar=()=>{const t=ler().topicos[id]||{};box.querySelectorAll('input').forEach(i=>i.checked=!!t[i.dataset.c]);};
    box.addEventListener('change',e=>marcar(id,e.target.dataset.c,e.target.checked));
    document.addEventListener('estudo',pintar);pintar();
    return box;
  }

  /* Cronômetro: conta só com a página visível, em foco e com atividade nos últimos 3 minutos */
  let contexto=null, pausado=false, ultimaAcao=Date.now(), ultimoTique=Date.now(), resto=0, chip=null;
  const OCIOSO=180000;
  function ativo(){return !!contexto&&!pausado&&document.visibilityState==='visible'&&document.hasFocus()&&Date.now()-ultimaAcao<OCIOSO;}
  function tique(){
    const agora=Date.now(), passou=Math.min((agora-ultimoTique)/1000,6);ultimoTique=agora;
    if(ativo()){
      resto+=passou;
      const inteiro=Math.floor(resto);
      if(inteiro>=1){resto-=inteiro;const o=ler(),d=hoje();(o.tempo[d]=o.tempo[d]||{});o.tempo[d][contexto]=(o.tempo[d][contexto]||0)+inteiro;gravar(o);}
    }
    pintarChip();
  }
  function pintarChip(){
    if(!chip)return;
    chip.hidden=!contexto;
    const o=ler(),s=segDia(o,hoje());
    chip.querySelector('.tm').textContent='Hoje: '+fmt(s)+' de '+o.meta+' min';
    chip.querySelector('.st').textContent=pausado?'pausado':(ativo()?'contando':'em espera');
    chip.querySelector('button').textContent=pausado?'Retomar':'Pausar';
    chip.classList.toggle('on',ativo());
  }
  function iniciar(){
    ['pointerdown','pointermove','keydown','scroll','wheel','touchstart'].forEach(ev=>
      window.addEventListener(ev,()=>{ultimaAcao=Date.now();},{passive:true,capture:true}));
    chip=document.createElement('div');chip.className='timer';
    chip.innerHTML='<i></i><span><b class="tm"></b><small class="st"></small></span><button type="button">Pausar</button>';
    chip.querySelector('button').addEventListener('click',()=>{pausado=!pausado;ultimoTique=Date.now();pintarChip();});
    document.body.appendChild(chip);
    setInterval(tique,1000);
    window.addEventListener('pagehide',tique);
    window.addEventListener('storage',e=>{if(e.key===KEY)document.dispatchEvent(new Event('estudo'));});
    pintarChip();
  }
  function setContexto(c,visita){
    if(chip)tique();
    contexto=c;ultimaAcao=Date.now();ultimoTique=Date.now();
    if(visita){const o=ler();o.ultimo=visita;gravar(o);}
    pintarChip();
  }
  window.Estudo={KEY,ler,gravar,mudar,marcar,controles,setContexto,hoje,segDia,fmt,valido,vazio};
  if(document.body)iniciar();else document.addEventListener('DOMContentLoaded',iniciar);
})();
