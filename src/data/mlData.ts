export interface SampleImage {
  id: string;
  title: string;
  cifarClass: string;
  src: string;
  subtitle: string;
}

export const SAMPLE_IMAGES: SampleImage[] = [
  {
    id: 'airplane',
    title: 'Avion de ligne',
    cifarClass: 'avion',
    src: '/src/assets/images/sample_cifar_airplane_1796483020273.jpg',
    subtitle: 'Classe CIFAR-10 : avion',
  },
  {
    id: 'cat',
    title: 'Chat tigré',
    cifarClass: 'chat',
    src: '/src/assets/images/sample_cifar_cat_1796483019722.jpg',
    subtitle: 'Classe CIFAR-10 : chat',
  },
  {
    id: 'car',
    title: 'Coupé sport',
    cifarClass: 'automobile',
    src: '/src/assets/images/sample_cifar_car_1796483020008.jpg',
    subtitle: 'Classe CIFAR-10 : automobile',
  },
  {
    id: 'ship',
    title: 'Porte-conteneurs',
    cifarClass: 'navire',
    src: '/src/assets/images/sample_cifar_ship_1796483020303.jpg',
    subtitle: 'Classe CIFAR-10 : navire',
  },
  {
    id: 'deer',
    title: 'Cerf en forêt',
    cifarClass: 'cerf',
    src: '/src/assets/images/sample_cifar_deer_1796483020973.jpg',
    subtitle: 'Classe CIFAR-10 : cerf',
  },
  {
    id: 'frog',
    title: 'Rainette verte',
    cifarClass: 'grenouille',
    src: '/src/assets/images/sample_cifar_frog_1796483020747.jpg',
    subtitle: 'Classe CIFAR-10 : grenouille',
  },
];

export const CIFAR10_CLASSES = [
  { id: 'avion', en: 'airplane', group: 'Véhicule aérien' },
  { id: 'automobile', en: 'automobile', group: 'Véhicule terrestre' },
  { id: 'oiseau', en: 'bird', group: 'Faune ailée' },
  { id: 'chat', en: 'cat', group: 'Mammifère' },
  { id: 'cerf', en: 'deer', group: 'Mammifère' },
  { id: 'chien', en: 'dog', group: 'Mammifère' },
  { id: 'grenouille', en: 'frog', group: 'Amphibien' },
  { id: 'cheval', en: 'horse', group: 'Mammifère' },
  { id: 'navire', en: 'ship', group: 'Véhicule maritime' },
  { id: 'camion', en: 'truck', group: 'Véhicule terrestre' },
] as const;

export interface BackboneOption {
  id: string;
  name: string;
  params: string;
  cifarAcc: string;
  latency: string;
  summary: string;
}

export const BACKBONE_OPTIONS: BackboneOption[] = [
  {
    id: 'ResNet-50 (ImageNet)',
    name: 'ResNet-50',
    params: '25.6M params',
    cifarAcc: '96.1%',
    latency: '14 ms',
    summary: 'Blocs résiduels à connexions sautées, idéal pour le fine-tuning haute précision.',
  },
  {
    id: 'EfficientNet-B0',
    name: 'EfficientNet-B0',
    params: '5.3M params',
    cifarAcc: '95.4%',
    latency: '9 ms',
    summary: 'Mise à l’échelle composée (largeur, profondeur, résolution) avec MBConv.',
  },
  {
    id: 'MobileNetV3-Small',
    name: 'MobileNetV3-Small',
    params: '2.5M params',
    cifarAcc: '92.8%',
    latency: '4 ms',
    summary: 'Convolutions séparables en profondeur pour l’inférence embarquée et temps réel.',
  },
  {
    id: 'CNN 3-Blocs (Scratch)',
    name: 'CNN 3-Blocs',
    params: '1.2M params',
    cifarAcc: '78.4%',
    latency: '3 ms',
    summary: 'Architecture séquentielle Conv2D + BatchNorm + MaxPool entraînée de zéro sur CIFAR-10.',
  },
];

export interface ConvolutionKernelPreset {
  id: string;
  name: string;
  matrix: number[];
  description: string;
  bias: number;
}

export const KERNEL_PRESETS: ConvolutionKernelPreset[] = [
  {
    id: 'sobel_x',
    name: 'Sobel Vertical (Gx)',
    matrix: [-1, 0, 1, -2, 0, 2, -1, 0, 1],
    description: 'Détecte les transitions horizontales et les bords verticaux (ailes, troncs, façades).',
    bias: 0,
  },
  {
    id: 'sobel_y',
    name: 'Sobel Horizontal (Gy)',
    matrix: [-1, -2, -1, 0, 0, 0, 1, 2, 1],
    description: 'Isole les arêtes horizontales telles que la ligne d’horizon, le fuselage ou les routes.',
    bias: 0,
  },
  {
    id: 'laplacian',
    name: 'Laplacien (Contours)',
    matrix: [0, -1, 0, -1, 4, -1, 0, -1, 0],
    description: 'Filtre isotrope sensible aux variations rapides d’intensité dans toutes les directions.',
    bias: 0,
  },
  {
    id: 'sharpen',
    name: 'Accentuation (Sharpen)',
    matrix: [0, -1, 0, -1, 5, -1, 0, -1, 0],
    description: 'Renforce les hautes fréquences et les micro-textures (pelage, plumes, grille).',
    bias: 0,
  },
  {
    id: 'gaussian',
    name: 'Flou Gaussien 3×3',
    matrix: [1, 2, 1, 2, 4, 2, 1, 2, 1].map((v) => Number((v / 16).toFixed(3))),
    description: 'Lisse le bruit haute fréquence avant la détection de contours dans les couches précoces.',
    bias: 0,
  },
];

export interface CnnLayerNode {
  id: string;
  name: string;
  type: string;
  inputShape: string;
  outputShape: string;
  params: string;
  role: string;
  math: string;
}

export const CNN_ARCHITECTURE_LAYERS: CnnLayerNode[] = [
  {
    id: 'input',
    name: 'Tenseur d’entrée',
    type: 'Input RGB',
    inputShape: '32 × 32 × 3',
    outputShape: '32 × 32 × 3',
    params: '0',
    role: 'Normalisation des canaux Rouge, Vert et Bleu sur [-1, 1] ou selon moyenne/écart-type ImageNet.',
    math: 'X_norm = (X / 255 - μ) / σ',
  },
  {
    id: 'conv1',
    name: 'Bloc Conv2D #1',
    type: 'Conv 3×3 + ReLU',
    inputShape: '32 × 32 × 3',
    outputShape: '32 × 32 × 32',
    params: '896',
    role: '32 noyaux 3×3 extraient les motifs primitifs : bords orientés, gradients de couleur et arêtes.',
    math: 'Y[i,j,k] = max(0, Σ W_k * X + b_k)',
  },
  {
    id: 'pool1',
    name: 'MaxPooling 2×2',
    type: 'Sous-échantillonnage',
    inputShape: '32 × 32 × 32',
    outputShape: '16 × 16 × 32',
    params: '0',
    role: 'Réduit la résolution spatiale par 2 pour gagner en invariance locale aux translations.',
    math: 'P[i,j] = max_{u,v ∈ 2×2} Y[2i+u, 2j+v]',
  },
  {
    id: 'conv2',
    name: 'Bloc Conv2D #2',
    type: 'Conv 3×3 + BatchNorm',
    inputShape: '16 × 16 × 32',
    outputShape: '16 × 16 × 64',
    params: '18 496',
    role: 'Combine les bords locaux en textures complexes : roues, yeux, plumes, coques ou feuillage.',
    math: 'BN(x) = γ · (x - μ_B) / √(σ_B² + ε) + β',
  },
  {
    id: 'pool2',
    name: 'Global Avg / MaxPool',
    type: 'Réduction spatiale',
    inputShape: '16 × 16 × 64',
    outputShape: '8 × 8 × 64',
    params: '0',
    role: 'Compresse les cartes d’activation avant la projection vers l’espace sémantique des classes.',
    math: 'z_k = (1 / H·W) Σ_{i,j} A_{i,j,k}',
  },
  {
    id: 'head',
    name: 'Tête Dense + Softmax',
    type: 'Linear(4096 → 10)',
    inputShape: '4096',
    outputShape: '10 probabilités',
    params: '40 970',
    role: 'Calcule les logits finaux puis applique Softmax pour obtenir une distribution sur les 10 classes.',
    math: 'P(y=c|x) = exp(z_c) / Σ_j exp(z_j)',
  },
];

export interface TrainingStrategy {
  id: 'scratch' | 'augmented' | 'transfer';
  name: string;
  subtitle: string;
  finalValAcc: number;
  finalValLoss: number;
  trainTime: string;
  epochs: Array<{
    epoch: number;
    trainAcc: number;
    valAcc: number;
    trainLoss: number;
    valLoss: number;
  }>;
  confusionMatrix: number[][]; // 10x10 normalized % or counts out of 1000 per class
}

function generateCurves(
  startAcc: number,
  maxTrainAcc: number,
  maxValAcc: number,
  startLoss: number,
  minTrainLoss: number,
  minValLoss: number,
  rate: number,
  overfitGap: number
) {
  return Array.from({ length: 30 }, (_, idx) => {
    const e = idx + 1;
    const progress = 1 - Math.exp(-rate * e);
    const valProgress = 1 - Math.exp(-(rate * 0.88) * e);
    const trainAcc = Number((startAcc + (maxTrainAcc - startAcc) * progress).toFixed(1));
    const wobble = Math.sin(e * 0.9) * 0.6;
    const valAcc = Number(
      Math.min(maxValAcc, Math.max(startAcc, startAcc + (maxValAcc - startAcc) * valProgress + wobble)).toFixed(1)
    );
    const trainLoss = Number((minTrainLoss + (startLoss - minTrainLoss) * Math.exp(-rate * 1.05 * e)).toFixed(3));
    const valLoss = Number(
      (
        minValLoss +
        (startLoss - minValLoss) * Math.exp(-rate * 0.85 * e) +
        (e > 15 ? (e - 15) * overfitGap : 0)
      ).toFixed(3)
    );
    return { epoch: e, trainAcc, valAcc, trainLoss, valLoss };
  });
}

// 10x10 CIFAR-10 confusion matrix (rows = true class, cols = predicted class, 1000 test images per class)
const SCRATCH_CM: number[][] = [
  [805, 18, 42, 16, 14, 7, 8, 12, 54, 24], // avion
  [19, 875, 4, 8, 3, 5, 7, 4, 18, 57],     // automobile
  [48, 6, 702, 58, 64, 46, 44, 20, 8, 4],  // oiseau
  [16, 8, 54, 628, 46, 164, 48, 22, 9, 5], // chat
  [14, 3, 52, 49, 756, 36, 34, 46, 7, 3],  // cerf
  [8, 5, 44, 158, 32, 694, 21, 31, 4, 3],  // chien
  [6, 7, 38, 44, 28, 19, 842, 6, 6, 4],    // grenouille
  [12, 4, 21, 32, 48, 39, 7, 825, 5, 7],   // cheval
  [46, 22, 11, 12, 5, 4, 6, 4, 870, 20],   // navire
  [21, 68, 6, 11, 4, 6, 5, 8, 28, 843],    // camion
];

const AUGMENTED_CM: number[][] = [
  [872, 11, 29, 10, 8, 4, 5, 7, 39, 15],
  [12, 926, 2, 5, 2, 3, 4, 2, 11, 33],
  [31, 3, 794, 41, 46, 32, 31, 14, 5, 3],
  [10, 5, 39, 738, 32, 118, 33, 15, 6, 4],
  [9, 2, 36, 34, 839, 24, 22, 28, 4, 2],
  [5, 3, 30, 112, 22, 786, 13, 24, 3, 2],
  [4, 4, 25, 31, 19, 12, 895, 4, 4, 2],
  [8, 2, 14, 21, 32, 26, 4, 885, 3, 5],
  [31, 14, 7, 8, 3, 2, 4, 3, 916, 12],
  [13, 42, 4, 7, 2, 4, 3, 5, 19, 901],
];

const TRANSFER_CM: number[][] = [
  [974, 3, 6, 2, 1, 1, 1, 1, 9, 2],
  [2, 982, 0, 1, 0, 0, 1, 0, 3, 11],
  [7, 0, 956, 10, 9, 7, 6, 3, 1, 1],
  [2, 1, 9, 924, 7, 42, 8, 5, 1, 1],
  [2, 0, 8, 7, 964, 5, 4, 9, 1, 0],
  [1, 0, 6, 39, 5, 938, 3, 7, 1, 0],
  [1, 1, 6, 7, 4, 3, 976, 1, 1, 0],
  [1, 0, 3, 5, 8, 6, 1, 974, 1, 1],
  [7, 3, 1, 2, 1, 0, 1, 1, 981, 3],
  [3, 12, 0, 1, 0, 1, 0, 1, 4, 978],
];

export const TRAINING_STRATEGIES: TrainingStrategy[] = [
  {
    id: 'scratch',
    name: 'CNN From Scratch',
    subtitle: '3 blocs Conv2D · 1.2M params · sans augmentation',
    finalValAcc: 78.4,
    finalValLoss: 0.782,
    trainTime: '4 min 10 s (T4)',
    epochs: generateCurves(24, 94.8, 78.4, 2.18, 0.165, 0.695, 0.14, 0.008),
    confusionMatrix: SCRATCH_CM,
  },
  {
    id: 'augmented',
    name: 'CNN + Data Augmentation',
    subtitle: 'RandomCrop + HorizontalFlip + Dropout(0.3)',
    finalValAcc: 85.2,
    finalValLoss: 0.448,
    trainTime: '6 min 45 s (T4)',
    epochs: generateCurves(22, 90.4, 85.2, 2.21, 0.285, 0.448, 0.12, 0.001),
    confusionMatrix: AUGMENTED_CM,
  },
  {
    id: 'transfer',
    name: 'Transfer Learning (ResNet-50)',
    subtitle: 'Poids ImageNet pré-entraînés + Fine-tuning 224×224',
    finalValAcc: 96.1,
    finalValLoss: 0.129,
    trainTime: '9 min 20 s (T4)',
    epochs: generateCurves(68, 99.1, 96.1, 0.94, 0.032, 0.129, 0.25, 0.0004),
    confusionMatrix: TRANSFER_CM,
  },
];

export interface CodeGenConfig {
  framework: 'pytorch' | 'tensorflow';
  backbone: 'resnet50' | 'mobilenetv3' | 'efficientnet' | 'custom_cnn';
  freezeBackbone: boolean;
  optimizer: 'adamw' | 'sgd';
  dataset: 'cifar10' | 'custom';
}

export function generateTrainingCode(cfg: CodeGenConfig): string {
  const lr = cfg.optimizer === 'adamw' ? '3e-4' : '1e-2';
  const numClassesComment =
    cfg.dataset === 'cifar10' ? '10  # CIFAR-10 classes' : 'num_classes  # Dossier personnalisé';
  const numClassesVal = cfg.dataset === 'cifar10' ? '10' : 'len(class_names)';

  if (cfg.framework === 'pytorch') {
    const modelBlock =
      cfg.backbone === 'custom_cnn'
        ? `class SimpleCNN(nn.Module):
    def __init__(self, num_classes=${numClassesVal}):
        super().__init__()
        self.features = nn.Sequential(
            nn.Conv2d(3, 32, kernel_size=3, padding=1),
            nn.BatchNorm2d(32),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(2),
            nn.Conv2d(32, 64, kernel_size=3, padding=1),
            nn.BatchNorm2d(64),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(2),
            nn.Conv2d(64, 128, kernel_size=3, padding=1),
            nn.ReLU(inplace=True),
            nn.AdaptiveAvgPool2d((1, 1)),
        )
        self.classifier = nn.Sequential(
            nn.Flatten(),
            nn.Dropout(0.3),
            nn.Linear(128, num_classes),
        )

    def forward(self, x):
        return self.classifier(self.features(x))

model = SimpleCNN().to(device)`
        : cfg.backbone === 'resnet50'
          ? `weights = models.ResNet50_Weights.IMAGENET1K_V2
model = models.resnet50(weights=weights)
${cfg.freezeBackbone ? 'for param in model.parameters():\n    param.requires_grad = False\n' : ''}model.fc = nn.Sequential(
    nn.Dropout(0.25),
    nn.Linear(model.fc.in_features, ${numClassesVal})
)
model = model.to(device)`
          : cfg.backbone === 'mobilenetv3'
            ? `weights = models.MobileNet_V3_Small_Weights.IMAGENET1K_V1
model = models.mobilenet_v3_small(weights=weights)
${cfg.freezeBackbone ? 'for param in model.features.parameters():\n    param.requires_grad = False\n' : ''}in_features = model.classifier[-1].in_features
model.classifier[-1] = nn.Linear(in_features, ${numClassesVal})
model = model.to(device)`
            : `weights = models.EfficientNet_B0_Weights.IMAGENET1K_V1
model = models.efficientnet_b0(weights=weights)
${cfg.freezeBackbone ? 'for param in model.features.parameters():\n    param.requires_grad = False\n' : ''}in_features = model.classifier[1].in_features
model.classifier[1] = nn.Linear(in_features, ${numClassesVal})
model = model.to(device)`;

    const imgSize = cfg.backbone === 'custom_cnn' ? 32 : 224;
    const datasetLoader =
      cfg.dataset === 'cifar10'
        ? `train_ds = datasets.CIFAR10(root="./data", train=True, download=True, transform=train_tf)
val_ds = datasets.CIFAR10(root="./data", train=False, download=True, transform=val_tf)`
        : `train_ds = datasets.ImageFolder(root="./data/train", transform=train_tf)
val_ds = datasets.ImageFolder(root="./data/val", transform=val_tf)
class_names = train_ds.classes`;

    const optLine =
      cfg.optimizer === 'adamw'
        ? `optimizer = torch.optim.AdamW(filter(lambda p: p.requires_grad, model.parameters()), lr=${lr}, weight_decay=1e-4)`
        : `optimizer = torch.optim.SGD(filter(lambda p: p.requires_grad, model.parameters()), lr=${lr}, momentum=0.9, weight_decay=5e-4)`;

    return `import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from torchvision import datasets, models, transforms

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

train_tf = transforms.Compose([
    transforms.Resize((${imgSize}, ${imgSize})),
    transforms.RandomHorizontalFlip(),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])
val_tf = transforms.Compose([
    transforms.Resize((${imgSize}, ${imgSize})),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])

${datasetLoader}
train_loader = DataLoader(train_ds, batch_size=64, shuffle=True, num_workers=2)
val_loader = DataLoader(val_ds, batch_size=64, shuffle=False, num_workers=2)

${modelBlock}

criterion = nn.CrossEntropyLoss()
${optLine}

for epoch in range(15):
    model.train()
    for images, labels in train_loader:
        images, labels = images.to(device), labels.to(device)
        optimizer.zero_grad()
        loss = criterion(model(images), labels)
        loss.backward()
        optimizer.step()`;
  }

  // TensorFlow / Keras
  const imgSize = cfg.backbone === 'custom_cnn' ? 32 : 224;
  const tfDataset =
    cfg.dataset === 'cifar10'
      ? `(x_train, y_train), (x_test, y_test) = tf.keras.datasets.cifar10.load_data()
NUM_CLASSES = ${numClassesComment}`
      : `train_ds = tf.keras.utils.image_dataset_from_directory("./data/train", image_size=(${imgSize}, ${imgSize}), batch_size=64)
val_ds = tf.keras.utils.image_dataset_from_directory("./data/val", image_size=(${imgSize}, ${imgSize}), batch_size=64)
NUM_CLASSES = len(train_ds.class_names)`;

  const tfModel =
    cfg.backbone === 'custom_cnn'
      ? `model = models.Sequential([
    layers.Input(shape=(32, 32, 3)),
    layers.Rescaling(1.0 / 255),
    layers.RandomFlip("horizontal"),
    layers.Conv2D(32, 3, padding="same", activation="relu"),
    layers.BatchNormalization(),
    layers.MaxPooling2D(),
    layers.Conv2D(64, 3, padding="same", activation="relu"),
    layers.BatchNormalization(),
    layers.MaxPooling2D(),
    layers.GlobalAveragePooling2D(),
    layers.Dropout(0.3),
    layers.Dense(NUM_CLASSES, activation="softmax"),
])`
      : (() => {
          const appName =
            cfg.backbone === 'resnet50'
              ? 'ResNet50'
              : cfg.backbone === 'mobilenetv3'
                ? 'MobileNetV3Small'
                : 'EfficientNetB0';
          const preprocess =
            cfg.backbone === 'resnet50'
              ? 'tf.keras.applications.resnet50.preprocess_input'
              : cfg.backbone === 'mobilenetv3'
                ? 'tf.keras.applications.mobilenet_v3.preprocess_input'
                : 'tf.keras.applications.efficientnet.preprocess_input';
          return `base_model = tf.keras.applications.${appName}(
    include_top=False,
    weights="imagenet",
    input_shape=(224, 224, 3),
)
base_model.trainable = ${cfg.freezeBackbone ? 'False' : 'True'}

inputs = layers.Input(shape=(32, 32, 3))
x = layers.Resizing(224, 224)(inputs)
x = layers.RandomFlip("horizontal")(x)
x = ${preprocess}(x)
x = base_model(x, training=${cfg.freezeBackbone ? 'False' : 'True'})
x = layers.GlobalAveragePooling2D()(x)
x = layers.Dropout(0.25)(x)
outputs = layers.Dense(NUM_CLASSES, activation="softmax")(x)
model = tf.keras.Model(inputs, outputs)`;
        })();

  const tfOpt =
    cfg.optimizer === 'adamw'
      ? `tf.keras.optimizers.AdamW(learning_rate=${lr}, weight_decay=1e-4)`
      : `tf.keras.optimizers.SGD(learning_rate=${lr}, momentum=0.9)`;

  const fitCall =
    cfg.dataset === 'cifar10'
      ? `model.fit(x_train, y_train, validation_data=(x_test, y_test), epochs=15, batch_size=64)`
      : `model.fit(train_ds, validation_data=val_ds, epochs=15)`;

  return `import tensorflow as tf
from tensorflow.keras import layers, models

${tfDataset}

${tfModel}

model.compile(
    optimizer=${tfOpt},
    loss="sparse_categorical_crossentropy",
    metrics=["accuracy"],
)

${fitCall}`;
}
