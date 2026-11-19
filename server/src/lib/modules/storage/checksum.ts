// S3 carries a SHA-256 as base64 of the raw digest, while jlmr's content hash is hex. Written
// without Buffer, because the Expo app's typecheck reads these files through the router type and
// has no Node types.

export function checksum_hexToBase64(hex: string): string {
  let binary = "";
  for (let index = 0; index < hex.length; index += 2) {
    binary += String.fromCharCode(Number.parseInt(hex.slice(index, index + 2), 16));
  }
  return btoa(binary);
}

export function checksum_base64ToHex(base64: string): string {
  return Array.from(atob(base64), (char) => char.charCodeAt(0).toString(16).padStart(2, "0")).join("");
}
