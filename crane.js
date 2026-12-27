// Hạc, the mentor. One drawing, six poses. Colours are fixed: ink, white, crane red, rice gold, cobalt.
const K={ink:'#11152B',white:'#FFFFFF',red:'#D92B26',gold:'#F5B82E',goldD:'#D9971A',blue:'#1F3DE0',mist:'#DDE3F0'};
function head(x,y,rot,mood,o={}){ // origin = centre of the head
  const eye={open:`<circle cx="19" cy="-3" r="7.5" fill="${K.ink}"/><circle cx="21.6" cy="-6" r="2.4" fill="#fff"/>`,
    up:`<circle cx="21" cy="-9" r="7.5" fill="${K.ink}"/><circle cx="23.6" cy="-12" r="2.4" fill="#fff"/>`,
    down:`<circle cx="21" cy="3" r="7.5" fill="${K.ink}"/><circle cx="23.4" cy="0" r="2.4" fill="#fff"/>`,
    happy:`<path d="M9 1Q19-12 29 1" fill="none" stroke="${K.ink}" stroke-width="5.5" stroke-linecap="round"/>`}[mood.eye];
  return `<g transform="translate(${x} ${y}) rotate(${rot})">
  <path d="M34-14C70-13 108-3 138 13 104 15 66 15 34 12Z" fill="${K.gold}"/><path d="M34 3C68 6 104 12 138 13 104 15 66 ${mood.open?30:17} 34 ${mood.open?20:14}Z" fill="${K.goldD}"/>
  <path d="M-38 4C-40-26-18-44 6-43 30-42 43-24 42-2 41 20 24 37 0 37-22 37-37 24-38 4Z" fill="#fff" ${o.line?`stroke="${K.ink}" stroke-width="5"`:''}/>
  <path d="M-33-15C-27-34-12-44 7-43 25-42 37-32 41-16 24-25-8-28-33-15Z" fill="${K.red}"/>
  <circle cx="18" cy="-2" r="19" fill="#fff" stroke="${K.ink}" stroke-width="5.5"/><path d="M-1-3L-33-9" stroke="${K.ink}" stroke-width="5.5" stroke-linecap="round"/><g transform="translate(-20 -14) rotate(-24)"><path d="M-46-6H16V6H-46Z" fill="${K.blue}" stroke="${K.ink}" stroke-width="4" stroke-linejoin="round"/><path d="M16-6L31 0 16 6Z" fill="${K.gold}" stroke="${K.ink}" stroke-width="4" stroke-linejoin="round"/><path d="M-46-6H-36V6H-46Z" fill="#fff" stroke="${K.ink}" stroke-width="4" stroke-linejoin="round"/></g>${eye}
  ${mood.brow?`<path d="${mood.brow}" stroke="${K.ink}" stroke-width="5" fill="none" stroke-linecap="round"/>`:''}</g>`}
const feather=(d)=>`<path d="${d}" fill="${K.ink}"/>`;
const wingRest=`<path d="M214 262C176 246 128 268 92 330 136 338 190 336 218 312 236 296 234 272 214 262Z" fill="${K.mist}"/><path d="M92 330C112 296 132 280 150 272 148 298 140 318 128 334Z M128 334C142 312 152 292 158 278 172 300 172 320 160 335Z" fill="${K.ink}"/>`;
// a raised wing works as an arm: shoulder at 0,0, pointing right, three dark finger feathers
const arm=(x,y,rot,s=1,flip=1)=>`<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s} ${s*flip})"><path d="M-14-18C20-34 62-32 92-18 96-4 92 12 78 18 46 28 8 26-14 14Z" fill="${K.mist}"/><path d="M80-22C104-26 126-22 142-12 124-6 104-2 86-4Z M84-6C108-6 126 0 138 10 118 13 100 12 82 8Z M78 7C98 10 112 18 120 28 102 29 86 26 72 18Z" fill="${K.ink}"/></g>`;
const POSE={
 welcome:{neck:'M232 268C286 226 214 176 244 120',h:[250,106,-4],m:{eye:'open',open:1},front:arm(226,276,-52)},
 think:{neck:'M232 268C290 232 216 186 240 134',h:[246,120,-14],m:{eye:'up',brow:'M4-34Q18-40 32-33'},front:arm(214,284,-34,.86),bits:`<g fill="${K.blue}"><circle cx="352" cy="66" r="9"/><circle cx="378" cy="40" r="13"/></g>`},
 point:{neck:'M232 268C284 226 214 176 244 120',h:[250,106,4],m:{eye:'open',brow:'M3-30L30-26'},front:arm(226,276,-14,1.02),bits:`<circle cx="396" cy="236" r="15" fill="${K.red}"/>`},
 caution:{neck:'M232 268C276 232 208 182 232 126',h:[238,112,8],m:{eye:'down',brow:'M4-26L30-34'},front:arm(226,282,-78,.9)},
 celebrate:{neck:'M226 268C262 222 222 170 232 112',h:[238,98,-16],m:{eye:'happy',open:1},back:arm(170,268,-132,.95,-1),front:arm(226,272,-58,1),bits:`<g stroke="${K.gold}" stroke-width="9" stroke-linecap="round"><path d="M350 40l14-26M378 66l28-10M112 60l-14-24M86 88l-28-8"/></g>`},
 work:{neck:'M232 268C292 246 236 200 262 152',h:[270,140,16],m:{eye:'down'},laptop:1}
};
function crane(pose,{bg='',shadow=1}={}){const p=POSE[pose];
 const legs=`<g stroke="${K.ink}" stroke-width="9" stroke-linecap="round" fill="none"><path d="M176 340V424M176 424l30 10M176 424l-22 10M212 338V424M212 424l30 10M212 424l-22 10"/></g>`;
 return `<svg viewBox="0 0 430 450" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Hạc, mentor">${bg}
 ${shadow?`<ellipse cx="196" cy="436" rx="104" ry="9" fill="${K.ink}" opacity=".14"/>`:''}${p.back||''}${legs}
 ${feather('M120 312C74 306 36 330 14 374 56 366 100 366 138 346Z')}${feather('M124 326C88 330 58 356 48 396 82 382 118 374 146 350Z')}${feather('M136 336C112 346 96 370 94 402 120 386 144 372 160 350Z')}
 <path d="M252 246C286 272 276 330 222 346 176 358 132 350 100 336 116 292 136 254 176 238 204 228 234 230 252 246Z" fill="#fff" stroke="${K.ink}" stroke-width="5"/>
 <path d="${p.neck}" fill="none" stroke="${K.ink}" stroke-width="42" stroke-linecap="round"/>
 <path d="M262 256C282 276 276 322 236 341 214 322 206 282 214 246 232 238 250 242 262 256Z" fill="${K.blue}"/><path d="M222 250L240 286 256 252Z" fill="#fff"/><circle cx="238" cy="312" r="4.5" fill="#fff"/>
 ${p.front?'':wingRest}${head(p.h[0],p.h[1],p.h[2],p.m,{line:1})}${p.front||''}
 ${p.laptop?`<path d="M262 318l98-26 18 74-98 24z" fill="${K.ink}"/><path d="M270 325l84-22 13 56-84 21z" fill="${K.gold}"/><path d="M206 372h176v13H206z" fill="${K.ink}"/><path d="M210 296C230 300 256 322 276 352 254 366 226 350 206 326Z" fill="${K.mist}"/><path d="M262 344C276 346 292 354 300 366 284 370 268 366 256 358Z" fill="${K.ink}"/>`:''}${p.bits||''}</svg>`}
function avatar(bg='#C6D1FF',mood={eye:'open'}){return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Hạc"><defs><clipPath id="av"><circle cx="100" cy="100" r="100"/></clipPath></defs><g clip-path="url(#av)"><circle cx="100" cy="100" r="100" fill="${bg}"/><path d="M86 214C100 170 70 150 80 108" fill="none" stroke="${K.ink}" stroke-width="42" stroke-linecap="round"/><path d="M38 200C52 176 74 172 92 178 116 172 136 182 146 204Z" fill="${K.blue}"/><path d="M74 176L92 204 110 176Z" fill="#fff"/><g transform="translate(78 92) scale(1.02)">${head(0,0,-3,mood,{line:1})}</g></g></svg>`}

