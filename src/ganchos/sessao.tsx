import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, db, firebaseConfigurado } from '../firebase';
import { garantirPerfil, salvarNomePerfil } from '../dados/usuarios';
import type { Ator } from '../tipos';

interface Sessao {
  usuario: User | null;
  /** Nome exibido nas mesas e no histórico. */
  nome: string;
  ator: Ator | null;
  carregando: boolean;
  entrar(email: string, senha: string): Promise<void>;
  cadastrar(nome: string, email: string, senha: string): Promise<void>;
  recuperarSenha(email: string): Promise<void>;
  alterarNome(nome: string): Promise<void>;
  sair(): Promise<void>;
}

const Contexto = createContext<Sessao | null>(null);

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<User | null>(null);
  const [nome, setNome] = useState('');
  const [carregando, setCarregando] = useState(firebaseConfigurado);
  // Nome digitado no cadastro: o evento de login chega antes do updateProfile.
  const nomeCadastro = useRef('');

  useEffect(() => {
    if (!firebaseConfigurado) return;
    return onAuthStateChanged(auth(), async (u) => {
      setUsuario(u);
      if (u) {
        const padrao = nomeCadastro.current || u.displayName || u.email?.split('@')[0] || 'Agente';
        setNome(padrao);
        try {
          setNome(await garantirPerfil(db(), u.uid, padrao));
        } catch {
          /* perfil é complementar; segue com o nome padrão */
        }
      } else {
        setNome('');
      }
      setCarregando(false);
    });
  }, []);

  const entrar = useCallback(async (email: string, senha: string) => {
    await signInWithEmailAndPassword(auth(), email.trim(), senha);
  }, []);

  const cadastrar = useCallback(async (nomeNovo: string, email: string, senha: string) => {
    const limpo = nomeNovo.trim().slice(0, 80);
    nomeCadastro.current = limpo;
    const cred = await createUserWithEmailAndPassword(auth(), email.trim(), senha);
    if (limpo) {
      await updateProfile(cred.user, { displayName: limpo });
      await salvarNomePerfil(db(), cred.user.uid, limpo);
      setNome(limpo);
    }
  }, []);

  const recuperarSenha = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth(), email.trim());
  }, []);

  const alterarNome = useCallback(
    async (novo: string) => {
      if (!usuario) return;
      const limpo = novo.trim().slice(0, 80);
      if (!limpo) return;
      await updateProfile(usuario, { displayName: limpo });
      await salvarNomePerfil(db(), usuario.uid, limpo);
      setNome(limpo);
    },
    [usuario],
  );

  const sair = useCallback(async () => {
    await signOut(auth());
  }, []);

  const ator = useMemo(() => (usuario ? { uid: usuario.uid, nome: nome || 'Agente' } : null), [usuario, nome]);

  const valor = useMemo(
    () => ({ usuario, nome, ator, carregando, entrar, cadastrar, recuperarSenha, alterarNome, sair }),
    [usuario, nome, ator, carregando, entrar, cadastrar, recuperarSenha, alterarNome, sair],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSessao(): Sessao {
  const s = useContext(Contexto);
  if (!s) throw new Error('useSessao fora do ProvedorSessao');
  return s;
}

/** Para telas protegidas: o ator sempre existe ali. */
export function useAtor(): Ator {
  const { ator } = useSessao();
  if (!ator) throw new Error('Usuário não autenticado');
  return ator;
}
