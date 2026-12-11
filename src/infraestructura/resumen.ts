/** Resumen SHA-256 en hexadecimal (Web Crypto, disponible en navegadores y en Node.js 20+). */
export async function resumenSha256(texto: string): Promise<string> {
  const datos = new TextEncoder().encode(texto);
  const hash = await crypto.subtle.digest('SHA-256', datos);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
