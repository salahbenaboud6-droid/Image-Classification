import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Grid3X3,
  Layers,
  Loader2,
  RefreshCw,
  Upload,
} from 'lucide-react';
import {
  BACKBONE_OPTIONS,
  CIFAR10_CLASSES,
  SAMPLE_IMAGES,
  type SampleImage,
} from '../data/mlData';

export interface ClassificationPrediction {
  label: string;
  probability: number;
}

export interface VisualFeatureCue {
  layer: string;
  cue: string;
  activation: number;
}

export interface ClassificationResult {
  mode: 'cifar10' | 'transfer';
  backbone: string;
  topLabel: string;
  detectedObject: string;
  confidence: number;
  predictions: ClassificationPrediction[];
  spatialFocus: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  visualFeatures: VisualFeatureCue[];
  explanation: string;
}

interface ClassifierWorkbenchProps {
  activeImageSrc: string;
  activeImageName: string;
  onSelectImage: (src: string, name: string) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
}

async function imageSrcToBase64(src: string): Promise<{ base64: string; mimeType: string }> {
  if (src.startsWith('data:')) {
    const match = src.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (match) {
      return { mimeType: match[1], base64: match[2] };
    }
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const maxDim = 640;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Impossible de lire le contexte graphique de l’image.'));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      const base64 = dataUrl.split(',')[1] ?? '';
      resolve({ base64, mimeType: 'image/jpeg' });
    };
    img.onerror = () => reject(new Error('Échec du chargement de l’image source.'));
    img.src = src;
  });
}

export const ClassifierWorkbench: React.FC<ClassifierWorkbenchProps> = ({
  activeImageSrc,
  activeImageName,
  onSelectImage,
  fileInputRef,
}) => {
  const [mode, setMode] = useState<'cifar10' | 'transfer'>('cifar10');
  const [backbone, setBackbone] = useState<string>(BACKBONE_OPTIONS[0].id);
  const [showGradCam, setShowGradCam] = useState<boolean>(true);
  const [showCifarTensor, setShowCifarTensor] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ClassificationResult | null>(null);
  const [imageLoadError, setImageLoadError] = useState<boolean>(false);

  const cifarCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const requestCounterRef = useRef<number>(0);

  const runClassification = async (
    srcToClassify: string,
    targetMode: 'cifar10' | 'transfer',
    targetBackbone: string
  ) => {
    const reqId = ++requestCounterRef.current;
    setIsLoading(true);
    setError(null);

    try {
      const { base64, mimeType } = await imageSrcToBase64(srcToClassify);
      const response = await fetch('/api/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType,
          mode: targetMode,
          backbone: targetBackbone,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || `Erreur serveur (${response.status})`);
      }

      if (reqId === requestCounterRef.current) {
        setResult(payload as ClassificationResult);
      }
    } catch (err: unknown) {
      if (reqId === requestCounterRef.current) {
        const msg =
          err instanceof Error ? err.message : 'Erreur réseau lors de la classification.';
        setError(msg);
      }
    } finally {
      if (reqId === requestCounterRef.current) {
        setIsLoading(false);
      }
    }
  };

  // Run inference automatically whenever image, mode, or backbone changes
  useEffect(() => {
    setImageLoadError(false);
    runClassification(activeImageSrc, mode, backbone);
  }, [activeImageSrc, mode, backbone]);

  // Draw 32x32 CIFAR-10 tensor preview when toggled
  useEffect(() => {
    if (!showCifarTensor || !cifarCanvasRef.current) return;
    const canvas = cifarCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'medium';
      ctx.clearRect(0, 0, 32, 32);
      ctx.drawImage(img, 0, 0, 32, 32);
    };
    img.src = activeImageSrc;
  }, [activeImageSrc, showCifarTensor]);

  const handleFileSelected = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Veuillez sélectionner un fichier image valide (JPEG, PNG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onSelectImage(reader.result, file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSampleClick = (sample: SampleImage) => {
    onSelectImage(sample.src, sample.title);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    handleFileSelected(file);
  };

  const activeBackboneMeta =
    BACKBONE_OPTIONS.find((b) => b.id === backbone) ?? BACKBONE_OPTIONS[0];

  const sortedPredictions = (() => {
    if (!result) return [];
    if (result.mode === 'cifar10') {
      const map = new Map<string, number>();
      for (const c of CIFAR10_CLASSES) map.set(c.id, 0);
      for (const p of result.predictions) {
        const key = p.label.toLowerCase().trim();
        if (map.has(key)) {
          map.set(key, p.probability);
        }
      }
      return Array.from(map.entries())
        .map(([label, probability]) => ({ label, probability }))
        .sort((a, b) => b.probability - a.probability);
    }
    return [...result.predictions].sort((a, b) => b.probability - a.probability).slice(0, 5);
  })();

  const confidencePercent = result ? Math.round(result.confidence * 1000) / 10 : 0;
  const isHighConfidence = confidencePercent >= 75;

  return (
    <section id="classifier" className="pt-10 pb-14 border-b border-slate-200 bg-[#F8FAFC]">
      <div className="max-w-[1280px] mx-auto px-6">
        {/* Clean Editorial Intro */}
        <div className="max-w-3xl mb-8">
          <p className="text-xs font-mono text-slate-500 tracking-wide mb-2">
            Vision par ordinateur · CNN · CIFAR-10 · Transfer Learning
          </p>
          <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-slate-900 [text-wrap:balance] leading-[1.15]">
            Reconnaissance d’objets par réseaux de neurones convolutifs
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-slate-600 max-w-2xl">
            Testez une inférence vision en temps réel sur le référentiel CIFAR-10 ou en
            Transfer Learning, inspectez les cartes d’activation convolutives et générez le
            pipeline PyTorch ou TensorFlow correspondant.
          </p>
        </div>

        {/* Workspace Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5 pb-4 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-3">
            {/* Segmented Mode Control */}
            <div
              className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg"
              role="group"
              aria-label="Mode de classification"
            >
              <button
                type="button"
                onClick={() => setMode('cifar10')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'cifar10'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                CIFAR-10 (10 classes)
              </button>
              <button
                type="button"
                onClick={() => setMode('transfer')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'transfer'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Transfer Learning (Multi-classes)
              </button>
            </div>

            {/* Backbone Select */}
            <div className="flex items-center gap-2">
              <label htmlFor="backbone-select" className="text-xs font-medium text-slate-500">
                Architecture
              </label>
              <select
                id="backbone-select"
                value={backbone}
                onChange={(e) => setBackbone(e.target.value)}
                className="text-xs font-medium text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#0284C7]/30 focus:border-[#0284C7] cursor-pointer"
              >
                {BACKBONE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.name} ({opt.params})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Viewport Inspection Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowGradCam((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showGradCam
                  ? 'bg-[#0284C7]/10 border-[#0284C7]/40 text-[#0284C7]'
                  : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              Zone Grad-CAM
            </button>
            <button
              type="button"
              onClick={() => setShowCifarTensor((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showCifarTensor
                  ? 'bg-[#0284C7]/10 border-[#0284C7]/40 text-[#0284C7]'
                  : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              Tenseur 32×32
            </button>
            <button
              type="button"
              onClick={() => runClassification(activeImageSrc, mode, backbone)}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Relancer
            </button>
          </div>
        </div>

        {/* Main Asymmetric Two-Zone Workbench */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Stage: Image Inspection Viewport + Sample Selector (7 cols) */}
          <div className="lg:col-span-7 flex flex-col bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between gap-4 mb-3">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-slate-900 truncate">
                  {activeImageName}
                </h2>
                <p className="text-xs text-slate-500 font-mono tabular-nums">
                  {activeBackboneMeta.name} · {activeBackboneMeta.params} · Précision CIFAR-10{' '}
                  {activeBackboneMeta.cifarAcc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Changer d’image
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => handleFileSelected(e.target.files?.[0])}
                className="hidden"
              />
            </div>

            {/* Interactive Image Stage */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`relative flex-1 min-h-[340px] md:min-h-[400px] rounded-lg overflow-hidden bg-slate-950 flex items-center justify-center transition-colors ${
                isDragging ? 'ring-2 ring-[#0284C7] ring-offset-2' : ''
              }`}
            >
              {!imageLoadError ? (
                showCifarTensor ? (
                  <div className="flex flex-col items-center justify-center gap-3 p-6 w-full h-full bg-slate-900">
                    <canvas
                      ref={cifarCanvasRef}
                      width={32}
                      height={32}
                      className="w-64 h-64 md:w-72 md:h-72 pixelated border border-slate-700 rounded-sm"
                    />
                    <p className="text-xs font-mono text-slate-300 tabular-nums">
                      Représentation CIFAR-10 brute · 32 × 32 × 3 pixels (3 072 valeurs)
                    </p>
                  </div>
                ) : (
                  <img
                    src={activeImageSrc}
                    alt={activeImageName}
                    referrerPolicy="no-referrer"
                    onError={() => setImageLoadError(true)}
                    className="w-full h-full max-h-[430px] object-contain"
                  />
                )
              ) : (
                <div className="flex flex-col items-center justify-center p-8 text-center text-slate-400">
                  <Layers className="w-8 h-8 mb-2 text-slate-500" />
                  <p className="text-sm font-medium text-slate-200">{activeImageName}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Aperçu indisponible. Déposez une image pour lancer l’analyse.
                  </p>
                </div>
              )}

              {/* Grad-CAM Spatial Attention Overlay */}
              {showGradCam && !showCifarTensor && result?.spatialFocus && !isLoading && (
                <div
                  aria-label="Zone d'attention Grad-CAM"
                  style={{
                    left: `${Math.max(2, Math.min(90, result.spatialFocus.x))}%`,
                    top: `${Math.max(2, Math.min(90, result.spatialFocus.y))}%`,
                    width: `${Math.max(10, Math.min(96, result.spatialFocus.width))}%`,
                    height: `${Math.max(10, Math.min(96, result.spatialFocus.height))}%`,
                  }}
                  className="pointer-events-none absolute border-2 border-[#0284C7] rounded-md bg-[#0284C7]/12 transition-all duration-200"
                >
                  <span className="absolute -top-6 left-0 px-2 py-0.5 text-[11px] font-mono font-medium bg-[#0284C7] text-white rounded-xs whitespace-nowrap">
                    {result.topLabel} · {confidencePercent.toFixed(1)}%
                  </span>
                </div>
              )}

              {/* Drag Overlay */}
              {isDragging && (
                <div className="absolute inset-0 bg-[#0284C7]/25 backdrop-blur-[2px] flex items-center justify-center">
                  <div className="bg-white text-slate-900 px-5 py-3 rounded-lg text-sm font-medium shadow-md">
                    Déposez l’image pour lancer la classification CNN
                  </div>
                </div>
              )}
            </div>

            {/* Sample Image Strip */}
            <div className="mt-4 pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-medium text-slate-600">
                  Échantillons de test CIFAR-10
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  Cliquez ou déposez un fichier
                </span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {SAMPLE_IMAGES.map((sample) => {
                  const isActive = activeImageSrc === sample.src;
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => handleSampleClick(sample)}
                      className={`group text-left rounded-lg overflow-hidden border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] ${
                        isActive
                          ? 'border-[#0284C7] ring-1 ring-[#0284C7]'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="aspect-square bg-slate-100 overflow-hidden">
                        <img
                          src={sample.src}
                          alt={sample.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                      </div>
                      <div className="px-2 py-1.5 bg-white">
                        <p className="text-[11px] font-medium text-slate-800 truncate">
                          {sample.cifarClass}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Deck: Predictions, Softmax Distribution & Feature Cues (5 cols) */}
          <div className="lg:col-span-5 flex flex-col bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">
                Sortie du réseau &amp; Softmax
              </h2>
              <span className="text-xs font-mono text-slate-500">
                {mode === 'cifar10' ? '10 logits CIFAR-10' : 'Top-5 Transfer'}
              </span>
            </div>

            {isLoading ? (
              <div className="flex-1 flex flex-col justify-center items-center py-12 text-center">
                <Loader2 className="w-7 h-7 text-[#0284C7] animate-spin mb-3" />
                <p className="text-sm font-medium text-slate-800">
                  Extraction des cartes de caractéristiques…
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Passage avant ({activeBackboneMeta.name}) et calcul Softmax en cours
                </p>
              </div>
            ) : error ? (
              <div className="flex-1 flex flex-col justify-center py-8">
                <div className="p-4 rounded-lg border border-rose-200 bg-rose-50/70 text-rose-900">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold">Échec de la classification</p>
                      <p className="text-xs text-rose-700 mt-1 leading-relaxed">{error}</p>
                      <button
                        type="button"
                        onClick={() => runClassification(activeImageSrc, mode, backbone)}
                        className="mt-3 px-3 py-1.5 text-xs font-medium bg-white border border-rose-200 text-rose-800 rounded-md hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        Réessayer l’analyse
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : result ? (
              <div className="flex-1 flex flex-col justify-between pt-4 gap-5">
                {/* Primary Prediction Readout */}
                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-500 mb-0.5">Classe prédite</p>
                      <p className="text-2xl font-semibold tracking-tight text-slate-900 capitalize">
                        {result.topLabel}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500 mb-0.5">Confiance</p>
                      <p className="text-2xl font-mono font-semibold text-[#0284C7] tabular-nums">
                        {confidencePercent.toFixed(1)}%
                      </p>
                    </div>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        isHighConfidence ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {isHighConfidence ? 'Confiance élevée' : 'Incertitude modérée'}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="text-slate-600 truncate">
                      Objet détecté : {result.detectedObject}
                    </span>
                  </div>
                </div>

                {/* Softmax Bars */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-slate-700">
                      Distribution des probabilités
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      Σ P(y|x) = 1.00
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {sortedPredictions.map((pred, index) => {
                      const pct = Math.max(0, Math.min(100, pred.probability * 100));
                      const isTop = index === 0;
                      return (
                        <div key={pred.label} className="grid grid-cols-12 items-center gap-2">
                          <span
                            className={`col-span-4 text-xs truncate ${
                              isTop ? 'font-semibold text-slate-900' : 'text-slate-600'
                            }`}
                          >
                            {pred.label}
                          </span>
                          <div className="col-span-6 h-2 bg-slate-100 rounded-xs overflow-hidden">
                            <div
                              className={`h-full transition-all duration-200 ${
                                isTop ? 'bg-[#0284C7]' : 'bg-slate-400/70'
                              }`}
                              style={{ width: `${Math.max(1.5, pct)}%` }}
                            />
                          </div>
                          <span
                            className={`col-span-2 text-right text-[11px] font-mono tabular-nums ${
                              isTop ? 'font-semibold text-slate-900' : 'text-slate-500'
                            }`}
                          >
                            {pct.toFixed(1)}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Convolutional Feature Extraction Cues */}
                <div className="pt-4 border-t border-slate-200">
                  <p className="text-xs font-medium text-slate-700 mb-2.5">
                    Motifs extraits par les filtres CNN
                  </p>
                  <div className="space-y-2 mb-3">
                    {result.visualFeatures.slice(0, 3).map((feat, idx) => (
                      <div key={idx} className="text-xs">
                        <div className="flex items-center justify-between text-slate-700 mb-0.5">
                          <span className="font-mono text-[11px] text-slate-500">
                            {feat.layer}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                            act. {(feat.activation * 100).toFixed(0)}%
                          </span>
                        </div>
                        <p className="text-slate-700 leading-snug">{feat.cue}</p>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed pt-2 border-t border-slate-100">
                    {result.explanation}
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
};
