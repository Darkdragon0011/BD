import React, { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Stars, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'

function RotatingStars() {
  const group = useRef<THREE.Group>(null)
  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.05
  })
  return (
    <group ref={group}>
      <Stars radius={140} depth={80} count={4000} factor={3} fade speed={0.2} />
    </group>
  )
}

export default function StarrySky() {
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#070b14' }}>
      <Canvas camera={{ position: [0, 0, 6], fov: 60 }}>
        <ambientLight intensity={0.3} />
        <pointLight position={[4, 4, 4]} intensity={0.6} />
        <RotatingStars />
        <OrbitControls enablePan={false} enableZoom={false} autoRotate autoRotateSpeed={0.25} />
      </Canvas>
    </div>
  )
}