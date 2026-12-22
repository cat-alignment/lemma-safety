(() => {
  const board = document.querySelector('.board');
  const canvas = board.querySelector('canvas');
  const control = board.querySelector('button');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const ctx = canvas.getContext('2d');
  const chalk = document.createElement('canvas');
  const W = chalk.width = canvas.width, H = chalk.height = canvas.height;
  const ink = chalk.getContext('2d');
  const rand = (amount) => (Math.random() - .5) * amount;
  const font = (size, weight = 510) => weight + ' ' + size + 'px Caveat, "Times New Roman", serif';
  const lines = window.LEMMAS;
  let index = 0, elapsed = 0, last = 0, frame, timer, paused = motion.matches, visible = false;
  let script, duration, hold, position, scrubbed;
  // Pen waypoints as pairs of digits in each glyph's nine-by-nine bounding box.
  const strokes = {
    L:'400999',e:'169348081899',m:'3108476584798599',a:'8330170849698299',
    b:'50092364965509',c:'9230181997',d:'85220749939069',f:'901529072485',
    g:'7222065482099739',h:'400936649869',i:'34794890',j:'73580990',
    k:'5009923589',l:'60301969',n:'310947728899',o:'72301849988152',
    p:'30093374955517',q:'81200846829069',r:'3009375180',s:'903120665819',
    t:'6119492683',u:'201839858099',v:'20193990',w:'20183963497990',
    x:'20999009',y:'102538856919',z:'10900999',I:'2090612999',A:'0950691594',
    T:'00905029',E:'903009991484',F:'9030091484',H:'300990691494',
    B:'300930804523954809',S:'902022758709',P:'300930907515',C:'9040184998',
    D:'30093080963909',N:'09306990',M:'0930379099',G:'90400839977445',
    O:'60300849889060',U:'2008398990',W:'1019446990',Y:'1034903429',
    R:'30093090751589',K:'3009902589',Z:'10900999',X:'10999009',
    ':':'70603929','(':'90240869',')':'10864909','1':'159029','0':'70310849988070'
  };
  function addPath(points, ms, radius, finish) {
    const start = duration;
    duration += ms;
    script.push({points, start, end:duration, radius, finish, drawn:0});
  }
  function write(text, x, y, size, weight = 510) {
    ink.font = font(size, weight);
    for (const char of text) {
      const m = ink.measureText(char);
      if (char !== ' ') {
        const baseline = y + rand(1.9);
        ink.fillText(char, x, baseline);
        const left = x - m.actualBoundingBoxLeft, top = baseline - m.actualBoundingBoxAscent;
        const width = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
        const height = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
        const path = strokes[char] || '301889';
        const points = path.match(/../g).map(([a,b]) => [left + a*width/9, top + b*height/9]);
        const speed = weight === 610 ? 109 : 49;
        addPath(points, speed*(.55 + width/size + rand(.32)), size*.18,
          [Math.floor(left)-2, Math.floor(top)-2, Math.ceil(width)+5, Math.ceil(height)+5]);
      } else duration += 45;
      x += m.width;
    }
    return x;
  }
  // Chalk grain is applied once per lemma, outside the animation loop.
  const tile = document.createElement('canvas');
  tile.width = tile.height = 128;
  const texture = tile.getContext('2d');
  const grain = texture.createImageData(128,128);
  for (let i=3; i<grain.data.length; i+=4) grain.data[i]=Math.random()**4 * 190;
  texture.putImageData(grain,0,0);
  const noise = ink.createPattern(tile,'repeat');
  // Fit the largest comfortable hand, balancing lines by their measured width.
  function measure(text) {
    return [...text].reduce((sum,c)=>sum+ink.measureText(c).width,0);
  }
  function fit(text) {
    ink.font = font(100);
    const words=text.split(' ');
    const widths=words.map(measure);
    const space=measure(' ');
    for (let size=100; size>=44; size-=2) {
      const limit=(W-105)*100/size;
      const best=[{cost:0,parts:[]}];
      for(let end=1;end<=words.length;end++){
        let width=0;
        best[end]={cost:Infinity};
        for(let start=end-1;start>=0;start--){
          width+=widths[start]+(start===end-1?0:space);
          if(width>limit) break;
          const cost=best[start].cost+(limit-width)**2;
          if(cost<best[end].cost) best[end]={cost,parts:[...best[start].parts,words.slice(start,end).join(' ')]};
        }
      }
      const parts=best.at(-1).parts;
      if(parts && (parts.length-1)*size*1.06+size*.32+212 < H-32) return {parts,size};
    }
    return {parts:[text],size:44};
  }
  function prepare() {
    const [name, statement] = lines[index];
    canvas.setAttribute('aria-label', 'Lemma (' + name + '). ' + statement);
    ctx.clearRect(0,0,W,H);
    ink.clearRect(0,0,W,H);
    script = []; duration = position = scrubbed = elapsed = 0;
    const {parts,size} = fit(statement);
    const step = size*1.06;
    const gap = 58+size*.63;
    const y = (H-(parts.length-1)*step-gap+78-size*.28)/2;
    ink.fillStyle = '#fff';
    const end = write('Lemma',42,y,111,610);
    const line = Array.from({length:55},(_,i)=>[42+(end-41)*i/54,y+15-2*Math.sin(i*.1)+rand(2)]);
    ink.beginPath();
    line.forEach(([x,y])=>ink.lineTo(x,y));
    ink.lineWidth=4.8;
    ink.strokeStyle='#fafafa';
    ink.stroke();
    addPath(line,240,9);
    write(':',end+5,y,111,610);
    ink.fillStyle='#ccc';
    ink.font=font(68,450);
    const label='('+name+')';
    write(label,end+70,y-3,Math.min(68,68*(W-end-112)/measure(label)),450);
    duration += 180;
    ink.fillStyle='#fafafa';
    parts.forEach((part,i)=>{
      write(part,44+rand(7),y+gap+i*step,size);
      duration+=105;
    });
    ink.save();
    ink.globalCompositeOperation='destination-out';
    ink.fillStyle=noise;
    ink.fillRect(0,0,W,H);
    ink.restore();
    hold = Math.max(4800,statement.length*42);
  }

  // The mask follows the pen, then fills the last flecks at each letter's edge.
  function draw() {
    while(position < script.length) {
      const s=script[position];
      if(elapsed<s.start) break;
      const count=s.points.length-1;
      const progress=Math.min(1,(elapsed-s.start)/(s.end-s.start));
      ctx.save();
      ctx.beginPath();
      if(progress===1 && s.finish) ctx.rect(...s.finish);
      else {
        const limit = Math.ceil(count*5*progress);
        for(let j=s.drawn;j<limit;j++){
          const k=Math.floor(j/5), t=j/5-k;
          const [a,b]=s.points[k], [c,d]=s.points[k+1];
          const x=a+(c-a)*t, y=b+(d-b)*t;
          ctx.moveTo(x+s.radius,y);ctx.arc(x,y,s.radius,0,2*Math.PI);
        }
        s.drawn=limit;
      }
      ctx.clip();
      ctx.clearRect(0,0,W,H);
      ctx.drawImage(chalk,0,0);
      ctx.restore();
      if (progress<1) break;
      position++;
    }
  }

  // A felt eraser makes overlapping passes in alternating directions.
  function erase(fraction) {
    if (fraction >= 1) {
      ctx.clearRect(0,0,W,H);
      return;
    }
    for(;scrubbed<Math.min(400,Math.ceil(fraction*400));scrubbed++){
      const row=Math.floor(scrubbed/80), t=scrubbed%80/79;
      const u=.5-.5*Math.cos(Math.PI*t);
      const x=(row%2 ? 1-u : u)*(W+100)-50;
      const y=72+row*130+Math.sin(5*t)*15-26*t;
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(row%2 ? .13 : -.16);
      ctx.clearRect(-67,-100,134,200);
      for(let k=0;k<9;k++){
        ctx.clearRect(-77,rand(180),154,rand(7));
      }
      ctx.restore();
    }
  }
  function tick(now) {
    if(last && now-last<31){ frame=requestAnimationFrame(tick);return; }
    elapsed+=last ? Math.min(120,now-last) : 0;
    last=now;
    if(position<script.length) draw();
    if(elapsed>=duration && elapsed<duration+hold){
      const wait=duration+hold-elapsed;
      timer=setTimeout(()=>{elapsed=duration+hold;last=0;frame=requestAnimationFrame(tick)},wait);
      return;
    }
    const progress=(elapsed-duration-hold)/1600;
    if(progress>0) erase(progress);
    if(progress>1.14){index=(index+1)%lines.length;prepare();}
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);clearTimeout(timer);last=0;
    control.setAttribute('aria-label',paused?'Play chalkboard':'Pause chalkboard');
    control.classList.toggle('paused',paused);
    if(!paused && visible && !document.hidden) frame=requestAnimationFrame(tick);
  }
  function toggle(stop){
    paused=stop;
    if(paused){
      ctx.clearRect(0,0,W,H);ctx.drawImage(chalk,0,0);
      position=script.length;elapsed=duration;scrubbed=0;
    }
    sync();
  }
  async function init(){
    await Promise.all([450,510,610].map(w=>document.fonts.load(font(70,w),'Lemma'))).catch(()=>{});
    prepare();
    toggle(paused);
    control.addEventListener('click',()=>toggle(!paused));
    document.addEventListener('visibilitychange',sync);
    motion.addEventListener('change',e=>toggle(e.matches));
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(board);
  }
  init();
})();
