import { useRef, useState, type ReactNode } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { db } from '../firebase';
import { removerImagem, salvarImagem, type AlvoImagem } from '../dados/imagens';
import { mensagemErro } from '../dados/erros';
import { comprimirImagem } from '../lib/imagem';
import { useAvisos } from './ui';

/**
 * Seleciona uma imagem do dispositivo, reduz e comprime no navegador (até
 * 100 KiB) e grava a miniatura em um documento separado do Firestore.
 * Depois chama `aoTrocar(novaVersao)` para a ficha/mesa apontar para ela.
 */
export function SeletorImagem({
  alvo,
  temImagem,
  aoTrocar,
  ladoMaior = 480,
  proporcao = 1,
  rotulo = 'Enviar imagem',
  icone,
  className = 'botao-secundario',
  rotuloCompacto = false,
}: {
  alvo: AlvoImagem;
  temImagem: boolean;
  aoTrocar: (versao: number) => Promise<void>;
  ladoMaior?: number;
  proporcao?: number;
  rotulo?: string;
  icone?: ReactNode;
  className?: string;
  /** No celular mostra só o ícone. */
  rotuloCompacto?: boolean;
}) {
  const entrada = useRef<HTMLInputElement>(null);
  const [ocupado, setOcupado] = useState(false);
  const avisar = useAvisos();

  async function escolher(arquivo: File | undefined) {
    if (!arquivo) return;
    setOcupado(true);
    try {
      const img = await comprimirImagem(arquivo, { ladoMaior, proporcao });
      await salvarImagem(db(), alvo, img);
      await aoTrocar(Date.now());
      avisar(`Imagem salva (${Math.round((img.base64.length * 3) / 4 / 1024)} KiB).`, 'sucesso');
    } catch (e) {
      avisar(e instanceof Error && !('code' in e) ? e.message : mensagemErro(e), 'erro');
    } finally {
      setOcupado(false);
      if (entrada.current) entrada.current.value = '';
    }
  }

  async function remover() {
    setOcupado(true);
    try {
      await aoTrocar(0);
      await removerImagem(db(), alvo);
      avisar('Imagem removida.', 'info');
    } catch (e) {
      avisar(mensagemErro(e), 'erro');
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="flex flex-wrap justify-center gap-1">
      <input
        ref={entrada}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void escolher(e.target.files?.[0])}
        data-entrada-imagem
      />
      <button type="button" className={className} disabled={ocupado} onClick={() => entrada.current?.click()} aria-label={rotulo}>
        {ocupado ? <Loader2 className="size-4 animate-spin" /> : (icone ?? <ImagePlus className="size-4" />)}
        <span className={rotuloCompacto ? 'hidden sm:inline' : undefined}>{rotulo}</span>
      </button>
      {temImagem && (
        <button type="button" className="botao-fantasma" disabled={ocupado} onClick={() => void remover()} aria-label="Remover imagem">
          <Trash2 className="size-4" />
        </button>
      )}
    </div>
  );
}
