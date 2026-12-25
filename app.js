const $ = selector => document.querySelector(selector)
const drafts = {}
const storageKey = 'boba-abob-favorites'
let saved = new Set()
try { saved = new Set(JSON.parse(localStorage.getItem(storageKey))) } catch {}
let filter = 0
const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
const modal = $('dialog')
const released = e => e.status === 'released'
const draft = e => !released(e) && drafts[e.id]
function dateText(e) {
  const date = e.date && new Date(e.date+'T12:00:00').toLocaleDateString('ru-RU',{dateStyle:'long'})
  if (released(e)) return date || 'Серия вышла'
  return date || 'Дата не объявлена'
}
function openEpisode(e){
  const file = draft(e)?.[0]
  const player = document.createElement(file ? 'video' : 'iframe')
  $('#title').textContent = e.title + (file ? ' · '+draft(e)[1] : '')
  if (file) {
    player.controls = player.playsInline = true
    if(e.id==='pilot') player.className = 'portrait'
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
    card.className = 'card'
    const playable = draft(e) || released(e) && e.watch
    const cover = document.createElement(!playable?'div':!draft(e)&&!e.embed?'a':'button')
    cover.className = 'cover'
    cover.innerHTML = '<img alt=""><span class="tag"></span><span class="time"></span>'
    if(!playable) cover.querySelector('img').loading='lazy'
    cover.querySelector('img').src = 'assets/'+e.cover+'.webp'
    cover.querySelector('.tag').textContent = e.label
    if(e.time) cover.querySelector('.time').textContent = e.time
    else cover.querySelector('.time').remove()
    if(playable){
      cover.setAttribute('aria-label','Смотреть '+e.title)
      cover.insertAdjacentHTML('beforeend','<span class="start">'+icon('play')+'</span>')
      if(cover.tagName==='A'){cover.href=e.watch;cover.target='_blank';cover.rel='noopener'}
      else cover.onclick=()=>openEpisode(e)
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
    copy.innerHTML='<h3></h3><div></div><small></small>'
    copy.firstChild.textContent=e.title
    copy.children[1].textContent=e.text
    copy.lastChild.textContent=draft(e)?'Рабочая версия '+draft(e)[1]+' · Предпросмотр':dateText(e)
    card.append(cover,fav,copy)
    if(playable) cards.append(card)
    else {
      if(!e.date) copy.lastChild.remove()
      upcoming.append(card)
    }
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
  const link=event.target.closest('.neighbor a, #schedule a')
  if(link && !document.getElementById(link.hash.slice(1))){
    filter=0
    render()
  }
})
window.addEventListener('hashchange',revealEpisode)
const undated=episodes.filter(e=>!e.date&&!released(e))
for(const e of episodes.filter(e=>e.date||released(e)).sort((a,b)=>(a.date||'z').localeCompare(b.date||'z'))){
  const row=document.createElement('div')
  row.innerHTML='<strong></strong><span></span>'
  row.firstChild.textContent=e.title
  row.lastChild.textContent=dateText(e)
  $('#schedule').append(row)
}
if(undated.length){
  const row=document.createElement('div')
  row.className='undated'
  row.innerHTML='<strong>Даты пока не объявлены</strong><span></span>'
  for(const e of undated){
    const link=document.createElement('a')
    link.href='#'+e.id
    link.textContent=(e.group===1?e.id==='pilot'?'01':e.label.split(' ').pop():'★')+' · '+e.title
    row.lastChild.append(link)
  }
  $('#schedule').append(row)
}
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
if(!episodes.some(e=>draft(e)||released(e)&&e.watch)){
  $('.cta').textContent='К сериям ↓'
  $('#episodes h2').lastChild.textContent='В планах'
}

