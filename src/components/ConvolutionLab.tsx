import React, { useEffect, useRef, useState } from 'react';
import {
  CNN_ARCHITECTURE_LAYERS,
  KERNEL_PRESETS,
  type CnnLayerNode,
  type ConvolutionKernelPreset,
} from '../data/mlData';

interface ConvolutionLabProps {
  activeImageSrc: string;
}

export const ConvolutionLab: React.FC<ConvolutionLabProps> = ({ activeImageSrc }) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(KERNEL_PRESETS[0].id);
  const [kernel, setKernel] = useState<number[]>(KERNEL_PRESETS[0].matrix);
  const [resolution, setResolution] = useState<32 | 96>(32);
  const [applyRelu, setApplyRelu] = useState<boolean>(true);
  const [applyMaxPool, setApplyMaxPool] = useState<boolean>(true);
  const [reluThreshold, setReluThreshold] = useState<number>(12);
  const [selectedLayerId, setSelectedLayerId] = useState<string>(CNN_ARCHITECTURE_LAYERS[1].id);

  const inputCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const convCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const poolCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const activePreset =
    KERNEL_PRESETS.find((k) => k.id === selectedPresetId) ?? KERNEL_PRESETS[0];

  const handleSelectPreset = (preset: ConvolutionKernelPreset) => {
    setSelectedPresetId(preset.id);
    setKernel([...preset.matrix]);
  };

  const handleKernelCellChange = (index: number, raw: string) => {
    const val = parseFloat(raw);
    if (Number.isNaN(val)) return;
    const next = [...kernel];
    next[index] = Math.max(-8, Math.min(8, val));
    setKernel(next);
  };

  useEffect(() => {
    const inputCanvas = inputCanvasRef.current;
    const convCanvas = convCanvasRef.current;
    const poolCanvas = poolCanvasRef.current;
    if (!inputCanvas || !convCanvas || !poolCanvas) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const size = resolution;
      const inCtx = inputCanvas.getContext('2d');
      const convCtx = convCanvas.getContext('2d');
      const poolCtx = poolCanvas.getContext('2d');
      if (!inCtx || !convCtx || !poolCtx) return;

      inputCanvas.width = size;
      inputCanvas.height = size;
      convCanvas.width = size;
      convCanvas.height = size;
      const poolSize = applyMaxPool ? Math.floor(size / 2) : size;
      poolCanvas.width = poolSize;
      poolCanvas.height = poolSize;

      inCtx.drawImage(img, 0, 0, size, size);
      const srcData = inCtx.getImageData(0, 0, size, size);
      const pixels = srcData.data;

      // Convert to grayscale luminance matrix for clean single-channel filter visualization
      const gray = new Float32Array(size * size);
      for (let i = 0; i < size * size; i++) {
        const r = pixels[i * 4];
        const g = pixels[i * 4 + 1];
        const b = pixels[i * 4 + 2];
        gray[i] = 0.299 * r + 0.587 * g + 0.114 * b;
      }

      // 2D Convolution (stride=1, zero-padding=1)
      const featureMap = new Float32Array(size * size);
      const convImg = convCtx.createImageData(size, size);

      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          let sum = 0;
          for (let ky = -1; ky <= 1; ky++) {
            for (let kx = -1; kx <= 1; kx++) {
              const sy = y + ky;
              const sx = x + kx;
              const sample =
                sy >= 0 && sy < size && sx >= 0 && sx < size ? gray[sy * size + sx] : 0;
              sum += sample * kernel[(ky + 1) * 3 + (kx + 1)];
            }
          }

          let activated = sum;
          if (applyRelu) {
            activated = Math.max(0, sum - reluThreshold);
          } else {
            activated = Math.abs(sum);
          }

          const clamped = Math.max(0, Math.min(255, Math.round(activated)));
          const idx = y * size + x;
          featureMap[idx] = clamped;

          // Render calibrated cyan-slate scientific heatmap for feature map
          const pIdx = idx * 4;
          convImg.data[pIdx] = Math.round(clamped * 0.15);
          convImg.data[pIdx + 1] = Math.round(clamped * 0.72);
          convImg.data[pIdx + 2] = clamped;
          convImg.data[pIdx + 3] = 255;
        }
      }
      convCtx.putImageData(convImg, 0, 0);

      // 2x2 MaxPooling
      const poolImg = poolCtx.createImageData(poolSize, poolSize);
      if (applyMaxPool) {
        for (let y = 0; y < poolSize; y++) {
          for (let x = 0; x < poolSize; x++) {
            const v00 = featureMap[y * 2 * size + x * 2];
            const v01 = featureMap[y * 2 * size + (x * 2 + 1)];
            const v10 = featureMap[(y * 2 + 1) * size + x * 2];
            const v11 = featureMap[(y * 2 + 1) * size + (x * 2 + 1)];
            const maxVal = Math.round(Math.max(v00, v01, v10, v11));
            const pIdx = (y * poolSize + x) * 4;
            poolImg.data[pIdx] = Math.round(maxVal * 0.12);
            poolImg.data[pIdx + 1] = Math.round(maxVal * 0.78);
            poolImg.data[pIdx + 2] = maxVal;
            poolImg.data[pIdx + 3] = 255;
          }
        }
      } else {
        poolImg.data.set(convImg.data);
      }
      poolCtx.putImageData(poolImg, 0, 0);
    };
    img.src = activeImageSrc;
  }, [activeImageSrc, kernel, resolution, applyRelu, applyMaxPool, reluThreshold]);

  const activeLayer: CnnLayerNode =
    CNN_ARCHITECTURE_LAYERS.find((l) => l.id === selectedLayerId) ?? CNN_ARCHITECTURE_LAYERS[1];

  return (
    <section id="convolution" className="py-14 border-b border-slate-200 bg-white">
      <div className="max-w-[1280px] mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-mono text-slate-500 mb-1.5">
              Opérations mathématiques · Noyaux 3×3 · ReLU &amp; MaxPool
            </p>
            <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-900 [text-wrap:balance]">
              Simulateur de couches convolutives en direct
            </h2>
            <p className="mt-2 text-[15px] text-slate-600 leading-relaxed">
              Modifiez un noyau de convolution 3×3 et observez comment le produit matriciel,
              l’activation ReLU et le sous-échantillonnage MaxPool transforment l’image active.
            </p>
          </div>

          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setResolution(32)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                resolution === 32
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tenseur 32×32 (CIFAR-10)
            </button>
            <button
              type="button"
              onClick={() => setResolution(96)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                resolution === 96
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tenseur 96×96
            </button>
          </div>
        </div>

        {/* Interactive Convolution Console */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Kernel Matrix & Controls (4 cols) */}
          <div className="lg:col-span-4 bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-slate-700 mb-2.5">
                Filtres convolutifs prédéfinis
              </p>
              <div className="flex flex-wrap gap-1.5 mb-5">
                {KERNEL_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedPresetId === preset.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>

              <div className="mb-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-slate-700">
                    Matrice du noyau W (3×3)
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">Éditable</span>
                </div>
                <div className="grid grid-cols-3 gap-2 max-w-[230px]">
                  {kernel.map((val, idx) => (
                    <input
                      key={idx}
                      type="number"
                      step="0.5"
                      min="-8"
                      max="8"
                      value={val}
                      aria-label={`Poids noyau ligne ${Math.floor(idx / 3) + 1} colonne ${(idx % 3) + 1}`}
                      onChange={(e) => handleKernelCellChange(idx, e.target.value)}
                      className="w-full py-2 px-2 text-center text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0284C7]/30 focus:border-[#0284C7]"
                    />
                  ))}
                </div>
                <p className="mt-2.5 text-xs text-slate-600 leading-relaxed">
                  {activePreset.description}
                </p>
              </div>
            </div>

            {/* Activation & Pooling Controls */}
            <div className="pt-4 border-t border-slate-200 space-y-3.5">
              <div className="flex items-center justify-between">
                <label htmlFor="relu-toggle" className="text-xs font-medium text-slate-700">
                  Activation ReLU : max(0, x)
                </label>
                <button
                  id="relu-toggle"
                  type="button"
                  role="switch"
                  aria-checked={applyRelu}
                  onClick={() => setApplyRelu((v) => !v)}
                  className={`px-3 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                    applyRelu
                      ? 'bg-[#0284C7] text-white border-[#0284C7]'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {applyRelu ? 'Activé' : 'Absolu |x|'}
                </button>
              </div>

              {applyRelu && (
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <label htmlFor="relu-threshold" className="text-slate-600">
                      Seuil de bruit ReLU
                    </label>
                    <span className="font-mono text-slate-900 tabular-nums">
                      {reluThreshold} px
                    </span>
                  </div>
                  <input
                    id="relu-threshold"
                    type="range"
                    min={0}
                    max={80}
                    step={2}
                    value={reluThreshold}
                    onChange={(e) => setReluThreshold(Number(e.target.value))}
                    className="w-full accent-[#0284C7] cursor-pointer"
                  />
                </div>
              )}

              <div className="flex items-center justify-between">
                <label htmlFor="pool-toggle" className="text-xs font-medium text-slate-700">
                  MaxPooling 2×2 (stride 2)
                </label>
                <button
                  id="pool-toggle"
                  type="button"
                  role="switch"
                  aria-checked={applyMaxPool}
                  onClick={() => setApplyMaxPool((v) => !v)}
                  className={`px-3 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                    applyMaxPool
                      ? 'bg-[#0284C7] text-white border-[#0284C7]'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {applyMaxPool ? 'Activé (÷2)' : 'Désactivé'}
                </button>
              </div>
            </div>
          </div>

          {/* Right: 3-Stage Live Canvas Pipeline (8 cols) */}
          <div className="lg:col-span-8 bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 items-center">
              {/* Stage 1: Input */}
              <div className="flex flex-col">
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-900">1. Entrée RGB</span>
                  <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                    {resolution}×{resolution}×3
                  </span>
                </div>
                <div className="aspect-square bg-slate-950 rounded-lg border border-slate-200 overflow-hidden flex items-center justify-center">
                  <canvas
                    ref={inputCanvasRef}
                    className="w-full h-full object-contain pixelated"
                  />
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  Image redimensionnée au format tenseur d’entrée.
                </p>
              </div>

              {/* Stage 2: Conv2D + ReLU */}
              <div className="flex flex-col">
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-900">
                    2. Conv2D + {applyRelu ? 'ReLU' : '|x|'}
                  </span>
                  <span className="text-[11px] font-mono text-[#0284C7] tabular-nums">
                    {resolution}×{resolution}×1
                  </span>
                </div>
                <div className="aspect-square bg-slate-950 rounded-lg border border-slate-200 overflow-hidden flex items-center justify-center">
                  <canvas
                    ref={convCanvasRef}
                    className="w-full h-full object-contain pixelated"
                  />
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  Carte d’activation mettant en évidence les gradients sélectionnés.
                </p>
              </div>

              {/* Stage 3: MaxPool */}
              <div className="flex flex-col">
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-900">
                    3. {applyMaxPool ? 'MaxPool 2×2' : 'Sortie directe'}
                  </span>
                  <span className="text-[11px] font-mono text-emerald-700 tabular-nums">
                    {applyMaxPool ? `${resolution / 2}×${resolution / 2}×1` : `${resolution}×${resolution}×1`}
                  </span>
                </div>
                <div className="aspect-square bg-slate-950 rounded-lg border border-slate-200 overflow-hidden flex items-center justify-center">
                  <canvas
                    ref={poolCanvasRef}
                    className="w-full h-full object-contain pixelated"
                  />
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  Compression spatiale conservant la réponse maximale par fenêtre.
                </p>
              </div>
            </div>

            {/* Interactive Layer Flow Explorer */}
            <div className="mt-6 pt-5 border-t border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-900">
                  Architecture complète d’un CNN (cliquez une couche pour l’inspecter)
                </span>
                <span className="text-xs font-mono text-slate-500">
                  Total : 60 362 paramètres entraînables
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {CNN_ARCHITECTURE_LAYERS.map((layer, index) => {
                  const isSelected = layer.id === activeLayer.id;
                  return (
                    <button
                      key={layer.id}
                      type="button"
                      onClick={() => setSelectedLayerId(layer.id)}
                      className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <p
                        className={`text-[10px] font-mono ${
                          isSelected ? 'text-slate-300' : 'text-slate-400'
                        }`}
                      >
                        0{index + 1}. {layer.type}
                      </p>
                      <p className="text-xs font-semibold mt-0.5 truncate">{layer.name}</p>
                      <p
                        className={`text-[11px] font-mono mt-1 tabular-nums ${
                          isSelected ? 'text-sky-300' : 'text-[#0284C7]'
                        }`}
                      >
                        {layer.outputShape}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Selected Layer Readout */}
              <div className="mt-3 p-3.5 bg-white border border-slate-200 rounded-lg grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-7">
                  <p className="text-xs font-semibold text-slate-900">
                    {activeLayer.name} ·{' '}
                    <span className="font-mono font-normal text-slate-500">
                      {activeLayer.inputShape} → {activeLayer.outputShape}
                    </span>
                  </p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {activeLayer.role}
                  </p>
                </div>
                <div className="md:col-span-5 md:text-right">
                  <p className="text-[11px] font-mono text-slate-500">
                    Paramètres : <span className="text-slate-900 font-semibold">{activeLayer.params}</span>
                  </p>
                  <p className="text-xs font-mono text-[#0284C7] mt-1">{activeLayer.math}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
