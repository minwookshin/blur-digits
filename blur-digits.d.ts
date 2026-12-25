export type Motion = {
  /** Roll time in milliseconds. Use zero for an immediate update. */
  duration?: number;
  /** Directional blur in pixels. */
  blur?: number;
  /** Vertical travel in em. */
  travel?: number;
  /** Zero follows the change in value. */
  trend?: -1 | 0 | 1;
};

export type Options = Motion & {
  locale?: string | string[];
  format?: Intl.NumberFormatOptions;
};

export type UpdateOptions = Motion & {
  sweep?: boolean;
  previewScale?: number;
};

export type HoldOptions = UpdateOptions & {
  step?: number;
  min?: number;
  max?: number;
  onChange?: (value: number) => void;
};

export type Setter = {
  (value: number, options?: UpdateOptions): void;
  hold(sign: 1 | -1, options?: HoldOptions): () => void;
};

export function blurDigits(element: HTMLElement, options?: Options): Setter;
