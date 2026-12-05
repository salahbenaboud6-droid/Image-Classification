import React, { useState } from 'react';
import {
  CIFAR10_CLASSES,
  TRAINING_STRATEGIES,
  type TrainingStrategy,
} from '../data/mlData';

export const CifarBenchmarkSection: React.FC = () => {
  const [strategyId, setStrategyId] = useState<TrainingStrategy['id']>('transfer');
  const [chartMetric, setChartMetric] = useState<'accuracy' | 'loss'>('accuracy');
  const [hoveredEpochIdx, setHoveredEpochIdx] = useState<number>(29);
  const [hoveredCell, setHoveredCell] = useState<{
    row: number;
    col: number;
    value: number;
  } | null>(null);

  const strategy =
    TRAINING_STRATEGIES.find((s) => s.id === strategyId) ?? TRAINING_STRATEGIES[2];
  const activePoint = strategy.epochs[hoveredEpochIdx] ?? strategy.epochs[29];

  // SVG chart dimensions
  const width = 560;
  const height = 240;
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const yMin = chartMetric === 'accuracy' ? 0 : 0;
  const yMax = chartMetric === 'accuracy' ? 100 : 2.4;

  const toX = (idx: number) => padL + (idx / (strategy.epochs.length - 1)) * innerW;
  const toY = (val: number) =>
    padT + innerH - ((val - yMin) / (yMax - yMin)) * innerH;

  const trainPath = strategy.epochs
    .map((pt, i) => {
      const val = chartMetric === 'accuracy' ? pt.trainAcc : pt.trainLoss;
      return `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(val).toFixed(1)}`;
    })
    .join(' ');

  const valPath = strategy.epochs
    .map((pt, i) => {
      const val = chartMetric === 'accuracy' ? pt.valAcc : pt.valLoss;
      return `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(val).toFixed(1)}`;
    })
    .join(' ');

  const yTicks =
    chartMetric === 'accuracy' ? [0, 25, 50, 75, 100] : [0, 0.6, 1.2, 1.8, 2.4];

  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const clamped = Math.max(padL, Math.min(width - padR, relX));
    const idx = Math.round(((clamped - padL) / innerW) * (strategy.epochs.length - 1));
    setHoveredEpochIdx(Math.max(0, Math.min(strategy.epochs.length - 1, idx)));
  };

  return (
    <section id="cifar10" className="py-14 border-b border-slate-200 bg-[#F8FAFC]">
      <div className="max-w-[1280px] mx-auto px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-mono text-slate-500 mb-1.5">
              CIFAR-10 · 50 000 train / 10 000 test · 32×32 RGB
            </p>
            <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-900 [text-wrap:balance]">
              Benchmark CIFAR-10 : CNN classique vs Transfer Learning
            </h2>
            <p className="mt-2 text-[15px] text-slate-600 leading-relaxed">
              Comparez la convergence et la matrice de confusion entre un CNN entraîné de zéro,
              l’ajout de Data Augmentation et le Transfer Learning sur ResNet-50.
            </p>
          </div>

          {/* Strategy Segmented Switcher */}
          <div
            className="inline-flex flex-wrap items-center p-1 bg-slate-200/70 rounded-lg self-start"
            role="group"
            aria-label="Stratégie d'entraînement"
          >
            {TRAINING_STRATEGIES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStrategyId(s.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  strategyId === s.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Précision validation (Top-1)</p>
            <p className="text-2xl font-mono font-semibold text-slate-900 tabular-nums mt-1">
              {strategy.finalValAcc.toFixed(1)}%
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Perte validation finale</p>
            <p className="text-2xl font-mono font-semibold text-slate-900 tabular-nums mt-1">
              {strategy.finalValLoss.toFixed(3)}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Temps GPU (30 époques)</p>
            <p className="text-2xl font-mono font-semibold text-slate-900 tabular-nums mt-1">
              {strategy.trainTime}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Configuration active</p>
            <p className="text-xs font-medium text-slate-800 mt-2 leading-snug">
              {strategy.subtitle}
            </p>
          </div>
        </div>

        {/* Curves + Confusion Matrix Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Training / Validation Dual-Curve Chart (6 cols) */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Courbes d’apprentissage (Époques 1 à 30)
                  </h3>
                  <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                    Époque {activePoint.epoch} · Train{' '}
                    {chartMetric === 'accuracy'
                      ? `${activePoint.trainAcc}%`
                      : activePoint.trainLoss}{' '}
                    · Val{' '}
                    {chartMetric === 'accuracy'
                      ? `${activePoint.valAcc}%`
                      : activePoint.valLoss}
                  </p>
                </div>

                <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md">
                  <button
                    type="button"
                    onClick={() => setChartMetric('accuracy')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-xs transition-colors cursor-pointer ${
                      chartMetric === 'accuracy'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Précision (%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMetric('loss')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-xs transition-colors cursor-pointer ${
                      chartMetric === 'loss'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Perte (Loss)
                  </button>
                </div>
              </div>

              <svg
                viewBox={`0 0 ${width} ${height}`}
                onMouseMove={handleSvgMouseMove}
                className="w-full h-auto cursor-crosshair select-none"
                role="img"
                aria-label="Graphique d'apprentissage CNN sur CIFAR-10"
              >
                {/* Horizontal gridlines */}
                {yTicks.map((tick) => {
                  const y = toY(tick);
                  return (
                    <g key={tick}>
                      <line
                        x1={padL}
                        x2={width - padR}
                        y1={y}
                        y2={y}
                        stroke="#E2E8F0"
                        strokeWidth="1"
                      />
                      <text
                        x={padL - 8}
                        y={y + 4}
                        textAnchor="end"
                        className="fill-slate-400 text-[10px] font-mono tabular-nums"
                      >
                        {chartMetric === 'accuracy' ? `${tick}%` : tick.toFixed(1)}
                      </text>
                    </g>
                  );
                })}

                {/* X axis labels */}
                {[1, 5, 10, 15, 20, 25, 30].map((ep) => {
                  const x = toX(ep - 1);
                  return (
                    <text
                      key={ep}
                      x={x}
                      y={height - 6}
                      textAnchor="middle"
                      className="fill-slate-400 text-[10px] font-mono tabular-nums"
                    >
                      E{ep}
                    </text>
                  );
                })}

                {/* Train Curve (dashed subtle slate) */}
                <path
                  d={trainPath}
                  fill="none"
                  stroke="#64748B"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />

                {/* Validation Curve (solid accent azure) */}
                <path
                  d={valPath}
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth="2.5"
                />

                {/* Active Hover Crosshair */}
                <line
                  x1={toX(hoveredEpochIdx)}
                  x2={toX(hoveredEpochIdx)}
                  y1={padT}
                  y2={height - padB}
                  stroke="#94A3B8"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
                <circle
                  cx={toX(hoveredEpochIdx)}
                  cy={toY(
                    chartMetric === 'accuracy'
                      ? activePoint.trainAcc
                      : activePoint.trainLoss
                  )}
                  r="4"
                  fill="#64748B"
                />
                <circle
                  cx={toX(hoveredEpochIdx)}
                  cy={toY(
                    chartMetric === 'accuracy'
                      ? activePoint.valAcc
                      : activePoint.valLoss
                  )}
                  r="4.5"
                  fill="#0284C7"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
              </svg>

              <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 text-xs">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5 text-slate-700">
                    <span className="w-4 h-0.5 bg-[#0284C7] inline-block" />
                    Validation (Test)
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-slate-600">
                    <span className="w-4 h-0.5 border-t-2 border-dashed border-slate-500 inline-block" />
                    Entraînement
                  </span>
                </div>
                <span className="text-slate-400 text-[11px]">
                  Survolez la courbe pour inspecter
                </span>
              </div>
            </div>

            {/* CIFAR-10 Canonical 10 Classes */}
            <div className="mt-5 pt-4 border-t border-slate-200">
              <p className="text-xs font-semibold text-slate-900 mb-2">
                Les 10 classes du jeu CIFAR-10 (6 000 images par classe)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-x-3 gap-y-2 text-xs">
                {CIFAR10_CLASSES.map((cls) => (
                  <div key={cls.id} className="py-1 border-b border-slate-100">
                    <p className="font-medium text-slate-800 capitalize">{cls.id}</p>
                    <p className="text-[11px] text-slate-400 truncate">{cls.group}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: 10x10 Confusion Matrix Heatmap (6 cols) */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Matrice de confusion CIFAR-10 (1 000 test / classe)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Lignes : classe réelle · Colonnes : prédiction du modèle
                  </p>
                </div>
                <div className="text-xs font-mono text-slate-600 tabular-nums">
                  {hoveredCell ? (
                    <span>
                      {CIFAR10_CLASSES[hoveredCell.row].id} →{' '}
                      {CIFAR10_CLASSES[hoveredCell.col].id} :{' '}
                      <strong className="text-slate-900">{hoveredCell.value}</strong> / 1000
                    </span>
                  ) : (
                    <span>Survolez une cellule</span>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <div className="min-w-[430px]">
                  {/* Column headers */}
                  <div className="grid grid-cols-11 gap-1 mb-1">
                    <div />
                    {CIFAR10_CLASSES.map((cls) => (
                      <div
                        key={cls.id}
                        className="text-[10px] font-mono text-slate-500 text-center truncate"
                        title={cls.id}
                      >
                        {cls.id.slice(0, 4)}
                      </div>
                    ))}
                  </div>

                  {/* Matrix Rows */}
                  <div className="space-y-1">
                    {strategy.confusionMatrix.map((rowVals, rIdx) => (
                      <div key={rIdx} className="grid grid-cols-11 gap-1 items-center">
                        <div className="text-[10px] font-mono text-slate-600 text-right pr-1.5 truncate">
                          {CIFAR10_CLASSES[rIdx].id.slice(0, 6)}
                        </div>
                        {rowVals.map((val, cIdx) => {
                          const isDiag = rIdx === cIdx;
                          const bgStyle = isDiag
                            ? `rgba(2, 132, 199, ${Math.max(0.18, val / 1000)})`
                            : val > 25
                              ? `rgba(217, 119, 6, ${Math.min(0.75, val / 220)})`
                              : `rgba(148, 163, 184, ${Math.min(0.25, val / 100)})`;
                          const textLight = isDiag && val > 550;
                          return (
                            <div
                              key={cIdx}
                              onMouseEnter={() =>
                                setHoveredCell({ row: rIdx, col: cIdx, value: val })
                              }
                              style={{ backgroundColor: bgStyle }}
                              className={`h-7 rounded-xs flex items-center justify-center text-[10px] font-mono tabular-nums cursor-default transition-transform hover:scale-105 ${
                                textLight ? 'text-white font-semibold' : 'text-slate-800'
                              }`}
                            >
                              {val}
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-xs bg-[#0284C7] inline-block" />
                  Vrais positifs (diagonale)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-xs bg-amber-500/70 inline-block" />
                  Confusions fréquentes (ex. chat/chien)
                </span>
              </div>
              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                N = 10 000 images
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
