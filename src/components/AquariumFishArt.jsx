import { useId } from 'react'

const GROWTH_SHAPE = {
  baby: { bodyX: 0.88, bodyY: 1.14, eye: 8.2, fin: 0.62, tail: 0.68 },
  juvenile: { bodyX: 0.94, bodyY: 1.07, eye: 6.3, fin: 0.83, tail: 0.86 },
  adult: { bodyX: 1, bodyY: 1, eye: 5.2, fin: 1, tail: 1 },
  giant: { bodyX: 1.05, bodyY: 1.03, eye: 5.6, fin: 1.3, tail: 1.34 },
}

const WHALE_GROWTH_SHAPE = {
  baby: { ...GROWTH_SHAPE.baby, fin: 0.96, tail: 0.92 },
  juvenile: { ...GROWTH_SHAPE.juvenile, fin: 1, tail: 1 },
  adult: { ...GROWTH_SHAPE.adult, fin: 1.08, tail: 1.1 },
  giant: { ...GROWTH_SHAPE.giant, fin: 1.16, tail: 1.2 },
}

const ANATOMY = {
  koi: {
    body: 'M55 100C72 77 107 65 148 69C190 64 226 75 254 90Q266 95 275 100Q266 105 254 110C226 125 190 136 148 131C107 135 72 123 55 100Z',
    tail: 'M76 91Q55 73 28 58Q37 82 46 100Q37 118 28 142Q55 127 76 109Z',
    dorsal: 'M111 77Q143 57 175 72Q154 80 135 88Z',
    anal: 'M123 120Q151 144 180 128L151 119Z',
    pectoral: 'M177 104Q200 107 213 131Q191 125 174 115Z',
    pelvic: 'M145 122Q156 142 171 137L164 120Z',
    eye: [244, 91],
    gills: 'M211 82Q197 99 211 117',
    mouth: 'M262 101q8 5 15 0',
    rim: 'M91 83Q143 59 205 76',
  },
  guppy: {
    body: 'M69 100C88 83 120 76 157 81C195 82 229 90 257 97Q265 100 257 103C229 111 195 119 157 119C120 124 88 116 69 100Z',
    tail: 'M77 100Q55 80 20 63Q29 88 38 100Q29 112 20 137Q56 121 77 100Z',
    dorsal: 'M136 81Q154 57 181 72L167 85Z',
    anal: 'M142 118Q164 146 188 124L164 116Z',
    pectoral: 'M191 103Q207 109 210 125Q195 120 185 112Z',
    pelvic: 'M154 117Q162 132 174 126L168 116Z',
    eye: [244, 93],
    gills: 'M211 84Q201 100 211 115',
    mouth: 'M258 99q7 3 12 0',
    rim: 'M103 87Q152 68 211 86',
  },
  'clownfish-orange': null,
  'clownfish-red': null,
  'clownfish-black': null,
  angelfish: {
    body: 'M88 100Q126 79 166 57Q192 48 215 68Q239 83 260 100Q239 117 215 132Q192 151 166 143Q126 121 88 100Z',
    tail: 'M91 100Q66 81 43 73L51 100 43 127Q68 118 91 100Z',
    dorsal: 'M133 75Q158 38 193 30Q184 58 174 70Z',
    anal: 'M134 124Q160 162 192 171Q181 143 171 130Z',
    pectoral: 'M204 99Q222 108 225 127Q208 119 198 109Z',
    pelvic: 'M214 121Q227 147 230 169Q215 151 209 127Z',
    eye: [242, 94],
    gills: 'M218 78Q202 100 218 122',
    mouth: 'M257 100q7 4 12 0',
    rim: 'M132 88Q170 61 215 78',
  },
  puffer: {
    body: 'M92 100C92 66 119 42 158 40C199 37 232 62 239 91Q253 100 239 110C231 141 200 161 162 160C122 159 93 137 92 100Z',
    tail: 'M239 95Q259 84 281 88Q272 100 281 112Q258 117 239 106Z',
    dorsal: 'M158 44Q174 26 190 43L178 53Z',
    anal: 'M170 156Q185 173 199 154L185 149Z',
    pectoral: 'M221 103Q242 107 247 123Q229 121 217 113Z',
    pelvic: 'M174 149Q183 163 195 155L188 147Z',
    eye: [218, 78],
    gills: 'M205 87Q195 100 205 113',
    mouth: 'M242 98q7 3 12 0',
    rim: 'M119 76Q161 48 205 70',
  },
  tang: {
    body: 'M64 100C79 72 116 60 155 64C188 64 211 77 231 91L253 91Q264 100 253 109L231 109C211 123 188 136 155 136C116 140 79 128 64 100Z',
    tail: 'M75 100Q53 82 31 72L41 100 31 128Q54 117 75 100Z',
    dorsal: 'M109 70Q150 54 194 71L177 81Q141 71 109 84Z',
    anal: 'M113 123Q151 146 192 126L174 117Q143 130 113 116Z',
    pectoral: 'M180 103Q202 109 210 129Q190 122 176 113Z',
    pelvic: 'M137 125Q149 139 162 133L155 122Z',
    eye: [232, 89],
    gills: 'M203 79Q188 100 203 121',
    mouth: 'M252 100q7 3 11 0',
    rim: 'M91 84Q144 61 196 77',
  },
  betta: {
    body: 'M73 100C94 81 124 73 163 77C201 79 232 90 255 97Q264 100 255 103C232 112 201 122 163 123C124 127 94 118 73 100Z',
    tail: 'M78 100C60 79 43 58 22 45Q29 76 40 100Q29 124 22 155C45 142 63 121 78 100Z',
    dorsal: 'M117 78Q139 43 183 53Q169 72 155 84Z',
    anal: 'M122 119Q151 158 193 148Q174 128 160 116Z',
    pectoral: 'M185 103Q208 111 211 131Q192 123 178 113Z',
    pelvic: 'M152 119Q159 142 171 139L165 118Z',
    eye: [243, 91],
    gills: 'M207 82Q194 100 207 118',
    mouth: 'M257 100q7 4 13 0',
    rim: 'M98 86Q150 68 211 85',
  },
  lionfish: {
    body: 'M70 100C90 80 121 72 159 76C196 78 225 89 246 97Q255 100 246 104C225 113 196 123 159 125C121 128 90 120 70 100Z',
    tail: 'M75 100Q53 81 31 69L39 100 31 131Q55 118 75 100Z',
    dorsal: 'M100 78L82 33 111 67 119 24 135 69 153 25 161 72 185 39 181 80Z',
    anal: 'M108 119L94 158 127 128 143 166 157 125 182 153 176 119Z',
    pectoral: 'M174 101Q204 78 225 48Q222 91 207 105Q228 112 236 146Q207 127 177 112Z',
    pelvic: 'M143 121L130 148 155 128Z',
    eye: [232, 91],
    gills: 'M201 83Q190 100 201 117',
    mouth: 'M249 100q7 4 12 0',
    rim: 'M99 86Q148 67 204 83',
  },
  seahorse: {
    body: 'M181 48Q193 37 208 43L224 51Q216 60 202 62Q212 76 205 91Q200 104 183 113Q168 123 167 139Q166 150 176 151Q184 150 181 144Q192 144 190 153Q187 166 170 164Q146 161 148 141Q150 122 168 108Q181 96 181 84Q181 74 170 69Q153 61 159 47Q165 34 181 48Z',
    tail: '',
    dorsal: 'M169 75Q153 64 158 88Q164 102 176 105Z',
    anal: '',
    pectoral: 'M188 71Q204 73 201 86Q192 84 185 80Z',
    pelvic: '',
    eye: [203, 49],
    gills: 'M183 67Q174 76 181 84',
    mouth: 'M220 52q10 0 16 4',
    rim: 'M165 50Q181 41 199 48',
  },
  whale: {
    body: 'M54 101Q64 89 82 80C103 69 128 65 151 67C177 65 201 69 224 78C245 79 267 87 286 98Q291 101 285 105C270 111 254 114 239 120C218 129 198 136 174 139C149 142 127 136 106 129Q78 119 61 109Q55 106 54 101Z',
    tail: 'M70 94C53 82 31 60 13 54C18 76 29 92 45 100C29 109 18 126 13 147C34 140 55 119 70 106Z',
    dorsal: 'M145 77Q157 67 163 43Q168 22 177 15Q185 14 188 22Q187 45 193 62Q197 72 207 78Q179 72 145 83Z',
    anal: '',
    pectoral: 'M173 103C192 109 208 123 221 145C201 140 180 131 162 119Q164 109 173 103Z',
    pelvic: '',
    eye: [249, 88],
    gills: '',
    mouth: 'M278 100q7 4 13 0',
    rim: 'M78 86Q111 68 144 70',
  },
  shark: {
    body: 'M52 100C76 78 111 67 155 69C194 69 222 79 250 91L280 95Q291 97 300 100Q291 104 280 106L250 110C222 122 194 131 155 131C111 133 76 122 52 100Z',
    tail: 'M70 100L30 65Q39 89 45 100Q39 112 30 137L70 104 93 130 84 103 94 72Z',
    dorsal: 'M142 74L160 35Q166 31 171 37L183 76Z',
    anal: 'M137 124L151 151 163 125Z',
    pectoral: 'M166 108Q193 111 218 142Q188 134 160 119Z',
    pelvic: 'M119 121Q132 140 146 128L137 119Z',
    eye: [270, 91],
    gills: 'M226 83l-7 29m16-32-7 32m16-29-7 28m16-25-6 23',
    mouth: 'M284 101q6 3 11 0',
    rim: 'M84 87Q144 62 205 80',
  },
  arowana: {
    body: 'M38 100C62 78 98 69 147 72C195 72 236 81 266 94Q279 97 286 100Q278 104 266 107C236 119 195 128 147 128C98 131 62 122 38 100Z',
    tail: 'M53 100Q31 83 12 72Q20 91 25 100Q20 111 12 130Q32 117 53 100Z',
    dorsal: 'M72 79Q125 61 178 70Q216 72 249 87L225 91Q174 81 127 88Z',
    anal: 'M83 119Q135 143 194 128Q223 122 247 109L225 107Q168 125 119 117Z',
    pectoral: 'M200 104Q222 111 230 128Q209 121 193 113Z',
    pelvic: 'M143 122Q155 136 169 129L162 119Z',
    eye: [263, 89],
    gills: 'M237 82Q224 100 237 118',
    mouth: 'M278 99q5 4 10 1',
    rim: 'M70 86Q139 65 207 81',
  },
}

const CLOWNFISH_BODY = 'M72 100C73 76 98 59 138 58C184 56 224 71 251 88Q266 93 276 100Q266 107 251 112C224 129 184 144 138 142C98 141 73 124 72 100Z'
const CLOWNFISH = {
  body: CLOWNFISH_BODY,
  tail: 'M76 92Q56 76 36 70Q45 87 47 100Q45 113 36 130Q57 124 76 108Z',
  dorsal: 'M111 69Q137 48 173 59Q158 70 144 78Z',
  anal: 'M122 126Q149 149 177 135L158 123Z',
  pectoral: 'M175 103Q202 107 213 131Q188 126 172 115Z',
  pelvic: 'M144 124Q157 141 170 135L161 121Z',
  eye: [245, 88],
  gills: 'M210 80Q196 100 210 120',
  mouth: 'M264 101q8 4 14 0',
  rim: 'M100 77Q150 53 205 73',
}

const BITE_MOUTHS = {
  koi: 'M262 98q8 12 16 0',
  guppy: 'M258 96q7 11 13 0',
  'clownfish-orange': 'M264 97q8 12 16 0',
  'clownfish-red': 'M264 97q8 12 16 0',
  'clownfish-black': 'M264 97q8 12 16 0',
  angelfish: 'M257 96q8 12 15 0',
  puffer: 'M241 94q8 13 15 0',
  tang: 'M252 96q7 12 14 0',
  betta: 'M257 96q8 12 15 0',
  lionfish: 'M249 96q7 12 14 0',
  seahorse: 'M220 48q9 10 16 4',
  whale: 'M278 96q7 13 14 0',
  shark: 'M284 97q6 12 13 0',
  arowana: 'M278 96q6 11 12 2',
}

const TAIL_PIVOT_X = {
  koi: 76,
  guppy: 77,
  'clownfish-orange': 76,
  'clownfish-red': 76,
  'clownfish-black': 76,
  angelfish: 91,
  puffer: 239,
  tang: 75,
  betta: 78,
  lionfish: 75,
  seahorse: 160,
  whale: 67,
  shark: 70,
  arowana: 53,
}

const PALETTE_OVERRIDES = {
  koi: { body: '#f1e5d3', accent: '#fff8ec', fin: '#b96d4d', marking: '#ce4e32' },
  puffer: { body: '#b6aa83', accent: '#e2d8b6', fin: '#8c8163', marking: '#514b3b' },
  tang: { body: '#9cbac5', accent: '#ecf4f1', fin: '#b7a354', marking: '#394b55' },
  angelfish: { body: '#bdc9cc', accent: '#f1f5f3', fin: '#7c898e', marking: '#35434b' },
  'clownfish-black': { body: '#202934', accent: '#68717b', fin: '#c97837', marking: '#f8fafc' },
}

function speciesAnatomy(variant) {
  if (variant.startsWith('clownfish')) return CLOWNFISH
  return ANATOMY[variant] ?? ANATOMY.koi
}

function renderFinRays(variant) {
  if (variant === 'angelfish') {
    return <path d="M139 76 157 39m-7 35 25-41m-12 38 27-39m-20 44 24-31M137 125l20 35m-5-38 27 44m-13-47 29 48m-15-50 31 47" />
  }
  if (variant === 'betta') {
    return <path d="M121 77 139 54m-9 28 28-30m-14 28 31-25M126 120l19 31m-7-35 28 37m-14-39 33 33" />
  }
  if (variant === 'guppy') {
    return <path d="M138 82 153 62m-4 20 24-16m-15 49 17 19m-8-23 23 13" />
  }
  if (variant === 'seahorse') {
    return <path d="M169 76l-8-7m11 14-12-5m12 14-13-2m14 14-12 2m15 12-10 5" />
  }
  return null
}

function renderTailRays(variant) {
  if (variant === 'betta' || variant === 'guppy') {
    return <path d="M76 100Q47 79 23 48M76 100Q48 88 21 75M76 100Q45 100 19 101M76 100Q48 112 21 127M76 100Q49 122 23 151" />
  }
  if (variant === 'tang') return <path d="M74 100 33 76m41 24-42 24m42-24-36-9m36 9-36 9" />
  if (variant === 'koi') return <path d="M74 96 37 62m38 36-34-10m34 14-34 28m34-26-37 32" />
  return null
}

function renderMarkings(variant, stage, id) {
  if (variant.startsWith('clownfish')) {
    const bars = stage.id === 'baby'
      ? ['M119 61Q137 100 119 139']
      : ['M111 61Q128 100 111 139', 'M166 58Q182 100 166 142', 'M218 73Q231 100 218 127']
    return (
      <g className="aquarium-fish-clown-bars">
        {variant === 'clownfish-black' && (
          <path className="aquarium-fish-clown-head" d="M222 67Q249 72 270 91L276 100Q266 108 251 113L222 123Q236 99 222 67Z" />
        )}
        {bars.map((path) => <path key={`${id}-dark-${path}`} className="aquarium-fish-clown-bar-edge" d={path} />)}
        {bars.map((path) => <path key={`${id}-light-${path}`} className="aquarium-fish-clown-bar" d={path} />)}
      </g>
    )
  }

  if (variant === 'whale') {
    const baby = stage.id === 'baby'
    return (
      <g className="aquarium-fish-orca-marks">
        <path
          className="aquarium-fish-orca-saddle"
          d={baby
            ? 'M105 75Q124 61 145 65Q163 68 177 83Q157 79 139 83Q119 85 107 91Z'
            : 'M112 74Q129 63 147 67Q162 70 173 82Q155 79 138 83Q122 84 112 88Z'}
          strokeWidth={baby ? 2.8 : 1.8}
        />
        <path
          className="aquarium-fish-orca-belly"
          d={baby
            ? 'M60 105Q82 105 101 111C124 120 145 129 169 127Q205 125 251 107Q235 132 205 139Q161 147 124 135Q85 124 66 114Z'
            : 'M65 106Q87 107 105 114C128 123 148 130 171 128Q207 125 249 108Q232 132 202 138Q160 145 124 134Q88 124 70 115Z'}
          strokeWidth={baby ? 2.6 : 1.7}
        />
        <path
          className="aquarium-fish-orca-eye-patch"
          d={baby
            ? 'M234 84Q243 76 255 79Q266 82 265 90Q262 98 250 100Q239 98 233 92Q231 88 234 84Z'
            : 'M237 84Q245 78 255 80Q263 82 262 89Q259 96 250 97Q240 95 236 90Q234 87 237 84Z'}
          strokeWidth={baby ? 2.4 : 1.6}
        />
      </g>
    )
  }

  if (variant === 'koi') {
    const columnCount = stage.id === 'giant' ? 9 : stage.id === 'baby' ? 4 : 7
    const rowCount = stage.id === 'baby' ? 2 : stage.id === 'giant' ? 5 : 4
    return (
      <g className="aquarium-fish-koi-marks">
        <path className="aquarium-fish-koi-red" d="M91 72Q113 63 135 76Q144 84 131 93Q107 96 92 84Z" />
        <path className="aquarium-fish-koi-black" d="M150 105Q171 99 191 111Q198 119 184 128Q162 131 150 121Z" />
        <path className="aquarium-fish-koi-red" d="M211 75Q230 71 244 84L237 98Q218 100 207 88Z" />
        <g className="aquarium-fish-koi-scales">
          {Array.from({ length: columnCount * rowCount }, (_, index) => {
            const column = index % columnCount
            const row = Math.floor(index / columnCount)
            const x = 87 + column * (148 / Math.max(1, columnCount - 1))
            const y = 82 + row * (38 / Math.max(1, rowCount - 1)) + (column % 2) * 3
            return <path key={`${id}-koi-scale-${index}`} d={`M${x} ${y}q7-7 14 0`} />
          })}
        </g>
      </g>
    )
  }

  if (variant === 'guppy') {
    return (
      <g className="aquarium-fish-guppy-marks">
        <path d="M117 88Q148 75 179 84M116 110Q147 122 179 111" />
        {stage.id !== 'baby' && <><circle cx="143" cy="96" r="3" /><circle cx="164" cy="104" r="2.5" /></>}
      </g>
    )
  }

  if (variant === 'angelfish') {
    const bars = stage.id === 'baby'
      ? ['M160 59Q176 100 160 141']
      : stage.id === 'juvenile'
        ? ['M146 69Q162 100 146 131', 'M184 57Q198 100 184 143']
        : ['M132 76Q148 100 132 124', 'M160 60Q176 100 160 140', 'M188 58Q202 100 188 142', 'M215 70Q225 100 215 130']
    return <g className="aquarium-fish-angel-marks">{bars.map((path) => <path key={`${id}-${path}`} d={path} />)}</g>
  }

  if (variant === 'puffer') {
    const spots = stage.id === 'baby'
      ? [[137, 75], [171, 66], [194, 83]]
      : stage.id === 'juvenile'
        ? [[132, 72], [160, 65], [190, 75], [209, 99], [151, 119]]
        : [[132, 72], [160, 64], [190, 74], [213, 91], [210, 113], [182, 132], [148, 121], [119, 101]]
    return (
      <g className="aquarium-fish-puffer-marks">
        {spots.map(([x, y], index) => <circle key={`${id}-spot-${index}`} cx={x} cy={y} r={index % 2 ? 2.7 : 3.5} />)}
      </g>
    )
  }

  if (variant === 'tang') {
    const count = stage.id === 'baby' ? 1 : stage.id === 'giant' ? 4 : 2
    return (
      <g className="aquarium-fish-tang-marks">
        {Array.from({ length: count }, (_, index) => {
          const x = 116 + index * 13
          return <path key={`${id}-tang-line-${index}`} d={`M${x} 70Q${x + 24} 100 ${x} 130`} />
        })}
      </g>
    )
  }

  if (variant === 'betta') {
    return <g className="aquarium-fish-betta-marks"><path d="M106 88Q145 72 184 85M106 112Q145 128 184 115" /></g>
  }

  if (variant === 'lionfish') {
    const count = stage.id === 'baby' ? 2 : stage.id === 'juvenile' ? 3 : 4
    return (
      <g className="aquarium-fish-lion-marks">
        {Array.from({ length: count }, (_, index) => {
          const x = 99 + index * 27
          return <path key={`${id}-lion-stripe-${index}`} d={`M${x} 78Q${x + 13} 100 ${x} 122`} />
        })}
      </g>
    )
  }

  if (variant === 'seahorse') {
    const plates = stage.id === 'baby' ? 3 : stage.id === 'juvenile' ? 5 : stage.id === 'giant' ? 8 : 6
    return (
      <g className="aquarium-fish-seahorse-marks">
        {Array.from({ length: plates }, (_, index) => (
          <path key={`${id}-plate-${index}`} d={`M${168 - Math.min(index, 3)} ${67 + index * 11}q9 4 18 1`} />
        ))}
      </g>
    )
  }

  if (variant === 'shark') {
    return (
      <g className="aquarium-fish-shark-marks">
        <path className="aquarium-fish-shark-belly" d="M55 103Q99 112 145 109Q197 115 249 103Q230 125 190 129Q118 135 75 118Z" />
        {stage.id !== 'baby' && <path d="M81 91Q130 78 178 88" />}
      </g>
    )
  }

  if (variant === 'arowana') {
    const columnCount = stage.id === 'baby' ? 7 : stage.id === 'giant' ? 14 : 11
    const rowCount = stage.id === 'baby' ? 1 : stage.id === 'juvenile' ? 2 : stage.id === 'giant' ? 4 : 3
    return (
      <g className="aquarium-fish-arowana-scales">
        {Array.from({ length: columnCount * rowCount }, (_, index) => {
          const column = index % columnCount
          const row = Math.floor(index / columnCount)
          const x = 68 + column * (172 / Math.max(1, columnCount - 1))
          const y = 86 + row * (29 / Math.max(1, rowCount - 1)) + (column % 2) * 3
          return <path key={`${id}-scale-${index}`} d={`M${x} ${y}q6-6 12 0`} />
        })}
      </g>
    )
  }

  return null
}

export default function AquariumFishArt({ species, stage, biting = false }) {
  const rawId = useId()
  const id = rawId.replace(/[^a-zA-Z0-9_-]/g, '')
  const variant = species.variant
  const shape = (variant === 'whale' ? WHALE_GROWTH_SHAPE : GROWTH_SHAPE)[stage.id] ?? GROWTH_SHAPE.adult
  const anatomy = speciesAnatomy(variant)
  const isGiant = stage.id === 'giant'
  const palette = { ...species.palette, ...PALETTE_OVERRIDES[variant] }
  const mouth = biting ? BITE_MOUTHS[variant] ?? anatomy.mouth : anatomy.mouth
  const finRays = renderFinRays(variant)
  const tailRays = renderTailRays(variant)
  const bodyCenterX = variant === 'seahorse' ? 195 : 160
  const bodyTransform = `translate(${bodyCenterX} 100) scale(${shape.bodyX} ${shape.bodyY}) translate(-${bodyCenterX} -100)`
  const finTransform = `translate(160 100) scale(1 ${shape.fin}) translate(-160 -100)`
  const tailPivotX = TAIL_PIVOT_X[variant] ?? 76
  const tailTransform = `translate(${tailPivotX} 100) scale(${shape.tail} 1) translate(-${tailPivotX} -100)`
  const pufferSpines = stage.id === 'baby'
    ? 'M107 76l-9-9m31-14-4-12m34 8v-14m27 19 8-13m25 29 13-8'
    : 'M107 74l-15-16m31-8-6-23m34 18 2-25m31 30 12-22m25 42 20-12m-128 77-14 18m48-11-2 25m39-29 13 23m26-47 19 12'

  return (
    <svg
      className={`aquarium-fish-art aquarium-fish-art-${variant} aquarium-fish-stage-${stage.id}${biting ? ' aquarium-fish-biting' : ''}`}
      style={{
        '--fish-scale': stage.scale,
        '--fish-color': palette.body,
        '--fish-accent': palette.accent,
        '--fish-fin': palette.fin,
        '--fish-marking': palette.marking,
      }}
      viewBox={variant === 'seahorse' ? '120 10 160 180' : '0 0 320 200'}
      role="img"
      aria-label={`${species.name}, giai đoạn ${stage.name}`}
    >
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2=".85" y2="1">
          <stop offset="0" stopColor={palette.accent} stopOpacity=".9" />
          <stop offset=".3" stopColor={palette.body} />
          <stop offset="1" stopColor={palette.fin} />
        </linearGradient>
        <linearGradient id={`${id}-fin`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={palette.accent} stopOpacity=".88" />
          <stop offset="1" stopColor={palette.fin} />
        </linearGradient>
        <radialGradient id={`${id}-shine`} cx=".27" cy=".2" r=".85">
          <stop offset="0" stopColor="#fff" stopOpacity=".48" />
          <stop offset=".48" stopColor="#fff" stopOpacity=".1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-body-clip`} clipPathUnits="userSpaceOnUse">
          <path d={anatomy.body} />
        </clipPath>
      </defs>

      {isGiant && <ellipse className="aquarium-fish-prestige-glow" cx="160" cy="100" rx="145" ry="78" />}
      <g className="aquarium-fish-creature" transform={bodyTransform}>
        <g className="aquarium-fish-rear-fins" transform={finTransform}>
          {anatomy.tail && (
            <g transform={tailTransform}>
              <g className="aquarium-fish-tail-motion">
                <path
                  className="aquarium-fish-tail"
                  d={anatomy.tail}
                  fill={variant === 'tang' ? '#4d8fc1' : `url(#${id}-fin)`}
                />
                {tailRays && (
                  <g className={`aquarium-fish-tail-rays aquarium-fish-tail-rays-${variant}`}>
                    {tailRays}
                  </g>
                )}
              </g>
            </g>
          )}
          <path className="aquarium-fish-dorsal-fill" d={anatomy.dorsal} fill={`url(#${id}-fin)`} />
          {anatomy.anal && <path className="aquarium-fish-anal-fin" d={anatomy.anal} fill={`url(#${id}-fin)`} />}
          {anatomy.pelvic && <path className="aquarium-fish-pelvic-fin" d={anatomy.pelvic} fill={`url(#${id}-fin)`} />}
        </g>
        {finRays && (
          <g className={`aquarium-fish-fin-rays aquarium-fish-fin-rays-${variant}`} transform={finTransform}>
            {finRays}
          </g>
        )}

        {variant === 'puffer' && (
          <g className="aquarium-fish-puffer-spines" transform={finTransform}>
            <path d={pufferSpines} />
          </g>
        )}
        {variant === 'lionfish' && (
          <g className="aquarium-fish-lion-rays" transform={finTransform}>
            <path d="M108 84 76 44m46 35-18-55m38 55-3-62m28 62 13-55m14 65 35-34M111 112 77 151m49-35-20 52m41-47v61m27-64 16 50m9-61 33 32" />
          </g>
        )}

        <path className="aquarium-fish-body" d={anatomy.body} fill={`url(#${id}-body)`} />
        <g clipPath={`url(#${id}-body-clip)`}>
          <path className="aquarium-fish-body-shine" d={anatomy.body} fill={`url(#${id}-shine)`} />
          <path className="aquarium-fish-inner-rim" d={anatomy.rim} />
          {renderMarkings(variant, stage, id)}
        </g>
        <path className="aquarium-fish-body-outline" d={anatomy.body} />

        {anatomy.pectoral && <path className="aquarium-fish-pectoral-fin" d={anatomy.pectoral} fill={`url(#${id}-fin)`} />}
        {variant === 'whale' && (
          <path
            className="aquarium-fish-orca-fluke-notch"
            d="M23 70Q39 89 62 96M23 132Q39 113 62 105"
            strokeWidth={stage.id === 'baby' ? 3.6 : 2}
          />
        )}
        {variant === 'shark' && <path className="aquarium-fish-shark-teeth" d="m277 99 5 6 5-6 5 6 5-6" />}
        {variant === 'arowana' && <path className="aquarium-fish-barbels" d="m276 98 17-8m-17 11 18 4" />}
        {variant === 'koi' && <path className="aquarium-fish-barbels" d="m268 98 9-5m-9 8 10 2" />}
        {variant === 'seahorse' && <path className="aquarium-fish-seahorse-crown" d="m174 45-5-13 11 8 5-15 5 15 13-7-7 14" />}
        {variant === 'seahorse' && <path className="aquarium-fish-seahorse-tail-rings" d="M161 130q12 8 23 5m-28 9q13 8 25 4" />}

        {anatomy.gills && <path className="aquarium-fish-gills" d={anatomy.gills} />}
        {variant === 'arowana' && <path className="aquarium-fish-whiskers" d="m278 99 16-5m-16 8 16 5" />}
        {variant !== 'whale' && (
          <ellipse className="aquarium-fish-eye-socket" cx={anatomy.eye[0]} cy={anatomy.eye[1]} rx={shape.eye + 3} ry={shape.eye + 3} />
        )}
        <circle className="aquarium-fish-eye" cx={anatomy.eye[0] + 1} cy={anatomy.eye[1]} r={shape.eye} />
        <circle className="aquarium-fish-eye-glint" cx={anatomy.eye[0] + 3} cy={anatomy.eye[1] - 2} r={Math.max(1.5, shape.eye * 0.3)} />
        <path className={`aquarium-fish-mouth${biting ? ' aquarium-fish-mouth-biting' : ''}`} d={mouth} />
        {variant === 'tang' && <path className="aquarium-fish-tang-scalpel" d="M75 96 58 88m17 16-17 8" />}
      </g>
    </svg>
  )
}
