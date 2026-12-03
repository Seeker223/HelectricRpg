/* Online badges on rail tiles (people mode) — preview */
(function(){
  const A = window.NeedApp, O = window.Offrolling; if(!A||!O) return;
  const online = (i)=> [0,2,3,6,8,11,13,16,18].includes(i % 20);
  function paint(){
    for(let i=0;i<O.total;i++){
      const t=O.tile(i); if(!t) continue;
      let d=t.querySelector('.on-dot');
      const show = A.railMode==='people' && online(+t.dataset.id);
      if(show && !d){ d=document.createElement('span'); d.className='on-dot'; d.setAttribute('aria-label','Online'); t.appendChild(d); }
      if(d) d.hidden=!show;
    }
  }


  const status=(i)=>[1,2,4,5,8,9,12,14,17].includes(i%20)?(i%3===0?'seen':'new'):'';
  function ring(){
    for(let i=0;i<O.total;i++){ const t=O.tile(i); if(!t) continue;
      const s=A.railMode!=='people'?'':status(+t.dataset.id);
      t.classList.toggle('has-status',!!s); t.classList.toggle('status-seen',s==='seen'); }
  }
  paint(); ring(); setInterval(()=>{paint();ring();},600);
})();
