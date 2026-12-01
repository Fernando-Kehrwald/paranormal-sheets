import marca from '../marca.svg';

/** Exibida quando o site foi compilado sem a configuração pública do Firebase. */
export function PaginaConfigurar() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="cartao cartao-documento max-w-xl p-6 sm:p-8">
        <img src={marca} alt="" className="mb-4 size-14 rounded-2xl ring-1 ring-borda-forte" />
        <h1 className="font-titulo text-2xl font-semibold">Paranormal Sheets</h1>
        <p className="mt-1 text-suave">O Firebase ainda não foi configurado para esta publicação.</p>
        <ol className="mt-5 list-decimal space-y-2 pl-5 text-sm text-texto">
          <li>Crie um projeto no Firebase (plano gratuito Spark) e um aplicativo Web.</li>
          <li>
            Copie <code className="rounded bg-black/40 px-1">.env.example</code> para <code className="rounded bg-black/40 px-1">.env.local</code> e preencha
            os valores públicos do SDK Web.
          </li>
          <li>
            No GitHub, cadastre os mesmos valores como <em>variáveis</em> do repositório (Settings → Secrets and variables → Actions → Variables).
          </li>
          <li>Publique as regras do Firestore e autorize o domínio do site no Authentication.</li>
        </ol>
        <p className="mt-5 text-sm text-suave">O passo a passo completo está no README do projeto.</p>
      </div>
    </div>
  );
}
