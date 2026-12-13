import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import ManualRecipeForm, { type ManualFormData } from '../../../components/addRecipeModal/ManualRecipeForm';
import { createRecipeFormData } from '../../../components/addRecipeModal/recipeForm';

/**
 * „Selbst schreiben“ im Labor: echtes ManualRecipeForm, Hülle kopiert aus components/AddRecipeModal.tsx
 * (Stand 13.11.2026). Das echte Modal braucht Login und Convex, darum lokaler Zustand; Bild und Speichern
 * zeigen nur einen Hinweis.
 */
const ManualV0: React.FC<{ categories: string[]; onClose: () => void; onLab: (what: string) => void }> = ({ categories, onClose, onLab }) => {
  const [formData, setFormData] = useState<ManualFormData>(() => ({ ...createRecipeFormData(null, ''), category: categories[0] ?? 'Sonstiges' }));
  const [isNewCategoryMode, setIsNewCategoryMode] = useState(false);
  const [isImageActionMenuOpen, setIsImageActionMenuOpen] = useState(false);
  const [isImageEditorOpen, setIsImageEditorOpen] = useState(false);
  const recipeImageInputRef = useRef<HTMLInputElement>(null);
  const imageActionMenuRef = useRef<HTMLDivElement>(null);

  return createPortal(
    <div className="kb-pad fixed inset-0 z-[60] flex flex-col bg-background-light font-display text-[#15241b] slide-up-enter" role="dialog" aria-modal="true" aria-label="Rezept schreiben">
      <div className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col">
        <header className="flex flex-none items-center gap-3 px-4 pb-3" style={{ paddingTop: 'calc(var(--safe-area-inset-top, 0px) + 0.75rem)' }}>
          <h2 className="flex-1 text-[22px] font-extrabold tracking-[-0.015em]">Rezept schreiben</h2>
          <button type="button" onClick={onClose} aria-label="Schließen" className="flex size-10 items-center justify-center rounded-full bg-white shadow-sm active:scale-95">
            <X size={20} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6">
          <ManualRecipeForm
            formData={formData}
            setFormData={setFormData}
            existingCategories={categories}
            isNewCategoryMode={isNewCategoryMode}
            setIsNewCategoryMode={setIsNewCategoryMode}
            recipeImagePreviewUrl={null}
            recipeImageStorageId={null}
            recipeImageInputRef={recipeImageInputRef}
            isImageActionMenuOpen={isImageActionMenuOpen}
            setIsImageActionMenuOpen={setIsImageActionMenuOpen}
            imageActionMenuRef={imageActionMenuRef}
            openRecipeImagePicker={() => onLab('Hier öffnet sich die Bildauswahl.')}
            handleGenerateAiImage={() => onLab('Hier erstellt die KI ein Bild.')}
            handleRecipeImageSelect={() => undefined}
            isUploadingRecipeImage={false}
            isGeneratingAiImage={false}
            aiImageGenerationStage="idle"
            isSaving={false}
            isImageEditorOpen={isImageEditorOpen}
            setIsImageEditorOpen={setIsImageEditorOpen}
            handleImageEditorApply={() => setIsImageEditorOpen(false)}
            handleImageEditorCancel={() => setIsImageEditorOpen(false)}
          />
        </div>

        <footer className="kb-hide flex flex-none gap-3 border-t border-black/[0.05] bg-white px-4 pt-3" style={{ paddingBottom: 'calc(var(--safe-area-inset-bottom, 0px) + 0.75rem)' }}>
          <button type="button" onClick={onClose} className="h-12 flex-1 rounded-full bg-background-light text-[15px] font-bold active:scale-[0.98]">
            Abbrechen
          </button>
          <button
            type="button"
            onClick={() => onLab('Hier würde das Rezept gespeichert.')}
            disabled={!formData.title.trim()}
            className="h-12 flex-[1.4] rounded-full bg-[#2f5d46] text-[15px] font-bold text-white transition-colors active:scale-[0.98] disabled:bg-[#a9c2b3]"
          >
            Rezept speichern
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
};

export default ManualV0;
