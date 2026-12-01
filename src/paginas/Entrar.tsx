import { useState, type FormEvent } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { KeyRound, Loader2, LogIn, Mail, UserPlus } from 'lucide-react';
import marca from '../marca.svg';
import { useSessao } from '../ganchos/sessao';
import { mensagemErro } from '../dados/erros';
import { Campo, cx, MensagemErro } from '../componentes/ui';

type Modo = 'entrar' | 'cadastrar' | 'recuperar';

export function PaginaEntrar() {
  const { usuario, carregando, entrar, cadastrar, recuperarSenha } = useSessao();
  const [params] = useSearchParams();
  const voltar = params.get('voltar') || '/';
  const [modo, setModo] = useState<Modo>('entrar');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  if (!carregando && usuario) return <Navigate to={voltar.startsWith('/') ? voltar : '/'} replace />;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setAviso(null);
    if (modo === 'cadastrar') {
      if (!nome.trim()) return setErro('Informe como você quer ser chamado nas mesas.');
      if (senha.length < 6) return setErro('A senha precisa ter pelo menos 6 caracteres.');
      if (senha !== confirmacao) return setErro('As senhas não conferem.');
    }
    setOcupado(true);
    try {
      if (modo === 'entrar') await entrar(email, senha);
      else if (modo === 'cadastrar') await cadastrar(nome, email, senha);
      else {
        await recuperarSenha(email);
        setAviso('Se existir uma conta com este e-mail, enviamos um link para redefinir a senha. Confira também a caixa de spam.');
      }
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setOcupado(false);
    }
  }

  const titulos: Record<Modo, string> = {
    entrar: 'Acessar os arquivos',
    cadastrar: 'Criar conta de agente',
    recuperar: 'Recuperar senha',
  };

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <img src={marca} alt="" className="mb-4 size-16 rounded-2xl ring-1 ring-borda-forte" />
          <h1 className="font-titulo text-4xl font-bold tracking-wide">Paranormal Sheets</h1>
          <p className="mt-2 text-sm text-suave">Fichas e mesas para Ordem Paranormal 2ª Edição (Alpha) — apoio para o RPG presencial.</p>
        </div>
        <div className="cartao cartao-documento p-6 sm:p-8">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-titulo text-xl font-semibold">{titulos[modo]}</h2>
            <span className="carimbo border-sangue-vivo/70 text-sangue-claro">Confidencial</span>
          </div>
          {modo !== 'recuperar' && (
            <div className="mb-5 grid grid-cols-2 rounded-lg border border-borda bg-fundo/60 p-1" role="tablist">
              {(['entrar', 'cadastrar'] as const).map((m) => (
                <button
                  key={m}
                  role="tab"
                  aria-selected={modo === m}
                  className={cx('rounded-md py-2 text-sm font-semibold', modo === m ? 'bg-painel-3 text-texto' : 'text-suave hover:text-texto')}
                  onClick={() => {
                    setModo(m);
                    setErro(null);
                  }}
                >
                  {m === 'entrar' ? 'Entrar' : 'Criar conta'}
                </button>
              ))}
            </div>
          )}
          <form onSubmit={enviar} className="flex flex-col gap-4" noValidate>
            {modo === 'cadastrar' && (
              <Campo rotulo="Seu nome" dica="Aparece para o mestre e no histórico da mesa.">
                {(id) => <input id={id} className="campo" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="nickname" maxLength={80} />}
              </Campo>
            )}
            <Campo rotulo="E-mail">
              {(id) => (
                <input id={id} type="email" className="campo" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
              )}
            </Campo>
            {modo !== 'recuperar' && (
              <Campo rotulo="Senha">
                {(id) => (
                  <input
                    id={id}
                    type="password"
                    className="campo"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
                    required
                  />
                )}
              </Campo>
            )}
            {modo === 'cadastrar' && (
              <Campo rotulo="Confirme a senha">
                {(id) => (
                  <input id={id} type="password" className="campo" value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} autoComplete="new-password" />
                )}
              </Campo>
            )}
            {erro && <MensagemErro>{erro}</MensagemErro>}
            {aviso && <p className="rounded-lg border border-sucesso/40 bg-sucesso/10 px-3 py-2 text-sm text-green-100">{aviso}</p>}
            <button type="submit" className="botao-primario mt-1 h-11" disabled={ocupado}>
              {ocupado ? (
                <Loader2 className="size-4 animate-spin" />
              ) : modo === 'entrar' ? (
                <LogIn className="size-4" />
              ) : modo === 'cadastrar' ? (
                <UserPlus className="size-4" />
              ) : (
                <Mail className="size-4" />
              )}
              {modo === 'entrar' ? 'Entrar' : modo === 'cadastrar' ? 'Criar conta' : 'Enviar link de redefinição'}
            </button>
          </form>
          <div className="mt-5 text-center text-sm">
            {modo === 'recuperar' ? (
              <button className="text-suave underline-offset-4 hover:text-texto hover:underline" onClick={() => setModo('entrar')}>
                Voltar para o acesso
              </button>
            ) : (
              <button
                className="inline-flex items-center gap-1.5 text-suave underline-offset-4 hover:text-texto hover:underline"
                onClick={() => {
                  setModo('recuperar');
                  setErro(null);
                }}
              >
                <KeyRound className="size-3.5" /> Esqueci minha senha
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
