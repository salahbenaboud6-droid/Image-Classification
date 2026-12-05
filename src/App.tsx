import { useRef, useState } from 'react';
import { SAMPLE_IMAGES } from './data/mlData';
import { ClassifierWorkbench } from './components/ClassifierWorkbench';
import { ConvolutionLab } from './components/ConvolutionLab';
import { CifarBenchmarkSection } from './components/CifarBenchmarkSection';
import { CodeLabSection } from './components/CodeLabSection';

export default function App() {
  const [activeImageSrc, setActiveImageSrc] = useState<string>(SAMPLE_IMAGES[0].src);
  const [activeImageName, setActiveImageName] = useState<string>(SAMPLE_IMAGES[0].title);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSelectImage = (src: string, name: string) => {
    setActiveImageSrc(src);
    setActiveImageName(name);
  };

  const handleHeaderUploadClick = () => {
    const el = document.getElementById('classifier');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
    fileInputRef.current?.click();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#classifier"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            VisionLab CNN
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="Navigation principale"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#classifier"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Classificateur
            </a>
            <a
              href="#convolution"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Filtres CNN
            </a>
            <a
              href="#cifar10"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              CIFAR-10
            </a>
            <a
              href="#code-lab"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Code PyTorch / TF
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleHeaderUploadClick}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Importer une image
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <ClassifierWorkbench
          activeImageSrc={activeImageSrc}
          activeImageName={activeImageName}
          onSelectImage={handleSelectImage}
          fileInputRef={fileInputRef}
        />
        <ConvolutionLab activeImageSrc={activeImageSrc} />
        <CifarBenchmarkSection />
        <CodeLabSection />
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-200 bg-[#F8FAFC] py-6">
        <div className="max-w-[1280px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>VisionLab CNN · Reconnaissance d’objets par réseaux convolutifs</span>
          <span>Référentiel CIFAR-10 · Architectures TensorFlow &amp; PyTorch</span>
        </div>
      </footer>
    </div>
  );
}
