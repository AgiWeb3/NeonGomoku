import { useEffect } from 'react';
import Board3D from './components/Board3D';
import UI from './components/UI';
import { useGameStore } from './store';

export default function App() {
  const initSocket = useGameStore((state) => state.initSocket);

  useEffect(() => {
    initSocket();
  }, [initSocket]);

  return (
    <div className="w-full h-screen bg-black overflow-hidden relative select-none">
      <Board3D />
      <UI />
    </div>
  );
}
