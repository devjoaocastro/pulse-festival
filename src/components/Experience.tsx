import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import {
  Environment,
  Float,
  Html,
  Lightformer,
  RoundedBox,
  Sparkles,
  useCursor,
  useScroll,
} from '@react-three/drei'
import { EffectComposer, Bloom, Noise, Vignette } from '@react-three/postprocessing'
import { easing } from '../lib/easing'
import { PAGES, setScrollEl } from '../scrollBus'

const UV = '#8b2fff'
const MAGENTA = '#ff2fb3'
const LASER = '#39ff88'
const NEON = [UV, MAGENTA, LASER]

/* ------------------------------------------------------------------ */
/* Section wrapper — fades/scales/rotates its content as it enters     */
/* and leaves the viewport while we scroll through the 3D world.       */
/* ------------------------------------------------------------------ */

function Section({ index, z = 0, children }: { index: number; z?: number; children: ReactNode }) {
  const inner = useRef<THREE.Group>(null!)
  const scroll = useScroll()
  const vh = useThree((s) => s.viewport.height)

  useFrame((_, delta) => {
    const progress = scroll.offset * (PAGES - 1) - index // 0 when section centered
    const visibility = Math.max(0, 1 - Math.abs(progress)) // 1 visible → 0 offscreen
    easing.damp3(inner.current.scale, 0.75 + visibility * 0.25, 0.2, delta)
    inner.current.rotation.y = progress * 0.3
    inner.current.position.z = z - (1 - visibility) * 1.8
  })

  return (
    <group position={[0, -index * vh, 0]}>
      <group ref={inner}>{children}</group>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* EqualizerArena — instanced boxes in a radial arena layout, waving   */
/* in layered sine patterns. Scroll velocity boosts the amplitude so   */
/* the arena "reacts" to how hard you ride the page.                   */
/* ------------------------------------------------------------------ */

function EqualizerArena() {
  const mesh = useRef<THREE.InstancedMesh>(null!)
  const scroll = useScroll()
  const prevOffset = useRef(0)
  const boost = useRef(0)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const bars = useMemo(() => {
    const list: { x: number; z: number; phase: number; speed: number }[] = []
    for (let ring = 0; ring < 5; ring++) {
      const radius = 3.4 + ring * 1.15
      const count = 20 + ring * 10
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2
        list.push({
          x: Math.cos(a) * radius,
          z: Math.sin(a) * radius,
          phase: a * 3 + ring * 1.7,
          speed: 1.6 + ring * 0.35,
        })
      }
    }
    return list
  }, [])

  useEffect(() => {
    const c = new THREE.Color()
    bars.forEach((_, i) => mesh.current.setColorAt(i, c.set(NEON[i % 3])))
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
  }, [bars])

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    // pseudo audio-reactivity: scroll velocity drives the master gain
    const vel = Math.abs(scroll.offset - prevOffset.current) / Math.max(delta, 1e-4)
    prevOffset.current = scroll.offset
    boost.current = THREE.MathUtils.damp(boost.current, Math.min(vel * 8, 2.4), 3, delta)
    const amp = 1 + boost.current

    for (let i = 0; i < bars.length; i++) {
      const b = bars[i]
      const wave =
        Math.sin(t * b.speed + b.phase) * 0.5 +
        Math.sin(t * 3.7 + b.phase * 2.3) * 0.3 +
        Math.sin(t * 0.9 + b.x * 0.5) * 0.2
      const h = 0.35 + (wave * 0.5 + 0.5) * 2.3 * amp
      dummy.position.set(b.x, -3.1 + h / 2, b.z)
      dummy.scale.set(0.16, h, 0.16)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(i, dummy.matrix)
    }
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, bars.length]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  )
}

/* ------------------------------------------------------------------ */
/* Crowd — instanced dots bobbing at different phases on the arena     */
/* floor, like heads in the pit.                                       */
/* ------------------------------------------------------------------ */

function Crowd({ count = 220 }: { count?: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null!)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const people = useMemo(() => {
    const list: { x: number; z: number; phase: number; speed: number }[] = []
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2
      const r = 0.7 + Math.random() * 2.4
      list.push({
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        phase: Math.random() * Math.PI * 2,
        speed: 1.4 + Math.random() * 1.8,
      })
    }
    return list
  }, [count])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    for (let i = 0; i < people.length; i++) {
      const p = people[i]
      dummy.position.set(p.x, -3 + Math.abs(Math.sin(t * p.speed + p.phase)) * 0.24, p.z)
      dummy.scale.setScalar(0.09)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(i, dummy.matrix)
    }
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshStandardMaterial color="#1b1230" emissive={UV} emissiveIntensity={0.4} roughness={0.6} />
    </instancedMesh>
  )
}

/* ------------------------------------------------------------------ */
/* Strobe — pulsing point light. Pulse rate fixed at 1.4 Hz, well      */
/* below seizure-risk frequencies (spec: max 2 Hz).                    */
/* ------------------------------------------------------------------ */

function Strobe({ position, color }: { position: [number, number, number]; color: string }) {
  const light = useRef<THREE.PointLight>(null!)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const pulse = Math.pow(Math.max(0, Math.sin(t * Math.PI * 2 * 1.4)), 6)
    light.current.intensity = 18 + pulse * 70
  })

  return <pointLight ref={light} position={position} color={color} distance={26} intensity={18} />
}

/* ------------------------------------------------------------------ */
/* LaserTower — a mast with a sweeping head that fans four long thin   */
/* emissive beams, color-cycling UV → magenta → laser green.           */
/* ------------------------------------------------------------------ */

function LaserTower({
  position,
  dir = 1,
  seed = 0,
}: {
  position: [number, number, number]
  dir?: number
  seed?: number
}) {
  const head = useRef<THREE.Group>(null!)

  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(UV),
        transparent: true,
        opacity: 0.8,
        toneMapped: false,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [],
  )
  useEffect(() => () => mat.dispose(), [mat])

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime + seed
    head.current.rotation.z = Math.sin(t * 0.5) * 0.85 * dir
    head.current.rotation.y = Math.sin(t * 0.31) * 0.55
    // color cycle: hold each neon for ~2.4s, damp between them
    easing.dampC(mat.color, NEON[Math.floor((t * 0.42) % 3)], 0.45, delta)
  })

  const fan = [-0.24, -0.08, 0.08, 0.24]

  return (
    <group position={position}>
      {/* mast */}
      <mesh position={[0, 1.1, 0]}>
        <boxGeometry args={[0.3, 2.4, 0.3]} />
        <meshStandardMaterial color="#160e29" metalness={0.85} roughness={0.35} />
      </mesh>
      {/* sweeping head + beam fan */}
      <group ref={head} position={[0, 2.4, 0]}>
        <mesh>
          <boxGeometry args={[0.52, 0.4, 0.52]} />
          <meshStandardMaterial color="#1d1335" metalness={0.9} roughness={0.3} />
        </mesh>
        {fan.map((a) => (
          <group key={a} rotation={[0, 0, a]}>
            <mesh position={[0, 9, 0]} material={mat}>
              <boxGeometry args={[0.045, 18, 0.045]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* MirrorBall — flat-shaded icosahedron, full metal, descending        */
/* through the lineup section and throwing sparkles.                   */
/* ------------------------------------------------------------------ */

function MirrorBall() {
  const group = useRef<THREE.Group>(null!)
  const ball = useRef<THREE.Mesh>(null!)
  const scroll = useScroll()

  useFrame((_, delta) => {
    ball.current.rotation.y += delta * 0.45
    // descend as the lineup section scrolls through
    const progress = scroll.offset * (PAGES - 1) - 2 // 0 when lineup is centered
    const targetY = 2.8 - THREE.MathUtils.clamp(progress, -1, 1) * 2.3
    easing.damp(group.current.position, 'y', targetY, 0.3, delta)
  })

  return (
    <group ref={group} position={[0, 2.8, -3.5]}>
      {/* hanging cable */}
      <mesh position={[0, 5, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 10, 6]} />
        <meshBasicMaterial color="#2a1b3f" />
      </mesh>
      <mesh ref={ball}>
        <icosahedronGeometry args={[1.2, 1]} />
        <meshStandardMaterial
          color="#cfd0ff"
          metalness={1}
          roughness={0.08}
          flatShading
          emissive="#4a3bcf"
          emissiveIntensity={0.18}
        />
      </mesh>
      <Sparkles count={80} scale={5.5} size={4} speed={0.45} color="#ff9df0" opacity={0.85} />
      <pointLight intensity={24} distance={14} color="#ffffff" />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Truss + StageArch — box-built stage rigging frame the camera        */
/* passes under between the lineup and the stages.                     */
/* ------------------------------------------------------------------ */

function Truss({
  length,
  position,
  rotation = [0, 0, 0],
}: {
  length: number
  position: [number, number, number]
  rotation?: [number, number, number]
}) {
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#241640',
        metalness: 0.9,
        roughness: 0.32,
        emissive: '#1a0f33',
        emissiveIntensity: 0.5,
      }),
    [],
  )
  useEffect(() => () => mat.dispose(), [mat])

  const diagonals = useMemo(() => {
    const segs = Math.max(2, Math.round(length / 0.7))
    const list: { x: number; tilt: number }[] = []
    for (let i = 0; i < segs; i++) {
      list.push({ x: -length / 2 + (i + 0.5) * (length / segs), tilt: i % 2 === 0 ? 0.7 : -0.7 })
    }
    return list
  }, [length])

  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.25, 0]} material={mat}>
        <boxGeometry args={[length, 0.07, 0.07]} />
      </mesh>
      <mesh position={[0, -0.25, 0]} material={mat}>
        <boxGeometry args={[length, 0.07, 0.07]} />
      </mesh>
      {diagonals.map((d, i) => (
        <mesh key={i} position={[d.x, 0, 0]} rotation={[0, 0, d.tilt]} material={mat}>
          <boxGeometry args={[0.05, 0.62, 0.05]} />
        </mesh>
      ))}
    </group>
  )
}

function StageArch({ y }: { y: number }) {
  return (
    <group position={[0, y, 4]}>
      <Truss length={12.5} position={[0, 2.6, 0]} />
      <Truss length={6.5} position={[-6.1, -0.6, 0]} rotation={[0, 0, Math.PI / 2]} />
      <Truss length={6.5} position={[6.1, -0.6, 0]} rotation={[0, 0, Math.PI / 2]} />
      {/* par cans glowing along the beam */}
      {[-4.5, -2.25, 0, 2.25, 4.5].map((x, i) => (
        <mesh key={x} position={[x, 2.25, 0]}>
          <boxGeometry args={[0.18, 0.24, 0.18]} />
          <meshBasicMaterial color={NEON[i % 3]} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* StagePylon — a glowing portal per stage with an Html label.         */
/* HTML labels ignore fog/depth — only show them while the Stages      */
/* section (page 3) is on screen, fading in/out with the scroll.       */
/* ------------------------------------------------------------------ */

function StagePylon({
  position,
  name,
  line,
  color,
}: {
  position: [number, number, number]
  name: string
  line: string
  color: string
}) {
  const group = useRef<THREE.Group>(null!)
  const label = useRef<HTMLDivElement>(null)
  const scroll = useScroll()
  const [hovered, setHovered] = useState(false)
  useCursor(hovered)

  useFrame((_, delta) => {
    easing.damp3(group.current.scale, hovered ? 1.16 : 1, 0.18, delta)

    if (label.current) {
      const sec = scroll.offset * (PAGES - 1)
      const visibility = Math.max(0, 1 - Math.abs(sec - 3) * 1.6)
      label.current.style.opacity = visibility.toFixed(3)
      label.current.style.display = visibility < 0.04 ? 'none' : ''
    }
  })

  const frameMat = (
    <meshStandardMaterial color="#1a1030" metalness={0.85} roughness={0.3} emissive={color} emissiveIntensity={0.4} />
  )

  return (
    <group
      ref={group}
      position={position}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* deck */}
      <mesh position={[0, -1.35, 0]}>
        <boxGeometry args={[2.5, 0.25, 1.4]} />
        <meshStandardMaterial color="#150d26" metalness={0.7} roughness={0.4} />
      </mesh>
      {/* portal frame */}
      <mesh position={[-1.08, 0, 0]}>
        <boxGeometry args={[0.12, 2.5, 0.12]} />
        {frameMat}
      </mesh>
      <mesh position={[1.08, 0, 0]}>
        <boxGeometry args={[0.12, 2.5, 0.12]} />
        {frameMat}
      </mesh>
      <mesh position={[0, 1.25, 0]}>
        <boxGeometry args={[2.3, 0.12, 0.12]} />
        {frameMat}
      </mesh>
      {/* glow screen */}
      <mesh position={[0, 0, -0.12]}>
        <planeGeometry args={[2.04, 2.3]} />
        <meshBasicMaterial color={color} transparent opacity={hovered ? 0.55 : 0.28} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 0.4, 1.4]} intensity={hovered ? 16 : 7} distance={9} color={color} />
      {/* label — portal into scroll.fixed: the default target is the scrolled
          element, which shifts the label offscreen by scrollTop on pages > 0 */}
      <Html center position={[0, 2.1, 0]} className="pin-html" zIndexRange={[20, 0]} portal={{ current: scroll.fixed }}>
        <div
          ref={label}
          className={`stage-label ${hovered ? 'stage-label--hot' : ''}`}
          style={{ opacity: 0, display: 'none' }}
        >
          <strong style={{ color }}>{name}</strong>
          <span>{line}</span>
        </div>
      </Html>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* ExperienceShape — floating primitives that grow and spin on hover   */
/* (camping / food / yoga / silent disco totems).                      */
/* ------------------------------------------------------------------ */

function ExperienceShape({
  position,
  color,
  children,
}: {
  position: [number, number, number]
  color: string
  children: ReactNode
}) {
  const mesh = useRef<THREE.Mesh>(null!)
  const mat = useRef<THREE.MeshStandardMaterial>(null!)
  const [hovered, setHovered] = useState(false)
  useCursor(hovered)

  useFrame((_, delta) => {
    mesh.current.rotation.x += delta * (hovered ? 1.8 : 0.4)
    mesh.current.rotation.y += delta * (hovered ? 2.4 : 0.55)
    easing.damp3(mesh.current.scale, hovered ? 1.35 : 1, 0.18, delta)
    easing.damp(mat.current, 'emissiveIntensity', hovered ? 1.2 : 0.35, 0.2, delta)
  })

  return (
    <Float speed={1.8} rotationIntensity={0.3} floatIntensity={0.7}>
      <mesh
        ref={mesh}
        position={position}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
      >
        {children}
        <meshStandardMaterial
          ref={mat}
          color={color}
          emissive={color}
          emissiveIntensity={0.35}
          metalness={0.75}
          roughness={0.2}
        />
      </mesh>
    </Float>
  )
}

/* ------------------------------------------------------------------ */
/* TicketSlab — neon-edged slabs floating behind the pricing cards.    */
/* ------------------------------------------------------------------ */

function TicketSlab({
  position,
  rotationY,
  color,
}: {
  position: [number, number, number]
  rotationY: number
  color: string
}) {
  return (
    <Float speed={1.7} rotationIntensity={0.25} floatIntensity={0.5}>
      <group position={position} rotation={[0, rotationY, 0]}>
        <RoundedBox args={[1.9, 3, 0.1]} radius={0.06} smoothness={4}>
          <meshStandardMaterial
            color="#120a22"
            metalness={0.8}
            roughness={0.3}
            emissive={color}
            emissiveIntensity={0.16}
          />
        </RoundedBox>
        {/* neon perforation line */}
        <mesh position={[0, 0.85, 0.06]}>
          <planeGeometry args={[1.66, 0.05]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
        <mesh position={[0, -1.2, 0.06]}>
          <planeGeometry args={[1.2, 0.05]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      </group>
    </Float>
  )
}

/* ------------------------------------------------------------------ */
/* Experience root — camera rig + sections + lights + post FX          */
/* ------------------------------------------------------------------ */

export default function Experience() {
  const scroll = useScroll()
  const vh = useThree((s) => s.viewport.height)
  const vw = useThree((s) => s.viewport.width)
  const lightRig = useRef<THREE.Group>(null!)

  useEffect(() => {
    setScrollEl(scroll.el)
  }, [scroll.el])

  useFrame((state, delta) => {
    const o = scroll.offset
    const y = -o * vh * (PAGES - 1)
    // travel down the festival + mouse parallax
    easing.damp3(state.camera.position, [state.pointer.x * 0.7, y - state.pointer.y * 0.35, 10], 0.26, delta)
    state.camera.lookAt(0, y, 0)
    if (lightRig.current) lightRig.current.position.y = y
    // feed the DOM progress bar
    document.documentElement.style.setProperty('--scroll', o.toFixed(4))
  })

  const x = (f: number) => vw * f

  return (
    <>
      <ambientLight intensity={0.28} />
      <group ref={lightRig}>
        <pointLight position={[6, 2, 6]} intensity={55} color={UV} />
        <pointLight position={[-6, -2, 4]} intensity={42} color={MAGENTA} />
      </group>

      {/* studio-style reflections without any network fetch */}
      <Environment resolution={64}>
        <group rotation={[-Math.PI / 3, 0, 0]}>
          <Lightformer intensity={4} rotation-x={Math.PI / 2} position={[0, 5, -9]} scale={[10, 10, 1]} />
          <Lightformer color={UV} intensity={2} position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[20, 1, 1]} />
          <Lightformer color={MAGENTA} intensity={2} position={[10, 1, 0]} rotation-y={-Math.PI / 2} scale={[20, 1, 1]} />
          <Lightformer color={LASER} intensity={1.4} position={[0, -3, 6]} rotation-x={-Math.PI / 2} scale={[14, 1, 1]} />
        </group>
      </Environment>

      {/* ambient haze across the whole scroll length */}
      <Sparkles
        count={280}
        scale={[vw * 1.6, vh * PAGES, 10]}
        position={[0, (-vh * (PAGES - 1)) / 2, -2]}
        size={1.6}
        speed={0.25}
        color="#b27bff"
        opacity={0.5}
      />

      {/* stage truss arch the camera passes under (between lineup & stages) */}
      <StageArch y={-2.55 * vh} />

      {/* 0 — Hero: equalizer arena + crowd in the pit */}
      <Section index={0}>
        <EqualizerArena />
        <Crowd />
        <Strobe position={[0, 3, 0]} color={UV} />
        <Sparkles count={110} scale={[10, 6, 10]} size={2.2} speed={0.3} color={UV} opacity={0.55} />
      </Section>

      {/* 1 — Manifesto: laser towers sweeping over the river */}
      <Section index={1}>
        <LaserTower position={[x(0.27), -2.8, -3]} seed={0} />
        <LaserTower position={[x(0.13), -3.1, -5.5]} dir={-1} seed={2.6} />
        <Strobe position={[x(0.2), 2, 1]} color={MAGENTA} />
      </Section>

      {/* 2 — Lineup: the mirror ball descends */}
      <Section index={2}>
        <MirrorBall />
        <Strobe position={[0, 1.5, 2]} color={MAGENTA} />
      </Section>

      {/* 3 — Stages: three glowing portals with labels */}
      <Section index={3}>
        <StagePylon position={[-x(0.24), -0.4, -1.5]} name="PULSE" line="Main · 45 000" color={UV} />
        <StagePylon position={[0, -0.2, -2.5]} name="DRIFT" line="Riverside · 12 000" color={MAGENTA} />
        <StagePylon position={[x(0.24), -0.4, -1.5]} name="VOID" line="Warehouse · 6 000" color={LASER} />
      </Section>

      {/* 4 — Experience: four glowing totems */}
      <Section index={4}>
        <ExperienceShape position={[-x(0.3), 1.5, -1]} color={LASER}>
          <coneGeometry args={[0.7, 1.1, 4]} />
        </ExperienceShape>
        <ExperienceShape position={[x(0.3), 1.5, -1]} color={MAGENTA}>
          <torusGeometry args={[0.55, 0.2, 32, 64]} />
        </ExperienceShape>
        <ExperienceShape position={[-x(0.3), -1.5, -1]} color={UV}>
          <octahedronGeometry args={[0.75, 0]} />
        </ExperienceShape>
        <ExperienceShape position={[x(0.3), -1.5, -1]} color="#ffd23f">
          <icosahedronGeometry args={[0.7, 0]} />
        </ExperienceShape>
      </Section>

      {/* 5 — Tickets: neon slabs behind the pricing cards */}
      <Section index={5} z={-2.5}>
        <TicketSlab position={[-x(0.3), 0.2, 0]} rotationY={0.4} color={UV} />
        <TicketSlab position={[0, 0.4, -1]} rotationY={0} color={MAGENTA} />
        <TicketSlab position={[x(0.3), 0.2, 0]} rotationY={-0.4} color={LASER} />
        <Sparkles count={90} scale={[10, 6, 6]} size={2} speed={0.3} color={MAGENTA} opacity={0.6} />
      </Section>

      {/* 6 — Footer: laser finale */}
      <Section index={6}>
        <LaserTower position={[-4.6, -3.6, -2]} dir={-1} seed={3.4} />
        <LaserTower position={[4.6, -3.6, -2]} seed={7.1} />
        <Sparkles count={170} scale={[12, 7, 8]} size={2.6} speed={0.5} color={MAGENTA} opacity={0.7} />
        <Strobe position={[0, 2, 2]} color={LASER} />
      </Section>

      <EffectComposer>
        <Bloom intensity={0.95} luminanceThreshold={0.22} luminanceSmoothing={0.65} mipmapBlur />
        <Noise opacity={0.06} />
        <Vignette offset={0.15} darkness={0.88} />
      </EffectComposer>
    </>
  )
}
