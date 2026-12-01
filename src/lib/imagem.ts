import { LIMITE_IMAGEM_BYTES, type ImagemCodificada } from '../dados/imagens';

const LIMITE_BASE64 = Math.ceil(LIMITE_IMAGEM_BYTES / 3) * 4;

function carregar(arquivo: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(arquivo);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Não foi possível ler esta imagem. Use JPG, PNG ou WebP.'));
    };
    img.src = url;
  });
}

function suportaWebp(): boolean {
  const c = document.createElement('canvas');
  c.width = c.height = 1;
  return c.toDataURL('image/webp').startsWith('data:image/webp');
}

/**
 * Redimensiona e comprime a imagem no navegador até caber em 100 KiB.
 * `proporcao` corta a imagem no centro (1 = quadrado para retratos).
 */
export async function comprimirImagem(arquivo: File, opcoes: { ladoMaior: number; proporcao?: number }): Promise<ImagemCodificada> {
  if (!arquivo.type.startsWith('image/')) throw new Error('Selecione um arquivo de imagem.');
  if (arquivo.size > 25 * 1024 * 1024) throw new Error('A imagem é muito grande (máximo de 25 MB antes da compressão).');
  const img = await carregar(arquivo);
  let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
  if (opcoes.proporcao) {
    const atual = sw / sh;
    if (atual > opcoes.proporcao) {
      sw = Math.round(sh * opcoes.proporcao);
      sx = Math.round((img.naturalWidth - sw) / 2);
    } else {
      sh = Math.round(sw / opcoes.proporcao);
      sy = Math.round((img.naturalHeight - sh) / 2);
    }
  }
  const tipo: ImagemCodificada['tipo'] = suportaWebp() ? 'image/webp' : 'image/jpeg';
  let lado = opcoes.ladoMaior;
  for (let rodada = 0; rodada < 6; rodada++) {
    const escala = Math.min(1, lado / Math.max(sw, sh));
    const w = Math.max(1, Math.round(sw * escala));
    const h = Math.max(1, Math.round(sh * escala));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Seu navegador não permitiu processar a imagem.');
    ctx.fillStyle = '#0a0c0b';
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    for (const qualidade of [0.86, 0.76, 0.66, 0.56, 0.46]) {
      const url = canvas.toDataURL(tipo, qualidade);
      const base64 = url.slice(url.indexOf(',') + 1);
      if (base64.length <= LIMITE_BASE64) return { base64, tipo };
    }
    lado = Math.round(lado * 0.75);
  }
  throw new Error('Não foi possível reduzir a imagem para 100 KiB.');
}
