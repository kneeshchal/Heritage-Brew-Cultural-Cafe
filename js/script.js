const toggle=document.querySelector('.menu-toggle');const nav=document.querySelector('.nav');if(toggle)toggle.onclick=()=>nav.classList.toggle('open');
document.querySelectorAll('a[data-transition]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();document.body.style.opacity='.25';document.body.style.transition='opacity .35s';setTimeout(()=>location.href=a.href,320)}));
const snow=document.querySelector('.snow');if(snow){for(let i=0;i<55;i++){const f=document.createElement('i');f.style.left=Math.random()*100+'%';f.style.animationDuration=(4+Math.random()*7)+'s';f.style.animationDelay=(-Math.random()*8)+'s';f.style.transform=`scale(${.5+Math.random()})`;snow.appendChild(f)}}
const audioBtn=document.querySelector('.audio-toggle');if(audioBtn){audioBtn.onclick=()=>{audioBtn.textContent=audioBtn.textContent.includes('On')?'♫ Ambient Audio: Off':'♫ Ambient Audio: On';}};
// Premium interaction layer
const header=document.querySelector('.site-header');
addEventListener('scroll',()=>header&&header.classList.toggle('scrolled',scrollY>24));
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting)e.target.classList.add('visible')}),{threshold:.12});
document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
if(matchMedia('(pointer:fine)').matches){const glow=document.createElement('div');glow.className='cursor-glow';document.body.appendChild(glow);addEventListener('pointermove',e=>{glow.style.left=e.clientX+'px';glow.style.top=e.clientY+'px'})}
document.querySelectorAll('.region-card,.map-pin,.detail').forEach(card=>card.addEventListener('pointermove',e=>{const r=card.getBoundingClientRect();const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;if(card.classList.contains('region-card'))card.style.transform=`perspective(900px) rotateY(${x*5}deg) rotateX(${-y*5}deg) translateY(-10px)`}));
document.querySelectorAll('.region-card').forEach(card=>card.addEventListener('pointerleave',()=>card.style.transform=''));
