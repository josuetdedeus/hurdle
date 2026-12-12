// Local preview shim for @forge/bridge (active ONLY under `vite --mode preview`).
// Production `vite build` always uses the real `@forge/bridge` package.

type MockInvoke = (fnKey: string, payload?: Record<string, unknown>) => Promise<unknown>;

export async function invoke<T = unknown>(
  fnKey: string,
  payload?: Record<string, unknown>,
): Promise<T> {
  const fn = (window as unknown as { __HURDLE_MOCK_INVOKE__?: MockInvoke })
    .__HURDLE_MOCK_INVOKE__;
  if (!fn) {
    throw new Error('Preview mock invoke not initialized.');
  }
  return fn(fnKey, payload) as Promise<T>;
}

export const view = {
  theme: {
    enable: async () => undefined,
  },
  getContext: async () => {
    const colorMode =
      (window as unknown as { __HURDLE_PREVIEW_THEME__?: 'light' | 'dark' })
        .__HURDLE_PREVIEW_THEME__ ?? 'light';
    return { theme: { colorMode } };
  },
};

export const router = {
  open: async (_url: string) => undefined,
};

export const rovo = {
  isEnabled: async () => true,
  open: async (_payload: Record<string, unknown>) => undefined,
};
