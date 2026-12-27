// The kick picker on /learn/kickoffs
document.addEventListener('click',e=>{const b=e.target.closest('[data-ko]');if(!b)return;
 const all=[...b.parentNode.children];for(const x of all)x.setAttribute('aria-pressed',x===b);
 const k=b.closest('.ko'),[l,y,s]=b.dataset.ko.split(',');
 k.querySelector('.kb').setAttribute('transform',`translate(${l} ${y})`);k.querySelector('.ks').setAttribute('d',s.split('|').map(v=>`M${v} 0V200`).join(''));
 k.querySelectorAll('.kp').forEach((p,i)=>p.hidden=i!==all.indexOf(b))});
