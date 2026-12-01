const dataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'medium' });
const data = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' });
const hora = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

type ComData = { toDate(): Date } | Date | null | undefined;

function paraData(v: ComData): Date | null {
  if (!v) return null;
  return v instanceof Date ? v : v.toDate();
}

export const formatarDataHora = (v: ComData) => {
  const d = paraData(v);
  return d ? dataHora.format(d) : '—';
};
export const formatarData = (v: ComData) => {
  const d = paraData(v);
  return d ? data.format(d) : '—';
};
export const formatarHora = (v: ComData) => {
  const d = paraData(v);
  return d ? hora.format(d) : '—';
};

export function comSinal(n: number): string {
  return n > 0 ? `+${n}` : `${n}`;
}

export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return '?';
  return (partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
}

export function plural(n: number, um: string, varios: string) {
  return `${n} ${n === 1 ? um : varios}`;
}
