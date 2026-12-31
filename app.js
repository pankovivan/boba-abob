const $ = selector => document.querySelector(selector)
const storageKey = 'boba-abob-favorites'
let saved = new Set()
try { saved = new Set(JSON.parse(localStorage.getItem(storageKey))) } catch {}
let filter = 0
const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
const modal = $('dialog')
const released = e => e.status === 'released'
const playableEpisode = e => released(e) && (e.file || e.watch)
function openEpisode(e){
  const file = e.file
  const player = document.createElement(file ? 'video' : 'iframe')
  $('#title').textContent = e.title
  if (file) {
    player.controls = player.playsInline = true
    if(e.portrait) player.className = 'portrait'
  } else {
    player.allowFullscreen = true
    player.allow = 'fullscreen; picture-in-picture'
    player.title = e.title
  }
  player.src = file || e.embed
  $('#screen').replaceChildren(player)
  $('#fallback').href = file || e.watch
  $('#fallback').textContent = file ? 'Открыть MP4 отдельно ↗' : 'Смотреть на площадке ↗'
  modal.showModal()
  if(file) player.play().catch(()=>{})
}
$('#close').onclick = () => modal.close()
modal.onclick = event => {if(event.target===modal) modal.close()}
modal.onclose = () => $('#screen').replaceChildren()
function render(){
  const cards = $('#cards')
  const upcoming = $('#upcoming')
  cards.replaceChildren()
  upcoming.replaceChildren()
  $('#favorites').setAttribute('aria-pressed',filter===-1)
  document.querySelectorAll('#filters button').forEach((b,i)=>{
    b.setAttribute('aria-pressed',i===filter)
    b.onclick = () => {filter=i;render()}
  })
  for(const e of episodes){
    if(filter===-1 ? !saved.has(e.id) : filter && filter!==e.group) continue
    const card = document.createElement('div')
    card.id = e.id
    card.className = e.group===1 ? 'card season' : 'card'
    const playable = playableEpisode(e)
    const cover = document.createElement(!playable?'div':!e.file&&!e.embed?'a':'button')
    cover.className = 'cover'
    cover.innerHTML = '<img alt=""><span class="tag"></span><span class="time"></span>'
    if(!playable || cards.childElementCount>=4) cover.querySelector('img').loading='lazy'
    cover.querySelector('img').src = coverPath(e)
    cover.querySelector('.tag').textContent = e.label
    if(e.time) cover.querySelector('.time').textContent = e.time
    else cover.querySelector('.time').remove()
    if(playable){
      cover.setAttribute('aria-label','Смотреть '+e.title)
      cover.insertAdjacentHTML('beforeend','<span class="status start">'+icon('play')+'Смотреть</span>')
      if(cover.tagName==='A'){cover.href=e.watch;cover.target='_blank';cover.rel='noopener'}
      else cover.onclick=()=>openEpisode(e)
    } else {
      const badge = document.createElement(e.date ? 'time' : 'span')
      badge.className = 'status'
      if(e.date){
        badge.dateTime = e.date
        badge.textContent = new Date(e.date+'T12:00:00').toLocaleDateString('ru-RU',{
          day:'numeric',month:'long',year:'numeric'
        })
      } else badge.textContent = 'Скоро'
      cover.append(badge)
    }
    const fav = document.createElement('button')
    fav.className='fav'
    fav.innerHTML=icon('heart')
    fav.setAttribute('aria-label','В избранное · '+e.title)
    fav.setAttribute('aria-pressed',saved.has(e.id))
    fav.onclick=()=>{
      if(saved.has(e.id)) saved.delete(e.id)
      else saved.add(e.id)
      try {localStorage.setItem(storageKey,JSON.stringify([...saved]))} catch {}
      fav.setAttribute('aria-pressed',saved.has(e.id))
      if(filter===-1){render();($('.fav')||$('#filters button')).focus()}
    }
    const copy=document.createElement('div')
    copy.className='copy'
    copy.innerHTML='<h3></h3><div></div>'
    copy.firstChild.textContent=e.title
    copy.children[1].textContent=e.text
    if(e.group===1 && playable){
      const meta=document.createElement('strong')
      meta.className='episode-info'
      meta.textContent=e.label+' · '+e.time
      cover.querySelector('.tag').remove()
      cover.querySelector('.time')?.remove()
      copy.prepend(meta)
    }
    card.append(cover,fav,copy)
    if(playable) cards.append(card)
    else upcoming.append(card)
  }
  $('#plans').hidden = !upcoming.children.length
  $('#plans h3').hidden = !cards.children.length
  if(!cards.children.length && !upcoming.children.length) cards.textContent='Здесь пока пусто. Нажмите на сердечко у любимой серии.'
}
$('#favorites').onclick=()=>{
  filter=filter===-1?0:-1
  render()
  $('#episodes').scrollIntoView()
}
function revealEpisode(){
  const id=location.hash.slice(1)
  if(!episodes.some(e=>e.id===id)) return
  if(!document.getElementById(id)){filter=0;render()}
  document.getElementById(id).scrollIntoView({block:'center'})
}
document.addEventListener('click',event=>{
  const link=event.target.closest('.neighbor a')
  if(link && !document.getElementById(link.hash.slice(1))){
    filter=0
    render()
  }
})
window.addEventListener('hashchange',revealEpisode)
$('.menu').onclick=()=>$('.menu').setAttribute('aria-expanded',$('.menu').getAttribute('aria-expanded')!=='true')
document.addEventListener('click',event=>{if(!event.target.closest('.menu')) $('.menu').setAttribute('aria-expanded',false)})
document.addEventListener('keydown',event=>{if(event.key==='Escape') $('.menu').setAttribute('aria-expanded',false)})
$('#change').onclick=()=>{
  const reveal=$('#house').src.endsWith('/home.webp')
  $('#house').src='assets/'+(reveal?'two':'home')+'.webp'
  $('#house').alt=reveal?'Две ручки на разной высоте':'Дом с одной ручкой на синей двери'
  $('#change').textContent=reveal?'У Абоба своя ручка! Показать, как было':'Что изменилось у двери?'
}
render()
revealEpisode()
if(!episodes.some(playableEpisode)){
  $('.cta').textContent='К сериям ↓'
  $('#episodes h2').lastChild.textContent='В планах'
}


$('#preview-porch').onclick=playPorch
function playPorch(){
  const preview=document.createElement('video')
  preview.setAttribute('aria-label','На крыльце · предпросмотр обоев')
  preview.controls=preview.playsInline=preview.muted=preview.loop=true
  preview.src='wallpapers/Porch-preview.mp4'
  this.replaceWith(preview)
  preview.focus({preventScroll:true})
  preview.play().catch(()=>{})
  if(!preview.closest('#world') && 'IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting) preview.pause()
    }).observe(preview)
  }
}
