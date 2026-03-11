import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Input } from '../../components/Input';
import { Trip, Installment } from '../../types';
import { DEFAULT_ITEMS_INCLUDED, DEFAULT_CLAUSES, LOGO_URL } from '../../constants.tsx';
import { mockService } from '../../services/mockService';

const NewTrip: React.FC = () => {
  const navigate = useNavigate();
  const { tripId } = useParams();
  const isEditing = !!tripId;

  const [formData, setFormData] = useState<Partial<Trip>>({
    title: '',
    school: '',
    destination: '',
    date: '',
    departureTime: '',
    returnTime: '',
    totalPrice: 0,
    asaasLink: '',
    classes: [],
    active: true,
    itemsIncluded: DEFAULT_ITEMS_INCLUDED,
    foodInfo: '',
    activities: '',
    clauses: { ...DEFAULT_CLAUSES },
    installments: [],
    year: new Date().getFullYear(),
  });

  const [currentClass, setCurrentClass] = useState('');
  const [instDate, setInstDate] = useState('');
  const [instAmount, setInstAmount] = useState('');

  useEffect(() => {
    if (tripId) {
      mockService.getTrip(tripId).then(existingTrip => {
        if (existingTrip) {
          // Garante que o campo active exista para viagens antigas
          setFormData({ ...existingTrip, active: existingTrip.active !== undefined ? existingTrip.active : true });
        }
      });
    }
  }, [tripId]);

  const handleSave = async () => {
    if (!formData.title || !formData.school) {
      alert('Preencha pelo menos o título e a escola');
      return;
    }

    const finalClasses = [...(formData.classes || [])];
    if (currentClass.trim() && !finalClasses.includes(currentClass.trim())) {
      finalClasses.push(currentClass.trim());
    }

    if (finalClasses.length === 0) {
      alert('Por favor, adicione pelo menos uma turma autorizada.');
      return;
    }

    const trip: Trip = {
      ...formData as Trip,
      classes: finalClasses,
      id: isEditing ? (formData.id || tripId) : Math.random().toString(36).substr(2, 9),
      createdAt: formData.createdAt || Date.now(),
      active: formData.active ?? true,
    };

    if (isEditing) {
      await mockService.updateTrip(trip);
    } else {
      await mockService.createTrip(trip);
    }
    
    navigate('/admin');
  };

  const addClass = () => {
    if (currentClass.trim()) {
      if (!formData.classes?.includes(currentClass.trim())) {
        setFormData(prev => ({ ...prev, classes: [...(prev.classes || []), currentClass.trim()] }));
      }
      setCurrentClass('');
    }
  };

  const removeClass = (className: string) => {
    setFormData(prev => ({ ...prev, classes: (prev.classes || []).filter(c => c !== className) }));
  };

  const addInstallment = () => {
    if (instDate && instAmount) {
      const amount = parseFloat(instAmount.replace(/\D/g, '')) / 100;
      setFormData(prev => ({ 
        ...prev, 
        installments: [...(prev.installments || []), { date: instDate, amount }] 
      }));
      setInstDate('');
      setInstAmount('');
    }
  };

  const removeInstallment = (idx: number) => {
    setFormData(prev => ({
      ...prev,
      installments: (prev.installments || []).filter((_, i) => i !== idx)
    }));
  };

  const restore = (field: keyof Trip | 'clauses_payment' | 'clauses_cancellation' | 'clauses_pcd' | 'clauses_general' | 'clauses_docs') => {
    if (field === 'itemsIncluded') setFormData(p => ({ ...p, itemsIncluded: DEFAULT_ITEMS_INCLUDED }));
    if (field === 'foodInfo') setFormData(p => ({ ...p, foodInfo: '' }));
    if (field === 'activities') setFormData(p => ({ ...p, activities: '' }));
    if (field.startsWith('clauses_')) {
      const clauseKey = field.split('_')[1] as keyof typeof DEFAULT_CLAUSES;
      setFormData(p => ({ 
        ...p, 
        clauses: { ...p.clauses!, [clauseKey]: DEFAULT_CLAUSES[clauseKey] } 
      }));
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <header className="bg-white border-b border-gray-100 p-4 sticky top-0 z-50 shadow-sm">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="text-gray-400 font-bold flex items-center gap-1">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/></svg>
            VOLTAR
          </button>
          <div className="text-center">
            <h1 className="text-xs font-black text-[#134a22] uppercase tracking-widest">{isEditing ? 'EDITAR VIAGEM' : 'NOVA VIAGEM'}</h1>
            <img src={LOGO_URL} alt="Patitour" className="h-6 mx-auto mt-1" />
          </div>
          <button onClick={handleSave} className="bg-[#134a22] text-white px-8 py-2 rounded-full font-bold shadow-lg shadow-emerald-900/20 hover:scale-105 transition-transform">
            {isEditing ? 'SALVAR ALTERAÇÕES' : 'CRIAR VIAGEM'}
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 md:p-8 space-y-8">
        {/* Ativar/Desativar Link */}
        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border-2 border-dashed border-emerald-100">
           <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-[#134a22] uppercase tracking-tight">Status do Link</h3>
                <p className="text-xs text-gray-400 font-medium">Se desativado, os pais não conseguirão preencher o formulário.</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  className="sr-only peer" 
                  checked={formData.active} 
                  onChange={(e) => setFormData({ ...formData, active: e.target.checked })} 
                />
                <div className="w-14 h-7 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-[#134a22]"></div>
                <span className="ml-3 text-sm font-black text-[#134a22] uppercase">{formData.active ? 'LINK ATIVO' : 'LINK INATIVO'}</span>
              </label>
           </div>
        </div>

        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-8">
            <div className="bg-[#134a22] text-white w-8 h-8 rounded-full flex items-center justify-center font-bold">01</div>
            <h2 className="text-xl font-bold text-gray-800 uppercase tracking-tight">Informações do Roteiro</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <Input allowSymbols={true} label="Título da Viagem" placeholder="Ex: ESTUDO DO MEIO - 2 ANOS" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
            </div>
            <Input label="Escola / Instituição" placeholder="Ex: SESI 085" value={formData.school} onChange={e => setFormData({...formData, school: e.target.value})} />
            <Input label="Destino / Cidade" placeholder="Ex: TERRA DE GIGANTES" value={formData.destination} onChange={e => setFormData({...formData, destination: e.target.value})} />
            <div className="grid grid-cols-3 gap-2 md:col-span-2">
              <Input label="Data" mask="date" placeholder="DD/MM/AAAA" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} />
              <Input label="Saída" mask="time" placeholder="00:00" value={formData.departureTime} onChange={e => setFormData({...formData, departureTime: e.target.value})} />
              <Input label="Retorno" mask="time" placeholder="00:00" value={formData.returnTime} onChange={e => setFormData({...formData, returnTime: e.target.value})} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-8">
            <div className="bg-[#134a22] text-white w-8 h-8 rounded-full flex items-center justify-center font-bold">02</div>
            <h2 className="text-xl font-bold text-gray-800 uppercase tracking-tight">Valores e Turmas</h2>
          </div>
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input label="Preço Total" mask="currency" placeholder="R$ 0,00" value={formData.totalPrice?.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} onChange={e => {
                const val = parseFloat(e.target.value.replace(/\D/g, '')) / 100;
                setFormData({...formData, totalPrice: val});
              }} />
              <Input allowSymbols={true} label="Link Asaas (Pagamento)" placeholder="https://asaas.com/c/..." value={formData.asaasLink} onChange={e => setFormData({...formData, asaasLink: e.target.value})} />
            </div>

            <div className="p-6 bg-gray-50 rounded-3xl">
               <p className="text-xs font-bold text-gray-400 uppercase mb-4 tracking-widest">Cronograma de Parcelamento</p>
               <div className="flex flex-col md:flex-row gap-4 mb-4">
                  <Input placeholder="Data (DD/MM/AAAA)" mask="date" value={instDate} onChange={e => setInstDate(e.target.value)} />
                  <Input placeholder="Valor R$ 0,00" mask="currency" value={instAmount} onChange={e => setInstAmount(e.target.value)} />
                  <button onClick={addInstallment} className="bg-[#134a22] text-white px-8 py-3 rounded-2xl font-bold hover:bg-[#0e371a] whitespace-nowrap">+ ADICIONAR</button>
               </div>
               <div className="space-y-2">
                 {formData.installments?.map((inst, idx) => (
                   <div key={idx} className="flex justify-between items-center bg-white p-3 rounded-xl border border-gray-100">
                     <span className="font-bold text-gray-700">{inst.date}</span>
                     <div className="flex items-center gap-4">
                       <span className="text-[#134a22] font-black">{inst.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                       <button onClick={() => removeInstallment(idx)} className="text-red-400 hover:text-red-600">✕</button>
                     </div>
                   </div>
                 ))}
               </div>
            </div>

            <div className="space-y-4">
               <div className="flex gap-2">
                 <Input label="Turmas Autorizadas" placeholder="Ex: 5º ANO A" value={currentClass} onChange={e => setCurrentClass(e.target.value)} />
                 <button onClick={addClass} className="mt-5 bg-[#134a22] text-white px-6 py-2 rounded-xl font-bold">INCLUIR</button>
               </div>
               <div className="flex flex-wrap gap-2">
                  {formData.classes?.map(c => (
                    <span key={c} className="bg-emerald-50 text-[#134a22] px-4 py-1 rounded-full font-bold text-sm border border-emerald-100 flex items-center gap-2">
                      {c}
                      <button onClick={() => removeClass(c)} className="hover:text-red-500">✕</button>
                    </span>
                  ))}
                  {formData.classes?.length === 0 && (
                    <p className="text-[10px] text-red-500 font-bold uppercase italic">* É obrigatório incluir as turmas para que o pai possa selecionar no link.</p>
                  )}
               </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-8">
            <div className="bg-[#134a22] text-white w-8 h-8 rounded-full flex items-center justify-center font-bold">03</div>
            <h2 className="text-xl font-bold text-gray-800 uppercase tracking-tight">Roteiro e Atividades</h2>
          </div>
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-gray-400 uppercase">Itens Inclusos no Contrato</label>
                <button onClick={() => restore('itemsIncluded')} className="text-[10px] text-[#134a22] font-bold flex items-center gap-1 uppercase">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                  Restaurar Padrão
                </button>
              </div>
              <textarea 
                className="w-full h-48 p-4 bg-gray-50 rounded-2xl border border-gray-100 outline-none text-sm text-gray-600 focus:border-[#134a22]"
                value={formData.itemsIncluded}
                onChange={e => setFormData({...formData, itemsIncluded: e.target.value})}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-gray-400 uppercase">Alimentação (Opcional)</label>
                  <button onClick={() => restore('foodInfo')} className="text-[10px] text-[#134a22] font-bold flex items-center gap-1 uppercase">Restaurar</button>
                </div>
                <textarea 
                  className="w-full h-32 p-4 bg-gray-50 rounded-2xl border border-gray-100 outline-none text-sm text-gray-600 focus:border-[#134a22]"
                  placeholder="Vazio por padrão (não aparecerá se não preenchido)"
                  value={formData.foodInfo}
                  onChange={e => setFormData({...formData, foodInfo: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-gray-400 uppercase">Atividades (Opcional)</label>
                  <button onClick={() => restore('activities')} className="text-[10px] text-[#134a22] font-bold flex items-center gap-1 uppercase">Restaurar</button>
                </div>
                <textarea 
                  className="w-full h-32 p-4 bg-gray-50 rounded-2xl border border-gray-100 outline-none text-sm text-gray-600 focus:border-[#134a22]"
                  placeholder="Vazio por padrão (não aparecerá se não preenchido)"
                  value={formData.activities}
                  onChange={e => setFormData({...formData, activities: e.target.value})}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-8">
            <div className="bg-[#134a22] text-white w-8 h-8 rounded-full flex items-center justify-center font-bold">04</div>
            <h2 className="text-xl font-bold text-gray-800 uppercase tracking-tight">Cláusulas Contratuais</h2>
          </div>
          <div className="space-y-6">
            {(Object.keys(DEFAULT_CLAUSES) as Array<keyof typeof DEFAULT_CLAUSES>).map(key => (
              <div key={key} className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-gray-400 uppercase">Cláusula: {key === 'payment' ? 'PAGAMENTO & VAGAS' : key === 'cancellation' ? 'CANCELAMENTO' : key === 'pcd' ? 'POLÍTICA PCD' : key === 'general' ? 'REGRAS GERAIS' : 'DOCUMENTAÇÃO'}</label>
                  <button onClick={() => restore(`clauses_${key}` as any)} className="text-[10px] text-[#134a22] font-bold uppercase">Restaurar</button>
                </div>
                <textarea 
                  className="w-full h-40 p-4 bg-gray-50 rounded-2xl border border-gray-100 outline-none text-xs text-gray-600 focus:border-[#134a22]"
                  value={formData.clauses?.[key]}
                  onChange={e => setFormData({...formData, clauses: { ...formData.clauses!, [key]: e.target.value }})}
                />
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export default NewTrip;
