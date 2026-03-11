import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { mockService } from '../../services/mockService';
import { Trip, StudentRegistration, PaymentStatus } from '../../types';
import { LOGO_URL } from '../../constants.tsx';
import { Input } from '../../components/Input';
import { generateInfinitePDF } from '../../services/pdfService';
import { ContractPDFRenderer } from '../../components/ContractPDFRenderer';

const ManageStudents: React.FC = () => {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [regs, setRegs] = useState<StudentRegistration[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReg, setSelectedReg] = useState<StudentRegistration | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<StudentRegistration | null>(null);
  const [newPaymentAmount, setNewPaymentAmount] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [showContractPreview, setShowContractPreview] = useState(false);

  const loadData = useCallback(() => {
    if (tripId) {
      mockService.getTrip(tripId).then(setTrip);
      mockService.getRegistrationsByTrip(tripId).then(setRegs);
    }
  }, [tripId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updatePayment = async (regId: string, status: PaymentStatus, amount: number) => {
    let finalStatus = status;
    if (trip && amount >= trip.totalPrice) {
      finalStatus = PaymentStatus.PAID;
    }

    setRegs(prev => prev.map(r => r.id === regId ? { ...r, financial: { ...r.financial, status: finalStatus, paidAmount: amount } } : r));
    if (selectedReg?.id === regId) {
      setSelectedReg(prev => prev ? { ...prev, financial: { ...prev.financial, status: finalStatus, paidAmount: amount } } : null);
    }

    await mockService.updateRegistrationPayment(regId, finalStatus, amount);
  };

  const handleAddPayment = async (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    if (!selectedReg || !trip || !newPaymentAmount) return;
    
    const amountStr = newPaymentAmount.replace(/[^\d]/g, '');
    if (!amountStr) return;

    const amountToAdd = parseFloat(amountStr) / 100;
    const newTotalPaid = (selectedReg.financial.paidAmount || 0) + amountToAdd;
    
    let newStatus = selectedReg.financial.status;
    if (newTotalPaid >= trip.totalPrice) {
      newStatus = PaymentStatus.PAID;
    }

    setNewPaymentAmount('');
    await updatePayment(selectedReg.id, newStatus, newTotalPaid);
  };

  const handleEditToggle = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    if (isEditing) {
      setIsEditing(false);
      setEditData(null);
    } else {
      setIsEditing(true);
      setEditData(JSON.parse(JSON.stringify(selectedReg)));
    }
  };

  const handleSaveEdit = async (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    if (editData && trip) {
      let finalStatus = editData.financial.status;
      if (editData.financial.paidAmount >= trip.totalPrice) {
        finalStatus = PaymentStatus.PAID;
      }
      
      const updatedReg = {
        ...editData,
        financial: {
          ...editData.financial,
          status: finalStatus
        }
      };

      setSelectedReg(updatedReg);
      setRegs(prev => prev.map(r => r.id === updatedReg.id ? updatedReg : r));
      setIsEditing(false);
      setEditData(null);

      await mockService.updateRegistration(updatedReg);
    }
  };

  const handleDeleteStudent = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!selectedReg) return;
    
    const confirmMessage = `ATENÇÃO!\n\nDeseja realmente EXCLUIR o cadastro de ${selectedReg.student.name}?\nEsta ação é permanente e os dados serão removidos.`;
    
    if (window.confirm(confirmMessage)) {
      mockService.deleteRegistration(selectedReg.id).then(() => {
        setSelectedReg(null);
        loadData();
      });
    }
  };

  const isMedicalAlert = (reg: StudentRegistration) => {
    return reg.medical.preExisting === 'Sim' || 
           reg.medical.allergies === 'Sim' || 
           reg.medical.foodRestrictions === 'Sim' || 
           reg.medical.isPCD === 'Sim';
  };

  const mapRegistrationToSheet = (r: StudentRegistration) => {
    if (!trip) return {};
    return {
      'Viagem': trip.title,
      'Escola': trip.school,
      'Data Viagem': trip.date,
      'Nome do Aluno': r.student.name,
      'CPF Aluno': r.student.cpf,
      'RG Aluno': r.student.rg,
      'Nascimento Aluno': r.student.birthDate,
      'Turma': r.student.class,
      'Doença Pré-existente': r.medical.preExisting,
      'Detalhes Doença': r.medical.preExistingDetails || '',
      'Alergias': r.medical.allergies,
      'Detalhes Alergia': r.medical.allergiesDetails || '',
      'Restrição Alimentar': r.medical.foodRestrictions,
      'Detalhes Restrição': r.medical.foodRestrictionsDetails || '',
      'É PCD': r.medical.isPCD,
      'Detalhes PCD': r.medical.isPCDDetails || '',
      'Obs Comportamentais': r.medical.behaviors || '',
      'Responsável Legal': r.responsible.name,
      'CPF Responsável': r.responsible.cpf,
      'RG Responsável': r.responsible.rg,
      'Telefone': r.responsible.phone,
      'E-mail': r.responsible.email,
      'Endereço Completo': r.responsible.address,
      'Nome do Pagador': r.payer.name,
      'CPF do Pagador': r.payer.cpf,
      'Status Financeiro': r.financial.status,
      'Valor Total': trip.totalPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
      'Valor Pago': r.financial.paidAmount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
      'Saldo Devedor': (trip.totalPrice - r.financial.paidAmount).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
      'Data do Cadastro': new Date(r.createdAt).toLocaleString('pt-BR')
    };
  };

  const downloadCSV = (data: any[], filename: string) => {
    if (data.length === 0) {
      alert("Nenhum registro encontrado para esta lista.");
      return;
    }

    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(';'),
      ...data.map(row => headers.map(fieldName => `"${String(row[fieldName] || '').replace(/"/g, '""')}"`).join(';'))
    ].join('\r\n');

    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportAllStudents = () => {
    const data = regs.map(mapRegistrationToSheet);
    downloadCSV(data, `Patitour_LISTA_COMPLETA_${trip?.title.replace(/\s+/g, '_')}`);
  };

  const exportPaidStudents = () => {
    const paid = regs.filter(r => r.financial.status === PaymentStatus.PAID);
    const data = paid.map(mapRegistrationToSheet);
    downloadCSV(data, `Patitour_ALUNOS_PAGOS_${trip?.title.replace(/\s+/g, '_')}`);
  };

  const exportReceivedStudents = () => {
    const received = regs.filter(r => r.financial.paidAmount > 0);
    const data = received.map(mapRegistrationToSheet);
    downloadCSV(data, `Patitour_PAGAMENTOS_RECEBIDOS_${trip?.title.replace(/\s+/g, '_')}`);
  };

  const exportMedicalAlerts = () => {
    const medical = regs.filter(r => isMedicalAlert(r));
    const data = medical.map(mapRegistrationToSheet);
    downloadCSV(data, `Patitour_FICHA_MEDICA_COMPLETA_${trip?.title.replace(/\s+/g, '_')}`);
  };

  const handleDownloadContract = async () => {
    if (!trip || !selectedReg) return;
    setIsGenerating(true);
    try {
      await generateInfinitePDF(trip, selectedReg);
    } catch (err) {
      console.error(err);
      alert('Erro ao gerar o contrato.');
    }
    setIsGenerating(false);
  };

  const filteredRegs = regs.filter(reg => {
    const term = searchQuery.toLowerCase();
    const termDigits = searchQuery.replace(/\D/g, '');
    const studentCpfDigits = reg.student.cpf.replace(/\D/g, '');
    const responsibleCpfDigits = reg.responsible.cpf.replace(/\D/g, '');

    return (
      reg.student.name.toLowerCase().includes(term) ||
      (termDigits && studentCpfDigits.includes(termDigits)) ||
      reg.responsible.name.toLowerCase().includes(term) ||
      (termDigits && responsibleCpfDigits.includes(termDigits))
    );
  });

  const ActionButtons = ({ cpf, phone }: { cpf?: string, phone?: string }) => (
    <div className="flex items-center gap-1.5 ml-2 no-print">
      {cpf && (
        <>
          <button 
            onClick={() => {
              navigator.clipboard.writeText(cpf);
              alert('Copiado!');
            }}
            className="p-1.5 bg-gray-100 hover:bg-[#134a22] hover:text-white rounded-lg transition-all"
            title="Copiar CPF"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"/></svg>
          </button>
          <button 
            onClick={() => window.open('https://servicos.receita.fazenda.gov.br/servicos/cpf/consultasituacao/consultapublica.asp', '_blank')}
            className="p-1.5 bg-gray-100 hover:bg-[#134a22] hover:text-white rounded-lg transition-all"
            title="Consultar CPF na Receita"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
          </button>
        </>
      )}
      {phone && (
        <button 
          onClick={() => window.open(`https://wa.me/55${phone.replace(/\D/g, '')}`, '_blank')}
          className="p-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white rounded-lg transition-all"
          title="Abrir WhatsApp"
        >
          <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.347.298-.497.099-.198.05-.371-.025-.52-.075-.149-.67-1.611-.918-2.21-.242-.585-.487-.506-.67-.516-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
        </button>
      )}
    </div>
  );

  if (!trip) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100 p-4 sticky top-0 z-50 shadow-sm">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <button onClick={() => navigate('/admin')} className="text-gray-400 font-bold flex items-center gap-1">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/></svg>
            VIAGENS
          </button>
          <div className="text-center">
            <h1 className="font-black text-gray-800 text-lg uppercase">{trip.title}</h1>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{trip.school}</p>
          </div>
          <img src={LOGO_URL} alt="Patitour" className="h-8" />
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 md:p-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 text-center">
            <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Total Alunos</p>
            <p className="text-3xl font-black text-[#134a22]">{regs.length}</p>
          </div>
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 text-center">
            <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Pagos</p>
            <p className="text-3xl font-black text-emerald-500">{regs.filter(r => r.financial.status === PaymentStatus.PAID).length}</p>
          </div>
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 text-center">
            <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Pendentes</p>
            <p className="text-3xl font-black text-amber-500">{regs.filter(r => r.financial.status === PaymentStatus.PENDING).length}</p>
          </div>
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 text-center">
            <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Atrasados</p>
            <p className="text-3xl font-black text-red-500">{regs.filter(r => r.financial.status === PaymentStatus.LATE).length}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 mb-8 no-print">
           <button onClick={exportAllStudents} className="flex-1 min-w-[150px] bg-white border-2 border-gray-100 py-4 px-6 rounded-3xl flex items-center justify-center gap-2 hover:border-[#134a22] hover:text-[#134a22] transition-all group">
             <svg className="w-5 h-5 text-gray-300 group-hover:text-[#134a22]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
             <span className="font-black text-[10px] uppercase tracking-widest">Todos Alunos</span>
           </button>
           <button onClick={exportPaidStudents} className="flex-1 min-w-[150px] bg-white border-2 border-gray-100 py-4 px-6 rounded-3xl flex items-center justify-center gap-2 hover:border-[#134a22] hover:text-[#134a22] transition-all group">
             <svg className="w-5 h-5 text-gray-300 group-hover:text-[#134a22]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
             <span className="font-black text-[10px] uppercase tracking-widest">Alunos Pagos</span>
           </button>
           <button onClick={exportReceivedStudents} className="flex-1 min-w-[150px] bg-white border-2 border-gray-100 py-4 px-6 rounded-3xl flex items-center justify-center gap-2 hover:border-emerald-400 hover:text-emerald-600 transition-all group">
             <svg className="w-5 h-5 text-gray-300 group-hover:text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.407 2.5 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.407-2.5-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
             <span className="font-black text-[10px] uppercase tracking-widest">Recebidos</span>
           </button>
           <button onClick={exportMedicalAlerts} className="flex-1 min-w-[150px] bg-white border-2 border-gray-100 py-4 px-6 rounded-3xl flex items-center justify-center gap-2 hover:border-red-400 hover:text-red-500 transition-all group">
             <svg className="w-5 h-5 text-gray-300 group-hover:text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>
             <span className="font-black text-[10px] uppercase tracking-widest">Ficha Médica</span>
           </button>
        </div>

        <div className="mb-6 bg-white rounded-2xl shadow-sm border border-gray-100 flex items-center px-4 overflow-hidden focus-within:ring-2 focus-within:ring-[#134a22]/10 transition-all">
          <svg className="w-5 h-5 text-gray-300 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          <input type="text" placeholder="Buscar por nome do aluno, pai ou CPF..." className="w-full py-4 outline-none text-sm text-gray-600 font-medium" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
        </div>

        <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Aluno</th>
                  <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Turma</th>
                  <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Status Financeiro</th>
                  <th className="px-6 py-4 text-right text-[10px] font-black text-gray-400 uppercase tracking-widest">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredRegs.map(reg => (
                  <tr key={reg.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5">
                        <p className="font-bold text-gray-700 uppercase text-sm">{reg.student.name}</p>
                        {isMedicalAlert(reg) && <svg className="w-3.5 h-3.5 text-red-500 fill-current animate-pulse" viewBox="0 0 24 24"><path d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>}
                      </div>
                      <p className="text-[10px] text-gray-400 font-bold uppercase">RESPONSÁVEL: {reg.responsible.name}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className="bg-gray-100 text-gray-500 px-3 py-1 rounded-full text-[10px] font-black">{reg.student.class}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1.5 min-w-[140px]">
                        <div className="flex items-center justify-between">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-black border ${
                            reg.financial.paidAmount >= trip.totalPrice 
                              ? 'bg-emerald-50 text-emerald-600 border-emerald-100' 
                              : reg.financial.paidAmount > 0 
                                ? 'bg-amber-50 text-amber-600 border-amber-100' 
                                : 'bg-gray-50 text-gray-400 border-gray-100'
                          }`}>
                            {reg.financial.paidAmount >= trip.totalPrice 
                              ? 'PAGO TOTAL' 
                              : reg.financial.paidAmount > 0 
                                ? 'PAGO PARCIAL' 
                                : 'PENDENTE'}
                          </span>
                          <span className="text-[9px] font-bold text-gray-400">
                            {Math.round(Math.min(100, (reg.financial.paidAmount / trip.totalPrice) * 100))}%
                          </span>
                        </div>
                        
                        <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div 
                            className={`h-full transition-all duration-500 ${
                              reg.financial.paidAmount >= trip.totalPrice 
                                ? 'bg-emerald-500' 
                                : 'bg-amber-500'
                            }`}
                            style={{ width: `${Math.min(100, (reg.financial.paidAmount / trip.totalPrice) * 100)}%` }}
                          />
                        </div>

                        <p className="text-[9px] font-black text-gray-500 tabular-nums">
                          {reg.financial.paidAmount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} 
                          <span className="text-gray-300 font-medium mx-1">/</span> 
                          {trip.totalPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button onClick={() => { setSelectedReg(reg); setIsEditing(false); }} className="text-[#134a22] font-black text-xs uppercase hover:underline">Ver Detalhes</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {selectedReg && !showContractPreview && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
           <div className="bg-white w-full max-w-6xl rounded-[3rem] overflow-hidden flex flex-col max-h-[95vh] shadow-2xl">
              <div className="bg-[#134a22] p-8 flex items-center justify-between text-white">
                 <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center">
                       <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                    </div>
                    <h2 className="text-2xl font-black uppercase tracking-tight">Ficha de Gestão do Aluno</h2>
                 </div>
                 <div className="flex items-center gap-3">
                   <button onClick={handleDeleteStudent} className="px-6 py-2 rounded-xl text-[10px] font-black uppercase bg-red-500 text-white hover:bg-red-600 transition-all shadow-lg active:scale-95">EXCLUIR ALUNO</button>
                   <button onClick={isEditing ? handleSaveEdit : handleEditToggle} className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase transition-all shadow-lg active:scale-95 ${isEditing ? 'bg-emerald-500 text-white' : 'bg-white/10 text-white hover:bg-white/20'}`}>{isEditing ? 'SALVAR ALTERAÇÕES' : 'EDITAR FICHA'}</button>
                   <button onClick={() => { setSelectedReg(null); setIsEditing(false); }} className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center hover:bg-white/20 transition-colors">✕</button>
                 </div>
              </div>

              <div className="flex-1 overflow-y-auto p-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                 <div className="bg-gray-50/50 p-6 rounded-[2rem] border border-gray-100 space-y-6">
                    <h3 className="text-[11px] font-black text-[#134a22] uppercase tracking-widest flex items-center gap-2 mb-4">
                       <span className="w-6 h-6 bg-[#134a22] text-white rounded-full flex items-center justify-center text-[10px]">01</span>
                       Dados do Aluno
                    </h3>
                    <div className="space-y-4">
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Nome Completo</p>
                        {isEditing ? <Input value={editData?.student.name} onChange={e => setEditData({...editData!, student: {...editData!.student, name: e.target.value}})} /> : <p className="font-black text-gray-800 text-sm uppercase leading-tight">{selectedReg.student.name}</p>}
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">CPF Aluno</p>
                        {isEditing ? <Input mask="cpf" value={editData?.student.cpf} onChange={e => setEditData({...editData!, student: {...editData!.student, cpf: e.target.value}})} /> : <div className="flex items-center"><p className="font-black text-gray-800 text-sm">{selectedReg.student.cpf}</p><ActionButtons cpf={selectedReg.student.cpf} /></div>}
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">RG</p>
                          {isEditing ? <Input value={editData?.student.rg} onChange={e => setEditData({...editData!, student: {...editData!.student, rg: e.target.value}})} /> : <p className="font-black text-gray-800 text-sm">{selectedReg.student.rg}</p>}
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Turma</p>
                          {isEditing ? <Input value={editData?.student.class} onChange={e => setEditData({...editData!, student: {...editData!.student, class: e.target.value}})} /> : <p className="font-black text-gray-800 text-sm">{selectedReg.student.class}</p>}
                        </div>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Nascimento</p>
                        {isEditing ? <Input mask="date" value={editData?.student.birthDate} onChange={e => setEditData({...editData!, student: {...editData!.student, birthDate: e.target.value}})} /> : <p className="font-black text-gray-800 text-sm">{selectedReg.student.birthDate}</p>}
                      </div>
                      <div className="pt-4 border-t border-gray-200">
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Status Financeiro</p>
                        {isEditing ? (
                          <select value={editData?.financial.status} onChange={e => setEditData({...editData!, financial: {...editData!.financial, status: e.target.value as PaymentStatus}})} className="text-[10px] font-black outline-none border rounded-lg px-2 py-1">
                            <option value={PaymentStatus.PAID}>PAGO</option>
                            <option value={PaymentStatus.PENDING}>PENDENTE</option>
                            <option value={PaymentStatus.LATE}>ATRASADO</option>
                          </select>
                        ) : (
                          <div className="space-y-2">
                            <div className={`inline-block px-4 py-1.5 rounded-xl font-black uppercase text-[10px] shadow-sm border ${
                              selectedReg.financial.paidAmount >= trip.totalPrice 
                                ? 'bg-emerald-50 text-emerald-600 border-emerald-100' 
                                : selectedReg.financial.paidAmount > 0 
                                  ? 'bg-amber-50 text-amber-600 border-amber-100' 
                                  : 'bg-gray-50 text-gray-400 border-gray-100'
                            }`}>
                              {selectedReg.financial.paidAmount >= trip.totalPrice 
                                ? 'PAGO TOTAL' 
                                : selectedReg.financial.paidAmount > 0 
                                  ? 'PAGO PARCIAL' 
                                  : 'PENDENTE'}
                            </div>
                            <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                              <div 
                                className={`h-full transition-all duration-500 ${
                                  selectedReg.financial.paidAmount >= trip.totalPrice ? 'bg-emerald-500' : 'bg-amber-500'
                                }`}
                                style={{ width: `${Math.min(100, (selectedReg.financial.paidAmount / trip.totalPrice) * 100)}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                 </div>

                 <div className="bg-gray-50/50 p-6 rounded-[2rem] border border-gray-100 space-y-6">
                    <h3 className="text-[11px] font-black text-[#134a22] uppercase tracking-widest flex items-center gap-2 mb-4">
                       <span className="w-6 h-6 bg-[#134a22] text-white rounded-full flex items-center justify-center text-[10px]">02</span>
                       Responsáveis
                    </h3>
                    <div className="space-y-4">
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Responsável Legal</p>
                        {isEditing ? <Input value={editData?.responsible.name} onChange={e => setEditData({...editData!, responsible: {...editData!.responsible, name: e.target.value}})} /> : <p className="font-black text-gray-800 text-sm uppercase leading-tight">{selectedReg.responsible.name}</p>}
                        {!isEditing && <div className="flex items-center mt-1"><p className="text-xs text-gray-500 font-bold">{selectedReg.responsible.cpf}</p><ActionButtons cpf={selectedReg.responsible.cpf} /></div>}
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Contatos</p>
                        {isEditing ? <Input mask="phone" value={editData?.responsible.phone} onChange={e => setEditData({...editData!, responsible: {...editData!.responsible, phone: e.target.value}})} /> : <div className="flex items-center"><p className="font-black text-gray-800 text-sm">{selectedReg.responsible.phone}</p><ActionButtons phone={selectedReg.responsible.phone} /></div>}
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">E-mail</p>
                        {isEditing ? <Input type="email" value={editData?.responsible.email} onChange={e => setEditData({...editData!, responsible: {...editData!.responsible, email: e.target.value}})} /> : <p className="font-bold text-gray-700 text-[11px] break-all">{selectedReg.responsible.email}</p>}
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Endereço</p>
                        {isEditing ? <Input allowSymbols={true} value={editData?.responsible.address} onChange={e => setEditData({...editData!, responsible: {...editData!.responsible, address: e.target.value}})} /> : <p className="text-[11px] text-gray-600 font-bold leading-relaxed line-clamp-2">{selectedReg.responsible.address}</p>}
                      </div>
                      <div className="p-4 bg-emerald-50 rounded-[1.5rem] border border-emerald-100">
                         <p className="text-[8px] font-black text-emerald-800 uppercase mb-1">Pagador (Conciliação)</p>
                         {isEditing ? <div className="space-y-2"><Input value={editData?.payer.name} onChange={e => setEditData({...editData!, payer: {...editData!.payer, name: e.target.value}})} /><Input mask="cpf" value={editData?.payer.cpf} onChange={e => setEditData({...editData!, payer: {...editData!.payer, cpf: e.target.value}})} /></div> : <div><p className="font-black text-emerald-900 text-xs uppercase">{selectedReg.payer.name}</p><div className="flex items-center mt-0.5"><p className="text-[10px] text-emerald-600/70 font-bold">{selectedReg.payer.cpf}</p><ActionButtons cpf={selectedReg.payer.cpf} /></div></div>}
                      </div>
                    </div>
                 </div>

                 <div className="bg-gray-50/50 p-6 rounded-[2rem] border border-gray-100 space-y-4">
                    <h3 className="text-[11px] font-black text-[#134a22] uppercase tracking-widest flex items-center gap-2 mb-4">
                       <span className="w-6 h-6 bg-[#134a22] text-white rounded-full flex items-center justify-center text-[10px]">03</span>
                       Ficha Médica
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                       {[
                         { key: 'preExisting', label: 'Doença', val: selectedReg.medical.preExisting, details: selectedReg.medical.preExistingDetails },
                         { key: 'allergies', label: 'Alergia', val: selectedReg.medical.allergies, details: selectedReg.medical.allergiesDetails },
                         { key: 'foodRestrictions', label: 'Comida', val: selectedReg.medical.foodRestrictions, details: selectedReg.medical.foodRestrictionsDetails },
                         { key: 'isPCD', label: 'PCD', val: selectedReg.medical.isPCD, details: selectedReg.medical.isPCDDetails }
                       ].map(item => (
                        <div key={item.key} className="bg-white p-3 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between min-h-[60px]">
                           <div>
                             <p className="text-[8px] font-bold text-gray-400 uppercase mb-1">{item.label}</p>
                             {isEditing ? (
                               <select value={(editData?.medical as any)[item.key]} onChange={e => setEditData({...editData!, medical: {...editData!.medical, [item.key]: e.target.value}})} className="text-[10px] font-black outline-none bg-transparent">
                                 <option value="Não">NÃO</option>
                                 <option value="Sim">SIM</option>
                               </select>
                             ) : (
                               <p className={`font-black text-[10px] ${item.val === 'Sim' ? 'text-red-500' : 'text-emerald-500'}`}>{item.val?.toUpperCase() || 'NÃO'}</p>
                             )}
                           </div>
                           {(item.val === 'Sim' || (isEditing && (editData?.medical as any)[item.key] === 'Sim')) && (
                             <div className="mt-1">
                               {isEditing ? (
                                 <input className="text-[7px] w-full bg-gray-50 border border-gray-100 p-1" placeholder="Detalhes..." value={(editData?.medical as any)[`${item.key}Details`] || ''} onChange={e => setEditData({...editData!, medical: {...editData!.medical, [`${item.key}Details`]: e.target.value}})} />
                               ) : (
                                 <p className="text-[7px] text-gray-500 italic leading-tight break-words border-t border-gray-50 pt-1">"{item.details}"</p>
                               )}
                             </div>
                           )}
                        </div>
                       ))}
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-amber-800 uppercase mb-1">Comportamento</p>
                      {isEditing ? <textarea className="w-full text-[9px] p-2 rounded-xl bg-white border border-gray-100" value={editData?.medical.behaviors} onChange={e => setEditData({...editData!, medical: {...editData!.medical, behaviors: e.target.value}})} /> : <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100"><p className="text-[9px] text-amber-900 font-medium italic break-words leading-tight whitespace-pre-wrap">"{selectedReg.medical.behaviors || 'Tudo ok'}"</p></div>}
                    </div>
                 </div>

                 <div className="bg-gray-50/50 p-6 rounded-[2rem] border border-gray-100 flex flex-col">
                    <h3 className="text-[11px] font-black text-[#134a22] uppercase tracking-widest flex items-center gap-2 mb-4">
                       <span className="w-6 h-6 bg-[#134a22] text-white rounded-full flex items-center justify-center text-[10px]">04</span>
                       Controle Financeiro
                    </h3>
                    
                    <div className="bg-white p-5 rounded-[2rem] border border-gray-100 space-y-4 shadow-sm mb-auto">
                       <div>
                         <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Valor Total</p>
                         <p className="text-xl font-black text-gray-800">{trip.totalPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</p>
                       </div>
                       
                       <div className="grid grid-cols-2 gap-4 border-t border-gray-100 pt-4">
                         <div>
                           <p className="text-[9px] font-black text-emerald-500 uppercase tracking-tighter mb-1">Pago</p>
                           {isEditing ? (
                              <Input mask="currency" value={editData?.financial.paidAmount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} onChange={e => {
                                  const val = parseFloat(e.target.value.replace(/\D/g, '')) / 100;
                                  setEditData({...editData!, financial: {...editData!.financial, paidAmount: val}});
                                }}
                              />
                           ) : (
                              <p className="text-sm font-black text-emerald-600">{selectedReg.financial.paidAmount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</p>
                           )}
                         </div>
                         <div className="text-right">
                           <p className="text-[9px] font-black text-red-500 uppercase tracking-tighter mb-1">Saldo</p>
                           <p className="text-sm font-black text-red-600">
                              {(isEditing ? Math.max(0, trip.totalPrice - (editData?.financial.paidAmount || 0)) : Math.max(0, trip.totalPrice - selectedReg.financial.paidAmount)).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                           </p>
                         </div>
                       </div>
                    </div>

                    <div className="pt-6 mt-6 border-t border-gray-100 space-y-3 no-print">
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Registrar Pagamento</p>
                      <div className="flex gap-2">
                         <Input mask="currency" placeholder="R$ 0,00" value={newPaymentAmount} onChange={e => setNewPaymentAmount(e.target.value)} className="text-center font-black text-md py-4" />
                         <button onClick={handleAddPayment} disabled={!newPaymentAmount} className="bg-[#134a22] text-white px-4 rounded-2xl hover:bg-[#0e371a] transition-all flex items-center justify-center shadow-lg active:scale-90">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M12 4v16m8-8H4"/></svg>
                         </button>
                      </div>
                    </div>
                 </div>
              </div>

              <div className="p-8 bg-gray-50 border-t border-gray-100 flex justify-end items-center no-print">
                 <button onClick={() => setShowContractPreview(true)} className="bg-white border border-gray-200 px-10 py-4 rounded-2xl font-black text-xs uppercase text-[#134a22] flex items-center gap-3 hover:bg-[#134a22] hover:text-white transition-all shadow-sm group">
                    <svg className="w-5 h-5 transition-transform group-hover:scale-110" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                    VER CONTRATO ASSINADO
                 </button>
              </div>
           </div>
        </div>
      )}

      {showContractPreview && selectedReg && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[110] flex flex-col items-center">
          <div className="w-full max-w-4xl flex items-center justify-between p-6 text-white no-print">
             <div className="flex items-center gap-4">
                <button onClick={() => setShowContractPreview(false)} className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center hover:bg-white/20 transition-all">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/></svg>
                </button>
                <h2 className="text-xl font-black uppercase tracking-tight">Visualização do Contrato</h2>
             </div>
             <button onClick={handleDownloadContract} disabled={isGenerating} className={`bg-[#134a22] text-white px-8 py-4 rounded-2xl font-black text-xs uppercase flex items-center gap-3 hover:bg-[#0e371a] shadow-xl transition-all ${isGenerating ? 'opacity-50 cursor-not-allowed' : ''}`}>
                {isGenerating ? "BAIXANDO..." : "BAIXAR PDF"}
             </button>
          </div>
          <div className="flex-1 w-full max-w-4xl bg-white overflow-y-auto mb-10 rounded-t-[3rem] shadow-2xl">
             <ContractPDFRenderer trip={trip} reg={selectedReg} />
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageStudents;
