import { getGlobalStyle } from '../../../helpers'
import { Button, Column, Divider, Text } from '../../atoms'

export type EmptyDataVariant = 'sleeping' | 'surprised' | 'empty' | 'lost'

interface EmptyDataProps extends React.SVGProps<SVGSVGElement> {
  height?: number
  width?: number
  onClick?: () => void
  showAction?: boolean
  /**
   * Ilustración según el motivo del vacío:
   * - 'sleeping' (default): aún no hay registros; la bolsita duerme.
   * - 'surprised': hay registros pero la búsqueda o los filtros no coinciden.
   * - 'empty': caja vacía; catálogo sin productos.
   * - 'lost': 404; página o recurso inexistente.
   */
  variant?: EmptyDataVariant
  title?: string
  description?: string
  actionLabel?: string
  /** Renders the action as a primary Button (default: secondary). */
  primaryAction?: boolean
  /** Dense layout for states inside tables or cards: neutral, smaller title and tighter spacing. */
  compact?: boolean
}
export const EmptyData: React.FC<EmptyDataProps> = ({
  height = 590,
  width = 489,
  onClick = () => { },
  showAction = false,
  variant = 'sleeping',
  title = 'No hay datos disponibles',
  description,
  actionLabel = 'Ir a crear',
  primaryAction = false,
  compact = false,
  ...props
}) => {
  return (
    <Column>
      <div style={{ justifyContent: 'center', display: 'flex', alignContent: 'center' }}>
        {variant !== 'sleeping'
          ? renderIllustration(variant, { height, width, ...props })
          : (
        <svg
          height={height}
          viewBox='0 0 300 260'
          width={width}
          xmlns='http://www.w3.org/2000/svg'
          fill='none'
          role='img'
          aria-label='Bolsita dormida'
          {...props}
        >
          <style>{`
            .ed-halo{transform-box:fill-box;transform-origin:center;animation:ed-halo 5s ease-in-out infinite}
            .ed-cloud{animation:ed-cloud 6s ease-in-out infinite}
            .ed-bubble{transform-box:fill-box;transform-origin:center;animation:ed-bubble 3s ease-in-out infinite}
            .ed-bubble-2{animation-delay:.6s}
            .ed-float{transform-box:fill-box;transform-origin:center;animation:ed-float 3.6s ease-in-out infinite}
            .ed-blink{transform-box:fill-box;transform-origin:center;animation:ed-blink 4.5s infinite}
            .ed-z{transform-box:fill-box;transform-origin:center;animation:ed-z 3.2s ease-in-out infinite}
            .ed-z-2{animation-delay:1.07s}
            .ed-z-3{animation-delay:2.14s}
            .ed-breathe{transform-box:fill-box;transform-origin:50% 100%;animation:ed-breathe 4s ease-in-out infinite}
            .ed-shadow{transform-box:fill-box;transform-origin:center;animation:ed-shadow 4s ease-in-out infinite}
            .ed-handle{transform-box:view-box;transform-origin:177px 151px;animation:ed-handle 4s ease-in-out infinite}
            @keyframes ed-halo{0%,100%{opacity:.85;transform:scale(1)}50%{opacity:1;transform:scale(1.03)}}
            @keyframes ed-cloud{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
            @keyframes ed-bubble{0%,100%{opacity:.7;transform:scale(.9)}50%{opacity:1;transform:scale(1.08)}}
            @keyframes ed-float{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-4px) rotate(4deg)}}
            @keyframes ed-blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
            @keyframes ed-z{0%{opacity:0;transform:translate(0,6px) scale(.8)}30%{opacity:1}100%{opacity:0;transform:translate(-8px,-16px) scale(1.1)}}
            @keyframes ed-breathe{0%,100%{transform:scale(1,1)}50%{transform:scale(1.02,1.035)}}
            @keyframes ed-shadow{0%,100%{transform:scale(1)}50%{transform:scale(.94)}}
            @keyframes ed-handle{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(3deg)}}
            @media (prefers-reduced-motion:reduce){.ed-halo,.ed-cloud,.ed-bubble,.ed-float,.ed-blink,.ed-z,.ed-breathe,.ed-shadow,.ed-handle{animation:none}}
          `}</style>
          <defs>
            <radialGradient
              id='halo'
              cx={0}
              cy={0}
              r={1}
              gradientTransform='translate(151 172) rotate(90) scale(82 120)'
              gradientUnits='userSpaceOnUse'
            >
              <stop stopColor='#FCE7E7' stopOpacity='.6' />
              <stop offset={1} stopColor='#FDF2F4' stopOpacity={0} />
            </radialGradient>
            <linearGradient
              id='ground'
              x1={150}
              y1={182}
              x2={150}
              y2={241}
              gradientUnits='userSpaceOnUse'
            >
              <stop stopColor='#FCECEF' stopOpacity={0} />
              <stop offset={1} stopColor='#FCECEF' stopOpacity='.65' />
            </linearGradient>
            <linearGradient
              id='paper'
              x1={143}
              y1={145}
              x2={177}
              y2={207}
              gradientUnits='userSpaceOnUse'
            >
              <stop stopColor='#F4DBD6' />
              <stop offset={1} stopColor='#FBEDE8' />
            </linearGradient>
            <linearGradient
              id='side'
              x1={125}
              y1={151}
              x2={150}
              y2={204}
              gradientUnits='userSpaceOnUse'
            >
              <stop stopColor='#D6AAA8' />
              <stop offset={1} stopColor='#E8C8C4' />
            </linearGradient>
            <linearGradient
              id='dream'
              x1={130}
              y1={40}
              x2={190}
              y2={101}
              gradientUnits='userSpaceOnUse'
            >
              <stop stopColor='#FDF0ED' />
              <stop offset={1} stopColor='#FDF4F3' />
            </linearGradient>
          </defs>

          {/* Soft background; the canvas itself is transparent. */}
          <ellipse className='ed-halo' cx={150} cy={170} rx={115} ry={81} fill='url(#halo)' />
          <path
            d='M46 185C64 213 103 224 150 224C198 224 235 211 254 185C243 224 205 241 150 241C95 241 57 224 46 185Z'
            fill='url(#ground)'
          />
          <ellipse className='ed-shadow' cx={156} cy={200} rx={42} ry={6} fill='#DFA9A9' opacity='.12' />

          {/* Dream cloud */}
          <g className='ed-cloud'>
            <path
              d='M132 97C122 97 117 91 117 83C108 79 107 67 114 59C120 52 127 51 135 54C135 44 143 38 153 39C159 39 164 42 167 46C173 34 187 32 196 40C200 44 202 49 202 54C212 57 215 65 212 74C210 82 204 87 195 88C193 99 184 104 175 103C168 103 163 100 159 96C151 103 140 104 132 97Z'
              fill='url(#dream)'
            />
            <circle className='ed-bubble' cx={126} cy={107} r={7} fill='#FDF1EF' />
            <circle className='ed-bubble ed-bubble-2' cx={134} cy={119} r={4} fill='#FDF3F2' />

            {/* The little shopping bag in the dream */}
            <g className='ed-float'>
            <g transform='translate(161 72) rotate(-19)'>
              <path d='M-9-13V-19C-9-32 8-32 8-19V-13' stroke='#E99599' strokeWidth={3} strokeLinecap='round' />
              <path d='M-20-15L15-15L21-7L19 19Q18 22 15 22H-15Q-19 22-19 18L-23-7Z' fill='#EFA5A8' />
              <path d='M-20-15L15-15L18-8H-23Z' fill='#F48F95' />
              <path d='M-14-10L19-8L16 22H-13Q-16 22-16 18Z' fill='#F6B8B8' />
              <path d='M-20-10L-14-10L-13 22L-19 18L-23-7Z' fill='#E99A9D' />
              <path d='M-6-6V-10M8-6V-10' stroke='#D98287' strokeWidth={2} strokeLinecap='round' />
              <circle className='ed-blink' cx={-5} cy={5} r={2.6} fill='#B95B61' />
              <circle className='ed-blink' cx={7} cy={5} r={2.6} fill='#B95B61' />
              <path d='M-2 11Q1 15 5 11' stroke='#B95B61' strokeWidth={1.7} strokeLinecap='round' />
              <ellipse cx={-10} cy={10} rx={3} ry={1.6} fill='#F28F99' opacity='.65' />
              <ellipse cx={12} cy={10} rx={3} ry={1.6} fill='#F28F99' opacity='.65' />
            </g>
            </g>
          </g>

          {/* Sleep marks */}
          <g stroke='#ECA3A5' strokeLinecap='round' strokeLinejoin='round' fill='none'>
            <path className='ed-z' d='M115 147L124 150L115 155L123 158' strokeWidth={1.8} />
            <path className='ed-z ed-z-2' d='M104 125L111 128L104 132L110 134' strokeWidth={1.5} />
            <path className='ed-z ed-z-3' d='M127 132L132 135L126 138L131 141' strokeWidth={1.2} />
          </g>

          {/* Main sleeping paper bag */}
          <g className='ed-breathe'>
            <path d='M126 193L130 160L157 133L177 145L186 193L175 200L145 200Z' fill='url(#side)' />
            <path d='M145 173L177 145L185 158L183 193Q183 198 178 199L145 200Z' fill='url(#paper)' />
            <path d='M126 193L145 200V173L130 160Z' fill='#D7ACA9' opacity='.48' />
            <path d='M157 133L167 137L174 139L181 146L197 166L184 159L177 145L167 146Z' fill='#A52F36' />
            <path d='M157 133L169 140L177 145L184 155L197 166L182 158L173 151L167 146Z' fill='#85282E' />
            <path className='ed-handle' d='M177 151C180 159 180 181 190 180C200 178 194 165 189 160' stroke='#BE5158' strokeWidth={2.7} strokeLinecap='round' />
            <path className='ed-handle' d='M180 155C182 167 182 177 189 178' stroke='#DC8586' strokeWidth={1.05} strokeLinecap='round' opacity='.8' />

            {/* Sleepy expression */}
            <path d='M158 185C158 192 163 192 163 185M167 185C167 192 172 191 172 185' stroke='#90383F' strokeWidth={1.65} strokeLinecap='round' />
            <path d='M155 198C155 194 163 194 163 198Z' fill='#99353C' />
            <ellipse cx={154} cy={191} rx={3.1} ry={1.4} fill='#ECA3A5' opacity='.55' />
            <ellipse cx={175} cy={191} rx={3.1} ry={1.4} fill='#ECA3A5' opacity='.55' />
          </g>
        </svg>
            )}
      </div>
      <Divider marginTop={getGlobalStyle(compact ? '--spacing-md' : '--spacing-2xl')} />
      <Column
        alignItems='center'
        justifyContent='center'
      >
        <Text
          align='center'
          as={compact ? 'h2' : undefined}
          size={compact ? 'lg' : '3xl'}
          weight='bold'
          color={compact ? 'black' : 'primary'}
        >
          {title}
        </Text>
        {description !== undefined && description !== '' &&
          <Text
            align='center'
            as='p'
            customSize='0.875rem'
            color='gray-dark'
            styles={{ maxWidth: '36rem' }}
          >
            {description}
          </Text>
        }
        <Divider marginTop={getGlobalStyle(compact ? '--spacing-lg' : '--spacing-2xl')} />

        {showAction &&
          <Button onClick={onClick} primary={primaryAction}>
            {actionLabel}
          </Button>
        }
      </Column>
    </Column>
  )
}

/** Persona sorprendida; la bolsa de compra escapa asustada flotando. Variante 'surprised'. */
const SurprisedIllustration: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg
    viewBox='70 60 730 660'
    xmlns='http://www.w3.org/2000/svg'
    fill='none'
    preserveAspectRatio='xMidYMid meet'
    role='img'
    aria-label='Persona sorprendida con bolsa asustada'
    focusable='false'
    {...props}
  >
    <style>{`
      .ec-blob{transform-box:fill-box;transform-origin:center;animation:ec-blob 7s ease-in-out infinite}
      .ec-body{transform-box:fill-box;transform-origin:50% 60%;animation:ec-bob 3s ease-in-out infinite}
      .ec-hand{transform-box:view-box;transform-origin:470px 160px;animation:ec-wave 1.4s ease-in-out infinite}
      .ec-hand-2{transform-box:view-box;transform-origin:535px 430px;animation:ec-reach 2s ease-in-out infinite}
      .ec-head{transform-box:view-box;transform-origin:300px 310px;animation:ec-head 3s ease-in-out infinite}
      .ec-eye{transform-box:fill-box;transform-origin:center;animation:ec-blink 4s infinite}
      .ec-foot{transform-box:view-box;transform-origin:303px 584px;animation:ec-foot 3s ease-in-out infinite}
      .ec-sandal{transform-box:fill-box;transform-origin:center;animation:ec-tumble 3.2s ease-in-out infinite}
      .ec-float{animation:ec-float 3.6s ease-in-out infinite}
      .ec-scared{transform-box:fill-box;transform-origin:50% 100%;animation:ec-shake 2.2s ease-in-out infinite}
      .ec-bag-eye{transform-box:fill-box;transform-origin:center;animation:ec-blink 3s infinite}
      .ec-sweat{animation:ec-sweat 2.2s ease-in infinite}
      @keyframes ec-blob{0%,100%{transform:scale(1) rotate(0)}50%{transform:scale(1.03) rotate(2deg)}}
      @keyframes ec-bob{0%,100%{transform:translateY(0) rotate(-1.5deg)}50%{transform:translateY(-12px) rotate(1.5deg)}}
      @keyframes ec-wave{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(10deg)}}
      @keyframes ec-reach{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(6deg)}}
      @keyframes ec-head{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}
      @keyframes ec-blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
      @keyframes ec-foot{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(5deg)}}
      @keyframes ec-tumble{0%,100%{transform:translate(0,0) rotate(-12deg)}50%{transform:translate(-14px,-22px) rotate(14deg)}}
      @keyframes ec-float{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-16px) rotate(2deg)}}
      @keyframes ec-shake{0%,55%,100%{transform:translateX(0) rotate(0)}60%{transform:translateX(-1.5px) rotate(-5deg)}65%{transform:translateX(1.5px) rotate(5deg)}70%{transform:translateX(-1.5px) rotate(-4deg)}75%{transform:translateX(1px) rotate(3deg)}80%{transform:translateX(0) rotate(0)}}
      @keyframes ec-sweat{0%{opacity:0;transform:translateY(-2px)}25%{opacity:1}100%{opacity:0;transform:translateY(5px)}}
      @media (prefers-reduced-motion:reduce){.ec-blob,.ec-body,.ec-hand,.ec-hand-2,.ec-head,.ec-eye,.ec-foot,.ec-sandal,.ec-float,.ec-scared,.ec-bag-eye,.ec-sweat{animation:none}}
    `}</style>

    {/* Fondo */}
    <path className='ec-blob' fill='#ffeef7' d='M266 236 C252 172 303 125 365 124 C403 121 432 132 454 144 C478 156 519 149 548 151 C608 143 660 174 680 232 C697 273 691 313 701 357 C713 427 684 485 632 513 C601 530 568 523 549 532 C517 548 508 569 484 592 C441 631 369 642 311 607 C278 588 248 563 220 535 C189 504 176 462 178 424 C177 380 195 344 220 308 C241 281 265 262 266 236 Z' />

    {/* Persona */}
    <g className='ec-body'>
      <path fill='#d986a9' d='M299 443 C322 439 356 457 376 490 C374 525 349 551 313 568 C275 587 238 577 209 557 L190 543 C184 539 181 550 175 554 L162 565 C157 570 157 577 148 579 C141 580 136 574 136 568 C130 568 126 562 128 558 C121 558 118 552 121 547 C114 544 115 537 121 532 C135 517 146 495 164 483 C180 473 194 476 212 482 C232 490 246 495 260 493 C280 490 290 470 293 452 Z' />
      <path fill='#d986a9' d='M456 450 C480 468 499 504 514 533 C532 568 526 590 498 615 C475 636 444 643 409 644 C389 644 382 650 375 665 C371 675 372 685 363 691 C357 696 349 696 344 690 C338 684 335 672 337 660 C338 643 339 625 336 608 C331 591 333 578 344 573 C356 567 369 571 378 574 C397 577 421 564 435 553 C439 550 435 546 431 542 L390 499 C390 482 424 455 456 450 Z' />
      <path fill='#9e7e8b' d='M299 415 C335 415 364 432 405 430 C428 428 447 425 450 434 L468 459 C444 459 417 476 397 493 C390 500 380 504 373 498 C349 475 326 454 292 453 C291 438 293 424 299 415 Z' />
      <path d='M401 433 C401 446 403 457 402 470 Q400 475 390 477 L390 498' stroke='#67434f' strokeWidth={1.3} strokeLinecap='round' strokeLinejoin='round' />

      <g className='ec-hand'>
        <path fill='#d986a9' d='M442 169 C432 165 421 159 416 156 C412 153 414 148 421 146 L433 145 C434 141 426 128 420 120 C415 114 419 109 424 111 L434 118 C428 108 425 102 430 99 C437 95 450 108 459 118 L482 145 C472 156 456 166 442 169 Z' />
        <path d='M432 100 Q440 107 445 116 M440 102 Q448 108 455 121 M425 113 Q437 121 443 130' stroke='#a65075' strokeWidth={1.05} strokeLinecap='round' strokeLinejoin='round' />
      </g>

      <g className='ec-hand-2'>
        <path fill='#d986a9' d='M538 407 C554 410 574 408 590 418 C601 423 608 428 607 433 C606 436 601 435 596 433 C606 439 614 445 610 450 C607 455 600 452 594 451 L567 446 C561 446 571 456 576 464 C580 470 574 474 565 470 L540 455 C532 452 527 442 527 427 Z' />
        <path d='M579 420 Q593 423 603 430 M579 431 Q593 434 603 441' stroke='#a65075' strokeWidth={1.2} strokeLinecap='round' strokeLinejoin='round' />
        <path fill='#e2afc0' d='M439 370 C464 378 485 389 504 394 L534 399 C545 402 542 413 542 432 L540 453 C536 462 520 468 500 465 C472 464 449 453 434 440 L419 407 Z' />
      </g>

      <g className='ec-head'>
        <path fill='#d986a9' d='M307 275 C322 279 335 286 349 290 L332 313 C323 323 311 326 302 318 L290 302 Z' />
        <path fill='#b5617e' d='M320 277 C329 281 339 285 348 290 C337 300 321 309 306 303 L299 296 Z' />
        <path fill='#7d3353' d='M244 270 C239 257 240 245 252 241 C262 237 270 242 281 237 C294 230 308 238 315 250 C322 260 324 270 319 283 L294 309 C289 322 275 327 261 321 C248 316 239 306 242 292 C245 283 246 279 244 270 Z' />
        <path fill='#d986a9' d='M276 278 C286 273 292 268 300 262 C310 258 321 269 326 277 C331 288 322 297 306 304 C299 308 293 310 288 310 C280 308 273 300 278 296 L282 292 C281 287 273 281 276 278 Z' />
        <ellipse className='ec-eye' cx={289.5} cy={281} rx={1.8} ry={1.8} fill='#4b192d' />
        <ellipse className='ec-eye' cx={297} cy={273.5} rx={1.7} ry={1.7} fill='#4b192d' />
        <path d='M299 290 L299 285 L306 285 L306 278' stroke='#4b192d' strokeWidth={1.5} strokeLinecap='round' strokeLinejoin='round' />
      </g>

      <path fill='#ffccdd' d='M343 288 C363 279 380 276 402 275 C427 273 445 263 451 248 C459 229 455 211 448 196 C443 184 437 175 443 168 L479 145 C488 138 497 145 505 153 C534 182 541 207 541 235 C542 264 530 293 512 313 C490 338 462 349 435 363 C449 375 452 393 448 405 L442 427 C421 433 403 438 380 439 C350 439 323 430 299 424 C289 423 291 413 293 402 C299 380 300 356 299 341 C298 332 303 325 308 322 C322 324 337 310 343 288 Z' />
      <g stroke='#fa6e9d' strokeWidth={5.5} strokeLinecap='round' strokeLinejoin='round'>
        <path d='M477 158 C472 171 487 178 476 195' />
        <path d='M510 154 C514 168 512 179 507 185' />
        <path d='M491 222 Q498 214 505 208' />
        <path d='M441 235 Q456 226 465 214' />
        <path d='M524 248 C536 242 531 223 537 215' />
        <path d='M411 288 C423 290 438 294 450 279 C456 266 462 255 475 254' />
        <path d='M491 282 Q500 268 511 255' />
        <path d='M374 297 Q381 280 384 265' />
        <path d='M337 337 Q351 318 370 314' />
        <path d='M369 341 C386 340 405 333 423 313' />
        <path d='M446 319 Q460 309 467 297' />
        <path d='M473 330 Q485 325 493 315' />
        <path d='M299 339 Q308 344 317 342' />
        <path d='M277 371 Q291 375 310 374' />
        <path d='M334 371 Q349 364 365 348' />
        <path d='M430 348 L443 348' />
        <path d='M448 369 Q456 358 478 358' />
        <path d='M348 400 Q371 390 399 364' />
        <path d='M292 400 Q315 410 335 406' />
        <path d='M308 430 Q333 426 361 429' />
        <path d='M377 424 Q388 405 405 400' />
        <path d='M422 393 Q439 391 451 377' />
        <path d='M472 381 Q488 380 493 370' />
        <path d='M440 421 Q449 415 455 407' />
        <path d='M501 411 Q503 395 521 383' />
        <path d='M491 453 Q517 442 522 417' />
        <path d='M517 471 Q534 470 540 458' />
      </g>

      <g className='ec-foot'>
        <path d='M303 584 C318 605 320 637 326 662 L332 698' stroke='#e32b2b' strokeWidth={10} strokeLinecap='round' strokeLinejoin='round' />
        <path d='M326 619 C350 615 361 635 354 656 C351 669 343 677 335 680 C354 676 371 665 382 654' stroke='#4b192d' strokeWidth={7.4} strokeLinecap='round' strokeLinejoin='round' />
      </g>
      <g stroke='#b5617e' strokeWidth={1.2} strokeLinecap='round' strokeLinejoin='round'>
        <path d='M119 542 Q124 547 130 542' />
        <path d='M123 553 Q130 558 136 553' />
        <path d='M134 564 Q140 568 144 563' />
        <path d='M347 686 Q350 693 354 689' />
        <path d='M356 682 Q360 688 363 684' />
      </g>
      <ellipse cx={147.5} cy={569.5} rx={5.7} ry={4.7} fill='#b5617e' transform='rotate(-27 147.5 569.5)' />
    </g>

    {/* Chancla voladora */}
    <g className='ec-sandal'>
      <path fill='#85161b' d='M96 432 C109 410 151 367 184 364 C199 362 212 373 210 391 C209 412 192 429 167 437 L117 455 C103 461 89 450 96 432 Z' />
      <path fill='#e32b2b' d='M95 426 C108 404 151 366 180 363 C197 359 208 371 207 387 C204 407 190 421 163 432 L115 452 C98 458 87 445 95 426 Z' />
      <path d='M125 435 C125 417 153 402 173 397 L185 400 M135 389 C138 377 147 380 155 385 L176 397' stroke='#4b192d' strokeWidth={7} strokeLinecap='round' strokeLinejoin='round' />
    </g>

    {/* Bolsa asustada flotando */}
    <g className='ec-float'>
    <g transform='translate(650 285) scale(4.2) rotate(-12)'>
      <g className='ec-scared'>
        <path d='M-9-13V-19C-9-32 8-32 8-19V-13' stroke='#E99599' strokeWidth={3} strokeLinecap='round' />
        <path d='M-20-15L15-15L21-7L19 19Q18 22 15 22H-15Q-19 22-19 18L-23-7Z' fill='#EFA5A8' />
        <path d='M-20-15L15-15L18-8H-23Z' fill='#F48F95' />
        <path d='M-14-10L19-8L16 22H-13Q-16 22-16 18Z' fill='#F6B8B8' />
        <path d='M-20-10L-14-10L-13 22L-19 18L-23-7Z' fill='#E99A9D' />
        <path d='M-6-6V-10M8-6V-10' stroke='#D98287' strokeWidth={2} strokeLinecap='round' />
        {/* Cara asustada */}
        <path d='M-9 -1L-3 -3M5 -3L11 -1' stroke='#B95B61' strokeWidth={1.4} strokeLinecap='round' />
        <ellipse className='ec-bag-eye' cx={-5} cy={4} rx={2.4} ry={3.2} fill='#B95B61' />
        <ellipse className='ec-bag-eye' cx={7} cy={4} rx={2.4} ry={3.2} fill='#B95B61' />
        <circle cx={-4.3} cy={3} r={0.8} fill='#FFFFFF' />
        <circle cx={7.7} cy={3} r={0.8} fill='#FFFFFF' />
        <ellipse cx={1} cy={13} rx={2.4} ry={3} fill='#B95B61' />
        <ellipse cx={-11} cy={10} rx={3} ry={1.6} fill='#F28F99' opacity='.65' />
        <ellipse cx={13} cy={10} rx={3} ry={1.6} fill='#F28F99' opacity='.65' />
        <path className='ec-sweat' d='M19 -6Q22 -1 19 1Q16 -1 19 -6Z' fill='#CFE8F7' />
      </g>
    </g>
    </g>
  </svg>
)

/** Caja abierta y vacía con polilla: aún no hay productos. Variante 'empty'. */
const EmptyBoxIllustration: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg
    viewBox='0 0 300 260'
    xmlns='http://www.w3.org/2000/svg'
    fill='none'
    role='img'
    aria-label='Caja vacía'
    focusable='false'
    {...props}
  >
    <style>{`
      .eb-halo{transform-box:fill-box;transform-origin:center;animation:eb-halo 5s ease-in-out infinite}
      .eb-box{transform-box:fill-box;transform-origin:50% 100%;animation:eb-sigh 4s ease-in-out infinite}
      .eb-flap-l{transform-box:view-box;transform-origin:106px 148px;animation:eb-flap-l 3s ease-in-out infinite}
      .eb-flap-r{transform-box:view-box;transform-origin:194px 148px;animation:eb-flap-r 3s ease-in-out infinite}
      .eb-tag{transform-box:view-box;transform-origin:214px 132px;animation:eb-tag 2.6s ease-in-out infinite}
      .eb-eye{transform-box:fill-box;transform-origin:center;animation:eb-blink 4.2s infinite}
      .eb-moth{animation:eb-moth 6s ease-in-out infinite}
      .eb-wing{transform-box:fill-box;transform-origin:100% 50%;animation:eb-wing .25s ease-in-out infinite alternate}
      .eb-wing-r{transform-origin:0 50%}
      .eb-dust{transform-box:fill-box;transform-origin:center;animation:eb-dust 3s ease-out infinite}
      .eb-dust-2{animation-delay:1s}
      .eb-dust-3{animation-delay:2s}
      .eb-shadow{transform-box:fill-box;transform-origin:center;animation:eb-shadow 4s ease-in-out infinite}
      @keyframes eb-halo{0%,100%{opacity:.85;transform:scale(1)}50%{opacity:1;transform:scale(1.03)}}
      @keyframes eb-sigh{0%,100%{transform:scale(1,1)}50%{transform:scale(1.02,.97)}}
      @keyframes eb-flap-l{0%,100%{transform:rotate(0)}50%{transform:rotate(-8deg)}}
      @keyframes eb-flap-r{0%,100%{transform:rotate(0)}50%{transform:rotate(8deg)}}
      @keyframes eb-tag{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(8deg)}}
      @keyframes eb-blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
      @keyframes eb-moth{0%,100%{transform:translate(0,0)}25%{transform:translate(18px,-14px)}50%{transform:translate(4px,-26px)}75%{transform:translate(-16px,-10px)}}
      @keyframes eb-wing{from{transform:scaleX(1)}to{transform:scaleX(.35)}}
      @keyframes eb-dust{0%{opacity:0;transform:translateY(0) scale(.6)}30%{opacity:.9}100%{opacity:0;transform:translateY(-22px) scale(1.2)}}
      @keyframes eb-shadow{0%,100%{transform:scale(1)}50%{transform:scale(1.04,.9)}}
      @media (prefers-reduced-motion:reduce){.eb-halo,.eb-box,.eb-flap-l,.eb-flap-r,.eb-tag,.eb-eye,.eb-moth,.eb-wing,.eb-dust,.eb-shadow{animation:none}}
    `}</style>

    {/* Fondo */}
    <ellipse className='eb-halo' cx='150' cy='170' rx='115' ry='81' fill='#FCE7E7' opacity='.6'/>
    <path d='M46 185C64 213 103 224 150 224C198 224 235 211 254 185C243 224 205 241 150 241C95 241 57 224 46 185Z' fill='#FCECEF' opacity='.65'/>
    <ellipse className='eb-shadow' cx='150' cy='214' rx='56' ry='6' fill='#DFA9A9' opacity='.18'/>

    {/* Polvo */}
    <circle className='eb-dust' cx='132' cy='132' r='3' fill='#F7D3E2'/>
    <circle className='eb-dust eb-dust-2' cx='154' cy='128' r='4' fill='#F7D3E2'/>
    <circle className='eb-dust eb-dust-3' cx='170' cy='134' r='2.500' fill='#F7D3E2'/>

    {/* Caja */}
    <g className='eb-box'>
      <path d='M116 114H184L190 140H110Z' fill='#E99A9D'/>
      <path d='M110 140H190L196 150H104Z' fill='#B95B61' opacity='.55'/>
      <path d='M106 148C106 146 107 145 109 145H191C193 145 194 146 194 148L190 204C190 209 187 212 182 212H118C113 212 110 209 110 204Z' fill='#F6B8B8'/>
      <path d='M106 148C106 146 107 145 109 145H122L124 212H118C113 212 110 209 110 204Z' fill='#EFA5A8'/>
      <path d='M144 145H156V168C156 170 155 171 153 171H147C145 171 144 170 144 168Z' fill='#FDE3E6'/>

      <ellipse className='eb-eye' cx='139' cy='182' rx='2.600' ry='3' fill='#B95B61'/>
      <ellipse className='eb-eye' cx='163' cy='182' rx='2.600' ry='3' fill='#B95B61'/>
      <path d='M144 196C147 192 155 192 158 196' stroke='#B95B61' strokeWidth='2' strokeLinecap='round'/>
      <ellipse cx='131' cy='190' rx='4' ry='2' fill='#F28F99' opacity='.6'/>
      <ellipse cx='171' cy='190' rx='4' ry='2' fill='#F28F99' opacity='.6'/>

      <path className='eb-flap-l' d='M106 148L78 132C76 131 76 129 78 128L100 120C102 119 104 120 105 121L116 140Z' fill='#F48F95'/>
      <path className='eb-flap-r' d='M194 148L222 132C224 131 224 129 222 128L200 120C198 119 196 120 195 121L184 140Z' fill='#EFA5A8'/>

      <g className='eb-tag'>
        <path d='M214 132V146' stroke='#D98287' strokeWidth='1.500' strokeLinecap='round'/>
        <path d='M207 150L214 145L221 150V166C221 168 220 169 218 169H210C208 169 207 168 207 166Z' fill='#FFFFFF' stroke='#E99599' strokeWidth='1.500' strokeLinejoin='round'/>
        <circle cx='214' cy='150' r='1.500' fill='#E99599'/>
        <path d='M211 160C211 156 217 156 217 160C217 164 211 164 211 160Z' stroke='#B95B61' strokeWidth='1.500'/>
      </g>
    </g>

    {/* Polilla */}
    <g transform='translate(206 84)'>
      <g className='eb-moth'>
        <ellipse className='eb-wing' cx='-5' cy='0' rx='6' ry='4.500' fill='#F7D3E2' stroke='#E99599' strokeWidth='1'/>
        <ellipse className='eb-wing eb-wing-r' cx='5' cy='0' rx='6' ry='4.500' fill='#F7D3E2' stroke='#E99599' strokeWidth='1'/>
        <ellipse cx='0' cy='0' rx='1.800' ry='5' fill='#B95B61'/>
        <path d='M-1 -5L-3 -8M1 -5L3 -8' stroke='#B95B61' strokeWidth='1' strokeLinecap='round'/>
      </g>
    </g>
  </svg>
)

/** 404 con la bolsa mareada como el cero y un cable desconectado. Variante 'lost'. */
const LostIllustration: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg
    viewBox='0 0 300 260'
    xmlns='http://www.w3.org/2000/svg'
    fill='none'
    role='img'
    aria-label='Página no encontrada'
    focusable='false'
    {...props}
  >
    <style>{`
      .el-halo{transform-box:fill-box;transform-origin:center;animation:el-halo 5s ease-in-out infinite}
      .el-four{transform-box:fill-box;transform-origin:50% 100%;animation:el-wobble 3s ease-in-out infinite}
      .el-four-2{animation-delay:-1.5s}
      .el-bag{transform-box:fill-box;transform-origin:50% 100%;animation:el-bounce 1.8s ease-in-out infinite}
      .el-shadow{transform-box:fill-box;transform-origin:center;animation:el-shadow 1.8s ease-in-out infinite}
      .el-orbit{transform-box:view-box;transform-origin:150px 104px;animation:el-orbit 3s linear infinite}
      .el-ask{transform-box:fill-box;transform-origin:center;animation:el-ask 2.6s ease-in-out infinite}
      .el-spiral{transform-box:fill-box;transform-origin:center;animation:el-spin 1.6s linear infinite}
      .el-plug{transform-box:fill-box;transform-origin:0 50%;animation:el-plug 2.4s ease-in-out infinite}
      .el-spark{transform-box:fill-box;transform-origin:center;animation:el-spark 1.2s ease-in-out infinite}
      .el-spark-2{animation-delay:.4s}
      .el-spark-3{animation-delay:.8s}
      @keyframes el-halo{0%,100%{opacity:.85;transform:scale(1)}50%{opacity:1;transform:scale(1.03)}}
      @keyframes el-wobble{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}
      @keyframes el-bounce{0%,100%{transform:translateY(0) scale(1.04,.96)}15%{transform:translateY(0) scale(1,1)}50%{transform:translateY(-14px) scale(.98,1.03)}85%{transform:translateY(0) scale(1,1)}}
      @keyframes el-shadow{0%,100%{transform:scale(1);opacity:.2}50%{transform:scale(.75);opacity:.1}}
      @keyframes el-orbit{to{transform:rotate(360deg)}}
      @keyframes el-ask{0%,100%{transform:translateY(0) rotate(-8deg)}50%{transform:translateY(-8px) rotate(8deg)}}
      @keyframes el-spin{to{transform:rotate(360deg)}}
      @keyframes el-plug{0%,100%{transform:translateX(0) rotate(0)}50%{transform:translateX(-4px) rotate(-6deg)}}
      @keyframes el-spark{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:scale(1)}}
      @media (prefers-reduced-motion:reduce){.el-halo,.el-four,.el-bag,.el-shadow,.el-orbit,.el-ask,.el-spiral,.el-plug,.el-spark{animation:none}}
    `}</style>

    {/* Fondo */}
    <ellipse className='el-halo' cx='150' cy='170' rx='115' ry='81' fill='#FCE7E7' opacity='.6'/>
    <path d='M46 185C64 213 103 224 150 224C198 224 235 211 254 185C243 224 205 241 150 241C95 241 57 224 46 185Z' fill='#FCECEF' opacity='.65'/>

    {/* Digitos 4 */}
    <g className='el-four' stroke='#F48F95' strokeWidth='15' strokeLinecap='round' strokeLinejoin='round'>
      <path d='M78 116L56 166H102M88 130V196'/>
    </g>
    <g className='el-four el-four-2' stroke='#F48F95' strokeWidth='15' strokeLinecap='round' strokeLinejoin='round'>
      <path d='M222 116L200 166H246M232 130V196'/>
    </g>

    {/* Sombra de la bolsa */}
    <ellipse className='el-shadow' cx='150' cy='204' rx='30' ry='5' fill='#DFA9A9' opacity='.2'/>

    {/* Bolsa mareada (el 0) */}
    <g transform='translate(150 166) scale(1.55)'>
      <g className='el-bag'>
        <path d='M-9-13V-19C-9-32 8-32 8-19V-13' stroke='#E99599' strokeWidth='3' strokeLinecap='round'/>
        <path d='M-20-15L15-15L21-7L19 19Q18 22 15 22H-15Q-19 22-19 18L-23-7Z' fill='#EFA5A8'/>
        <path d='M-20-15L15-15L18-8H-23Z' fill='#F48F95'/>
        <path d='M-14-10L19-8L16 22H-13Q-16 22-16 18Z' fill='#F6B8B8'/>
        <path d='M-20-10L-14-10L-13 22L-19 18L-23-7Z' fill='#E99A9D'/>
        <path d='M-6-6V-10M8-6V-10' stroke='#D98287' strokeWidth='2' strokeLinecap='round'/>
        <path className='el-spiral' d='M-5 4.500C-5 3.700-4.300 3.300-3.700 3.700C-2.900 4.300-3.300 5.700-4.500 5.900C-5.900 6.100-6.800 4.700-6.300 3.300C-5.700 1.800-3.700 1.400-2.400 2.500C-1.200 3.600-1.300 5.800-2.700 6.900' stroke='#B95B61' strokeWidth='1.200' strokeLinecap='round'/>
        <path className='el-spiral' d='M8 4.500C8 3.700 8.700 3.300 9.300 3.700C10.100 4.300 9.700 5.700 8.500 5.900C7.100 6.100 6.200 4.700 6.700 3.300C7.300 1.800 9.300 1.400 10.600 2.500C11.800 3.600 11.700 5.800 10.300 6.900' stroke='#B95B61' strokeWidth='1.200' strokeLinecap='round'/>
        <path d='M-3 13C-2 11.500-1 11.500 0 13C1 14.500 2 14.500 3 13C4 11.500 5 11.500 6 13' stroke='#B95B61' strokeWidth='1.400' strokeLinecap='round'/>
        <ellipse cx='-11' cy='10' rx='3' ry='1.600' fill='#F28F99' opacity='.65'/>
        <ellipse cx='14' cy='10' rx='3' ry='1.600' fill='#F28F99' opacity='.65'/>
      </g>
    </g>

    {/* Estrellas orbitando */}
    <g className='el-orbit'>
      <path d='M150 78L152 83L157 85L152 87L150 92L148 87L143 85L148 83Z' fill='#E32B2B'/>
      <path d='M124 106L125.500 109.500L129 111L125.500 112.500L124 116L122.500 112.500L119 111L122.500 109.500Z' fill='#FA6E9D'/>
      <path d='M177 108L178.500 111.500L182 113L178.500 114.500L177 118L175.500 114.500L172 113L175.500 111.500Z' fill='#F48F95'/>
    </g>

    {/* Signo de pregunta */}
    <g className='el-ask'>
      <path d='M186 56C186 48 192 44 198 44C205 44 210 49 210 55C210 61 205 63 202 65C199 67 198 69 198 73' stroke='#E32B2B' strokeWidth='5' strokeLinecap='round'/>
      <circle cx='198' cy='82' r='3' fill='#E32B2B'/>
    </g>

    {/* Cable desconectado */}
    <path d='M30 226C52 218 70 230 92 222C100 219 106 216 112 214' stroke='#D98287' strokeWidth='3' strokeLinecap='round'/>
    <g className='el-plug'>
      <path d='M112 208H124C126 208 127 209 127 211V217C127 219 126 220 124 220H112Z' fill='#B95B61'/>
      <path d='M127 211H132M127 217H132' stroke='#B95B61' strokeWidth='2' strokeLinecap='round'/>
    </g>
    <path className='el-spark' d='M140 206L142 211L147 213L142 215L140 220L138 215L133 213L138 211Z' fill='#E32B2B'/>
    <circle className='el-spark el-spark-2' cx='146' cy='222' r='1.800' fill='#FA6E9D'/>
    <circle className='el-spark el-spark-3' cx='137' cy='203' r='1.500' fill='#FA6E9D'/>
    <path d='M188 214H200C202 214 203 215 203 217V222C203 224 202 225 200 225H188C186 225 185 224 185 222V217C185 215 186 214 188 214Z' fill='#EFA5A8'/>
    <path d='M190 218V221M197 218V221' stroke='#B95B61' strokeWidth='1.600' strokeLinecap='round'/>
    <path d='M203 220C222 222 240 214 268 222' stroke='#D98287' strokeWidth='3' strokeLinecap='round'/>
  </svg>
)

const ILLUSTRATIONS: Record<Exclude<EmptyDataVariant, 'sleeping'>, React.FC<React.SVGProps<SVGSVGElement>>> = {
  surprised: SurprisedIllustration,
  empty: EmptyBoxIllustration,
  lost: LostIllustration
}

function renderIllustration (variant: Exclude<EmptyDataVariant, 'sleeping'>, props: React.SVGProps<SVGSVGElement>): React.ReactElement {
  const Illustration = ILLUSTRATIONS[variant]
  return <Illustration {...props} />
}
