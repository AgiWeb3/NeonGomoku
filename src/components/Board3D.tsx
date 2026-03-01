import { Canvas, useFrame, extend } from '@react-three/fiber';
import { OrbitControls, Text, Environment, Stars, Sparkles, Trail } from '@react-three/drei';
import { EffectComposer, Bloom, ChromaticAberration } from '@react-three/postprocessing';
import { useGameStore } from '../store';
import { useMemo, useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useSpring, animated, config } from '@react-spring/three';

const BOARD_SIZE = 15;
const CELL_SIZE = 1;
const BOARD_WIDTH = BOARD_SIZE * CELL_SIZE;

function Piece({ x, y, color }: { x: number; y: number; color: 'black' | 'white' }) {
  const px = (x - BOARD_SIZE / 2) * CELL_SIZE + CELL_SIZE / 2;
  const pz = (y - BOARD_SIZE / 2) * CELL_SIZE + CELL_SIZE / 2;

  const { position, scale, opacity } = useSpring({
    from: { position: [px, 10, pz], scale: 0, opacity: 0 },
    to: { position: [px, 0.2, pz], scale: 1, opacity: 1 },
    config: { tension: 120, friction: 14 }
  });

  const isBlack = color === 'black';
  const neonColor = isBlack ? '#06b6d4' : '#a855f7'; // Cyan vs Purple

  return (
    <animated.group position={position as any} scale={scale as any}>
      {/* Core Piece */}
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.4, 0.4, 0.2, 32]} />
        <meshPhysicalMaterial
          color={isBlack ? '#111' : '#fff'}
          emissive={neonColor}
          emissiveIntensity={2}
          metalness={0.9}
          roughness={0.1}
          clearcoat={1}
        />
      </mesh>
      
      {/* Inner Glow Ring */}
      <mesh position={[0, 0.11, 0]} rotation={[-Math.PI/2, 0, 0]}>
        <ringGeometry args={[0.2, 0.25, 32]} />
        <meshBasicMaterial color={neonColor} toneMapped={false} />
      </mesh>

      {/* Outer Energy Field */}
      <mesh position={[0, -0.05, 0]}>
        <cylinderGeometry args={[0.5, 0.5, 0.05, 32]} />
        <meshBasicMaterial color={neonColor} transparent opacity={0.3} toneMapped={false} />
      </mesh>

      {/* Vertical Beam on Spawn */}
      <animated.mesh position={[0, 5, 0]} scale-y={scale.to(s => (1-s)*20)}>
        <cylinderGeometry args={[0.05, 0.05, 10, 8]} />
        <meshBasicMaterial color={neonColor} transparent opacity={0.5} toneMapped={false} />
      </animated.mesh>
    </animated.group>
  );
}

function NeonGrid({ onClick }: { onClick: (x: number, y: number) => void }) {
  const [hovered, setHovered] = useState<{x: number, y: number} | null>(null);
  const gridRef = useRef<THREE.LineSegments>(null);

  useFrame(({ clock }) => {
    if (gridRef.current) {
      // Pulse effect for grid
      const t = clock.getElapsedTime();
      (gridRef.current.material as THREE.LineBasicMaterial).opacity = 0.3 + Math.sin(t) * 0.1;
    }
  });

  return (
    <group>
      {/* Main Neon Grid */}
      <gridHelper 
        ref={gridRef}
        args={[BOARD_WIDTH, BOARD_SIZE, 0x06b6d4, 0xa855f7]} 
        position={[0, 0.02, 0]} 
      >
        <lineBasicMaterial attach="material" color="#4f46e5" transparent opacity={0.4} toneMapped={false} />
      </gridHelper>

      {/* Interactive Plane */}
      <mesh 
        rotation={[-Math.PI / 2, 0, 0]} 
        position={[0, 0.01, 0]}
        onPointerMove={(e) => {
          const x = Math.floor((e.point.x + BOARD_WIDTH / 2) / CELL_SIZE);
          const y = Math.floor((e.point.z + BOARD_WIDTH / 2) / CELL_SIZE);
          if (x >= 0 && x < BOARD_SIZE && y >= 0 && y < BOARD_SIZE) {
            setHovered({ x, y });
          } else {
            setHovered(null);
          }
        }}
        onClick={(e) => {
          e.stopPropagation();
          const x = Math.floor((e.point.x + BOARD_WIDTH / 2) / CELL_SIZE);
          const y = Math.floor((e.point.z + BOARD_WIDTH / 2) / CELL_SIZE);
          if (x >= 0 && x < BOARD_SIZE && y >= 0 && y < BOARD_SIZE) {
            onClick(x, y);
          }
        }}
      >
        <planeGeometry args={[BOARD_WIDTH, BOARD_WIDTH]} />
        <meshBasicMaterial visible={false} />
      </mesh>

      {/* Hover Cursor */}
      {hovered && (
        <group position={[
          (hovered.x - BOARD_SIZE / 2) * CELL_SIZE + CELL_SIZE / 2,
          0.05,
          (hovered.y - BOARD_SIZE / 2) * CELL_SIZE + CELL_SIZE / 2
        ]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.3, 0.4, 32]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
          <pointLight color="#ffffff" intensity={2} distance={2} />
        </group>
      )}
    </group>
  );
}

export default function Board3D() {
  const { board, makeMove, viewMode, pendingMove, setPendingMove, confirmMove, currentTurn, player, gameStatus } = useGameStore();
  const is2D = viewMode === '2d';

  // Handle click: if touch device, set pending; if mouse, just move (or pending too for consistency)
  // For "Perfect Touch Support", we should default to Pending -> Confirm workflow on all devices 
  // OR detect input type. Let's use a hybrid: 
  // Click empty cell -> Set Pending. 
  // Click Pending cell -> Confirm.
  const handleCellClick = (x: number, y: number) => {
    if (gameStatus !== 'playing') return;
    if (currentTurn !== player?.id) return;
    if (board[`${x},${y}`]) return;

    if (pendingMove && pendingMove.x === x && pendingMove.y === y) {
      confirmMove();
    } else {
      setPendingMove({ x, y });
    }
  };

  return (
    <div className="w-full h-full absolute inset-0 bg-black">
      <Canvas 
        shadows 
        dpr={[1, 2]} // Optimize for mobile high-DPI screens
        camera={{ position: [0, 15, 10], fov: 45 }} 
        gl={{ antialias: false }}
      >
        <color attach="background" args={['#030014']} />
        
        {/* Post Processing */}
        <EffectComposer disableNormalPass>
          <Bloom luminanceThreshold={1} mipmapBlur intensity={1.5} radius={0.6} />
          <ChromaticAberration offset={[0.002, 0.002] as any} />
        </EffectComposer>

        {/* Lighting */}
        <ambientLight intensity={0.2} />
        <pointLight position={[10, 10, 10]} intensity={1} color="#06b6d4" />
        <pointLight position={[-10, 10, -10]} intensity={1} color="#a855f7" />

        {/* Environment */}
        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
        <Sparkles count={100} scale={20} size={2} speed={0.4} opacity={0.5} color="#4f46e5" />

        {/* Board Base */}
        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]}>
          <boxGeometry args={[BOARD_WIDTH + 0.5, BOARD_WIDTH + 0.5, 0.2]} />
          <meshStandardMaterial 
            color="#000000" 
            roughness={0.2} 
            metalness={0.8}
          />
        </mesh>
        
        {/* Glowing Border */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]}>
           <boxGeometry args={[BOARD_WIDTH + 0.6, BOARD_WIDTH + 0.6, 0.1]} />
           <meshBasicMaterial color="#06b6d4" toneMapped={false} />
        </mesh>

        <NeonGrid onClick={handleCellClick} />

        {/* Pieces */}
        {Object.entries(board).map(([key, color]) => {
          const [x, y] = key.split(',').map(Number);
          return <Piece key={key} x={x} y={y} color={color} />;
        })}

        {/* Pending Move Indicator */}
        {pendingMove && (
          <group position={[
            (pendingMove.x - BOARD_SIZE / 2) * CELL_SIZE + CELL_SIZE / 2,
            0.2,
            (pendingMove.y - BOARD_SIZE / 2) * CELL_SIZE + CELL_SIZE / 2
          ]}>
             {/* Ghost Piece */}
            <mesh>
              <cylinderGeometry args={[0.4, 0.4, 0.2, 32]} />
              <meshBasicMaterial 
                color={player?.color === 'black' ? '#06b6d4' : '#a855f7'} 
                transparent 
                opacity={0.5} 
              />
            </mesh>
            {/* Target Reticle */}
            <mesh rotation={[-Math.PI/2, 0, 0]} position={[0, 0.2, 0]}>
              <ringGeometry args={[0.3, 0.4, 32]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            {/* Vertical Beam */}
            <mesh position={[0, 5, 0]}>
               <cylinderGeometry args={[0.02, 0.02, 10, 8]} />
               <meshBasicMaterial color="#ffffff" transparent opacity={0.2} />
            </mesh>
          </group>
        )}

        {/* Controls */}
        <OrbitControls 
          enableRotate={!is2D} 
          enableZoom={true}
          maxPolarAngle={is2D ? 0 : Math.PI / 2.2}
          minPolarAngle={is2D ? 0 : 0}
          target={[0, 0, 0]}
          makeDefault // Important for event handling priority
        />
        
        <CameraController mode={viewMode} />
      </Canvas>
    </div>
  );
}

function CameraController({ mode }: { mode: '2d' | '2.5d' | '3d' }) {
  useFrame((state) => {
    const step = 0.05;
    const targetPos = new THREE.Vector3();
    
    if (mode === '2d') {
      targetPos.set(0, 22, 0);
    } else if (mode === '2.5d') {
      targetPos.set(0, 15, 12);
    } else {
      return; 
    }
    
    state.camera.position.lerp(targetPos, step);
    state.camera.lookAt(0, 0, 0);
  });
  return null;
}
