import { useAnatomyStore } from './store/anatomyStore';
import { useAtlasDatasets } from './anatomy/AnatomyLayers';
import { Navbar } from './components/Navbar';
import { AnatomyViewer } from './components/AnatomyViewer';
import { CompareModal } from './components/CompareModal';
import { AttributionModal } from './components/AttributionModal';
import { ExplorerLeftPanel, ExplorerRightPanel } from './pages/Explorer';
import { LearningLeftSidebar, LearningRightPanel } from './pages/LearningMode';
import { QuizView } from './pages/QuizView';

export function App() {
  const activeMode = useAnatomyStore((s) => s.activeMode);
  const { maleIndex, femaleManifest, error } = useAtlasDatasets();

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#070b14] text-slate-100 antialiased selection:bg-cyan-500/30 selection:text-cyan-100">
      <Navbar />

      <main className="relative flex min-h-0 flex-1 flex-col md:flex-row">
        {/* Left Navigation Panel */}
        {activeMode === 'explorer' && <ExplorerLeftPanel maleIndex={maleIndex} />}
        {activeMode === 'learning' && <LearningLeftSidebar />}

        {/* Persistent 3D WebGL Atlas Viewport (never unmounts across mode switches) */}
        <AnatomyViewer
          maleIndex={maleIndex}
          femaleManifest={femaleManifest}
          manifestError={error}
        />

        {/* Right Context Panel */}
        {activeMode === 'explorer' && (
          <ExplorerRightPanel maleIndex={maleIndex} femaleManifest={femaleManifest} />
        )}
        {activeMode === 'learning' && <LearningRightPanel />}
        {activeMode === 'quiz' && <QuizView />}
      </main>

      <CompareModal />
      <AttributionModal />
    </div>
  );
}

export default App;
