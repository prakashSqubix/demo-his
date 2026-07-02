import { convertToExcalidrawElements } from '@excalidraw/excalidraw';
import type { BinaryFiles, ExcalidrawInitialDataState } from '@excalidraw/excalidraw/types';

import type { ExcalidrawScene, StoredAnnotationScene } from './types';

export const getAnnotationStorageKey = (documentId: string) => `emr-lab-annotation-${documentId}`;

const IMAGE_ANNOTATION_BACKGROUND_PREFIX = 'emr-lab-image-background-';

const isImageBackgroundElement = (
  element: NonNullable<ExcalidrawInitialDataState['elements']>[number]
) =>
  Boolean(
    element.type === 'image' &&
    element.customData &&
    typeof element.customData === 'object' &&
    'annotationRole' in element.customData &&
    element.customData.annotationRole === 'background'
  );

export const stripImageBackgroundFromScene = (scene: StoredAnnotationScene): StoredAnnotationScene => {
  const backgroundFileIds = new Set(
    scene.elements.filter(isImageBackgroundElement).map((element: any) => element.fileId).filter(Boolean)
  );

  return {
    ...scene,
    elements: scene.elements.filter((element) => !isImageBackgroundElement(element)),
    files: Object.fromEntries(
      Object.entries(scene.files).filter(([fileId]) => !backgroundFileIds.has(fileId))
    ),
  };
};

const readBlobAsDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error || new Error('Failed to read image file'));
    reader.readAsDataURL(blob);
  });

const getImageDimensions = (src: string) =>
  new Promise<{ width: number; height: number }>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => reject(new Error('Failed to load image dimensions'));
    image.src = src;
  });

export const buildImageAnnotationScene = async ({
  documentId,
  imageUrl,
  storedScene,
}: {
  documentId: string;
  imageUrl: string;
  storedScene: StoredAnnotationScene;
}): Promise<ExcalidrawScene> => {
  const sceneWithoutBackground = stripImageBackgroundFromScene(storedScene);
  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch image annotation source (${response.status})`);
  }

  const blob = await response.blob();
  const dataUrl = await readBlobAsDataUrl(blob);
  const { width, height } = await getImageDimensions(dataUrl);
  const fileId = `${IMAGE_ANNOTATION_BACKGROUND_PREFIX}${documentId}`;
  const backgroundFiles: any = {
    [fileId]: {
      id: fileId,
      dataURL: dataUrl as BinaryFiles[string]['dataURL'],
      mimeType: (blob.type || 'image/png') as BinaryFiles[string]['mimeType'],
      created: Date.now(),
    },
  };

  const [backgroundElement] = convertToExcalidrawElements([
    {
      id: `${fileId}-element`,
      type: 'image',
      fileId: fileId as any,
      x: 0,
      y: 0,
      width,
      height,
      locked: true,
      opacity: 100,
      customData: { annotationRole: 'background' },
    },
  ]);

  return {
    ...sceneWithoutBackground,
    elements: [backgroundElement, ...sceneWithoutBackground.elements],
    files: {
      ...backgroundFiles,
      ...sceneWithoutBackground.files,
    },
    appState: {
      viewBackgroundColor: 'transparent',
      currentItemFontFamily: sceneWithoutBackground.appState.currentItemFontFamily || 1,
    },
  };
};
