import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { mockService } from '../../services/mockService';
import { Trip, StudentRegistration } from '../../types';
import { generateInfinitePDF } from '../../services/pdfService';

const ContractSuccess: React.FC = () => {
  const { tripId } = useParams();
  const [trip, setTrip] = React.useState<Trip | null>(null);
  const [registration, setRegistration] = React.useState<StudentRegistration | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const studentName = localStorage.getItem('last_student_name') || 'Aluno';

  React.useEffect(() => {
    if (tripId) {
      mockService.getTrip(tripId).then(setTrip);
      mockService.getRegistrationsByTrip(tripId).then(regs => {
        // Get the latest one for this name (simple local simulation)
        const mine = [...regs].reverse().find(r => r.student.name === studentName);
        if (mine) setRegistration(mine);
      });
    }
  }, [tripId, studentName]);

  const handleDownload = async () => {
    if (!trip || !registration) {
      alert('Contrato não encontrado. Por favor, tente novamente.');
      return;
    }
    setIsGenerating(true);
    try {
      await generateInfinitePDF(trip, registration);
    } catch (err) {
      console.error(err);
      alert('Erro ao gerar o PDF. Tente novamente em instantes.');
    }
    setIsGenerating(false);
  };

  const handleNewRegistration = () => {
    if (trip) {
      const studentClass = registration?.student?.class || 'Não informada';
      const message = `Olá, já preenchi um formulário, mas tenho mais um filho. Viagem: ${trip.title}, Turma/Sala: ${studentClass}, Data: ${trip.date}, Escola: ${trip.school}`;
      const encodedMessage = encodeURIComponent(message);
      window.open(`https://wa.me/5519997474575?text=${encodedMessage}`, '_blank');
    } else {
      window.location.href = `#/contract/${tripId}`;
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen bg-[#134a22] flex items-center justify-center p-4">
      <div className="bg-white rounded-[2.5rem] p-8 md:p-12 w-full max-w-xl shadow-2xl flex flex-col items-center text-center">
        <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-6">
          <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"/></svg>
        </div>
        
        <h1 className="text-3xl font-black text-gray-800 mb-4 uppercase">Contrato Recebido!</h1>
        <p className="text-gray-400 font-medium mb-12 leading-relaxed">
          Os dados do aluno <span className="text-[#134a22] font-black">{studentName}</span> foram registrados com sucesso. 
          Você já pode realizar o pagamento e baixar sua cópia.
        </p>

        <div className="w-full space-y-4">
          <div className="bg-emerald-50/50 p-8 rounded-[2rem] border border-emerald-100 flex flex-col items-center gap-4">
             <h3 className="text-[#134a22] font-black uppercase text-sm tracking-widest">Pagamento Seguro</h3>
             <p className="text-[12px] text-[#134a22] font-black uppercase tracking-tight">CLIQUE ABAIXO PARA PAGAR (BOLETO OU PIX)</p>
             <a 
               href={trip?.asaasLink || '#'} 
               target="_blank" 
               rel="noopener noreferrer"
               className="w-full bg-[#134a22] text-white py-4 rounded-2xl font-black text-lg hover:bg-[#0e371a] shadow-lg shadow-emerald-900/10 transition-all flex items-center justify-center gap-2"
             >
               PAGAR AGORA
               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
             </a>
          </div>

          <div className="bg-amber-50 p-6 rounded-[2rem] border border-amber-100">
             <p className="text-[10px] font-black text-amber-800 uppercase leading-relaxed tracking-tighter">ATENÇÃO: ANTES DE CADASTRAR O PRÓXIMO ALUNO, CONCLUA O PAGAMENTO DESTE CONTRATO PARA GARANTIR A VAGA.</p>
          </div>

          <button 
            onClick={handleNewRegistration}
            className="w-full bg-slate-800 text-white py-5 rounded-2xl font-black text-xs uppercase hover:bg-slate-900 transition-colors shadow-lg"
          >
            TENHO MAIS UM FILHO
          </button>

          <button 
            onClick={handleDownload}
            disabled={isGenerating}
            className={`w-full bg-gray-100 text-[#134a22] py-5 rounded-2xl font-black text-sm uppercase hover:bg-gray-200 transition-all flex items-center justify-center gap-3 border-2 border-dashed border-gray-300 ${isGenerating ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {isGenerating ? (
              <>
                <svg className="animate-spin h-5 w-5 text-[#134a22]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                GERANDO CONTRATO...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                BAIXAR CÓPIA DO CONTRATO (PDF)
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ContractSuccess;
