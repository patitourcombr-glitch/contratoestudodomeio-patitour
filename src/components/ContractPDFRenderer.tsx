import React from 'react';
import { Trip, StudentRegistration } from '../types';

interface Props {
  trip: Trip;
  reg: StudentRegistration;
}

export const ContractPDFRenderer: React.FC<Props> = ({ trip, reg }) => {
  return (
    <div id="contract-pdf-content" className="p-12 bg-white text-gray-800" style={{ width: '800px' }}>
      <div className="flex flex-col items-center mb-10">
        <img src="https://i.ibb.co/KcvPwB4h/patitour-2026-01-26-T090205-198.png" alt="Patitour" className="h-16 mb-4" />
        <h1 className="text-2xl font-black text-[#134a22] uppercase text-center">{trip.title}</h1>
        <p className="text-gray-400 font-bold uppercase text-xs tracking-widest mb-6">{trip.school} • {trip.destination}</p>
        
        <div className="grid grid-cols-3 gap-8 w-full border-t border-b border-gray-100 py-4 text-center">
          <div>
            <p className="text-[9px] text-gray-400 font-black uppercase tracking-widest">Data da Viagem</p>
            <p className="text-sm font-black text-[#134a22]">{trip.date}</p>
          </div>
          <div>
            <p className="text-[9px] text-gray-400 font-black uppercase tracking-widest">Horário Saída</p>
            <p className="text-sm font-black text-[#134a22]">{trip.departureTime}</p>
          </div>
          <div>
            <p className="text-[9px] text-gray-400 font-black uppercase tracking-widest">Horário Retorno</p>
            <p className="text-sm font-black text-[#134a22]">{trip.returnTime}</p>
          </div>
        </div>
      </div>

      <div className="space-y-12">
        {/* Trip Details - Vertical Stacked for better readability */}
        <div className="space-y-8">
          <h3 className="text-xs font-black text-[#134a22] uppercase tracking-[0.2em] border-b-2 border-emerald-50 pb-2">Detalhes da Viagem</h3>
          
          <div className="space-y-8">
            {/* Itens Inclusos */}
            <div className="bg-gray-50/50 p-6 rounded-[2rem] border border-gray-100">
              <p className="text-[10px] text-gray-400 font-black uppercase mb-3 tracking-widest border-l-4 border-gray-200 pl-3">Itens Inclusos</p>
              <div className="text-[12px] leading-relaxed text-gray-600 whitespace-pre-wrap">{trip.itemsIncluded}</div>
            </div>

            {/* Alimentação */}
            {trip.foodInfo && (
              <div className="bg-gray-50/50 p-6 rounded-[2rem] border border-gray-100">
                <p className="text-[10px] text-gray-400 font-black uppercase mb-3 tracking-widest border-l-4 border-gray-200 pl-3">Alimentação</p>
                <div className="text-[12px] leading-relaxed text-gray-600 whitespace-pre-wrap">{trip.foodInfo}</div>
              </div>
            )}

            {/* Atividades */}
            {trip.activities && (
              <div className="bg-gray-50/50 p-6 rounded-[2rem] border border-gray-100">
                <p className="text-[10px] text-gray-400 font-black uppercase mb-3 tracking-widest border-l-4 border-gray-200 pl-3">Atividades e Roteiro</p>
                <div className="text-[12px] leading-relaxed whitespace-pre-wrap text-gray-600">{trip.activities}</div>
              </div>
            )}

            {/* Financial Schedule */}
            <div className="bg-[#134a22] p-8 rounded-[2.5rem] text-white shadow-xl shadow-emerald-900/10">
              <p className="text-[10px] font-black uppercase mb-6 opacity-70 tracking-[0.2em]">Cronograma Financeiro</p>
              <div className="space-y-2">
                {trip.installments.map((inst, idx) => (
                  <div key={idx} className="flex justify-between text-[11px] border-b border-white/10 pb-2">
                    <span className="font-medium">Parcela {idx+1} ({inst.date})</span>
                    <span className="font-black">{inst.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex justify-between font-black text-xl">
                 <span className="text-xs self-center opacity-80">VALOR TOTAL DO INVESTIMENTO</span>
                 <span>{trip.totalPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Participant Data */}
        <div className="grid grid-cols-2 gap-8 p-10 bg-gray-50 rounded-[2.5rem] border border-gray-100">
           <div className="space-y-4">
             <p className="font-black text-[#134a22] uppercase text-[10px] tracking-widest border-l-4 border-[#134a22] pl-3">Dados do Aluno</p>
             <div className="space-y-1">
               <p className="font-black text-gray-800 text-xl uppercase leading-tight">{reg.student.name}</p>
               <p className="text-xs text-gray-500 font-bold">CPF: {reg.student.cpf}</p>
               <p className="text-xs text-gray-500 font-bold">RG: {reg.student.rg}</p>
               <p className="text-xs text-gray-500 font-bold">Turma: {reg.student.class}</p>
               <p className="text-xs text-gray-500 font-bold">Nasc: {reg.student.birthDate}</p>
             </div>
           </div>
           <div className="space-y-4">
             <p className="font-black text-[#134a22] uppercase text-[10px] tracking-widest border-l-4 border-[#134a22] pl-3">Responsável & Pagador</p>
             <div className="space-y-1">
               <p className="font-black text-gray-800 text-lg">{reg.responsible.name}</p>
               <p className="text-xs text-gray-500 font-bold">WhatsApp: {reg.responsible.phone}</p>
               <p className="text-xs text-gray-500 font-bold">E-mail: {reg.responsible.email}</p>
               <p className="text-xs text-gray-500 font-bold">CPF Responsável: {reg.responsible.cpf}</p>
               <p className="text-xs text-gray-500 font-bold leading-relaxed whitespace-pre-wrap">{reg.responsible.address}</p>
               <div className="pt-2 mt-2 border-t border-gray-200">
                  <p className="text-[10px] font-black text-emerald-600 uppercase">Pagador:</p>
                  <p className="text-xs text-gray-600 font-bold">{reg.payer.name} ({reg.payer.cpf})</p>
               </div>
             </div>
           </div>
        </div>

        {/* Health Data */}
        <div className="space-y-4">
          <h3 className="text-xs font-black text-[#134a22] uppercase tracking-[0.2em] border-b-2 border-emerald-50 pb-2">Dados de Saúde</h3>
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-white border border-gray-100 p-5 rounded-[1.5rem] text-center shadow-sm">
              <p className="text-[9px] font-black text-gray-400 uppercase mb-2">Doença</p>
              <p className={`font-black text-xs ${reg.medical.preExisting === 'Sim' ? 'text-red-500' : 'text-emerald-500'}`}>{reg.medical.preExisting === 'Sim' ? 'SIM' : 'NÃO'}</p>
            </div>
            <div className="bg-white border border-gray-100 p-5 rounded-[1.5rem] text-center shadow-sm">
              <p className="text-[9px] font-black text-gray-400 uppercase mb-2">Alergia</p>
              <p className={`font-black text-xs ${reg.medical.allergies === 'Sim' ? 'text-red-500' : 'text-emerald-500'}`}>{reg.medical.allergies === 'Sim' ? 'SIM' : 'NÃO'}</p>
            </div>
            <div className="bg-white border border-gray-100 p-5 rounded-[1.5rem] text-center shadow-sm">
              <p className="text-[9px] font-black text-gray-400 uppercase mb-2">Restrição</p>
              <p className={`font-black text-xs ${reg.medical.foodRestrictions === 'Sim' ? 'text-red-500' : 'text-emerald-500'}`}>{reg.medical.foodRestrictions === 'Sim' ? 'SIM' : 'NÃO'}</p>
            </div>
            <div className="bg-white border border-gray-100 p-5 rounded-[1.5rem] text-center shadow-sm">
              <p className="text-[9px] font-black text-gray-400 uppercase mb-2">PCD</p>
              <p className={`font-black text-xs ${reg.medical.isPCD === 'Sim' ? 'text-red-500' : 'text-emerald-500'}`}>{reg.medical.isPCD === 'Sim' ? 'SIM' : 'NÃO'}</p>
            </div>
          </div>
          {reg.medical.behaviors && (
            <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100">
              <p className="text-[9px] text-amber-700 font-black uppercase mb-1">Comportamento</p>
              <p className="text-[11px] text-amber-900 font-medium italic whitespace-pre-wrap leading-relaxed">"{reg.medical.behaviors}"</p>
            </div>
          )}
        </div>

        {/* Informational Boxes */}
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

        {/* Clauses */}
        <div className="space-y-8">
          <h3 className="text-xl font-black text-gray-800 border-b-4 border-emerald-50 pb-2">Cláusulas Contratuais</h3>
          {(Object.keys(trip.clauses) as Array<keyof typeof trip.clauses>).map(key => (
            <div key={key} className="space-y-3">
               <p className="text-[11px] font-black text-gray-400 uppercase tracking-widest">{key === 'payment' ? 'PAGAMENTO & VAGAS' : key === 'cancellation' ? 'CANCELAMENTO' : key === 'pcd' ? 'POLÍTICA PCD' : key === 'general' ? 'REGRAS GERAIS' : 'DOCUMENTAÇÃO'}</p>
               <div className="p-8 bg-gray-50 rounded-[2.5rem] text-[12px] text-gray-600 italic whitespace-pre-wrap leading-relaxed border border-gray-100">{trip.clauses[key]}</div>
               <div className="flex items-center gap-3 px-6 py-3 bg-emerald-50 rounded-xl text-[#134a22] font-black text-xs uppercase italic">
                 ✓ Ciente e concorda plenamente
               </div>
            </div>
          ))}
        </div>

        {/* Signature */}
        <div className="pt-10 border-t border-gray-100 flex flex-col items-center">
           <h3 className="text-2xl font-black text-gray-800 uppercase tracking-[0.2em] mb-6">Assinatura Eletrônica</h3>
           <div className="border-b-2 border-gray-300 w-full max-w-md pb-4 flex flex-col items-center">
              <img src={reg.signature} alt="Assinatura" className="max-h-32 mb-2" />
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Assinado digitalmente em {new Date(reg.createdAt).toLocaleDateString('pt-BR')}</p>
           </div>
        </div>
      </div>
    </div>
  );
};
