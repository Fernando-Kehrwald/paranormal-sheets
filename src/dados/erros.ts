/** Erro com mensagem já pronta para o usuário (pt-BR). */
export class ErroAmigavel extends Error {}

export function codigoErro(e: unknown): string {
  if (e && typeof e === 'object' && 'code' in e && typeof (e as { code: unknown }).code === 'string') {
    return (e as { code: string }).code;
  }
  return '';
}

const MENSAGENS: Record<string, string> = {
  // Autenticação
  'auth/invalid-email': 'E-mail inválido.',
  'auth/missing-email': 'Informe o e-mail.',
  'auth/missing-password': 'Informe a senha.',
  'auth/user-disabled': 'Esta conta foi desativada.',
  'auth/user-not-found': 'E-mail ou senha incorretos.',
  'auth/wrong-password': 'E-mail ou senha incorretos.',
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/invalid-login-credentials': 'E-mail ou senha incorretos.',
  'auth/email-already-in-use': 'Já existe uma conta com este e-mail.',
  'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
  'auth/too-many-requests': 'Muitas tentativas. Aguarde alguns minutos e tente de novo.',
  'auth/network-request-failed': 'Sem conexão com o servidor. Verifique sua internet.',
  'auth/unauthorized-domain': 'Este domínio não está autorizado no Firebase Authentication.',
  'auth/operation-not-allowed': 'O login por e-mail e senha não está ativado no projeto Firebase.',
  'auth/requires-recent-login': 'Por segurança, entre novamente antes de continuar.',
  'auth/configuration-not-found': 'O Firebase Authentication não está configurado neste projeto.',
  // Firestore
  'permission-denied': 'Você não tem permissão para esta ação.',
  'not-found': 'Registro não encontrado.',
  unavailable: 'Servidor indisponível no momento. Suas alterações serão enviadas quando a conexão voltar.',
  'deadline-exceeded': 'O servidor demorou para responder. Tente novamente.',
  aborted: 'Outra alteração foi feita ao mesmo tempo. Tente novamente.',
  'failed-precondition': 'A operação não pôde ser concluída no estado atual.',
  'resource-exhausted': 'Limite de uso do plano gratuito atingido. Tente mais tarde.',
  unauthenticated: 'Sua sessão expirou. Entre novamente.',
  'invalid-argument': 'Dados inválidos.',
};

export function mensagemErro(e: unknown): string {
  if (e instanceof ErroAmigavel) return e.message;
  const codigo = codigoErro(e).replace(/^firestore\//, '');
  if (MENSAGENS[codigo]) return MENSAGENS[codigo];
  return 'Algo deu errado. Tente novamente.';
}
