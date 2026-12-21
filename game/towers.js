// South elevation and louvred corner, drawn on the same oblique projection.
// References: Tsinghua campus gallery and the 2015 dedication photograph.
function towerArt(east){
 const id=east?'east':'west'
 const fill=name=>'url(#'+id+name+')'
 const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
 const rect=(x,y,w,h,color)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`
 const gradient=(name,a,b)=>`<linearGradient id="${id+name}" x2=".28" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`
 const glass=(x,y,w,h)=>rect(x,y,w,h,fill('glass'))+
    rect(x+2,y+4,w-3,h-5,['#d5f6ff21','#1628423a','#ffe1ad30','#265f913b'][Math.floor(x*3+y*7)%4])+
    rect(x,y,w,5,'#17253799')+rect(x,y,3,h,'#2a3d50')+
    rect(x+w/2,y,1.6,h,'#172b41')+rect(x,y+h*.66,w,2,'#253344')+
    `<path d="M${x+3} ${y+6}h${w*.64}l${-w*.64} ${h*.6}Z" fill="#def4ff38"/>`+
    rect(x,y+h,w,2,'#fffbee')
 const trees=(x,y,r)=>`<g transform="translate(${x} ${y}) scale(${r})">
 <ellipse cy="22" rx="32" ry="7" fill="#493c484f"/><path stroke="#584436" stroke-width="6" d="M0 18v-37"/>
 ${repeat(35,i=>`<circle cx="${Math.sin(i*9)*20}" cy="${6-i*.95+5*Math.cos(i*23)}" r="${8+i%6}" fill="${['#285139','#487233','#7f9c34','#a5bd42','#e1d958'][Math.floor(i/7)]}"/>`)}</g>`
 const height=east?8:7
 const line=(y)=>`<path d="M13 ${y}H334l54 -40" stroke="#b7a998" stroke-width="1" fill="none"/>`
 return `<svg class="tower ${id}" viewBox="0 0 400 540" preserveAspectRatio="none" aria-label="${east?'东翼 · 横向遮阳窗':'西翼 · 玻璃雨棚主入口'}">
 <defs>${gradient('glass','#16314b','#77afc2')}${gradient('stone','#fff9e8','#d9c8b5')}${gradient('roof','#919697','#e6dfd2')}${gradient('side','#89868b','#d9d1cc')}${gradient('awning','#c7f1fa','#577788')}</defs>
 <path d="M17 490L390 456L398 478L316 522H29Z" fill="#50364940"/>
 <g transform="translate(0 ${east?0:26}) scale(1 ${east?1:.945})">
 <path d="M12 56L67 14H388L334 56Z" fill="${fill('roof')}" stroke="#726d6a" stroke-width="3"/>
 <path d="M12 56L67 14H388" fill="none" stroke="#fff4df" stroke-width="7"/>
 ${repeat(3,i=>`<g transform="translate(${64+i*88} 32)"><path fill="#727984" d="M0 0h59v14H0z"/><path fill="#f4eee0" d="M0 0l15-11h59L59 0Z"/><path fill="#a4a1a0" d="M59 0l15-11V4L59 14Z"/></g>`)}
 <path d="M334 56L388 14V435L334 477Z" fill="${fill('side')}"/>
 ${rect(12,56,322,421,fill('stone'))}
 ${repeat(17,i=>rect(18+i*19,56,1,421,'#87664d28'))}
 ${repeat(24,i=>line(61+i*17))}
 ${repeat(height,i=>{
    const step=352/height,y=74+i*step
    return `<g transform="translate(342 ${y-5}) skewY(-37)">${glass(0,0,38,step-12)}</g>`+
      (east?repeat(2,j=>glass(23+140*j,y,128,step-12)+repeat(4,k=>rect(23+140*j,y+3+k*8,128,3,'#253e51'))):
      repeat(8,j=>glass(23+j*38,y,i===0?16:28,step-14)))
 })}
 <path d="M12 56H334L12 366Z" fill="#ffefa428"/>
 <path d="M334 135V475H74Z" fill="#172d5626"/>
 <path d="M334 56V476" stroke="#fff3d9" stroke-width="4"/>
 ${rect(12,53,323,9,'#fff8e7')}${rect(12,62,323,6,'#483f423b')}
 ${repeat(19,i=>`<path d="M${17+i*17} 57l22 -17v-9" fill="none" stroke="#434852" stroke-width="2"/>`)}
 ${rect(15,38,314,3,'#a3aaad')}${rect(22,429,300,47,'#283247')}
 ${repeat(7,i=>glass(24+i*43,431,39,46))}
 ${repeat(6,i=>rect(12+i*62,425,12,54,'#f9ecd5'))}
 ${east?`<g fill="#273043" font-weight="bold" font-size="21" text-anchor="middle">${repeat(7,i=>`<text x="312" y="${117+i*29}">${'李兆基科技大楼'[i]}</text>`)}</g>
 <path fill="#ded5c9" d="M35 411H264L240 439H11Z"/>${rect(11,439,229,8,'#675c59')}`:
 `<path fill="#25344177" d="M45 406H275L239 478H93Z"/>
 ${repeat(6,i=>rect(70-i*4,477+i*6,200+i*8,5,'#f8e9ce')+rect(70-i*4,482+i*6,200+i*8,1.5,'#796f67'))}
 ${rect(61,418,8,73,'#4c515a')}${rect(265,418,8,73,'#4c515a')}
 <path d="M98 373H248L287 419H47Z" fill="${fill('awning')}" stroke="#474d53" stroke-width="4"/>
 ${repeat(9,i=>`<path d="M${99+i*18.5} 373L${48+i*29.5} 419" stroke="#435462" stroke-width="2"/>`)}
 ${repeat(4,i=>rect(89-i*9,379+i*10,164+i*18,2,'#425363'))}
 <path d="M47 418L167 395L287 418V443H47Z" fill="#e9decd" stroke="#736b65" stroke-width="2"/>
 <text x="167" y="436" fill="#413e3f" font-size="20" font-weight="bold" letter-spacing="4" text-anchor="middle">李兆基科技大楼</text>`}
 </g>
 ${trees(363,421,1.16)}${trees(27,441,1.27)}${trees(358,450,1.05)}${trees(321,470,.66)}${trees(39,466,.94)}${trees(69,480,.55)}
 </svg>`
}
function twinArt(){
 return towerArt(false)+towerArt(true)+'<div id="traffic"></div>'
}
