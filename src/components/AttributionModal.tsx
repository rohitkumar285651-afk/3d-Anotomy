import { Info, ShieldAlert, X } from 'lucide-react';
import { useAnatomyStore } from '../store/anatomyStore';

export function AttributionModal() {
  const isAttributionOpen = useAnatomyStore((s) => s.isAttributionOpen);
  const setAttributionOpen = useAnatomyStore((s) => s.setAttributionOpen);

  if (!isAttributionOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="AnatoSphere 3D Data Attribution & Scope"
        className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-950 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30">
              <Info className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                3D Dataset Attribution, Licences & Scope
              </h2>
              <p className="text-[11px] text-slate-400">
                Open-science Creative Commons anatomical meshes and medical literature sources
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAttributionOpen(false)}
            aria-label="Close credits dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="anatomy-scroll flex-1 space-y-4 overflow-y-auto p-5 text-xs text-slate-300">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
            <h3 className="font-semibold text-cyan-300">1. Adult Male Segmented Atlas (3,898 meshes)</h3>
            <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-slate-300">
              <li>
                • <strong>Z-Anatomy (v1.2.0)</strong> — CC BY-SA 4.0, derived from{' '}
                <strong>BodyParts3D</strong> (© DBCLS, CC BY 4.0).
              </li>
              <li>
                • <strong>Brain for Blender</strong> (Cerebral cortex & white matter surfaces) —
                Anderson M. Winkler (brainder.org), CC BY-SA 3.0.
              </li>
              <li>
                • <strong>Cranial Nerves</strong> — adapted in part from University of Dundee CAHID,
                CC BY 4.0.
              </li>
              <li>
                • <strong>Visible Human Male Kidney & Ureter</strong> — Browne K., Schlehlein H.,
                HuBMAP Human Reference Atlas, CC BY 4.0.
              </li>
              <li>
                • <strong>OpenEar Temporal Bone &ldquo;Delta&rdquo;</strong> — Sieber D. et al.,
                Zenodo 4362584, CC BY 4.0.
              </li>
              <li>
                • <strong>Terminologia Anatomica 2 (TA2)</strong> English & Latin nomenclature (CC BY-SA 4.0).
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
            <h3 className="font-semibold text-rose-300">2. Adult Female Reference Organ Set (29 GLBs)</h3>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
              Derived from the <strong>NIH HuBMAP Human Reference Atlas (HRA) 3D Reference Object Library (VH_Female)</strong>{' '}
              (Browne K., Schlehlein H., et al., CC BY 4.0): Female Skin, Pelvis, Vertebrae, Brain, Spinal Cord,
              Heart, Major Vasculature, Lungs, Trachea, Larynx, Main Bronchi, Liver, Gallbladder, Pancreas,
              Spleen, Thymus, Small/Large Intestines, Kidneys, Ureters, Bladder, Uterus, Ovaries, Fallopian Tubes, and Vagina.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
            <h3 className="font-semibold text-slate-100">3. Documented Anatomical Model Scope</h3>
            <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-slate-400">
              <li>
                • <strong>Gastrointestinal boundaries:</strong> Z-Anatomy 1.2.0 terminates at the
                sigmoid colon without a separate rectum mesh and combines the ileum into jejunoileal loops.
              </li>
              <li>
                • <strong>Female musculoskeletal scope:</strong> The HuBMAP Female organ library focuses on
                surface shell, pelvis, vertebral spine, visceral, and female reproductive organs; limb
                bones and skeletal musculature are explored in the Complete Adult Male Atlas.
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-[11px] leading-relaxed text-amber-100">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-amber-300">
              <ShieldAlert className="h-4 w-4" />
              Medical Educational Disclaimer
            </div>
            AnatoSphere 3D is an educational anatomy platform. It is not intended to replace
            professional medical advice, diagnosis, or treatment.
          </div>
        </div>
      </div>
    </div>
  );
}
