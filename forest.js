(() => {
  const world = $('#world'), place = $('#place'), sound = $('#sound')
  const voice = new Audio()
  const music = new Audio()
  music.loop = true
  let view, muted = false, track, timer, stop = () => {}
  try { muted = localStorage.getItem('forest-muted') === 'true' } catch {}
  const speakers = {'Боба':'boba','Абоб':'abob','Фрося':'frosya','Заяц':'hare'}
  const cursor = {}
  function restoreMusic() {
    music.volume = view === 'radio' ? .9 : .32
  }
  function stopVoice() {
    voice.pause()
    restoreMusic()
  }
  voice.onended = voice.onerror = restoreMusic
  function say(text, clip) {
    stopVoice()
    clearTimeout(timer)
    $('#speech').textContent = text
    timer = setTimeout(() => $('#speech').textContent = '', 5000)
    if (!clip || muted || document.hidden) return
    voice.src = 'assets/'+clip+'.mp3'+(['abob-1','abob-2'].includes(clip) ? '?v=2' : '')
    music.volume = .07
    voice.play().catch(() => { if(voice.paused) restoreMusic() })
  }
  function syncAudio() {
    sound.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 9H6L12 4V20L6 15H2Z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="'+
      (muted ? 'M16 9L22 15M16 15L22 9' : 'M16 8Q20 12 16 16M19 5Q26 12 19 19')+'"/></svg>'+(muted?'Включить':'Звук')
    sound.setAttribute('aria-pressed',!muted)
    if (!world.open || document.hidden || muted || modal.open || view === 'activity') {
      stopVoice()
      return music.pause()
    }
    const next = view === 'radio' ? track : view === 'game' ? 'ride' : 'winter'
    if (music.dataset.track !== next) {
      music.src = 'assets/'+next+'.mp3'
      music.dataset.track = next
    }
    restoreMusic()
    music.play().catch(e => { if(e.name !== 'AbortError') say('Нажми на звук, чтобы включить музыку') })
  }
  sound.onclick = () => {
    muted = !muted
    try { localStorage.setItem('forest-muted',muted) } catch {}
    syncAudio()
  }
  modal.addEventListener('close',syncAudio)
  document.addEventListener('visibilitychange',syncAudio)
  $('#visit').onclick = () => { world.showModal(); go('forest') }
  const wallpaperPanel = $('#wallpapers').cloneNode(true)
  wallpaperPanel.removeAttribute('id')
  wallpaperPanel.querySelector('button').removeAttribute('id')
  wallpaperPanel.className = 'room-wallpapers'
  const parents = {activity:'club', room:'forest', story:'shelf', comic:'shelf', issue:'shelf'}
  function back() {
    if (view === 'forest') world.close()
    else go(parents[view] || 'room')
  }
  $('#back').onclick = back
  world.oncancel = e => { e.preventDefault(); back() }
  world.onclose = () => { stop(); music.pause(); place.replaceChildren(); say('') }

  function button(parent, label, action, cls='') {
    const b = document.createElement('button')
    b.className = cls
    b.textContent = label
    b.onclick = action
    parent.append(b)
    return b
  }
  const lines = {
    'Заяц':['Я тебе капусту, а ты мне морковку. Меняемся?', 'Одно ухо слушает. Второе уже согласилось!'],
    'Фрося':['Это мой первый запасной совок! А где второй?', 'Я шишки пересчитала. Одна оказалась ёжиком!'],
    'Боба':['Тише! Я слушаю, как растёт сугроб.', 'Я тут старший. На целый снежок!', 'Абоб, ты опять съел мой нос глазами?'],
    'Абоб':['Я не маленький. Я ещё катаюсь!', 'А можно мне ещё пять минуточек зимы?', 'Боба, у нас снег закончился! В кружке.']
  }
  function scene(outside) {
    place.innerHTML = '<div class="stage '+(outside?'':'room')+'"></div><div class="shortcuts"></div>'
    const stage = place.firstChild, shortcuts = place.lastChild
    function spot(label,x,y,w,h,action,content='',cls='') {
      const b = button(stage,'',action,'spot '+cls)
      b.setAttribute('aria-label',label)
      b.style.cssText = 'left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%'
      b.innerHTML = content
      return b
    }
    function friend(name,x,y,w,h,img) {
      const b = spot(name,x,y,w,h,() => {
        const speaker = speakers[name]
        if (speaker === 'hare') {
          const heart = document.createElement('span')
          heart.className = 'hare-heart'
          heart.setAttribute('aria-hidden','true')
          heart.textContent = '♥'
          b.replaceChildren(heart)
          setTimeout(() => heart.remove(),1200)
        }
        const list = lines[name]
        const index = cursor[name] || 0
        say(name+' — '+list[index], speaker+'-'+(index+1))
        cursor[name] = (index+1)%list.length
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
          b.animate(img ? [{translate:'0 0'},{translate:'0 -10px'},{translate:'0 0'}] :
            [{background:'transparent'},{background:'#ffeb8b55'},{background:'transparent'}],350)
      },img?'<img src="assets/'+img+'.webp" alt="">':'',img||'')
    }
    if (outside) {
      stage.innerHTML = '<div class="glow"></div>'
      for(let i=0;i<74;i++) {
        const f = document.createElement('i'), size = 2+Math.random()*5
        f.className='flake'
        f.style.cssText='left:'+Math.random()*100+'%;width:'+size+'px;height:'+size+'px;animation-duration:'+(15-size)+'s;animation-delay:-'+Math.random()*15+'s'
        stage.append(f)
      }
      spot('Войти в домик',42,22,60,29,()=>go('room'),'<span class="door-label">В домик →</span>')
      friend('Фрося',17,64,28,52)
      friend('Боба',42,63,21,54)
      friend('Абоб',64,71,21,39)
      friend('Заяц',86,57,21,65)
      for(const name of ['Боба','Абоб','Фрося','Заяц'])
        button(shortcuts,name,()=>stage.querySelector('[aria-label="'+name+'"]').click())
    } else {
      spot('Снежный клуб',49,32,29,23,()=>go('club'),
        '<span class="club-sign"><svg aria-hidden="true"><use href="#snow"/></svg><span>Снежный клуб</span></span>','club-entry')
      button(shortcuts,'Снежный клуб',()=>go('club'),'club-shortcut')
      const showPorch = () => go('wallpapers')
      const picture = spot('Живые обои «На крыльце»',71.7,30,8,21,showPorch,'<span></span>','picture pin')
      picture.title = 'Посмотреть и скачать живые обои'
      button(shortcuts,'Живые обои',showPorch,'porch-shortcut')
      spot('Открыть дверь',17,44,21,52,()=>go('forest'))
      friend('Боба',51,72,19,35,'boba')
      friend('Абоб',63,83,12,22,'abob')
      for(const [id,label,x,y,w,h] of [
        ['tv','Серии',36,62,15,27],['shelf','Книжная полка',87,25,23,22],
        ['album','Раскраски',83,91,27,17],['game','Санки',12,87,23,22],
        ['radio','Радио',65,55,12,17],['forest','В лес',17,42,12,17]
      ]) {
        if(id!=='forest') spot(label,x,y,w,h,()=>go(id),'','pin')
        button(shortcuts,label,()=>go(id))
      }
    }
  }
  function clubMenu(sheet) {
    sheet.classList.add('room-club')
    for(const link of document.querySelectorAll('#club .club-links a')) {
      const title = link.querySelector('h3').textContent
      const choice = button(sheet,title,()=>go('activity',{url:link.href,title}),'choice')
      choice.prepend(link.querySelector('img').cloneNode())
    }
  }
  function go(id,app) {
    stop()
    stop = () => {}
    say('')
    view = id
    world.classList.remove('reading-issue')
    world.classList.toggle('playing-club',id==='activity')
    world.style.setProperty('--scene','url(assets/'+(id==='forest'?'forest':'room')+'.webp)')
    $('#back').textContent = '← '+({forest:'На сайт',room:'В лес',activity:'В клуб',story:'К книгам',comic:'К книгам',issue:'К книгам'}[id]||'В домик')
    $('#back').focus({preventScroll:true})
    if (id==='forest'||id==='room') scene(id==='forest')
    else if(id==='wallpapers'){
      const panel = wallpaperPanel.cloneNode(true)
      panel.querySelector('.demo button').onclick = playPorch
      place.replaceChildren(panel)
      stop = () => {
        const video = panel.querySelector('video')
        if(video){
          video.pause()
          video.removeAttribute('src')
          video.load()
        }
      }
    }
    else if(id==='issue'){
      const reader = document.createElement('iframe')
      reader.title = 'Комикс «Капуста на взлёте!»'
      reader.className = 'issue-reader'
      reader.onload = () => {
        if(!reader.isConnected) return
        const home = reader.contentDocument?.getElementById('home')
        if(!home) return
        home.textContent = '← К книгам'
        home.onclick = event => {
          event.preventDefault()
          back()
          place.querySelector('.issue-choice').focus()
        }
        world.classList.add('reading-issue')
        reader.contentWindow.focus()
      }
      reader.src = $('#read-issue').href
      place.replaceChildren(reader)
    }
    else if(id==='activity'){
      const frame=document.createElement('iframe')
      frame.title=app.title
      frame.className='club-app'
      frame.src=app.url+'?from=room'
      place.replaceChildren(frame)
    }
    else {
      const title = {club:'Снежный клуб',tv:'Смотрим вместе',shelf:'Книжная полка',story:'Фонарик для снежинки',comic:'Чей след?',album:'Раскраски',game:'Лови звёзды!',radio:'Лесное радио'}[id]
      place.innerHTML = '<div class="sheet"><h2>'+title+'</h2></div>'
      const sheet = place.firstChild
      if(id==='club') clubMenu(sheet)
      if(id==='tv') for(const e of episodes.filter(playableEpisode)) {
        const b = button(sheet,e.title,()=>{
          if(!e.file&&!e.embed) return window.open(e.watch,'_blank','noopener')
          music.pause()
          openEpisode(e)
          const v = $('#screen video')
          if(v) v.muted = muted
        },'choice')
        const img = new Image()
        img.alt = ''
        img.src = coverPath(e)
        b.prepend(img)
      }
      if(id==='shelf') {
        for(const [id,label,src,title] of [
          ['story','Сказка «Фонарик для снежинки»','assets/secret.webp','Фонарик для снежинки'],
          ['issue','Комикс № 1 «Капуста на взлёте!»',$('#comic .issue img').src],
          ['comic','Комикс «Чей след?»','assets/home.webp','Чей след?']
        ]){
          const choice = button(sheet,label,()=>go(id),'choice '+id+'-choice')
          const cover = document.createElement('span')
          cover.className = 'book-cover'
          cover.setAttribute('aria-hidden','true')
          const art = new Image()
          art.src = src
          art.alt = ''
          cover.append(art)
          if(title){
            const caption = document.createElement('span')
            caption.textContent = title
            cover.append(caption)
          }
          choice.prepend(cover)
        }
      }
      if(id==='story') story(sheet)
      if(id==='comic') sheet.insertAdjacentHTML('beforeend','<div class="comic">'+[
        ['two','— Боба, за нами великан!'],['secret','— Почему ты так решил?'],
        ['home','— У него следы во-о-от такие!'],['door','— Абоб, это я за тобой шёл. Застегнуть тебе шарф.']
      ].map(([img,line])=>'<div><img alt="" src="assets/'+img+'.webp">'+line+'</div>').join('')+'</div>')
      if(id==='album') album(sheet)
      if(id==='game') game(sheet)
      if(id==='radio') {
        track='night'
        for(const [key,name] of Object.entries({night:'Лунная полянка',ride:'Догоняй!',winter:'Снежный вальс'})) {
          const b = button(sheet,'♫  '+name,()=>{
            track=key
            if(muted) sound.click()
            else syncAudio()
            for(const item of sheet.querySelectorAll('button')) item.setAttribute('aria-pressed',item===b)
          },'choice')
          b.setAttribute('aria-pressed',key===track)
        }
        sheet.insertAdjacentHTML('beforeend','<p>Мелодии из мультфильма</p>')
      }
    }
    world.scrollTop=0
    syncAudio()
  }

  function openRoomLink(){
    if(location.hash!=='#room' || world.open) return
    world.showModal()
    go('room')
  }
  window.addEventListener('hashchange',openRoomLink)
  world.addEventListener('close',()=>{
    if(location.hash==='#room') history.replaceState(null,'',location.pathname+location.search)
  })
  openRoomLink()

  function story(sheet) {
    const pages = [
      ['hill','Однажды маленькая снежинка отстала от метели. Она села Абобу на варежку. «Заблудилась? — спросил он. — Я тоже. Но я знаю дорогу домой!»'],
      ['home','В окошке горел фонарик. «Давай к нам!» — позвал Боба. Снежинка заглянула в тёплую комнату и вдруг стала совсем прозрачной.'],
      ['door','«Ой! У нас же для тебя лето!» Абоб вынес фонарик на крыльцо. Боба достал из кармана льдинку и поставил перед огоньком.'],
      ['two','По всему лесу запрыгали золотые зайчики. Метель заметила их и вернулась за снежинкой. С тех пор, когда за окном кружит снег, Абоб машет варежкой. И кто-то всегда машет в ответ.']
    ]
    let page=0
    sheet.insertAdjacentHTML('beforeend','<img class="book" alt=""><p></p>')
    const prev=button(sheet,'←',()=>show(page-1))
    prev.setAttribute('aria-label','Предыдущая страница')
    const next=button(sheet,'',()=>page===pages.length-1?go('shelf'):show(page+1))
    function show(n) {
      page=n
      sheet.querySelector('img').src='assets/'+pages[n][0]+'.webp'
      sheet.querySelector('p').textContent=pages[n][1]
      prev.hidden=n===0
      prev.style.display=n?'':'none'
      next.textContent=n===pages.length-1?'К книгам':'Дальше →'
    }
    show(0)
  }

  function album(sheet) {
    const drawings = [
      '<path d="M70 106Q110 119 144 153L204 99M230 154L275 109M262 120L260 99" fill="none" stroke-width="6"/><ellipse cx="172" cy="172" rx="67" ry="61"/><circle cx="170" cy="84" r="50"/><path d="M117 75Q105 12 66 50Q123 -24 215 48Z"/><circle cx="69" cy="48" r="17"/><path d="M112 61Q165 26 215 39L222 58Q175 47 113 83Z"/><path d="M129 116Q164 138 212 115L216 134Q174 157 124 134Z"/><path d="M129 124L59 146L74 152L62 166L135 139Z"/><g fill="#173561"><ellipse cx="165" cy="85" rx="5" ry="9"/><ellipse cx="198" cy="80" rx="5" ry="9"/></g><path d="M185 91L240 77L187 100Z"/><path d="M155 101Q167 119 188 105" fill="none"/><circle cx="176" cy="165" r="7"/><circle cx="176" cy="193" r="7"/>',
      '<path d="M44 194V101L163 33L278 106V194Z"/><path d="M20 95Q34 67 94 55Q158 -9 210 47Q286 52 301 103Q297 129 273 114Q207 51 166 85Q116 42 49 113Q16 128 20 95Z"/><path d="M177 194V132A36 36 0 0 1 249 132V194Z"/><circle cx="233" cy="146" r="7"/><circle cx="107" cy="137" r="37"/><path d="M70 137H144M107 100V174" fill="none"/><path d="M10 202Q48 173 118 194T253 195Q296 182 310 207L310 232H10Z"/>'
    ]
    sheet.insertAdjacentHTML('beforeend','<svg viewBox="0 0 320 240" fill="white"></svg><div class="palette"></div>')
    const canvas=sheet.querySelector('svg'), palette=sheet.querySelector('.palette')
    let color, index=0
    for(const [name,hex] of Object.entries({'Красный':'#ff5449','Жёлтый':'#ffd451','Зелёный':'#51bf88','Голубой':'#83dcfa','Синий':'#5480ef','Белый':'white'})) {
      const b=button(palette,'',()=>{
        color=hex
        for(const item of palette.children) item.setAttribute('aria-pressed',item===b)
      })
      b.style.background=hex
      b.setAttribute('aria-label',name)
    }
    palette.firstChild.click()
    const originals=drawings.slice()
    canvas.innerHTML=drawings[0]
    canvas.onclick=e=>{
      if(e.target!==canvas && e.target.getAttribute('fill')!=='none') e.target.setAttribute('fill',color)
    }
    button(sheet,'Другой рисунок',()=>{
      drawings[index]=canvas.innerHTML
      index=1-index
      canvas.innerHTML=drawings[index]
    })
    button(sheet,'Сначала',()=>canvas.innerHTML=originals[index])
  }

  function game(sheet) {
    sheet.insertAdjacentHTML('beforeend','<canvas width="540" height="380" tabindex="0" aria-label="Веди санки пальцем или стрелками"></canvas><p role="status">Веди санки пальцем или стрелками. Собери 5 звёзд!</p>')
    const canvas=sheet.querySelector('canvas'), ctx=canvas.getContext('2d'), msg=sheet.querySelector('p')
    const rider=new Image()
    rider.src='assets/abob.webp'
    let x=270,y=0,star=270,score=0,frame,last
    function steer(e) {
      const r=canvas.getBoundingClientRect()
      x=Math.max(53,Math.min(487,(e.clientX-r.left)*540/r.width))
    }
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);steer(e)}
    canvas.onpointermove=steer
    canvas.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key)) return
      e.preventDefault()
      x=Math.max(53,Math.min(487,x+(e.key==='ArrowLeft'?-36:36)))
    }
    function tick(now) {
      y+=Math.min(50,now-(last||now))*(.115+score*.012)
      last=now
      ctx.clearRect(0,0,540,380)
      ctx.font='900 56px Nunito, sans-serif'
      ctx.textAlign='center'
      ctx.strokeStyle='#bb580f'
      ctx.lineWidth=5
      ctx.strokeText('★',star,y)
      ctx.fillStyle='#ffdf3a'
      ctx.fillText('★',star,y)
      ctx.drawImage(rider,x-38,247,76,74)
      ctx.beginPath()
      ctx.moveTo(x-48,343)
      ctx.lineTo(x+40,343)
      ctx.quadraticCurveTo(x+67,321,x+47,320)
      ctx.moveTo(x-45,322)
      ctx.lineTo(x+40,322)
      for(const offset of [-30,30]){
        ctx.moveTo(x+offset,322)
        ctx.lineTo(x+offset,343)
      }
      ctx.lineWidth=9
      ctx.lineCap='round'
      ctx.strokeStyle='#ca2c24'
      ctx.stroke()
      if(y>261 && y<352 && Math.abs(x-star)<65) {
        score++
        msg.textContent='Звёзды '+score+' из 5'
        y=430
      }
      if(score===5) {
        msg.textContent='Ура! Все звёзды наши!'
        button(sheet,'Ещё раз',()=>go('game')).focus({preventScroll:true})
        return
      }
      if(y>420){y=0;star=50+Math.random()*440}
      frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
    canvas.focus({preventScroll:true})
    stop=()=>cancelAnimationFrame(frame)
  }
})()
