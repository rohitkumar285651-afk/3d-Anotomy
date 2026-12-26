import type { FemaleManifest } from '../types/anatomy';
import type { MaleIndex } from '../utils/anatomyMapping';
import { Sidebar } from '../components/Sidebar';
import { InformationPanel } from '../components/InformationPanel';

interface ExplorerPanelsProps {
  maleIndex: MaleIndex | null;
  femaleManifest: FemaleManifest | null;
}

export function ExplorerLeftPanel({ maleIndex }: { maleIndex: MaleIndex | null }) {
  return <Sidebar maleIndex={maleIndex} />;
}

export function ExplorerRightPanel({ maleIndex, femaleManifest }: ExplorerPanelsProps) {
  return <InformationPanel maleIndex={maleIndex} femaleManifest={femaleManifest} />;
}
