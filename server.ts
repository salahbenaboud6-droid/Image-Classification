import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const CIFAR10_CLASSES = [
  'avion',
  'automobile',
  'oiseau',
  'chat',
  'cerf',
  'chien',
  'grenouille',
  'cheval',
  'navire',
  'camion',
] as const;

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/classify', async (req, res) => {
    try {
      const { imageBase64, mimeType, mode, backbone } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        mode?: 'cifar10' | 'transfer';
        backbone?: string;
      };

      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({ error: 'Aucune image fournie pour la classification.' });
        return;
      }

      const cleanBase64 = imageBase64.includes(',')
        ? imageBase64.split(',')[1]
        : imageBase64;
      const safeMime =
        mimeType && /^image\/(png|jpeg|jpg|webp|gif)$/i.test(mimeType)
          ? mimeType
          : 'image/jpeg';

      const classificationMode = mode === 'transfer' ? 'transfer' : 'cifar10';
      const selectedBackbone = backbone || 'ResNet-50 (ImageNet)';

      const ai = getGenAIClient();

      const prompt =
        classificationMode === 'cifar10'
          ? `Analyse cette image comme un classificateur CNN entraîné sur CIFAR-10.
Les 10 classes exactes CIFAR-10 sont : ${CIFAR10_CLASSES.join(', ')}.
1. Identifie la classe CIFAR-10 la plus probable (même si l'objet est atypique, attribue les probabilités softmax sur ces 10 classes exactes, dont la somme fait 1.0).
2. Indique également l'objet réel précis observé dans l'image (champ detectedObject, ex: "Avion de ligne biréacteur", "Chat tigré", etc.).
3. Estime la zone d'attention spatiale principale (Grad-CAM bounding box en pourcentage 0-100 : x, y, width, height) où les filtres convolutifs s'activent le plus.
4. Décris 3 à 4 caractéristiques visuelles extraites par les couches convolutives (contours, textures, géométrie, couleurs dominantes).
5. Rédige une brève explication technique en français (2 phrases max) expliquant pourquoi le réseau (${selectedBackbone}) aboutit à cette prédiction.`
          : `Analyse cette image en mode Transfer Learning avec le backbone ${selectedBackbone}.
1. Identifie l'objet principal avec précision (en français) et donne les 5 classes candidates les plus probables avec leurs probabilités softmax (somme <= 1.0, triées par ordre décroissant).
2. Indique la classe CIFAR-10 la plus proche si applicable ou la catégorie sémantique générale.
3. Estime la zone d'attention spatiale principale (Grad-CAM bounding box en pourcentage 0-100 : x, y, width, height).
4. Décris 3 à 4 caractéristiques visuelles extraites par les couches convolutives profondes.
5. Rédige une brève explication technique en français (2 phrases max) expliquant comment le Transfer Learning exploite ces motifs.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: safeMime,
                data: cleanBase64,
              },
            },
            { text: prompt },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              topLabel: {
                type: Type.STRING,
                description:
                  'En mode cifar10, une des 10 classes exactes CIFAR-10. En mode transfer, le nom précis de la classe principale en français.',
              },
              detectedObject: {
                type: Type.STRING,
                description: 'Description courte et précise de l’objet principal visible.',
              },
              confidence: {
                type: Type.NUMBER,
                description: 'Probabilité de la classe principale entre 0 et 1.',
              },
              predictions: {
                type: Type.ARRAY,
                description:
                  'En mode cifar10, les 10 classes CIFAR-10 avec leur probabilité. En mode transfer, les 5 meilleures classes.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    probability: { type: Type.NUMBER },
                  },
                  required: ['label', 'probability'],
                },
              },
              spatialFocus: {
                type: Type.OBJECT,
                properties: {
                  x: { type: Type.NUMBER, description: 'Position gauche en % (0-100)' },
                  y: { type: Type.NUMBER, description: 'Position haut en % (0-100)' },
                  width: { type: Type.NUMBER, description: 'Largeur en % (5-100)' },
                  height: { type: Type.NUMBER, description: 'Hauteur en % (5-100)' },
                },
                required: ['x', 'y', 'width', 'height'],
              },
              visualFeatures: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    layer: {
                      type: Type.STRING,
                      description: 'Ex: Conv1 (Bords), Conv2 (Textures), Conv3 (Formes)',
                    },
                    cue: {
                      type: Type.STRING,
                      description: 'Indice visuel détecté dans l’image',
                    },
                    activation: {
                      type: Type.NUMBER,
                      description: 'Intensité d’activation normalisée entre 0 et 1',
                    },
                  },
                  required: ['layer', 'cue', 'activation'],
                },
              },
              explanation: {
                type: Type.STRING,
                description: 'Explication concise en français (2 phrases max).',
              },
            },
            required: [
              'topLabel',
              'detectedObject',
              'confidence',
              'predictions',
              'spatialFocus',
              'visualFeatures',
              'explanation',
            ],
          },
        },
      });

      const rawText = response.text;
      if (!rawText) {
        res.status(502).json({ error: 'Réponse vide du modèle de vision.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({
        mode: classificationMode,
        backbone: selectedBackbone,
        ...parsed,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Erreur interne lors de la classification de l’image.';
      console.error('Classification error:', err);
      const status =
        message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 500;
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
