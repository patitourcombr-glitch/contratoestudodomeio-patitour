import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { mockService } from '../../services/mockService';
import { Trip, StudentRegistration, PaymentStatus } from '../../types';
import { Input } from '../../components/Input';
import { SignaturePad } from '../../components/SignaturePad';
import { LOGO_URL } from '../../constants.tsx';

const WHY_CHOOSE_US = [
  { title: '+ 20 ANOS DE MERCADO', desc: 'Especializados em turismo pedagógico com mais de 20 anos de experiência.', icon: '🏆' },
  { title: 'SEGURANÇA TOTAL', desc: 'Monitores treinados, primeiros socorros e seguro viagem individual.', icon: '🛡️' },
  { title: 'PEDAGÓGICO REAL', desc: 'Roteiros desenhados como extensão da sala de aula (BNCC).', icon: '🎓' },
  { title: 'FROTA QUALIFICADA', desc: 'Transporte executivo vistoriado, com ar-condicionado e conforto.', icon: '🚌' },
  { title: 'ZERO TRABALHO P/ ESCOLA', desc: 'Cuidamos dos agendamentos, financeiro e burocracia.', icon: '✨' },
  { title: 'SUPORTE À FAMÍLIAS', desc: 'Canal de atendimento direto para tirar dúvidas dos pais.', icon: '💬' },
];

const validateCPF = (cpf: string) => {
  const v = (cpf || '').replace(/\D/g, '');
  if (v.length !== 11) return false;
  if (/^(\d)\1+$/.test(v)) return false;
  let sum = 0, rev;
  for (let i = 0; i < 9; i++) sum += parseInt(v.charAt(i)) * (10 - i);
  rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(v.charAt(9))) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(v.charAt(i)) * (11 - i);
  rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(v.charAt(10))) return false;
  return true;
};

const validateEmail = (email: string) => /\S+@\S+\.\S+/.test(email || '');

const ContractForm: React.FC = () => {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [step, setStep] = useState(0); 
  const [errors, setErrors] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [regData, setRegData] = useState<Partial<StudentRegistration>>({
    student: { name: '', cpf: '', rg: '', birthDate: '', class: '' },
    medical: { preExisting: '', allergies: '', foodRestrictions: '', isPCD: '', behaviors: '' },
    responsible: { name: '', cpf: '', rg: '', phone: '', email: '', address: '' },
    payer: { name: '', cpf: '' },
    signature: '',
  });

  const [clausesConfirmed, setClausesConfirmed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (tripId) mockService.getTrip(tripId).then(setTrip);
  }, [tripId]);

  if (!trip) return <div className="p-20 text-center text-[#134a22] font-bold italic">Buscando dados da viagem...</div>;

  // Verificação de Link Ativo/Inativo
  if (trip.active === false) {
    return (
      <div className="min-h-screen bg-[#134a22] flex items-center justify-center p-4">
        <div className="bg-white rounded-[2.5rem] p-10 md:p-14 w-full max-w-xl shadow-2xl flex flex-col items-center text-center space-y-8 animate-in fade-in zoom-in duration-300">
           <div className="w-24 h-24 bg-red-50 text-red-500 rounded-full flex items-center justify-center text-5xl">
             🚫
           </div>
           <div>
             <h2 className="text-3xl font-black text-gray-800 uppercase leading-tight mb-4">Link Inativo</h2>
             <p className="text-gray-500 font-medium leading-relaxed">
               Este formulário de inscrição para a viagem <span className="text-[#134a22] font-black">{trip.title}</span> encontra-se temporariamente inativo devido ao encerramento do prazo ou lotação das vagas.
             </p>
           </div>
           <div className="bg-amber-50 p-6 rounded-3xl border border-amber-100 w-full">
              <p className="text-amber-800 font-bold text-sm">
                Entre em contato conosco para verificar se ainda existem vagas remanescentes ou entrar na lista de espera.
              </p>
           </div>
           <a 
            href={`https://wa.me/5519997474575?text=Olá,%20gostaria%20de%20verificar%20a%20disponibilidade%20de%20vagas%20para%20a%20viagem%20${encodeURIComponent(trip.title)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full bg-[#134a22] text-white py-6 rounded-3xl font-black text-xl hover:scale-105 transition-all shadow-xl shadow-emerald-900/20 uppercase tracking-widest flex items-center justify-center gap-3"
           >
             Falar no WhatsApp
             <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.347.298-.497.099-.198.05-.371-.025-.52-.075-.149-.67-1.611-.918-2.21-.242-.585-.487-.506-.67-.516-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
           </a>
        </div>
      </div>
    );
  }

  const validateStep = () => {
    const newErrors: string[] = [];
    if (step === 1) {
      if (!regData.student?.name) newErrors.push('student.name');
      if (!regData.student?.rg) newErrors.push('student.rg');
      if (!regData.student?.birthDate) newErrors.push('student.birthDate');
      if (!regData.student?.class) newErrors.push('student.class');
      if (!validateCPF(regData.student?.cpf || '')) newErrors.push('student.cpf');
    }
    if (step === 2) {
      if (!regData.medical?.preExisting) newErrors.push('medical.preExisting');
      if (!regData.medical?.allergies) newErrors.push('medical.allergies');
      if (!regData.medical?.foodRestrictions) newErrors.push('medical.foodRestrictions');
      if (!regData.medical?.isPCD) newErrors.push('medical.isPCD');
      
      if (regData.medical?.preExisting === 'Sim' && !regData.medical?.preExistingDetails) newErrors.push('medical.preExistingDetails');
      if (regData.medical?.allergies === 'Sim' && !regData.medical?.allergiesDetails) newErrors.push('medical.allergiesDetails');
      if (regData.medical?.foodRestrictions === 'Sim' && !regData.medical?.foodRestrictionsDetails) newErrors.push('medical.foodRestrictionsDetails');
      if (regData.medical?.isPCD === 'Sim' && !regData.medical?.isPCDDetails) newErrors.push('medical.isPCDDetails');
    }
    if (step === 3) {
      if (!regData.responsible?.name) newErrors.push('responsible.name');
      if (!regData.responsible?.rg) newErrors.push('responsible.rg');
      if (!regData.responsible?.phone) newErrors.push('responsible.phone');
      if (!regData.responsible?.address) newErrors.push('responsible.address');
      if (!validateCPF(regData.responsible?.cpf || '')) newErrors.push('responsible.cpf');
      if (!validateEmail(regData.responsible?.email || '')) newErrors.push('responsible.email');
      
      if (!regData.payer?.name) newErrors.push('payer.name');
      if (!validateCPF(regData.payer?.cpf || '')) newErrors.push('payer.cpf');
    }
    setErrors(newErrors);
    return newErrors.length === 0;
  };

  const nextStep = () => {
    if (validateStep()) {
      setStep(s => s + 1);
      window.scrollTo(0, 0);
    } else {
      alert("Por favor, preencha corretamente os campos destacados em vermelho.");
    }
  };

  const prevStep = () => {
    setStep(s => s - 1);
    window.scrollTo(0, 0);
  };

  const handleFinish = async () => {
    if (!regData.signature || isSubmitting) {
      if (!regData.signature) alert('A assinatura é obrigatória.');
      return;
    }

    setIsSubmitting(true);
    try {
      const finalReg: StudentRegistration = {
        ...regData as StudentRegistration,
        id: Math.random().toString(36).substr(2, 9),
        tripId: trip.id,
        financial: { status: PaymentStatus.PENDING, paidAmount: 0 },
        createdAt: Date.now(),
      };
      await mockService.registerStudent(finalReg);
      localStorage.setItem('last_student_name', finalReg.student.name);
      navigate(`/success/${trip.id}`);
    } catch (error) {
      console.error(error);
      alert('Houve um erro ao salvar o contrato. Por favor, tente novamente.');
      setIsSubmitting(false);
    }
  };

  const hasError = (field: string) => errors.includes(field);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col pb-10">
      <div className="bg-[#134a22] p-8 pb-32 flex flex-col items-center">
        <img src={LOGO_URL} alt="Patitour" className="h-16 mb-6 brightness-0 invert" />
        <div className="bg-white rounded-[2rem] p-6 shadow-xl w-full max-w-2xl text-center">
          <h2 className="text-[#134a22] text-2xl font-black uppercase mb-1">{trip.title}</h2>
          <p className="text-gray-400 font-bold mb-4 uppercase text-xs tracking-widest">{trip.school} • {trip.destination}</p>
          <div className="grid grid-cols-3 gap-4 border-t border-gray-100 pt-4">
            <div><p className="text-[10px] text-gray-400 font-bold uppercase">Data</p><p className="font-bold text-[#134a22]">{trip.date}</p></div>
            <div><p className="text-[10px] text-gray-400 font-bold uppercase">Saída</p><p className="font-bold text-[#134a22]">{trip.departureTime}</p></div>
            <div><p className="text-[10px] text-gray-400 font-bold uppercase">Retorno</p><p className="font-bold text-[#134a22]">{trip.returnTime}</p></div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto -mt-24 px-4 w-full space-y-6">
        {step === 0 && (
          <div className="space-y-6">
            <div className="bg-amber-50 border border-amber-100 p-6 rounded-3xl text-amber-800 text-sm font-bold leading-relaxed text-center shadow-sm">
              ⚠️ NÃO PREENCHA MAIS DE UMA VEZ ESTE CONTRATO, EXCETO SE VOCÊ TIVER MAIS DE UM FILHO. AO FINALIZAR ESTE CADASTRO VOCÊ SERÁ DIRECIONADO PARA PREENCHER O PRÓXIMO ALUNO.
            </div>

            <div className="bg-white p-8 rounded-[2.5rem] shadow-sm space-y-8">
              <div>
                <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <span className="bg-[#134a22] w-2 h-8 rounded-full"></span>
                  Itens Inclusos
                </h3>
                <div className="text-sm text-gray-600 whitespace-pre-wrap leading-relaxed break-words">{trip.itemsIncluded}</div>
              </div>
              
              {trip.foodInfo && (
                <div>
                  <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <span className="bg-[#134a22] w-2 h-8 rounded-full"></span>
                    Alimentação
                  </h3>
                  <div className="text-sm text-gray-600 whitespace-pre-wrap leading-relaxed break-words">{trip.foodInfo}</div>
                </div>
              )}

              {trip.activities && (
                <div>
                  <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <span className="bg-[#134a22] w-2 h-8 rounded-full"></span>
                    Atividades Inclusas
                  </h3>
                  <div className="text-sm text-gray-600 whitespace-pre-wrap leading-relaxed break-words">{trip.activities}</div>
                </div>
              )}

              <div className="bg-gray-50 p-6 rounded-3xl space-y-4">
                <h3 className="text-lg font-bold text-gray-800">Cronograma de Pagamento</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {trip.installments.map((inst, idx) => (
                    <div key={idx} className="flex justify-between items-center bg-white p-4 rounded-2xl border border-gray-100">
                      <span className="font-bold text-gray-400 uppercase text-[10px] tracking-widest">Parcela {idx+1} ({inst.date})</span>
                      <span className="font-bold text-gray-700">{inst.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between items-center border-t border-gray-200 pt-4 px-2">
                  <span className="font-bold text-gray-400 uppercase text-xs">Total do Investimento</span>
                  <span className="font-bold text-gray-500 text-md">{trip.totalPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                </div>
              </div>

              <div className="bg-emerald-50 border border-emerald-100 p-6 rounded-3xl flex items-start gap-4">
                 <div className="text-emerald-600 text-2xl">⏳</div>
                 <p className="text-sm font-bold text-emerald-800 leading-relaxed">Lembrete: Tolerância de espera no embarque é de 15 minutos após o horário marcado de saída.</p>
              </div>
            </div>

            <div className="space-y-6">
               <h2 className="text-center font-black text-[#134a22] text-2xl uppercase tracking-tight">Por que escolher a Patitour?</h2>
               <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                 {WHY_CHOOSE_US.map((item, idx) => (
                   <div key={idx} className="bg-white p-8 rounded-[2.5rem] shadow-sm hover:shadow-md transition-shadow flex flex-col items-center text-center">
                      <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center text-3xl mb-4">{item.icon}</div>
                      <h4 className="font-black text-[#134a22] text-xs uppercase mb-3 tracking-widest leading-tight">{item.title}</h4>
                      <p className="text-[11px] text-gray-400 font-medium leading-relaxed">{item.desc}</p>
                   </div>
                 ))}
               </div>
            </div>

            <button onClick={nextStep} className="w-full bg-[#134a22] text-white py-6 rounded-3xl font-black text-xl hover:scale-[1.01] transition-transform shadow-xl shadow-emerald-900/20 uppercase tracking-widest">
              INICIAR CADASTRO
            </button>
          </div>
        )}

        {step === 1 && (
          <div className="max-w-2xl mx-auto bg-white p-8 rounded-[2.5rem] shadow-sm space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <h2 className="text-2xl font-black text-gray-800">Passo 1: Dados do Aluno</h2>
            <div className="space-y-6">
              <Input label="Nome Completo do Aluno" value={regData.student?.name} error={hasError('student.name')} onChange={e => setRegData({...regData, student: {...regData.student!, name: e.target.value}})} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="CPF do Aluno" mask="cpf" value={regData.student?.cpf} error={hasError('student.cpf')} onChange={e => setRegData({...regData, student: {...regData.student!, cpf: e.target.value}})} />
                <Input label="Data de Nascimento" mask="date" value={regData.student?.birthDate} error={hasError('student.birthDate')} onChange={e => setRegData({...regData, student: {...regData.student!, birthDate: e.target.value}})} />
              </div>
              <Input label="RG do Aluno" value={regData.student?.rg} error={hasError('student.rg')} onChange={e => setRegData({...regData, student: {...regData.student!, rg: e.target.value}})} />
              <div className="space-y-2">
                <label className={`text-[10px] font-black uppercase tracking-[0.15em] ml-1 ${hasError('student.class') ? 'text-red-500' : 'text-gray-400'}`}>Selecione a Turma</label>
                <div className="flex flex-wrap gap-2">
                  {trip.classes.map(c => (
                    <button 
                      key={c}
                      onClick={() => setRegData({...regData, student: {...regData.student!, class: c}})}
                      className={`px-6 py-3 rounded-2xl font-bold border transition-all ${regData.student?.class === c ? 'bg-[#134a22] text-white border-[#134a22] shadow-md' : 'bg-gray-50 text-gray-400 border-gray-100 hover:border-gray-200'} ${hasError('student.class') ? 'border-red-500' : ''}`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                {hasError('student.class') && <p className="text-[9px] text-red-500 font-bold uppercase">Selecione uma turma</p>}
              </div>
            </div>
            <div className="flex gap-4 pt-8 border-t border-gray-50">
              <button onClick={prevStep} className="flex-1 py-4 font-bold text-gray-400 bg-gray-50 rounded-2xl">VOLTAR</button>
              <button onClick={nextStep} className="flex-[2] py-4 font-bold text-white bg-[#134a22] rounded-2xl shadow-lg shadow-emerald-900/10">PRÓXIMO: SAÚDE →</button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="max-w-2xl mx-auto bg-white p-8 rounded-[2.5rem] shadow-sm space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <h2 className="text-2xl font-black text-gray-800">Ficha Médica</h2>
            <div className="space-y-10">
               {[
                 { key: 'preExisting', label: 'Possui doença pré-existente?' },
                 { key: 'allergies', label: 'Possui alguma alergia?' },
                 { key: 'foodRestrictions', label: 'Possui restrição alimentar?' },
                 { key: 'isPCD', label: 'Possui alguma deficiência (PCD)?' }
               ].map((item) => {
                 const currentVal = (regData.medical as any)[item.key];
                 return (
                  <div key={item.key} className="space-y-4">
                      <p className={`font-bold text-lg leading-tight ${hasError(`medical.${item.key}`) ? 'text-red-500' : 'text-gray-700'}`}>{item.label}</p>
                      <div className="flex gap-6">
                        <label className="flex items-center gap-3 cursor-pointer group">
                          <input type="radio" name={item.key} checked={currentVal === 'Sim'} onChange={() => setRegData({...regData, medical: {...regData.medical!, [item.key]: 'Sim'}})} className="w-6 h-6 accent-[#134a22]" />
                          <span className={`font-bold transition-colors ${currentVal === 'Sim' ? 'text-[#134a22]' : 'text-gray-400'}`}>Sim</span>
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer group">
                          <input type="radio" name={item.key} checked={currentVal === 'Não'} onChange={() => setRegData({...regData, medical: {...regData.medical!, [item.key]: 'Não'}})} className="w-6 h-6 accent-[#134a22]" />
                          <span className={`font-bold transition-colors ${currentVal === 'Não' ? 'text-[#134a22]' : 'text-gray-400'}`}>Não</span>
                        </label>
                      </div>
                      
                      {currentVal === 'Sim' && (
                        <div className="animate-in fade-in zoom-in-95 duration-300">
                          <Input 
                            label="Especifique por favor" 
                            placeholder="Descreva aqui os detalhes..." 
                            value={(regData.medical as any)[`${item.key}Details`] || ''}
                            error={hasError(`medical.${item.key}Details`)}
                            onChange={(e) => setRegData({...regData, medical: {...regData.medical!, [`${item.key}Details`]: e.target.value}})}
                          />
                        </div>
                      )}
                  </div>
                 );
               })}

               <div className="space-y-2">
                 <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Informações Comportamentais Relevantes (Opcional)</label>
                 <textarea 
                  className="w-full h-32 p-4 bg-gray-50 rounded-2xl border border-gray-100 outline-none focus:border-[#134a22] transition-colors"
                  placeholder="Escreva aqui se houver algo relevante para os monitores..."
                  value={regData.medical?.behaviors}
                  onChange={e => setRegData({...regData, medical: {...regData.medical!, behaviors: e.target.value}})}
                 />
               </div>
            </div>
            <div className="flex gap-4 pt-8 border-t border-gray-50">
              <button onClick={prevStep} className="flex-1 py-4 font-bold text-gray-400 bg-gray-50 rounded-2xl">VOLTAR</button>
              <button onClick={nextStep} className="flex-[2] py-4 font-bold text-white bg-[#134a22] rounded-2xl shadow-lg shadow-emerald-900/10">RESPONSÁVEL →</button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="max-w-2xl mx-auto bg-white p-8 rounded-[2.5rem] shadow-sm space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <h2 className="text-2xl font-black text-gray-800">Responsáveis</h2>
            <div className="space-y-6">
              <h3 className="text-[#134a22] font-black uppercase text-xs tracking-widest border-l-4 border-[#134a22] pl-3">Responsável Legal (Pai/Mãe)</h3>
              <Input label="Nome Completo" value={regData.responsible?.name} error={hasError('responsible.name')} onChange={e => setRegData({...regData, responsible: {...regData.responsible!, name: e.target.value}})} />
              <div className="grid grid-cols-2 gap-4">
                <Input label="CPF" mask="cpf" value={regData.responsible?.cpf} error={hasError('responsible.cpf')} onChange={e => setRegData({...regData, responsible: {...regData.responsible!, cpf: e.target.value}})} />
                <Input label="RG" value={regData.responsible?.rg} error={hasError('responsible.rg')} onChange={e => setRegData({...regData, responsible: {...regData.responsible!, rg: e.target.value}})} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="Telefone (WhatsApp)" mask="phone" value={regData.responsible?.phone} error={hasError('responsible.phone')} onChange={e => setRegData({...regData, responsible: {...regData.responsible!, phone: e.target.value}})} />
                <Input type="email" label="E-mail" placeholder="seu@email.com" value={regData.responsible?.email} error={hasError('responsible.email')} onChange={e => setRegData({...regData, responsible: {...regData.responsible!, email: e.target.value}})} />
              </div>
              <Input label="Endereço Completo" placeholder="Rua/Avenida, Número, Bairro, Cidade, Estado" value={regData.responsible?.address} error={hasError('responsible.address')} onChange={e => setRegData({...regData, responsible: {...regData.responsible!, address: e.target.value}})} />

              <div className="bg-emerald-50/50 p-6 rounded-3xl border border-emerald-100 flex gap-4 mt-8">
                 <div className="bg-[#134a22] text-white w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center font-bold">!</div>
                 <p className="text-[11px] font-bold text-emerald-800 leading-relaxed uppercase tracking-tighter">Atenção: Os dados abaixo devem ser obrigatoriamente do responsável que realizará o pagamento para conciliação bancária.</p>
              </div>

              <h3 className="text-[#134a22] font-black uppercase text-xs tracking-widest border-l-4 border-[#134a22] pl-3 mt-8">Dados do Pagador</h3>
              <Input label="Nome Completo do Pagador" value={regData.payer?.name} error={hasError('payer.name')} onChange={e => setRegData({...regData, payer: {...regData.payer!, name: e.target.value}})} />
              <Input label="CPF do Pagador" mask="cpf" value={regData.payer?.cpf} error={hasError('payer.cpf')} onChange={e => setRegData({...regData, payer: {...regData.payer!, cpf: e.target.value}})} />
            </div>
            <div className="flex gap-4 pt-8 border-t border-gray-50">
              <button onClick={prevStep} className="flex-1 py-4 font-bold text-gray-400 bg-gray-50 rounded-2xl">VOLTAR</button>
              <button onClick={nextStep} className="flex-[2] py-4 font-bold text-white bg-[#134a22] rounded-2xl shadow-lg shadow-emerald-900/10">REVISAR →</button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
             <div className="bg-white p-8 md:p-12 rounded-[2.5rem] shadow-sm space-y-12">
               <h2 className="text-3xl font-black text-gray-800 text-center md:text-left">Resumo Final do Contrato</h2>
               
               {/* Trip Details Section - Updated to Vertical Stacking to match PDF */}
               <div className="space-y-6">
                  <h3 className="text-xs font-black text-[#134a22] uppercase tracking-[0.2em] border-b-2 border-emerald-50 pb-2">Detalhes da Viagem</h3>
                  <div className="space-y-6">
                      <div className="bg-gray-50 p-6 rounded-[2rem] border border-gray-100">
                        <p className="text-[10px] text-gray-400 font-black uppercase mb-3 tracking-widest border-l-4 border-gray-200 pl-3">Itens Inclusos</p>
                        <div className="text-gray-600 whitespace-pre-wrap leading-relaxed text-[12px] break-words overflow-hidden">{trip.itemsIncluded}</div>
                      </div>
                      
                      {trip.foodInfo && (
                        <div className="bg-gray-50 p-6 rounded-[2rem] border border-gray-100">
                          <p className="text-[10px] text-gray-400 font-black uppercase mb-3 tracking-widest border-l-4 border-gray-200 pl-3">Alimentação</p>
                          <div className="text-gray-600 whitespace-pre-wrap leading-relaxed text-[12px] break-words overflow-hidden">{trip.foodInfo}</div>
                        </div>
                      )}

                      {trip.activities && (
                        <div className="bg-gray-50 p-6 rounded-[2rem] border border-gray-100">
                          <p className="text-[10px] text-gray-400 font-black uppercase mb-3 tracking-widest border-l-4 border-gray-200 pl-3">Atividades Principais</p>
                          <div className="text-gray-600 whitespace-pre-wrap leading-relaxed text-[12px] break-words overflow-hidden">{trip.activities}</div>
                        </div>
                      )}

                      <div className="bg-[#134a22] p-8 rounded-[2.5rem] text-white shadow-xl shadow-emerald-900/10">
                        <p className="text-[10px] font-black uppercase mb-6 opacity-70 tracking-widest">Cronograma Financeiro</p>
                        <div className="space-y-2">
                          {trip.installments.map((inst, idx) => (
                            <div key={idx} className="flex justify-between text-[11px] font-medium border-b border-white/10 pb-2">
                              <span>Parcela {idx+1} ({inst.date})</span>
                              <span className="font-black">{inst.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                            </div>
                          ))}
                        </div>
                        <div className="mt-6 flex justify-between font-black text-xl">
                           <span className="text-xs opacity-80 self-center">VALOR TOTAL</span>
                           <span>{trip.totalPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                        </div>
                      </div>
                  </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-8 p-10 bg-gray-50/70 rounded-[2.5rem] border border-gray-100">
                 <div className="space-y-4">
                   <p className="font-black text-[#134a22] uppercase text-[10px] tracking-widest border-l-4 border-[#134a22] pl-3">Dados do Aluno</p>
                   <div className="space-y-2">
                     <p className="font-black text-gray-800 text-xl uppercase leading-tight break-words">{regData.student?.name}</p>
                     <p className="text-xs text-gray-500 font-bold">CPF: {regData.student?.cpf}</p>
                     <p className="text-xs text-gray-500 font-bold">RG: {regData.student?.rg}</p>
                     <p className="text-xs text-gray-500 font-bold">Turma: {regData.student?.class}</p>
                     <p className="text-xs text-gray-500 font-bold">Nasc: {regData.student?.birthDate}</p>
                   </div>
                 </div>
                 <div className="space-y-4">
                   <p className="font-black text-[#134a22] uppercase text-[10px] tracking-widest border-l-4 border-[#134a22] pl-3">Responsável & Pagador</p>
                   <div className="space-y-2">
                     <p className="font-black text-gray-800 text-lg break-words">{regData.responsible?.name}</p>
                     <p className="text-xs text-gray-500 font-bold">WhatsApp: {regData.responsible?.phone}</p>
                     <p className="text-xs text-gray-500 font-bold">E-mail: {regData.responsible?.email}</p>
                     <p className="text-xs text-gray-500 font-bold">CPF Responsável: {regData.responsible?.cpf}</p>
                     <p className="text-xs text-gray-500 font-bold leading-relaxed whitespace-pre-wrap break-words">Endereço: {regData.responsible?.address}</p>
                     <div className="pt-2 mt-2 border-t border-gray-200">
                        <p className="text-[10px] font-black text-emerald-600 uppercase">Pagador p/ Conciliação:</p>
                        <p className="text-xs text-gray-600 font-bold break-words">{regData.payer?.name} ({regData.payer?.cpf})</p>
                     </div>
                   </div>
                 </div>
               </div>

               <div className="space-y-4">
                  <h3 className="text-xs font-black text-[#134a22] uppercase tracking-[0.2em] border-b-2 border-emerald-50 pb-2">Dados de Saúde</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-white border border-gray-100 p-5 rounded-[1.5rem] text-center shadow-sm">
                      <p className="text-[9px] font-black text-gray-400 uppercase mb-2">Doença</p>
                      <p className={`font-black text-xs ${regData.medical?.preExisting === 'Sim' ? 'text-red-500' : 'text-emerald-500'}`}>{regData.medical?.preExisting === 'Sim' ? 'SIM' : 'NÃO'}</p>
                    </div>
                    <div className="bg-white border border-gray-100 p-5 rounded-[1.5rem] text-center shadow-sm">
                      <p className="text-[9px] font-black text-gray-400 uppercase mb-2">Alergia</p>
                      <p className={`font-black text-xs ${regData.medical?.allergies === 'Sim' ? 'text-red-500' : 'text-emerald-500'}`}>{regData.medical?.allergies === 'Sim' ? 'SIM' : 'NÃO'}</p>
                    </div>
                    <div className="bg-white border border-gray-100 p-5 rounded-[1.5rem] text-center shadow-sm">
                      <p className="text-[9px] font-black text-gray-400 uppercase mb-2">Restrição</p>
                      <p className={`font-black text-xs ${regData.medical?.foodRestrictions === 'Sim' ? 'text-red-500' : 'text-emerald-500'}`}>{regData.medical?.foodRestrictions === 'Sim' ? 'SIM' : 'NÃO'}</p>
                    </div>
                    <div className="bg-white border border-gray-100 p-5 rounded-[1.5rem] text-center shadow-sm">
                      <p className="text-[9px] font-black text-gray-400 uppercase mb-2">PCD</p>
                      <p className={`font-black text-xs ${regData.medical?.isPCD === 'Sim' ? 'text-red-500' : 'text-emerald-500'}`}>{regData.medical?.isPCD === 'Sim' ? 'SIM' : 'NÃO'}</p>
                    </div>
                  </div>
                  {regData.medical?.behaviors && (
                    <div className="mt-4 p-5 bg-amber-50 rounded-2xl border border-amber-100">
                      <p className="text-[10px] text-amber-700 font-black uppercase mb-1">Observações de Comportamento</p>
                      <p className="text-xs text-amber-900 font-medium italic whitespace-pre-wrap leading-relaxed break-words">"{regData.medical.behaviors}"</p>
                    </div>
                  )}
               </div>

               <div className="space-y-4">
                  <div className="bg-[#f2faf5] border border-emerald-100 p-6 rounded-[1.5rem] flex items-center gap-5">
                    <div className="bg-emerald-500 text-white w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center font-black">✓</div>
                    <p className="text-emerald-900 font-bold text-sm leading-relaxed whitespace-pre-wrap">
                      O compromisso com a vaga se confirma com o pagamento da primeira parcela até o vencimento. Após esse prazo, a vaga fica sujeita à disponibilidade, mesmo para quem deseja pagar à vista.
                    </p>
                  </div>
                  <div className="bg-[#f0f9ff] border border-sky-100 p-6 rounded-[1.5rem] flex items-center gap-5">
                    <div className="bg-sky-500 text-white w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center font-black">!</div>
                    <p className="text-sky-900 font-bold text-sm leading-relaxed whitespace-pre-wrap">
                      Caso opte por pagamento A VISTA (valor integral) o mesmo deve ser efetuado na data de vencimento da primeira parcela.
                    </p>
                  </div>
               </div>

               <div className="space-y-10 pt-6">
                  <h3 className="text-xl font-black text-gray-800 border-b-4 border-emerald-50 pb-2 flex items-center gap-3">
                     <svg className="w-6 h-6 text-[#134a22]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                     Cláusulas Contratuais
                  </h3>
                  {(Object.keys(trip.clauses) as Array<keyof typeof trip.clauses>).map(key => (
                    <div key={key} className="space-y-5 animate-in fade-in slide-in-from-left-4 duration-500">
                       <p className="text-[11px] font-black text-gray-400 uppercase tracking-[0.2em] pl-2 border-l-2 border-gray-200">{key === 'payment' ? 'PAGAMENTO & VAGAS' : key === 'cancellation' ? 'CANCELAMENTO' : key === 'pcd' ? 'POLÍTICA PCD' : key === 'general' ? 'REGRAS GERAIS' : 'DOCUMENTAÇÃO'}</p>
                       <div className="p-8 bg-gray-50/50 rounded-[2.5rem] text-[12px] text-gray-600 italic whitespace-pre-wrap leading-relaxed shadow-inner border border-gray-100/50 break-words">{trip.clauses[key]}</div>
                       <label className="flex items-center gap-5 bg-emerald-50/40 p-6 rounded-[1.5rem] cursor-pointer hover:bg-emerald-100/50 transition-all border border-emerald-100/50 group">
                         <input 
                           type="checkbox" 
                           className="w-7 h-7 accent-[#134a22] transition-transform group-hover:scale-110"
                           checked={clausesConfirmed[key] || false}
                           onChange={(e) => setClausesConfirmed({...clausesConfirmed, [key]: e.target.checked})}
                         />
                         <span className="text-[12px] font-black text-[#134a22] uppercase tracking-[0.2em]">Li, compreendo e aceito integralmente esta cláusula</span>
                       </label>
                    </div>
                  ))}
               </div>

               <div className="space-y-6 pt-12 border-t border-gray-100 flex flex-col items-center">
                  <h3 className="text-2xl font-black text-gray-800 uppercase tracking-[0.2em] text-center">Assinatura Eletrônica</h3>
                  <div className="w-full max-w-xl mx-auto">
                    <SignaturePad 
                      onSave={(data) => setRegData({...regData, signature: data})} 
                      onClear={() => setRegData({...regData, signature: ''})} 
                    />
                  </div>
               </div>
             </div>

             <div className="px-4 no-print">
              <button 
                onClick={handleFinish}
                disabled={isSubmitting || !Object.values(clausesConfirmed).every(v => v) || !regData.signature || Object.keys(clausesConfirmed).length < 5}
                className="w-full bg-[#134a22] text-white py-8 rounded-[2rem] font-black text-2xl hover:scale-[1.02] active:scale-95 transition-all shadow-2xl shadow-emerald-900/30 disabled:opacity-20 disabled:grayscale uppercase tracking-widest flex items-center justify-center gap-4"
              >
                 <span>{isSubmitting ? 'PROCESSANDO...' : 'ASSINAR E FINALIZAR'}</span>
                 {!isSubmitting && <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 5l7 7m0 0l-7 7m7-7H3"/></svg>}
              </button>
              {!regData.signature && !isSubmitting && (
                <p className="text-center text-[10px] font-bold text-red-500 mt-4 uppercase tracking-widest animate-bounce">Aguardando sua assinatura no campo acima...</p>
              )}
             </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ContractForm;
