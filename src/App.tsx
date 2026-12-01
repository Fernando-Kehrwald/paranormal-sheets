import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { firebaseConfigurado } from './firebase';
import { ProvedorSessao, useSessao } from './ganchos/sessao';
import { Carregando, ProvedorAvisos } from './componentes/ui';
import { Layout } from './componentes/Layout';
import { PaginaEntrar } from './paginas/Entrar';
import { PaginaInicio } from './paginas/Inicio';
import { PaginaFichas } from './paginas/Fichas';
import { PaginaNovaFicha } from './paginas/NovaFicha';
import { PaginaMesas } from './paginas/Mesas';
import { PaginaNovaMesa } from './paginas/NovaMesa';
import { PaginaEntrarMesa } from './paginas/EntrarMesa';
import { PaginaMesa } from './paginas/Mesa';
import { PaginaFichaNaMesa } from './paginas/FichaNaMesa';
import { PaginaModelos } from './paginas/Modelos';
import { PaginaPerfil } from './paginas/Perfil';
import { PaginaConfigurar } from './paginas/Configurar';

function Protegida({ children }: { children: ReactNode }) {
  const { usuario, carregando } = useSessao();
  const local = useLocation();
  if (carregando) return <Carregando texto="Abrindo os arquivos…" />;
  if (!usuario) return <Navigate to={`/entrar?voltar=${encodeURIComponent(local.pathname + local.search)}`} replace />;
  return <>{children}</>;
}

export function App() {
  if (!firebaseConfigurado) return <PaginaConfigurar />;
  return (
    <ProvedorAvisos>
      <ProvedorSessao>
        {/* Rotas com hash: links diretos continuam funcionando no GitHub Pages. */}
        <HashRouter>
          <Routes>
            <Route path="/entrar" element={<PaginaEntrar />} />
            <Route
              element={
                <Protegida>
                  <Layout />
                </Protegida>
              }
            >
              <Route index element={<PaginaInicio />} />
              <Route path="fichas" element={<PaginaFichas />} />
              <Route path="fichas/nova" element={<PaginaNovaFicha />} />
              <Route path="fichas/:pid" element={<PaginaFichas />} />
              <Route path="mesas" element={<PaginaMesas />} />
              <Route path="mesas/nova" element={<PaginaNovaMesa />} />
              <Route path="mesas/entrar" element={<PaginaEntrarMesa />} />
              <Route path="mesas/:mesaId" element={<PaginaMesa />} />
              <Route path="mesas/:mesaId/fichas/:pid" element={<PaginaFichaNaMesa />} />
              <Route path="modelos" element={<PaginaModelos />} />
              <Route path="perfil" element={<PaginaPerfil />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </HashRouter>
      </ProvedorSessao>
    </ProvedorAvisos>
  );
}
