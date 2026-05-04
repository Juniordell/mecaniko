/* OS list, Nova OS, Dashboard, Clientes, Configurações */

const StatusBadge = ({ kind }) => {
  const map = {
    rascunho: ['badge--draft', 'Rascunho'],
    andamento: ['badge--prog', 'Em andamento'],
    aguardando: ['badge--wait', 'Aguardando peça'],
    concluida: ['badge--done', 'Concluída'],
    atrasada: ['badge--late', 'Atrasada'],
  };
  const [cls, label] = map[kind] || map.rascunho;
  return <span className={'badge ' + cls}>{label}</span>;
};

/* OS LIST ------------------------------------------ */
const OSList = ({ goNova }) => {
  const [tab, setTab] = React.useState('todos');
  const orders = [
    { id: 'OS-0001', cliente: 'Maria Oliveira', veiculo: 'Honda Civic LXL · 2014', placa: 'IUR-3402', desc: 'Troca de correia dentada + tensor. Veículo com 80.000 km.', status: 'rascunho', date: '04/05/2026', valor: 1000 },
    { id: 'OS-0002', cliente: 'Carlos Silva', veiculo: 'Toyota Corolla XEi · 2019', placa: 'LMP-7821', desc: 'Revisão completa 60.000 km: troca de óleo, filtros e velas.', status: 'andamento', date: '04/05/2026', valor: 700, progress: 60 },
    { id: 'OS-0003', cliente: 'Adriano Mendes', veiculo: 'VW Gol Trend · 2017', placa: 'KSA-9920', desc: 'Diagnóstico de barulho na suspensão dianteira.', status: 'aguardando', date: '03/05/2026', valor: 420 },
    { id: 'OS-0004', cliente: 'Vânia Gomes', veiculo: 'Fiat Strada Adventure · 2021', placa: 'BRA-2025', desc: 'Substituição da bomba d\'água + reparo no radiador.', status: 'concluida', date: '02/05/2026', valor: 1850 },
  ];
  const counts = { todos: orders.length, rascunho: 1, andamento: 1, aguardando: 1, concluida: 1 };
  const filtered = tab === 'todos' ? orders : orders.filter(o => o.status === tab);
  const fmt = (n) => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2 });

  return (
    <div className="content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Ordens de Serviço</h1>
          <p className="page-sub">4 OS ativas · R$ 3.970 em aberto</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn--ghost">Exportar</button>
          <button className="btn btn--primary" onClick={goNova}>{Icon.plus(14)} Nova OS</button>
        </div>
      </div>

      <div className="tabs">
        {[
          ['todos', 'Todas'],
          ['rascunho', 'Rascunho'],
          ['andamento', 'Em andamento'],
          ['aguardando', 'Aguardando peça'],
          ['concluida', 'Concluídas'],
        ].map(([k, l]) => (
          <button key={k} className={'tab ' + (tab === k ? 'tab--active' : '')} onClick={() => setTab(k)}>
            {l}<span className="tab__count">{counts[k] || 0}</span>
          </button>
        ))}
      </div>

      <div className="list">
        <div className="list__row list__row--head" style={{ gridTemplateColumns: '110px 1.2fr 1fr 140px 110px 100px' }}>
          <span>OS</span>
          <span>Cliente · veículo</span>
          <span>Descrição</span>
          <span>Status</span>
          <span>Data</span>
          <span style={{ textAlign: 'right' }}>Valor</span>
        </div>
        {filtered.map((o) => (
          <div key={o.id} className="list__row" style={{ gridTemplateColumns: '110px 1.2fr 1fr 140px 110px 100px' }}>
            <span className="num" style={{ fontSize: 13, color: 'var(--gunmetal)', fontWeight: 500 }}>{o.id}</span>
            <span>
              <div style={{ fontSize: 13, color: 'var(--gunmetal)', fontWeight: 500 }}>{o.cliente}</div>
              <div style={{ fontSize: 12, color: 'var(--mute)' }}>{o.veiculo} · <span className="num">{o.placa}</span></div>
            </span>
            <span style={{ fontSize: 13, color: 'var(--body)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.desc}</span>
            <span>
              <StatusBadge kind={o.status} />
              {o.progress != null && (
                <div className="progress" style={{ marginTop: 6, height: 4 }}>
                  <div className="progress__fill" style={{ width: o.progress + '%' }}></div>
                </div>
              )}
            </span>
            <span className="num" style={{ fontSize: 12, color: 'var(--mute)' }}>{o.date}</span>
            <span className="num" style={{ fontSize: 13, color: 'var(--gunmetal)', fontWeight: 600, textAlign: 'right' }}>{fmt(o.valor)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/* NOVA OS ------------------------------------------ */
const NovaOS = ({ back }) => (
  <div className="content" style={{ maxWidth: 720 }}>
    <button className="btn btn--ghost" style={{ marginBottom: 16, height: 32, padding: '0 10px', fontSize: 12 }} onClick={back}>
      {Icon.back(12)} Voltar
    </button>
    <div className="page-header">
      <div>
        <h1 className="page-title">Nova Ordem de Serviço</h1>
        <p className="page-sub">Preencha os dados do cliente e do veículo. Você adiciona itens depois.</p>
      </div>
    </div>

    <div className="card" style={{ padding: 28 }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--mute)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 14 }}>Cliente</div>
      <div className="field-row">
        <div className="field">
          <label className="field__label">Nome <span style={{ color: 'var(--faint)', fontWeight: 400 }}>(opcional)</span></label>
          <input className="input" placeholder="João da Silva" />
        </div>
        <div className="field">
          <label className="field__label">WhatsApp</label>
          <input className="input" placeholder="+55 51 99999-9999" />
        </div>
      </div>

      <hr className="divider" />
      <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--mute)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 14, marginTop: 4 }}>Veículo</div>
      <div className="field">
        <label className="field__label">Placa</label>
        <input className="input" placeholder="ABC-1234 ou ABC1D23" style={{ maxWidth: 220, fontFamily: 'var(--mono)', textTransform: 'uppercase', letterSpacing: '0.05em' }} />
        <span className="field__hint">Mercosul ou padrão antigo. A marca/modelo é preenchida automaticamente.</span>
      </div>
      <div className="field-row">
        <div className="field">
          <label className="field__label">Marca</label>
          <input className="input" placeholder="Fiat" />
        </div>
        <div className="field">
          <label className="field__label">Modelo</label>
          <input className="input" placeholder="Uno" />
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label className="field__label">Ano</label>
          <select className="select" defaultValue="2024">
            {Array.from({length: 8}, (_, i) => 2026 - i).map(y => <option key={y}>{y}</option>)}
          </select>
        </div>
        <div className="field">
          <label className="field__label">Quilometragem</label>
          <input className="input" placeholder="142.380" />
        </div>
      </div>

      <hr className="divider" />
      <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--mute)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 14, marginTop: 4 }}>Diagnóstico inicial</div>
      <div className="field">
        <label className="field__label">Descrição do que o cliente relatou</label>
        <textarea className="textarea" placeholder="Cliente relatou barulho ao frear pela manhã…"></textarea>
      </div>

      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 18, paddingTop: 18, borderTop: '1px solid var(--line-soft)' }}>
        <button className="btn btn--ghost" onClick={back}>Cancelar</button>
        <button className="btn btn--ghost">Salvar rascunho</button>
        <button className="btn btn--primary">Criar OS →</button>
      </div>
    </div>
  </div>
);

/* DASHBOARD ---------------------------------------- */
const Dashboard = () => {
  const kpis = [
    { l: 'Faturamento · maio', v: 'R$ 0,00', d: 'Mês começou hoje', kind: 'mute' },
    { l: 'Mês anterior', v: 'R$ 18.420', d: '↗ 12% vs março', kind: 'up' },
    { l: 'Ticket médio', v: 'R$ 642', d: '4 OS finalizadas', kind: 'mute' },
    { l: 'Taxa de retorno', v: '38%', d: '↗ 4 pontos em 30d', kind: 'up' },
  ];
  const services = [
    { name: 'Manutenção preventiva', count: 1, value: 700 },
    { name: 'Revisão programada', count: 1, value: 1000 },
    { name: 'Diagnóstico + reparo', count: 0, value: 0 },
  ];
  const fmt = (n) => 'R$ ' + n.toLocaleString('pt-BR');

  return (
    <div className="content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-sub">Pulso da oficina · maio 2026</p>
        </div>
        <button className="btn btn--ghost">Últimos 30 dias ▾</button>
      </div>

      <div className="kpi-grid" style={{ marginBottom: 20 }}>
        {kpis.map((k, i) => (
          <div key={i} className="kpi">
            <div className="kpi__label">{k.l}</div>
            <div className="kpi__value">{k.v}</div>
            <div className={'kpi__delta ' + (k.kind === 'up' ? 'kpi__delta--up' : k.kind === 'down' ? 'kpi__delta--down' : '')}>{k.d}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 16 }}>
        {/* Pipeline */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--gunmetal)' }}>Pipeline de OS</div>
              <div style={{ fontSize: 12, color: 'var(--mute)' }}>4 OS ativas</div>
            </div>
            <a href="#" style={{ fontSize: 12, color: 'var(--mute)' }}>Ver todas →</a>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
            {[
              { l: 'Rascunho', n: 1, c: 'var(--mute)' },
              { l: 'Em andamento', n: 1, c: 'var(--blue)' },
              { l: 'Aguardando peça', n: 1, c: '#8A6F1A' },
              { l: 'Concluídas', n: 1, c: 'var(--green)' },
            ].map((s, i) => (
              <div key={i} style={{ padding: 14, background: 'var(--surface-2)', borderRadius: 6 }}>
                <div style={{ fontSize: 11, color: 'var(--mute)', marginBottom: 8 }}>{s.l}</div>
                <div className="num" style={{ fontSize: 22, fontWeight: 700, color: 'var(--gunmetal)' }}>{s.n}</div>
                <div style={{ marginTop: 8, height: 3, background: s.c, borderRadius: 2, opacity: 0.85 }}></div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 24, paddingTop: 18, borderTop: '1px solid var(--line-soft)' }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--gunmetal)', marginBottom: 12 }}>Faturamento por dia · últimos 14 dias</div>
            <div style={{ display: 'flex', gap: 4, alignItems: 'flex-end', height: 80 }}>
              {[40, 60, 30, 80, 45, 90, 50, 70, 55, 75, 65, 85, 50, 70].map((h, i) => (
                <div key={i} style={{ flex: 1, height: h + '%', background: i === 13 ? 'var(--gunmetal)' : 'var(--surface-2)', borderRadius: 2 }}></div>
              ))}
            </div>
          </div>
        </div>

        {/* Top services */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--gunmetal)' }}>Serviços do mês</div>
              <div style={{ fontSize: 12, color: 'var(--mute)' }}>2 OS realizadas</div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {services.map((s, i) => (
              <div key={i}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
                  <div style={{ fontSize: 13, color: 'var(--gunmetal)' }}>{s.name}</div>
                  <div className="num" style={{ fontSize: 12, color: 'var(--mute)' }}>{s.count} OS · {fmt(s.value)}</div>
                </div>
                <div className="progress" style={{ height: 4 }}>
                  <div className="progress__fill" style={{ width: (s.value / 1000 * 100) + '%' }}></div>
                </div>
              </div>
            ))}
          </div>
          <hr className="divider" />
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--gunmetal)', marginBottom: 12 }}>Próximos retornos</div>
          <div style={{ fontSize: 13 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--line-soft)' }}>
              <span>Maria Oliveira · Civic</span>
              <span className="num" style={{ color: 'var(--mute)' }}>em 12 dias</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}>
              <span>Carlos Silva · Corolla</span>
              <span className="num" style={{ color: 'var(--mute)' }}>em 28 dias</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* CLIENTES ----------------------------------------- */
const Clientes = () => {
  const [tab, setTab] = React.useState('todos');
  const list = [
    { name: 'Maria Oliveira', phone: '+55 51 88888-8888', os: 1, last: 'Hoje · OS-0001', total: 'R$ 1.000', tag: 'todos' },
    { name: 'Carlos Silva', phone: '+55 51 99611-0728', os: 1, last: 'Hoje · OS-0002', total: 'R$ 700', tag: 'todos' },
    { name: 'Adriano Mendes', phone: '+55 51 99820-3340', os: 4, last: 'Há 87 dias', total: 'R$ 4.620', tag: 'retorno' },
    { name: 'Vânia Gomes', phone: '+55 51 98711-4422', os: 2, last: 'Há 12 dias', total: 'R$ 2.180', tag: 'todos' },
  ];
  const filtered = tab === 'todos' ? list : list.filter(c => c.tag === 'retorno');
  return (
    <div className="content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Clientes</h1>
          <p className="page-sub">{list.length} clientes · R$ 8.500 em LTV</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn--ghost">Importar CSV</button>
          <button className="btn btn--primary">{Icon.plus(14)} Novo cliente</button>
        </div>
      </div>

      <div className="tabs">
        <button className={'tab ' + (tab === 'todos' ? 'tab--active' : '')} onClick={() => setTab('todos')}>Todos<span className="tab__count">{list.length}</span></button>
        <button className={'tab ' + (tab === 'retorno' ? 'tab--active' : '')} onClick={() => setTab('retorno')}>Para retorno<span className="tab__count">1</span></button>
      </div>

      <div className="list">
        <div className="list__row list__row--head" style={{ gridTemplateColumns: '40px 1.2fr 1fr 1fr 120px 80px' }}>
          <span></span>
          <span>Nome</span>
          <span>WhatsApp</span>
          <span>Última OS</span>
          <span style={{ textAlign: 'right' }}>Total LTV</span>
          <span style={{ textAlign: 'right' }}>OS</span>
        </div>
        {filtered.map((c, i) => (
          <div key={i} className="list__row" style={{ gridTemplateColumns: '40px 1.2fr 1fr 1fr 120px 80px' }}>
            <div className="avatar" style={{ width: 28, height: 28, fontSize: 11 }}>
              {c.name.split(' ').map(p => p[0]).slice(0, 2).join('')}
            </div>
            <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--gunmetal)' }}>{c.name}</span>
            <span className="num" style={{ fontSize: 12, color: 'var(--body)' }}>{c.phone}</span>
            <span style={{ fontSize: 12, color: c.tag === 'retorno' ? 'var(--red)' : 'var(--mute)' }}>{c.last}</span>
            <span className="num" style={{ fontSize: 13, color: 'var(--gunmetal)', fontWeight: 500, textAlign: 'right' }}>{c.total}</span>
            <span className="num" style={{ fontSize: 13, color: 'var(--mute)', textAlign: 'right' }}>{c.os}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/* CONFIGURAÇÕES ------------------------------------ */
const Configuracoes = () => {
  const [section, setSection] = React.useState('oficina');
  const sections = [
    ['oficina', 'Oficina'],
    ['fiscal', 'Fiscal e pagamento'],
    ['equipe', 'Equipe'],
    ['integracoes', 'Integrações'],
    ['conta', 'Conta'],
  ];
  return (
    <div className="content" style={{ maxWidth: 1000 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Configurações</h1>
          <p className="page-sub">Dados da oficina, equipe e integrações</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: 24 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {sections.map(([k, l]) => (
            <button key={k}
              onClick={() => setSection(k)}
              className="nav-item"
              style={{
                background: section === k ? 'var(--surface-2)' : 'transparent',
                color: section === k ? 'var(--gunmetal)' : 'var(--body)',
                fontWeight: section === k ? 600 : 500,
              }}>
              {l}
            </button>
          ))}
        </div>

        {section === 'oficina' && (
          <div className="card" style={{ padding: 28 }}>
            <div style={{ marginBottom: 18 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--gunmetal)' }}>Dados da oficina</div>
              <div style={{ fontSize: 12, color: 'var(--mute)' }}>Aparecem no orçamento, NF e mensagens.</div>
            </div>
            <div className="field">
              <label className="field__label">Nome da oficina</label>
              <input className="input" defaultValue="Oficina do Zé"/>
            </div>
            <div className="field-row">
              <div className="field">
                <label className="field__label">CNPJ</label>
                <input className="input" defaultValue="11.999.999/0001-00" />
              </div>
              <div className="field">
                <label className="field__label">Inscrição Estadual</label>
                <input className="input" placeholder="000.000.000.000" />
              </div>
            </div>
            <div className="field">
              <label className="field__label">Endereço</label>
              <input className="input" placeholder="Rua, número, bairro, cidade — UF" />
            </div>
            <hr className="divider"/>
            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--gunmetal)', marginBottom: 14 }}>Recebimento</div>
            <div className="field">
              <label className="field__label">Chave Pix</label>
              <input className="input" defaultValue="11.999.999/0001-00"/>
              <span className="field__hint">CPF, CNPJ, e-mail, telefone ou aleatória.</span>
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 18, paddingTop: 18, borderTop: '1px solid var(--line-soft)' }}>
              <button className="btn btn--ghost">Descartar</button>
              <button className="btn btn--primary">Salvar alterações</button>
            </div>
          </div>
        )}
        {section !== 'oficina' && (
          <div className="card empty">Em construção · veremos juntos qual o próximo passo aqui.</div>
        )}
      </div>
    </div>
  );
};

window.OSList = OSList;
window.NovaOS = NovaOS;
window.Dashboard = Dashboard;
window.Clientes = Clientes;
window.Configuracoes = Configuracoes;
