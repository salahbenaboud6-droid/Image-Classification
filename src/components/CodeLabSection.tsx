import React, { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { generateTrainingCode, type CodeGenConfig } from '../data/mlData';

export const CodeLabSection: React.FC = () => {
  const [config, setConfig] = useState<CodeGenConfig>({
    framework: 'pytorch',
    backbone: 'resnet50',
    freezeBackbone: true,
    optimizer: 'adamw',
    dataset: 'cifar10',
  });
  const [copied, setCopied] = useState<boolean>(false);

  const code = useMemo(() => generateTrainingCode(config), [config]);
  const lines = useMemo(() => code.split('\n'), [code]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="code-lab" className="py-14 bg-white">
      <div className="max-w-[1280px] mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-mono text-slate-500 mb-1.5">
              PyTorch · TensorFlow / Keras · Transfer Learning
            </p>
            <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-900 [text-wrap:balance]">
              Générateur d’architecture et script d’entraînement
            </h2>
            <p className="mt-2 text-[15px] text-slate-600 leading-relaxed">
              Configurez le framework, le backbone pré-entraîné et la stratégie de gel des poids
              pour obtenir un pipeline d’entraînement prêt à exécuter.
            </p>
          </div>

          <div
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start"
            role="group"
            aria-label="Choix du framework"
          >
            <button
              type="button"
              onClick={() => setConfig((c) => ({ ...c, framework: 'pytorch' }))}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                config.framework === 'pytorch'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              PyTorch (torchvision)
            </button>
            <button
              type="button"
              onClick={() => setConfig((c) => ({ ...c, framework: 'tensorflow' }))}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                config.framework === 'tensorflow'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              TensorFlow (Keras)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Configuration Panel (4 cols) */}
          <div className="lg:col-span-4 bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-900 mb-2">
                  Modèle Backbone
                </label>
                <div className="grid grid-cols-1 gap-1.5">
                  {(
                    [
                      { id: 'resnet50', label: 'ResNet-50 (ImageNet)' },
                      { id: 'efficientnet', label: 'EfficientNet-B0' },
                      { id: 'mobilenetv3', label: 'MobileNetV3-Small' },
                      { id: 'custom_cnn', label: 'CNN 3-Blocs (From Scratch)' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setConfig((c) => ({ ...c, backbone: opt.id }))}
                      className={`text-left px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        config.backbone === opt.id
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-900 mb-2">
                  Jeu de données cible
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, dataset: 'cifar10' }))}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      config.dataset === 'cifar10'
                        ? 'bg-[#0284C7] text-white border-[#0284C7]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    CIFAR-10
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, dataset: 'custom' }))}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      config.dataset === 'custom'
                        ? 'bg-[#0284C7] text-white border-[#0284C7]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    Dossier custom
                  </button>
                </div>
              </div>

              {config.backbone !== 'custom_cnn' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-900 mb-2">
                    Stratégie Transfer Learning
                  </label>
                  <div className="grid grid-cols-1 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setConfig((c) => ({ ...c, freezeBackbone: true }))}
                      className={`text-left px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        config.freezeBackbone
                          ? 'bg-[#0284C7] text-white border-[#0284C7]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      Geler le backbone (Feature Extraction)
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfig((c) => ({ ...c, freezeBackbone: false }))}
                      className={`text-left px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        !config.freezeBackbone
                          ? 'bg-[#0284C7] text-white border-[#0284C7]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      Dégeler tout le réseau (Fine-Tuning)
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-900 mb-2">
                  Optimiseur
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, optimizer: 'adamw' }))}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      config.optimizer === 'adamw'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    AdamW (3e-4)
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, optimizer: 'sgd' }))}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      config.optimizer === 'sgd'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    SGD + Mom.
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Code Output Panel (8 cols) */}
          <div className="lg:col-span-8 bg-slate-950 rounded-xl border border-slate-800 overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-900/70">
              <span className="text-xs font-mono text-slate-300">
                {config.framework === 'pytorch'
                  ? 'train_classifier_pytorch.py'
                  : 'train_classifier_tf_keras.py'}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copié
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copier le code
                  </>
                )}
              </button>
            </div>

            <div className="p-4 overflow-x-auto flex-1">
              <pre className="text-[12.5px] leading-relaxed font-mono text-slate-200">
                <code>
                  {lines.map((line, idx) => (
                    <div key={idx} className="table-row">
                      <span className="table-cell pr-4 text-right select-none text-slate-600 tabular-nums w-8">
                        {idx + 1}
                      </span>
                      <span className="table-cell whitespace-pre">{line}</span>
                    </div>
                  ))}
                </code>
              </pre>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
