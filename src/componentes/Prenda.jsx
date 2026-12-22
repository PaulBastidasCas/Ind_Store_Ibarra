// Prendas dibujadas en SVG: cambian de color al instante y no dependen de fotos.
// `children` se dibuja sobre la tela y debajo de los pliegues, para que el estampado se vea integrado.
import { useId } from 'react'

const luz = (h) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  return 0.299 * r + 0.587 * g + 0.114 * b
}

function tonos(hex) {
  const l = luz(hex)
  return l > 0.6
    ? { sombra: 0.2, brillo: 0.5, costura: 'rgba(40,30,20,.34)', borde: 'rgba(40,30,20,.3)', fondo: 0.34 }
    : l > 0.25
      ? { sombra: 0.32, brillo: 0.16, costura: 'rgba(0,0,0,.38)', borde: 'rgba(0,0,0,.28)', fondo: 0.5 }
      : { sombra: 0.5, brillo: 0.13, costura: 'rgba(255,255,255,.17)', borde: 'rgba(255,255,255,.2)', fondo: 0.62 }
}

const Espejo = ({ children }) => (<>{children}<g transform="translate(600 0) scale(-1 1)">{children}</g></>)

const Definiciones = ({ id, t }) => (
  <defs>
    <linearGradient id={id + 'v'} x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stopColor="#000" stopOpacity={t.sombra} />
      <stop offset=".2" stopColor="#000" stopOpacity={t.sombra * 0.16} />
      <stop offset=".42" stopColor="#fff" stopOpacity={t.brillo * 0.34} />
      <stop offset=".66" stopColor="#000" stopOpacity="0" />
      <stop offset=".84" stopColor="#000" stopOpacity={t.sombra * 0.22} />
      <stop offset="1" stopColor="#000" stopOpacity={t.sombra} />
    </linearGradient>
    <linearGradient id={id + 'm'} x1="0" x2="1" y1=".15" y2="0">
      <stop offset="0" stopColor="#000" stopOpacity={t.sombra * 0.75} />
      <stop offset=".45" stopColor="#fff" stopOpacity={t.brillo * 0.3} />
      <stop offset="1" stopColor="#000" stopOpacity={t.sombra * 0.7} />
    </linearGradient>
    <linearGradient id={id + 'h'} x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stopColor="#fff" stopOpacity={t.brillo * 0.7} />
      <stop offset="1" stopColor="#000" stopOpacity={t.sombra * 0.6} />
    </linearGradient>
    <filter id={id + 'd'} filterUnits="userSpaceOnUse" x="0" y="0" width="600" height="620"><feGaussianBlur stdDeviation="5" /></filter>
    <filter id={id + 'd2'} filterUnits="userSpaceOnUse" x="0" y="0" width="600" height="620"><feGaussianBlur stdDeviation="2.200" /></filter>
    <pattern id={id + 'c'} width="4.400" height="8" patternUnits="userSpaceOnUse">
      <path d="M1 0v8" stroke="#000" strokeOpacity={t.sombra * 0.55} strokeWidth="1.300" />
      <path d="M3 0v8" stroke="#fff" strokeOpacity={t.brillo * 0.4} strokeWidth=".9" />
    </pattern>
  </defs>
)

// ── Hoodie ──────────────────────────────────────────────────────────────────
const H = {
  cuerpo: 'M230 120C206 136 184 146 160 156 150 200 154 258 163 304L163 536Q163 550 178 552L422 552Q437 550 437 536L437 304C446 258 450 200 440 156 416 146 394 136 370 120Z',
  manga: 'M160 156C126 170 108 212 95 270 80 338 66 410 58 470 56 492 60 504 68 510L130 524C140 518 145 506 149 488 156 440 161 372 163 304 154 258 150 200 160 156Z',
  puno: 'M65 507C88 512 110 518 133 523L127 562C126 569 121 572 114 571L70 563C63 561 60 557 61 550Z',
  basta: 'M165 540C230 549 370 549 435 540L431 577C430 585 425 588 417 588L183 588C175 588 170 585 169 577Z',
  capucha: 'M226 124C208 92 214 52 246 32 276 15 324 15 354 32 386 52 392 92 374 124 356 152 330 176 300 197 270 176 244 152 226 124Z',
  hueco: 'M247 108C238 82 254 56 300 53 346 56 362 82 353 108 341 134 322 154 300 170 278 154 259 134 247 108Z',
  capuchaAtras: 'M228 128C206 94 220 46 262 30 284 22 316 22 338 30 380 46 394 94 372 128 372 170 344 200 300 206 256 200 228 170 228 128Z',
  bolsillo: 'M222 432L378 432C386 454 400 474 414 488L414 541 186 541 186 488C200 474 214 454 222 432Z',
}
function Hoodie({ id, hex, t, lado, children }) {
  const F = (p) => <path fill="none" strokeLinecap="round" {...p} />
  const atras = lado === 'espalda'
  return (
    <>
      <clipPath id={id + 'k'}><path d={H.cuerpo} /></clipPath>
      <Espejo>
        <path d={H.manga} fill={hex} /><path d={H.manga} fill={`url(#${id}m)`} />
        <g filter={`url(#${id}d2)`}>
          <F d="M118 236C130 256 142 266 157 270M84 392C98 414 116 424 136 420" stroke="#000" strokeOpacity={t.sombra * 0.6} strokeWidth="7" />
          <F d="M101 322C108 334 120 342 138 344M68 470C82 484 104 490 134 482M152 330C146 372 142 404 136 436" stroke="#000" strokeOpacity={t.sombra * 0.42} strokeWidth="6" />
          <F d="M112 262C124 280 138 288 152 290M80 418C92 438 110 446 130 442" stroke="#fff" strokeOpacity={t.brillo * 0.55} strokeWidth="6" />
        </g>
        <path d={H.puno} fill={hex} /><path d={H.puno} fill={`url(#${id}c)`} /><path d={H.puno} fill={`url(#${id}m)`} opacity=".7" />
        <path d={H.manga} fill="none" stroke={t.borde} strokeWidth="1.500" /><path d={H.puno} fill="none" stroke={t.borde} strokeWidth="1.300" />
      </Espejo>
      <path d={H.cuerpo} fill={hex} />
      {!atras && (
        <>
          <path d={H.bolsillo} fill={hex} />
          <path d={H.bolsillo} fill="#fff" fillOpacity={t.brillo * 0.22} stroke={t.costura} strokeWidth="1.800" strokeLinejoin="round" />
          <Espejo><F d="M228 438C220 460 208 478 192 491" stroke={t.costura} strokeWidth="1.200" strokeDasharray="4 3" /></Espejo>
        </>
      )}
      <g clipPath={`url(#${id}k)`}>
        {children}
        <path d={H.cuerpo} fill={`url(#${id}v)`} />
        <g filter={`url(#${id}d)`}>
          <Espejo>
            <F d="M166 300C184 330 188 380 180 440M176 176C192 220 192 260 170 296M182 540C200 510 206 490 204 462" stroke="#000" strokeOpacity={t.sombra * 0.6} strokeWidth="12" />
            <F d="M196 320C206 370 204 420 198 460" stroke="#fff" strokeOpacity={t.brillo * 0.6} strokeWidth="10" />
          </Espejo>
          <F d={atras ? 'M224 170C250 214 350 214 376 170' : 'M232 150C256 186 282 204 300 214 318 204 344 186 368 150'} stroke="#000" strokeOpacity={t.sombra * 1.1} strokeWidth="16" />
          {!atras && <F d="M226 548H374" stroke="#000" strokeOpacity={t.sombra} strokeWidth="10" />}
        </g>
      </g>
      <path d={H.cuerpo} fill="none" stroke={t.borde} strokeWidth="1.500" />
      <Espejo><F d="M160 158C151 202 155 258 163 303" stroke={t.costura} strokeWidth="1.500" /></Espejo>
      <path d={H.basta} fill={hex} /><path d={H.basta} fill={`url(#${id}c)`} /><path d={H.basta} fill={`url(#${id}v)`} opacity=".8" /><path d={H.basta} fill="none" stroke={t.borde} strokeWidth="1.300" />
      {atras ? (
        <>
          <path d={H.capuchaAtras} fill={hex} /><path d={H.capuchaAtras} fill={`url(#${id}v)`} opacity=".8" />
          <g filter={`url(#${id}d2)`}><F d="M244 140C262 172 338 172 356 140M252 92C268 72 332 72 348 92" stroke="#000" strokeOpacity={t.sombra * 0.6} strokeWidth="7" /></g>
          <F d="M300 25C297 90 298 150 300 205" stroke={t.costura} strokeWidth="1.400" />
          <path d={H.capuchaAtras} fill="none" stroke={t.borde} strokeWidth="1.500" />
        </>
      ) : (
        <>
          <path d={H.capucha} fill={hex} /><path d={H.capucha} fill={`url(#${id}v)`} />
          <path d={H.hueco} fill={hex} /><path d={H.hueco} fill="#000" fillOpacity={t.fondo} />
          <clipPath id={id + 'q'}><path d={H.hueco} /></clipPath>
          <g clipPath={`url(#${id}q)`}>
            <path d="M262 62C280 92 320 92 338 62L338 40H262z" fill="#fff" opacity={t.brillo * 0.35} filter={`url(#${id}d)`} />
            <F d="M244 118C262 150 338 150 356 118" stroke="#000" strokeOpacity=".3" strokeWidth="26" filter={`url(#${id}d)`} />
          </g>
          <F d="M238 112C228 80 248 45 300 42 352 45 372 80 362 112" stroke={t.costura} strokeWidth="1.300" strokeDasharray="4 3" />
          <path d={H.hueco} fill="none" stroke={t.costura} strokeWidth="1.500" /><path d={H.capucha} fill="none" stroke={t.borde} strokeWidth="1.500" />
          <F d="M300 170 300 196" stroke={t.costura} strokeWidth="1.800" />
          <g stroke={hex} strokeWidth="5" fill="none" strokeLinecap="round"><path d="M281 164C278 184 279 200 277 219" /><path d="M319 164C322 182 321 196 324 213" /></g>
          <g stroke={luz(hex) > 0.6 ? 'rgba(60,45,30,.5)' : 'rgba(255,255,255,.4)'} strokeWidth="1.300" fill="none"><path d="M283.500 164C280.500 184 281.500 200 279.500 219M278.500 164C275.500 184 276.500 200 274.500 219" /><path d="M321.500 164C324.500 182 323.500 196 326.500 213M316.500 164C319.500 182 318.500 196 321.500 213" /></g>
          <g fill="#B9BABD" stroke="rgba(0,0,0,.35)" strokeWidth=".8"><circle cx="281" cy="163" r="3.200" /><circle cx="319" cy="163" r="3.200" /><rect x="274" y="217" width="6" height="9" rx="1.500" /><rect x="321" y="211" width="6" height="9" rx="1.500" /></g>
        </>
      )}
    </>
  )
}

// ── Camiseta ────────────────────────────────────────────────────────────────
const C = {
  cuerpo: 'M236 78C212 92 188 102 164 112L166 250 164 556Q164 566 176 567C250 573 350 573 424 567Q436 566 436 556L434 250 436 112C412 102 388 92 364 78 344 108 256 108 236 78Z',
  manga: 'M166 111C134 126 116 150 98 184L58 262C55 268 57 272 62 275L124 304C130 306 134 304 137 299L166 250Z',
}
function Camiseta({ id, hex, t, lado, children }) {
  const cuello = lado === 'espalda' ? 'M236 78C256 96 344 96 364 78' : 'M236 78C254 126 346 126 364 78'
  const F = (p) => <path fill="none" strokeLinecap="round" {...p} />
  return (
    <>
      <clipPath id={id + 'k'}><path d={C.cuerpo} /></clipPath>
      <path d="M236 78C250 62 350 62 364 78 344 118 256 118 236 78Z" fill={hex} /><path d="M236 78C250 62 350 62 364 78 344 118 256 118 236 78Z" fill="#000" fillOpacity={t.fondo * 0.6} />
      <Espejo>
        <path d={C.manga} fill={hex} /><path d={C.manga} fill={`url(#${id}m)`} />
        <g filter={`url(#${id}d2)`}><F d="M96 214C116 232 136 238 158 232M80 246C96 262 118 272 140 274" stroke="#000" strokeOpacity={t.sombra * 0.55} strokeWidth="6" /></g>
        <F d="M63 262 131 293" stroke={t.costura} strokeWidth="1.300" strokeDasharray="4 3" /><path d={C.manga} fill="none" stroke={t.borde} strokeWidth="1.500" />
      </Espejo>
      <path d={C.cuerpo} fill={hex} />
      <g clipPath={`url(#${id}k)`}>
        {children}
        <path d={C.cuerpo} fill={`url(#${id}v)`} opacity=".85" />
        <g filter={`url(#${id}d)`}>
          <Espejo><F d="M172 250C196 290 200 360 188 440M176 130C194 170 190 214 170 246M196 560C206 500 204 470 200 430" stroke="#000" strokeOpacity={t.sombra * 0.45} strokeWidth="11" /></Espejo>
        </g>
        <F d="M164 553C250 560 350 560 436 553" stroke={t.costura} strokeWidth="1.300" strokeDasharray="4 3" />
      </g>
      <path d={C.cuerpo} fill="none" stroke={t.borde} strokeWidth="1.500" />
      <Espejo><F d="M166 112 166 250" stroke={t.costura} strokeWidth="1.300" /></Espejo>
      <F d={cuello} stroke={hex} strokeWidth="13" strokeLinecap="butt" /><F d={cuello} stroke="#000" strokeOpacity={t.sombra * 0.3} strokeWidth="13" strokeLinecap="butt" />
      <F d={cuello} stroke={t.costura} strokeWidth="1.300" transform="translate(0 6.500)" /><F d={cuello} stroke={t.costura} strokeWidth="1.200" transform="translate(0 -6.500)" />
    </>
  )
}

// ── Colcha ──────────────────────────────────────────────────────────────────
const M = 'M124 44Q117 44 117 51C120 200 115 400 118 567Q118 574 125 574L432 575 482 516C479 360 485 200 482 51Q482 44 475 44C360 48 240 41 124 44Z'
function Colcha({ id, hex, t, children }) {
  return (
    <>
      <clipPath id={id + 'k'}><path d={M} /></clipPath>
      <path d={M} fill="#000" opacity=".16" transform="translate(4 8)" filter={`url(#${id}d)`} />
      <path d={M} fill={hex} />
      <g clipPath={`url(#${id}k)`}>
        {children}
        <g filter={`url(#${id}d)`} fill="none" strokeLinecap="round">
          <path d="M190 40C214 200 170 380 210 580M330 40C300 180 350 330 318 580M430 40C450 200 416 360 440 520" stroke="#000" strokeOpacity={t.sombra * 0.42} strokeWidth="13" />
          <path d="M214 40C238 200 194 380 234 580M354 40C324 180 374 330 342 580" stroke="#fff" strokeOpacity={t.brillo * 0.6} strokeWidth="13" />
        </g>
      </g>
      <path d={M} fill="none" stroke={t.borde} strokeWidth="1.500" />
      <path d={M} fill="none" stroke={t.costura} strokeWidth="1.200" strokeDasharray="5 3.500" transform="translate(300 310) scale(.955 .967) translate(-300 -310)" clipPath={`url(#${id}k)`} />
      <path d="M432 575C428 552 430 532 436 516 450 512 468 512 482 516Z" fill="#B8B8BC" /><path d="M432 575C428 552 430 532 436 516 450 512 468 512 482 516Z" fill={`url(#${id}h)`} stroke="rgba(0,0,0,.25)" />
    </>
  )
}

// ── Conjuntos activewear ────────────────────────────────────────────────────
const A = {
  chaqueta: 'M250 72C226 82 208 88 192 98L207 160 206 286Q300 300 394 286L393 160 408 98C392 88 374 82 350 72Z',
  manga: 'M192 98C166 112 156 150 148 200 141 240 135 272 132 302L170 311C182 268 198 214 207 160Z',
  puno: 'M131 300 171 309 168 326 129 317Z',
  cuello: 'M255 36C284 30 316 30 345 36L352 76C330 88 270 88 248 76Z',
  ancho: 'M214 280L386 280C398 336 400 384 406 440 412 500 424 552 436 606L326 608C318 540 308 460 302 392L298 392C292 460 282 540 274 608L164 606C176 552 188 500 194 440 200 384 202 336 214 280Z',
  recto: 'M214 280L386 280C396 336 396 384 396 440 396 500 398 552 402 606L318 608C314 540 308 460 302 392L298 392C292 460 286 540 282 608L198 606C202 552 204 500 204 440 204 384 204 336 214 280Z',
}
function Conjunto({ id, hex, hex2, t, corte }) {
  const pantalon = corte === 'medio' ? A.recto : A.ancho
  const h2 = hex2 || hex
  const t2 = tonos(h2)
  const F = (p) => <path fill="none" strokeLinecap="round" {...p} />
  return (
    <>
      <path d={pantalon} fill={h2} /><path d={pantalon} fill={`url(#${id}v)`} />
      <g filter={`url(#${id}d)`}><Espejo><F d="M236 330C228 400 226 480 212 590M284 340C286 420 270 520 262 600" stroke="#000" strokeOpacity={t2.sombra * 0.45} strokeWidth="10" /></Espejo><F d="M210 296C260 310 340 310 390 296" stroke="#000" strokeOpacity={t2.sombra * 0.9} strokeWidth="14" /></g>
      <F d="M300 306V392" stroke={t2.costura} strokeWidth="1.400" /><path d={pantalon} fill="none" stroke={t2.borde} strokeWidth="1.500" />
      <Espejo>
        <path d={A.manga} fill={hex} /><path d={A.manga} fill={`url(#${id}m)`} /><path d={A.puno} fill={hex} /><path d={A.puno} fill={`url(#${id}c)`} />
        <path d={A.manga} fill="none" stroke={t.borde} strokeWidth="1.400" /><path d={A.puno} fill="none" stroke={t.borde} strokeWidth="1.200" />
      </Espejo>
      <path d={A.chaqueta} fill={hex} /><path d={A.chaqueta} fill={`url(#${id}v)`} opacity=".9" />
      <g filter={`url(#${id}d2)`}><Espejo><F d="M212 170C226 200 226 240 216 278M240 110C250 150 248 180 240 200" stroke="#000" strokeOpacity={t.sombra * 0.4} strokeWidth="7" /></Espejo></g>
      {corte === 'move' && <><Espejo><F d="M209 176C240 190 270 192 300 192" stroke={t.costura} strokeWidth="1.500" /></Espejo><Espejo><F d="M246 216 226 262" stroke={t.costura} strokeWidth="2.400" /></Espejo><F d="M226 262V282M374 262V282M246 216H354" stroke={t.costura} strokeWidth="1.300" /></>}
      {corte === 'cierre' && <Espejo><F d="M236 90C246 150 244 220 234 288" stroke={t.costura} strokeWidth="1.400" /></Espejo>}
      <path d={A.chaqueta} fill="none" stroke={t.borde} strokeWidth="1.500" />
      <F d="M206 274Q300 288 394 274" stroke={t.costura} strokeWidth="1.300" />
      <path d={A.cuello} fill={hex} /><path d={A.cuello} fill={`url(#${id}v)`} /><path d={A.cuello} fill="none" stroke={t.borde} strokeWidth="1.400" />
      <F d={corte === 'medio' ? 'M300 34V166' : 'M300 34V290'} stroke="rgba(0,0,0,.4)" strokeWidth="4.500" /><F d={corte === 'medio' ? 'M300 34V166' : 'M300 34V290'} stroke="#D3D4D6" strokeWidth="1.800" strokeDasharray="2 1.600" strokeLinecap="butt" />
      <rect x="297" y="74" width="6" height="14" rx="2" fill="#C5C6C9" stroke="rgba(0,0,0,.4)" strokeWidth=".8" />
    </>
  )
}

const DIBUJO = { hoodie: Hoodie, camiseta: Camiseta, colcha: Colcha }

export default function Prenda({ tipo, lado = 'frente', hex, hex2, vista, svgRef, children, encima, titulo, ...resto }) {
  const id = 'p' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const t = tonos(hex)
  const Dibujo = DIBUJO[tipo] || Conjunto
  return (
    <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={(vista || [0, 0, 600, 620]).join(' ')} role="img" aria-label={titulo} {...resto}>
      <Definiciones id={id} t={t} />
      <Dibujo id={id} hex={hex} hex2={hex2} t={t} lado={lado} corte={tipo.split('-')[1]}>{children}</Dibujo>
      {encima}
    </svg>
  )
}
