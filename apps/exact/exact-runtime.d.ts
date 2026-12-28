// Exact injects these from app.json and the native clipboard interface at build time.
interface ImportMeta {
  readonly env: { readonly RAKAZO_API_URL?: string };
}

declare module "@exact/clipboard" {
  export function writeText(data: string): Promise<void>;
}
