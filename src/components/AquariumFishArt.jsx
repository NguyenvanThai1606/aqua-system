import { useId } from 'react'

const STAGE_SHAPE = {
  baby: { rx: 61, ry: 43, eye: 7.2, fin: 22, tail: 30 },
  juvenile: { rx: 75, ry: 35, eye: 5.6, fin: 29, tail: 43 },
  adult: { rx: 83, ry: 34, eye: 4.8, fin: 38, tail: 54 },
  giant: { rx: 93, ry: 37, eye: 5.2, fin: 51, tail: 68 },
}

function bodyPath(variant, rx, ry) {
  const left = 170 - rx
  const right = 170 + rx

  if (variant === 'seahorse') {
    return 'M166 39c-30-17-59 3-57 31 1 18 18 24 15 39-2 13-22 19-21 36 1 15 21 19 31 7 5-6 1-13-5-12-5 1-3 7 1 7-13 3-14-12-2-19 24-15 18-42 25-57 7-17 25-24 31-38 5 12 19 15 31 10-10-19-25-28-49-24Z'
  }
  if (variant === 'whale') {
    return `M${left} 100C${left + 18} ${100 - ry} 145 70 220 88C249 78 263 87 278 100C260 119 235 133 202 134C154 138 ${left + 30} 130 ${left} 100Z`
  }
  if (variant === 'shark') {
    return `M${left} 100C${left + 20} 68 155 62 205 75L230 66 217 86Q260 88 291 100Q260 114 217 119L230 138 205 126C155 140 ${left + 22} 130 ${left} 100Z`
  }
  if (variant === 'arowana') {
    return `M${left} 100C${left + 24} ${100 - ry * 0.72} 135 ${100 - ry * 0.9} 205 ${100 - ry * 0.52}C230 84 249 90 263 100C249 110 230 116 205 ${100 + ry * 0.52}C135 ${100 + ry * 0.9} ${left + 24} ${100 + ry * 0.72} ${left} 100Z`
  }
  if (variant === 'angelfish') {
    return `M${left} 100C${left + 24} ${100 - ry - 8} 155 ${61 - ry * 0.2} 222 ${102 - ry * 0.55}C244 108 261 116 273 126C261 138 240 145 219 151C152 165 ${left + 24} 130 ${left} 100Z`
  }
  if (variant === 'puffer') {
    return `M${left + 12} 100C${left + 12} ${100 - ry - 8} 130 ${100 - ry - 20} 170 ${100 - ry - 20}S${right} ${100 - ry - 8} ${right} 100C${right} ${100 + ry + 8} 210 ${100 + ry + 20} 170 ${100 + ry + 20}S${left + 12} ${100 + ry + 8} ${left + 12} 100Z`
  }
  return `M${left} 100C${left + 14} ${100 - ry * 1.1} ${170 - rx * 0.16} ${100 - ry * 1.28} ${170 + rx * 0.35} ${100 - ry * 0.72}C${170 + rx * 0.82} ${100 - ry * 0.35} ${right - 5} ${100 - ry * 0.22} ${right} 100C${right - 5} ${100 + ry * 0.25} ${170 + rx * 0.78} ${100 + ry * 0.92} ${170 + rx * 0.25} ${100 + ry * 0.95}C${170 - rx * 0.25} ${100 + ry * 1.05} ${left + 15} ${100 + ry * 0.55} ${left} 100Z`
}

function tailShape(variant, tail) {
  if (variant === 'seahorse') return ''
  if (variant === 'whale') {
    return `M93 100  ${93 - tail} ${100 - tail * 0.62}q${tail * 0.12} ${tail * 0.56} 0 ${tail * 1.24}L93 108l18 10-3-18 3-18z`
  }
  if (variant === 'shark') {
    return `M92 100  ${92 - tail} ${100 - tail * 0.76}q${tail * 0.16} ${tail * 0.66} 0 ${tail * 1.4}l${tail} ${-tail * 0.45} 17 ${tail * 0.44}-4-18 4-18-17 ${tail * 0.44}z`
  }
  if (variant === 'betta' || variant === 'guppy') {
    return `M94 100Q${78 - tail * 0.25} ${100 - tail * 0.82} ${38 - tail * 0.22} ${100 - tail}q${tail * 0.23} ${tail * 0.49} 4 ${tail}Q${38 - tail * 0.22} ${100 + tail} ${94} 100Z`
  }
  if (variant === 'angelfish') {
    return `M94 100  ${42 - tail * 0.18} ${100 - tail * 0.88}l${tail * 0.42} ${tail * 0.86}z`
  }
  if (variant === 'puffer') {
    return `M101 100  ${89 - tail * 0.52} ${100 - tail * 0.4}q${tail * 0.18} ${tail * 0.4} 0 ${tail * 0.8}z`
  }
  return `M94 100Q${74 - tail * 0.28} ${100 - tail * 0.65} ${40 - tail * 0.2} ${100 - tail * 0.66}q${tail * 0.18} ${tail * 0.66} 0 ${tail * 1.32}Q${75 - tail * 0.28} ${100 + tail * 0.65} 94 100Z`
}

function DorsalFin({ variant, fin }) {
  if (variant === 'shark') return <path className="aquarium-fish-dorsal" d={`M150 69 168 ${69 - fin}l17 ${fin + 3}m-35 62 22 ${fin - 4} 18-23`} />
  if (variant === 'angelfish') return <path className="aquarium-fish-dorsal" d={`M122 78 132 ${62 - fin}q18-13 37 ${fin - 8}l-20 25`} />
  if (variant === 'lionfish') return <path className="aquarium-fish-dorsal aquarium-fish-ray-fin" d={`M113 72 92 ${61 - fin}m34 8-8 ${-fin - 5}m26 7 8 ${-fin - 7}m17 12 25 ${-fin + 1}`} />
  if (variant === 'betta') return <path className="aquarium-fish-dorsal aquarium-fish-flow-fin" d={`M116 72q28 ${-fin - 11} 67 ${-fin + 1}q-13 20-49 35`} />
  if (variant === 'whale') return <path className="aquarium-fish-dorsal" d={`M163 67q12 ${-fin - 2} 26 1l-14 16`} />
  if (variant === 'arowana') return <path className="aquarium-fish-dorsal" d={`M105 72q65 ${-fin * 0.65} 127 ${-fin * 0.18}l-22 13`} />
  if (variant === 'seahorse') return <path className="aquarium-fish-dorsal aquarium-fish-ray-fin" d={`M119 70q-17 ${-fin * 0.5} 0 ${-fin}q21 ${fin * 0.3} 12 ${fin * 0.9}`} />
  return <path className="aquarium-fish-dorsal" d={`M119 70q22 ${-fin} 61-2l-19 23`} />
}

function SpeciesMarkings({ variant, stage, id }) {
  if (variant.startsWith('clownfish')) {
    const stripes = stage.id === 'baby'
      ? 'M111 78q12 22 0 44'
      : 'M111 73q15 27 0 54m57-66q16 39 0 78'
    return (
      <g className="aquarium-fish-clown-bands">
        <path d={stripes} />
        <path className="aquarium-fish-clown-stripe" d={stripes} />
      </g>
    )
  }
  if (variant === 'koi') {
    const mark = stage.id === 'baby' ? 'M123 80q-12 13-2 25' : 'M113 74q-17 16-4 34m35-37q-12 17 1 31'
    const secondMark = stage.id === 'baby' ? 'M157 106q-10 9-1 18' : 'M155 76q-11 17 2 31'
    return <g className="aquarium-fish-koi-marks"><path d={mark} /><path d={secondMark} /></g>
  }
  if (variant === 'whale') {
    return <g className="aquarium-fish-whale-marks"><path d="M111 126q48 26 100-4" /><ellipse cx="194" cy="85" rx="13" ry="7" /></g>
  }
  if (variant === 'shark') {
    return <g className="aquarium-fish-shark-marks"><path d="M104 125q54 21 112-4" /><path d="M193 104q8 5 17 0" /></g>
  }
  if (variant === 'arowana' && stage.id !== 'baby') {
    return <g className="aquarium-fish-scales">{Array.from({ length: 12 }, (_, index) => {
      const x = 122 + (index % 6) * 17
      const y = index < 6 ? 88 : 109
      return <path key={`${id}-scale-${index}`} d={`M${x} ${y}q7-8 14 0`} />
    })}</g>
  }
  if (variant === 'tang') return <path className="aquarium-fish-tang-mark" d="M116 72q21 28 0 56" />
  if (variant === 'betta' && stage.id !== 'baby') return <path className="aquarium-fish-betta-mark" d="M118 86q27-15 55-8m-55 37q27 15 55 8" />
  if (variant === 'lionfish' && stage.id !== 'baby') return <g className="aquarium-fish-lion-stripes"><path d="M108 72q14 27 1 54m29-62q14 33 0 68m29-62q13 31 0 59" /></g>
  if (variant === 'angelfish' && stage.id !== 'baby') return <path className="aquarium-fish-angel-mark" d="M134 72q17 28 0 56" />
  if (variant === 'puffer') return <g className="aquarium-fish-puffer-dots"><circle cx="133" cy="83" r="3" /><circle cx="156" cy="73" r="2.5" />{stage.id !== 'baby' && <><circle cx="181" cy="88" r="3" /><circle cx="148" cy="119" r="2.5" /></>}</g>
  if (variant === 'guppy' && stage.id !== 'baby') return <path className="aquarium-fish-guppy-mark" d="M113 86q20-14 39-7m-38 35q20 14 39 7" />
  if (variant === 'seahorse' && stage.id !== 'baby') return <g className="aquarium-fish-seahorse-mark"><path d="M126 81q14-8 27 0m-25 15q15-7 26 2m-27 12q13-5 22 3" /></g>
  return null
}

export default function AquariumFishArt({ species, stage, biting = false }) {
  const rawId = useId()
  const id = rawId.replace(/:/g, '')
  const shape = STAGE_SHAPE[stage.id] ?? STAGE_SHAPE.adult
  const variant = species.variant
  const isBaby = stage.id === 'baby'
  const isGiant = stage.id === 'giant'
  const body = bodyPath(variant, shape.rx, shape.ry)
  const tail = tailShape(variant, shape.tail)
  const eyeRadius = shape.eye
  const eyeX = variant === 'seahorse' ? 164 : 225
  const eyeY = variant === 'seahorse' ? 49 : isBaby ? 86 : 88
  const pectoralFin = `M165 105q${shape.fin * 0.6} 3 ${shape.fin} ${shape.fin * 0.82}q-${shape.fin * 0.8} 8-${shape.fin * 1.28}-${shape.fin * 0.23}`
  const pelvicFin = `M138 126q10 ${shape.fin * 0.7} 31 ${shape.fin * 0.5}l-16-${shape.fin * 0.75}`

  return (
    <svg
      key={`${species.id}-${stage.id}`}
      className={`aquarium-fish-art aquarium-fish-art-${variant} aquarium-fish-stage-${stage.id}${biting ? ' aquarium-fish-biting' : ''}`}
      style={{
        '--fish-scale': stage.scale,
        '--fish-color': species.palette.body,
        '--fish-accent': species.palette.accent,
        '--fish-fin': species.palette.fin,
        '--fish-marking': species.palette.marking,
      }}
      viewBox="0 0 320 200"
      role="img"
      aria-label={`${species.name}, giai đoạn ${stage.name}`}
    >
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor={species.palette.accent} stopOpacity=".9" />
          <stop offset=".32" stopColor={species.palette.body} />
          <stop offset="1" stopColor={species.palette.fin} />
        </linearGradient>
        <linearGradient id={`${id}-fin`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={species.palette.accent} stopOpacity=".92" />
          <stop offset="1" stopColor={species.palette.fin} />
        </linearGradient>
        <radialGradient id={`${id}-shine`} cx=".3" cy=".24" r=".78">
          <stop offset="0" stopColor="#fff" stopOpacity=".42" />
          <stop offset=".55" stopColor="#fff" stopOpacity=".08" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {isGiant && <ellipse className="aquarium-fish-prestige-glow" cx="169" cy="101" rx="139" ry="72" />}

      <g className="aquarium-fish-tail-group">
      {tail && <path className="aquarium-fish-tail" d={tail} fill={`url(#${id}-fin)`} />}
        {variant === 'whale' && <path className="aquarium-fish-whale-tail-notch" d="M77 75q16 17 33 8m-33 42q17-17 33-8" />}
      </g>

      <g className="aquarium-fish-fin-layer">
        <path className="aquarium-fish-dorsal-fill" d={variant === 'lionfish'
          ? `M107 74 86 ${63 - shape.fin}l20 ${shape.fin * 0.35} 9-${shape.fin} 10 ${shape.fin * 0.75} 22-${shape.fin * 0.6} 4 ${shape.fin * 0.86} 28-${shape.fin * 0.35} 12 ${shape.fin * 0.85} 29-4-18 19`
          : variant === 'shark'
            ? `M148 73 168 ${72 - shape.fin}l18 ${shape.fin + 4}m-55 58 25 ${shape.fin - 5} 22-24`
            : variant === 'angelfish'
              ? `M121 79 132 ${68 - shape.fin}q18-12 41 ${shape.fin - 10}l-20 27m-34 21 13 ${shape.fin + 5} 26-34`
              : variant === 'betta'
                ? `M114 74q30 ${-shape.fin - 11} 74 ${-shape.fin + 4}q-13 25-53 38m-20 10q26 ${shape.fin + 8} 73 ${shape.fin - 1}q-16-24-51-35`
                : variant === 'whale'
                  ? `M162 73q11 ${-shape.fin * 0.6} 25 0l-14 14`
                  : variant === 'seahorse'
                    ? `M122 72q-19 ${-shape.fin * 0.35} 0 ${-shape.fin}q23 ${shape.fin * 0.25} 14 ${shape.fin * 0.9}`
                    : `M118 75q26 ${-shape.fin} 65-5l-19 25m-40 27q23 ${shape.fin} 52 1l-18-25`}
          fill={`url(#${id}-fin)`} />
        <DorsalFin variant={variant} fin={shape.fin} />
      </g>

      <path className="aquarium-fish-body" d={body} fill={`url(#${id}-body)`} />
      <path className="aquarium-fish-body-shine" d={body} fill={`url(#${id}-shine)`} />
      <path className="aquarium-fish-pelvic-fin" d={pelvicFin} fill={`url(#${id}-fin)`} />
      <path className="aquarium-fish-pectoral-fin" d={pectoralFin} fill={`url(#${id}-fin)`} />
      {!isBaby && <path className="aquarium-fish-rim-highlight" d="M103 83q47-40 111-14" />}
      <SpeciesMarkings variant={variant} stage={stage} id={id} />

      {variant === 'shark' && (
        <g className="aquarium-fish-shark-details">
          <path d="M177 86v19m9-22v22m9-20v18" />
          <path className="aquarium-fish-teeth" d="m224 99 5 7 5-7 5 7 5-7 5 7" />
        </g>
      )}
      {variant === 'whale' && <path className="aquarium-fish-whale-belly" d="M110 119q53 31 111 1" />}
      {variant === 'arowana' && (
        <g className="aquarium-fish-arowana-details">
          <path d="m247 94 13-8m-13 13 14 5" />
          {!isBaby && Array.from({ length: 10 }, (_, index) => (
            <path key={`${id}-dragon-scale-${index}`} d={`M${126 + (index % 5) * 19} ${index < 5 ? 88 : 109}q8-8 16 0`} />
          ))}
        </g>
      )}
      {variant === 'seahorse' && <path className="aquarium-fish-seahorse-ridge" d="M129 48q25 5 34 28m-38 1q13 7 25 4m-24 15q13 7 23 4m-19 15q10 5 18 4" />}

      <g className="aquarium-fish-face">
        {variant === 'puffer' && (
          <g className="aquarium-fish-puffer-spines">
            <path d="m117 61-11-17m31 10-2-21m29 21 8-20m19 30 18-12m-92 72-14 13m43-4 2 20m31-23 13 17" />
          </g>
        )}
        {variant === 'clownfish-black' && <ellipse className="aquarium-fish-black-rim" cx="216" cy="96" rx="13" ry="20" />}
        <ellipse className="aquarium-fish-eye-socket" cx={eyeX} cy={eyeY} rx={eyeRadius + 3} ry={eyeRadius + 3} />
        <circle className="aquarium-fish-eye" cx={eyeX + 1} cy={eyeY} r={eyeRadius} />
        <circle className="aquarium-fish-eye-glint" cx={eyeX + 3} cy={eyeY - 2} r={Math.max(1.4, eyeRadius * 0.31)} />
        {variant !== 'seahorse' && <path className="aquarium-fish-gill" d="M194 83q-12 17 0 34" />}
        {variant === 'arowana' && <path className="aquarium-fish-whisker" d="m249 95 13-7m-13 13 13 5" />}
        <path
          className={`aquarium-fish-mouth${biting ? ' aquarium-fish-mouth-biting' : ''}`}
          d={variant === 'seahorse'
            ? biting ? 'M176 47q7 8 13 0' : 'M176 46q7 4 13 0'
            : biting ? 'M249 102q8 10 15 0' : 'M248 100q8 5 15 0'}
        />
      </g>
    </svg>
  )
}
