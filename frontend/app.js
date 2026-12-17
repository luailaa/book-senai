'use strict';

// Os nomes e parâmetros seguem as rotas do main.py.
const $ = (selector, root = document) => root.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const normalizar = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const icons = {
 book:'<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1z"/><path d="M12 5v15"/>',
 users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 5"/>',
 exchange:'<path d="M4 7h15m-4-4 4 4-4 4M20 17H5m4-4-4 4 4 4"/>',
 shelf:'<path d="M3 20h18M4 5h4v12H4zM10 3h4v14h-4zM16 6l3-1 3 11-3 1z"/>',
 shield:'<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6zM8 12l3 3 5-6"/>',
 plus:'<path d="M12 5v14M5 12h14"/>', search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
 refresh:'<path d="M20 7v5h-5M4 17v-5h5M5 7a8 8 0 0 1 14-1l1 6M4 12l1 6a8 8 0 0 0 14-1"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>', edit:'<path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14z"/>',
 trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',
 eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 check:'<path d="m5 12 4 4L19 6"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.book}</svg>`;
function fillIcons(root=document) { root.querySelectorAll('[data-icon]').forEach(el => el.innerHTML=icon(el.dataset.icon)); }
fillIcons();

const state = {view:'livros', livros:null, clientes:null, emprestimos:null, loading:false, errors:[], busy:false};
const pages = {
 livros:{name:'Livros',title:'Cada livro, uma<br><em>nova possibilidade.</em>',description:'Organize o acervo e mantenha as próximas leituras ao alcance de todos.',action:'Cadastrar livro',section:'Nosso acervo',eyebrow:'EXPLORE A BIBLIOTECA',search:'Buscar por título, autor ou ISBN',filters:[['','Todos os livros'],['disponivel','Disponíveis'],['indisponivel','Sem exemplares']]},
 clientes:{name:'Clientes',title:'Boas histórias começam<br><em>com bons encontros.</em>',description:'Conheça os leitores e cuide de cada cadastro da sua comunidade.',action:'Cadastrar cliente',section:'Nossos leitores',eyebrow:'QUEM FAZ PARTE DA HISTÓRIA',search:'Buscar por nome, CPF ou telefone',filters:[['','Todos os clientes']]},
 emprestimos:{name:'Empréstimos',title:'Histórias em movimento.<br><em>Leituras compartilhadas.</em>',description:'Acompanhe os empréstimos e registre o retorno de cada descoberta.',action:'Novo empréstimo',section:'Empréstimos',eyebrow:'DO ACERVO PARA OS LEITORES',search:'Buscar por protocolo, cliente ou livro',filters:[['','Todos os empréstimos'],['em aberto','Em aberto'],['concluido','Concluídos']]}
};

function groupLoans(rows) {
 const groups = new Map();
 for (const row of rows || []) {
  const key=String(row.protocolo);
  if (!groups.has(key)) groups.set(key,{...row,itens:[]});
  groups.get(key).itens.push({isbn:String(row.isbn),quantidade:Number(row.quantidade)});
 }
 return [...groups.values()].sort((a,b)=>Number(b.protocolo)-Number(a.protocolo));
}
function client(id) { return (state.clientes || []).find(c=>String(c.id)===String(id)); }
function book(isbn) { return (state.livros || []).find(b=>String(b.isbn)===String(isbn)); }
function clientName(id) { return client(id)?.nome || `Cliente #${id}`; }
function dateLabel(value) { const parts=String(value || '').slice(0,10).split('-'); return parts.length===3 ? `${parts[2]}/${parts[1]}/${parts[0]}`:'—'; }
function cpfLabel(value) { const digits=String(value).replace(/\D/g,''); return digits.length===11 ? digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/,'$1.$2.$3-$4'):String(value); }
function loanBadge(status) { return status==='em aberto' ? '<span class="badge amber">Em aberto</span>' : '<span class="badge gray">Concluído</span>'; }
function notify(message, error=false) { clearTimeout(notify.timer);const el=$('#toast');el.textContent=message;el.className='toast'+(error?' is-error':'');el.hidden=false;notify.timer=setTimeout(()=>el.hidden=true,6500); }

async function api(path, method='GET', params={}, body) {
 const query = new URLSearchParams(params).toString();
 let response;
 try {
  response=await fetch(path+(query?'?'+query:''),{
   method, cache:'no-store', ...(method==='GET'?{signal:AbortSignal.timeout(12000)}:{}),
   ...(body!==undefined ? {headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {})
  });
 } catch(error) {
  throw new Error(method==='GET' ? 'Não foi possível consultar a biblioteca. Verifique se o servidor e o banco estão ligados.' : 'Não foi possível confirmar o resultado. Atualize a lista antes de tentar novamente.');
 }
 const data=await response.json().catch(()=>null);
 if (!response.ok) {
  const detail=data?.detail;
  throw new Error(Array.isArray(detail) ? detail.map(e=>`${e.loc?.slice(1).join(' · ') || 'Campo'}: ${e.msg}`).join(' / ') : (detail || `Não foi possível concluir a operação (${response.status}).`));
 }
 return data;
}
async function loadData() {
 if(state.loading) return;
 state.loading=true;
 $('#refresh').disabled=true;$('#primary-action').disabled=true;
 $('#records').setAttribute('aria-busy','true');
 const keys=['livros','clientes','emprestimos'];
 const results=await Promise.allSettled(keys.map(key=>api('/'+key)));
 state.errors=[];
 results.forEach((result,i)=>{
  if(result.status==='fulfilled' && Array.isArray(result.value)) state[keys[i]]=result.value;
  else {state[keys[i]]=null;state.errors.push(pages[keys[i]].name);}
 });
 state.loading=false;
 $('#refresh').disabled=false;
 $('#primary-action').disabled=Boolean(state.errors.length);
 $('#records').setAttribute('aria-busy','false');
 $('#connection').textContent=state.errors.length?'Conexão indisponível':'Biblioteca conectada';
 $('#connection').className='online '+(state.errors.length?'offline':'connected');
 $('#load-error').hidden=!state.errors.length;
 $('#load-error').textContent=`Não foi possível carregar: ${state.errors.join(', ')}. Verifique o servidor e o banco de dados e clique em Atualizar.`;
 $('#stat-books').textContent=state.livros?.length ?? '—';
 $('#stat-stock').textContent=state.livros ? state.livros.reduce((sum,b)=>sum+Number(b.qtd_disponivel),0):'—';
 $('#stat-clients').textContent=state.clientes?.length ?? '—';
 $('#stat-loans').textContent=state.emprestimos ? groupLoans(state.emprestimos).filter(e=>e.status==='em aberto').length:'—';
 $('#updated').textContent=state.errors.length?'Dados indisponíveis':`Atualizado às ${new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}`;
 render();
}
function setView() {
 const key=location.hash.slice(1);
 if(!pages[key] && key) return;
 state.view=pages[key]?key:'livros';const p=pages[state.view];
 document.querySelectorAll('[data-view]').forEach(a=>{a.classList.toggle('active',a.dataset.view===state.view);if(a.dataset.view===state.view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 $('#breadcrumb').textContent=p.name;$('#page-title').innerHTML=p.title;$('#page-description').textContent=p.description;
 $('#primary-label').textContent=p.action;$('#section-name').textContent=p.section;$('#section-eyebrow').textContent=p.eyebrow;
 $('#search').value='';$('#search').placeholder=p.search;$('#search').setAttribute('aria-label',p.search);
 $('#filter').innerHTML=p.filters.map(([v,l])=>`<option value="${v}">${l}</option>`).join('');$('#filter').parentElement.hidden=p.filters.length===1;
 document.title=`${p.name} · BookSenai`;render();
}
function actionButton(action,id,label,glyph,extra='') { return `<button class="icon-button ${extra}" data-action="${action}" data-id="${esc(id)}" title="${esc(label)}" aria-label="${esc(label)}">${icon(glyph)}</button>`; }
function render() {
 const data=state[state.view], q=normalizar($('#search').value.trim()), filter=$('#filter').value;
 if(data===null) {
  $('#records').innerHTML=`<div class="empty">${state.loading?'<span class="loader"></span>':icon('book')}<h3>${state.loading?'Carregando a biblioteca':'A biblioteca está offline'}</h3><p>${state.loading?'Estamos consultando os registros.':'Ligue o servidor e o banco de dados e use Atualizar para tentar novamente.'}</p></div>`;
  $('#count').textContent='—';$('#results-text').textContent='Sem dados disponíveis';return;
 }
 let rows,headers,html;
 if(state.view==='livros') {
  rows=data.filter(b=>[b.titulo,b.autor,b.isbn].some(v=>normalizar(v).includes(q)) && (!filter || (filter==='disponivel'?Number(b.qtd_disponivel)>0:Number(b.qtd_disponivel)<=0)));
  headers=['Livro','ISBN','Estoque','Disponibilidade','Ações'];
  html=rows.map((b,i)=>`<tr><td><div class="title-cell"><span class="book-cover cover-${i%5}" aria-hidden="true">${esc(String(b.titulo).slice(0,1).toUpperCase())}</span><div><strong>${esc(b.titulo)}</strong><small>${esc(b.autor)} · ${esc(b.ano_publi)}</small></div></div></td><td class="mono">${esc(b.isbn)}</td><td><span class="quantity">${esc(b.qtd_disponivel)}<small>ex.</small></span></td><td><span class="badge ${Number(b.qtd_disponivel)>0?'':'gray'}">${Number(b.qtd_disponivel)>0?'Disponível':'Indisponível'}</span></td><td><div class="actions">${actionButton('edit-book',b.isbn,'Editar '+b.titulo,'edit')}${actionButton('delete-book',b.isbn,'Excluir '+b.titulo,'trash','delete')}</div></td></tr>`).join('');
 } else if(state.view==='clientes') {
  rows=data.filter(c=>[c.nome,c.cpf,c.telefone,cpfLabel(c.cpf)].some(v=>normalizar(v).includes(q)));
  headers=['Cliente','CPF','Telefone','Ações'];
  html=rows.map(c=>`<tr><td><div class="title-cell"><span class="client-avatar" aria-hidden="true">${esc(c.nome.split(' ').filter(Boolean).slice(0,2).map(n=>n[0]).join('').toUpperCase())}</span><div><strong>${esc(c.nome)}</strong><small>Leitor #${esc(c.id)}</small></div></div></td><td class="mono">${esc(cpfLabel(c.cpf))}</td><td>${esc(c.telefone)}</td><td><div class="actions">${actionButton('history',c.id,'Histórico de '+c.nome,'eye')}${actionButton('edit-client',c.id,'Editar '+c.nome,'edit')}${actionButton('delete-client',c.id,'Excluir '+c.nome,'trash','delete')}</div></td></tr>`).join('');
 } else {
  rows=groupLoans(data).filter(e=>(!filter || e.status===filter) && [e.protocolo,clientName(e.id_cliente),...e.itens.flatMap(i=>[i.isbn,book(i.isbn)?.titulo])].some(v=>normalizar(v).includes(q)));
  headers=['Empréstimo','Cliente','Devolução prevista','Situação','Ações'];
  html=rows.map(e=>`<tr><td><div class="title-cell"><span class="stat-icon">${icon('exchange')}</span><div><strong>#${esc(String(e.protocolo).padStart(3,'0'))}</strong><small>${e.itens.reduce((s,i)=>s+i.quantidade,0)} exemplar(es) · ${dateLabel(e.data_inicio)}</small></div></div></td><td>${esc(clientName(e.id_cliente))}</td><td>${dateLabel(e.data_prevista)}</td><td>${loanBadge(e.status)}</td><td><div class="actions">${actionButton('loan-detail',e.protocolo,'Detalhes do empréstimo '+e.protocolo,'eye')}${e.status==='em aberto'?actionButton('return',e.protocolo,'Registrar devolução do empréstimo '+e.protocolo,'check'):''}</div></td></tr>`).join('');
 }
 $('#count').textContent=rows.length;
 $('#results-text').textContent=`${rows.length} ${state.view==='emprestimos'?'empréstimo(s)':state.view==='clientes'?'cliente(s)':'título(s)'} encontrado(s)`;
 $('#records').innerHTML=rows.length?`<div class="table-wrap"><table><caption class="sr-only">${pages[state.view].section}</caption><thead><tr>${headers.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${html}</tbody></table></div>`:`<div class="empty">${icon(state.view==='clientes'?'users':'book')}<h3>${q || filter?'Nenhum resultado por aqui':'Um novo capítulo começa aqui'}</h3><p>${q || filter?'Tente outro termo ou altere o filtro.':'Use o botão acima para adicionar o primeiro registro.'}</p></div>`;
}

const modal=$('#modal');
let onSubmit=null;
function showModal(title, content, submitHandler=null) {
 $('#modal-title').textContent=title;$('#modal-content').innerHTML=content;onSubmit=submitHandler;fillIcons(modal);
 if(!modal.open)modal.showModal();
}
function footer(label='Salvar',danger=false) { return `<p class="banner error form-error" id="form-error" role="alert" hidden></p><div class="modal-footer"><button class="button subtle" type="button" data-action="close">Voltar</button><button class="button ${danger?'danger':''}" type="submit">${label}</button></div>`; }
function field(name,label,type='text',value='',attrs='',full=false) { return `<label class="field ${full?'full':''}">${label}<input name="${name}" type="${type}" value="${esc(value)}" ${attrs} required></label>`; }
function createBook() {
 showModal('Um novo livro no acervo',`<p class="modal-copy">Preencha os dados da obra e a quantidade disponível na biblioteca.</p><form><div class="form-grid">${field('titulo','Título','text','','maxlength="50" placeholder="Ex.: Dom Casmurro"',true)}${field('autor','Autor','text','','maxlength="100" placeholder="Ex.: Machado de Assis"',true)}${field('isbn','ISBN','text','','maxlength="13" placeholder="Código do livro"')}${field('ano_publi','Ano de publicação','text','','inputmode="numeric" maxlength="12" placeholder="Ex.: 1899"')}${field('qtd_disponivel','Exemplares disponíveis','number','1','min="0" step="1"')}</div>${footer('Cadastrar livro')}</form>`,async form=>{
  await api('/livros','POST',Object.fromEntries(new FormData(form)));
  return 'Livro cadastrado no acervo.';
 });
}
function createClient() {
 showModal('Boas-vindas a um novo leitor',`<p class="modal-copy">Cadastre os dados de contato para registrar os próximos empréstimos.</p><form><div class="form-grid">${field('nome','Nome completo','text','','maxlength="100" autocomplete="name" placeholder="Nome do cliente"',true)}${field('cpf','CPF','text','','maxlength="14" inputmode="numeric" placeholder="000.000.000-00"')}${field('telefone','Telefone','tel','','maxlength="20" autocomplete="tel" placeholder="(21) 99999-9999"')}</div>${footer('Cadastrar cliente')}</form>`,async form=>{
  await api('/clientes','POST',Object.fromEntries(new FormData(form)));
  return 'Cliente cadastrado com sucesso.';
 });
}
const bookFields=[['titulo','Título',50],['autor','Autor',100],['isbn','ISBN',13],['ano_publi','Ano de publicação',12],['qtd_disponivel','Exemplares disponíveis',null]];
const clientFields=[['nome','Nome',100],['cpf','CPF',14],['telefone','Telefone',20]];
function editRecord(kind,id) {
 const record=kind==='book'?book(id):client(id), fields=kind==='book'?bookFields:clientFields;
 if(!record)return;
 showModal(kind==='book'?'Editar livro':'Editar cliente',`<p class="modal-copy">${esc(record.titulo || record.nome)} · Escolha o campo que deseja corrigir.</p><form><div class="form-grid"><label class="field full">Campo<select name="campo" id="edit-field">${fields.map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}</select></label>${field('novo_valor','Novo valor','text','','id="edit-value"',true)}</div>${footer('Salvar alteração')}</form>`,async form=>{
  const params=Object.fromEntries(new FormData(form));
  await api(kind==='book'?'/livros':'/clientes/'+encodeURIComponent(id),'PATCH',kind==='book'?{isbn:id,...params}:params);
  return 'Alteração salva com sucesso.';
 });
 const updateInput=()=>{
  const key=$('#edit-field').value, input=$('#edit-value'), max=fields.find(f=>f[0]===key)[2];
  input.type=key==='qtd_disponivel'?'number':'text';input.min='0';input.step='1';
  if(max)input.maxLength=max;else input.removeAttribute('maxlength');
  input.value=record[key];
 };
 $('#edit-field').addEventListener('change',updateInput);updateInput();
}
function deleteRecord(kind,id) {
 const record=kind==='book'?book(id):client(id);if(!record)return;
 showModal(kind==='book'?'Excluir livro?':'Excluir cliente?',`<form><p class="modal-copy">Você está prestes a excluir <strong>${esc(record.titulo || record.nome)}</strong>. Esta ação não pode ser desfeita.</p><p class="loan-summary">Registros com histórico de empréstimos são preservados e não podem ser excluídos.</p>${footer('Confirmar exclusão',true)}</form>`,async()=>{
  await api(kind==='book'?'/livros':'/clientes/'+encodeURIComponent(id),'DELETE',kind==='book'?{isbn:id}:{});
  return 'Registro excluído.';
 });
}
function createLoan() {
 if(!state.clientes?.length || !state.livros?.some(b=>Number(b.qtd_disponivel)>0)) {notify('Cadastre um cliente e um livro com exemplares disponíveis antes de emprestar.',true);return;}
 showModal('Uma nova leitura começa',`<p class="modal-copy">Escolha o leitor e os livros. A devolução será de todos os itens juntos, em até 15 dias.</p><form><label class="field">Cliente<select name="id_cliente" id="loan-client" required><option value="">Selecione um cliente</option>${state.clientes.map(c=>`<option value="${esc(c.id)}">${esc(c.nome)} · ${esc(cpfLabel(c.cpf))}</option>`).join('')}</select></label><div id="loan-items"></div><button type="button" class="text-button" id="add-item">+ Adicionar outro livro</button><div class="loan-summary" id="loan-summary">Selecione o cliente para consultar seu limite.</div>${footer('Registrar empréstimo')}</form>`,async form=>{
  const items=[...form.querySelectorAll('.loan-item')].map(row=>({isbn:$('select',row).value,quantidade:Number($('input',row).value)}));
  const total=items.reduce((s,i)=>s+i.quantidade,0);
  if(total>3)throw new Error('O empréstimo pode conter no máximo 3 exemplares, considerando também os que o cliente já possui.');
  await api('/emprestimos','POST',{id_cliente:$('#loan-client').value},items);
  return 'Empréstimo registrado. Boa leitura!';
 });
 $('#add-item').addEventListener('click',()=>{if(document.querySelectorAll('.loan-item').length<3)addLoanRow();});
 $('#loan-client').addEventListener('change',updateLoanSummary);
 addLoanRow();
}
function addLoanRow() {
 const row=document.createElement('div');row.className='loan-item';
 row.innerHTML=`<label class="field">Livro<select required aria-label="Livro do empréstimo"><option value="">Selecione um livro</option>${state.livros.filter(b=>Number(b.qtd_disponivel)>0).map(b=>`<option value="${esc(b.isbn)}">${esc(b.titulo)} · ${esc(b.qtd_disponivel)} disponíveis</option>`).join('')}</select></label><label class="field">Qtd.<input type="number" required min="1" max="3" step="1" value="1" aria-label="Quantidade de exemplares"></label><button type="button" class="icon-button" aria-label="Remover livro">${icon('close')}</button>`;
 $('button',row).addEventListener('click',()=>{if(document.querySelectorAll('.loan-item').length>1){row.remove();updateLoanSummary();}});
 $('input',row).addEventListener('input',updateLoanSummary);$('#loan-items').append(row);updateLoanSummary();
}
function updateLoanSummary() {
 const id=$('#loan-client').value;
 const held=groupLoans(state.emprestimos).filter(e=>String(e.id_cliente)===id && e.status==='em aberto').reduce((s,e)=>s+e.itens.reduce((n,i)=>n+i.quantidade,0),0);
 const requested=[...document.querySelectorAll('.loan-item input')].reduce((s,i)=>s+(Number(i.value)||0),0);
 $('#loan-summary').textContent=id?`${held} exemplar(es) já emprestado(s) + ${requested} selecionado(s). Limite total: 3 por cliente.`:'Selecione o cliente. Limite: 3 exemplares por cliente.';
 $('#add-item').disabled=document.querySelectorAll('.loan-item').length>=3;
}
function detailLoan(id,returning=false) {
 const loan=groupLoans(state.emprestimos).find(e=>String(e.protocolo)===String(id));if(!loan)return;
 showModal(returning?'Registrar devolução':`Empréstimo #${loan.protocolo}`,`<form><div class="status-line"><strong>${esc(clientName(loan.id_cliente))}</strong>${loanBadge(loan.status)}</div><dl class="detail-grid"><div><dt>Data do empréstimo</dt><dd>${dateLabel(loan.data_inicio)}</dd></div><div><dt>Devolução prevista</dt><dd>${dateLabel(loan.data_prevista)}</dd></div></dl><div class="detail-items">${loan.itens.map(i=>`<div class="detail-item"><div>${esc(book(i.isbn)?.titulo || 'Livro')}<small>ISBN ${esc(i.isbn)}</small></div><span>${i.quantidade} ex.</span></div>`).join('')}</div>${returning?'<p class="loan-summary">Confirme somente quando todos os exemplares forem devolvidos. Eles serão repostos no estoque e o empréstimo será concluído.</p>':''}${returning?footer('Confirmar devolução'):'<div class="modal-footer"><button type="button" class="button subtle" data-action="close">Fechar</button></div>'}</form>`,returning?async()=>{
  await api('/emprestimos','PATCH',{protocolo:id});return 'Devolução registrada e estoque atualizado.';
 }:null);
}
function showHistory(id) {
 const loans=groupLoans(state.emprestimos).filter(e=>String(e.id_cliente)===String(id));
 showModal('Histórico do leitor',`<p class="modal-copy">${esc(clientName(id))}</p>${loans.length?loans.map(e=>`<div class="detail-item"><div><button class="text-button" data-action="loan-detail" data-id="${e.protocolo}">Empréstimo #${e.protocolo}</button><small>${dateLabel(e.data_inicio)} · ${e.itens.reduce((s,i)=>s+i.quantidade,0)} exemplar(es)</small></div>${loanBadge(e.status)}</div>`).join(''):'<p class="loan-summary">Este cliente ainda não possui empréstimos.</p>'}<div class="modal-footer"><button class="button subtle" data-action="close">Fechar</button></div>`);
}

modal.addEventListener('submit',async event=>{
 event.preventDefault();if(state.busy || !onSubmit)return;
 state.busy=true;
 const form=event.target, buttons=[...modal.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
 const errorBox=$('#form-error');if(errorBox)errorBox.hidden=true;
 try {
  const message=await onSubmit(form);
  modal.close();notify(message);await loadData();
 } catch(error) {
  if(errorBox){errorBox.textContent=error.message;errorBox.hidden=false;}else notify(error.message,true);
 } finally {state.busy=false;buttons.forEach(b=>b.disabled=false);}
});
modal.addEventListener('cancel',event=>{if(state.busy)event.preventDefault();});
$('#close-modal').addEventListener('click',()=>{if(!state.busy)modal.close();});
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-action]');if(!button || state.busy)return;
 const id=button.dataset.id;
 switch(button.dataset.action){
  case 'close':modal.close();break;
  case 'edit-book':editRecord('book',id);break;
  case 'edit-client':editRecord('client',id);break;
  case 'delete-book':deleteRecord('book',id);break;
  case 'delete-client':deleteRecord('client',id);break;
  case 'loan-detail':detailLoan(id);break;
  case 'return':detailLoan(id,true);break;
  case 'history':showHistory(id);break;
 }
});
$('#primary-action').addEventListener('click',()=>{if(state.loading || state.errors.length)return;({livros:createBook,clientes:createClient,emprestimos:createLoan})[state.view]();});
$('#refresh').addEventListener('click',loadData);
$('#search').addEventListener('input',render);$('#filter').addEventListener('change',render);
window.addEventListener('hashchange',setView);
$('#today').textContent=new Date().toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric'});
setView();loadData();
