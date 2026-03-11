import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { mockService } from '../../services/mockService';
import { Trip, StudentRegistration } from '../../types';
import { LOGO_URL } from '../../constants.tsx';
import QRCode from 'qrcode';

interface DashboardProps {
  onLogout: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ onLogout }) => {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [allRegistrations, setAllRegistrations] = useState<StudentRegistration[]>([]);
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());
  const [search, setSearch] = useState('');
  const [qrModalTrip, setQrModalTrip] = useState<Trip | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const navigate = useNavigate();

  useEffect(() => {
    mockService.getTrips().then(setTrips);
    mockService.getAllRegistrations().then(setAllRegistrations);
  }, []);

  const years = Array.from(new Set(trips.map(t => t.year))).sort((a: number, b: number) => b - a);
  if (years.length === 0) years.push(new Date().getFullYear());

  const parseDate = (d: string) => {
    const parts = d.split('/').map(Number);
    if (parts.length === 3) {
      const [day, month, year] = parts;
      return new Date(year, month - 1, day);
    }
    return new Date(0);
  };

  const filteredTrips = trips.filter(trip => {
    const yearMatch = trip.year === filterYear;
    if (!yearMatch) return false;

    if (!search) return true;

    const searchTerm = search.toLowerCase();
    const searchDigits = search.replace(/\D/g, '');
    
    const basicMatch = trip.title.toLowerCase().includes(searchTerm) || 
                       trip.school.toLowerCase().includes(searchTerm);
    
    if (basicMatch) return true;

    const tripRegs = allRegistrations.filter(r => r.tripId === trip.id);
    const detailMatch = tripRegs.some(r => {
      const studentCpfDigits = r.student.cpf.replace(/\D/g, '');
      const responsibleCpfDigits = r.responsible.cpf.replace(/\D/g, '');
      
      return (
        r.student.name.toLowerCase().includes(searchTerm) ||
        r.responsible.name.toLowerCase().includes(searchTerm) ||
        (searchDigits && studentCpfDigits.includes(searchDigits)) ||
        (searchDigits && responsibleCpfDigits.includes(searchDigits))
      );
    });
    
    return detailMatch;
  });

  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const sortedTrips = [...filteredTrips].sort((a, b) => {
    const dateA = parseDate(a.date);
    const dateB = parseDate(b.date);
    return dateA.getTime() - dateB.getTime();
  });

  const getContractUrl = (id: string) => {
    const baseUrl = window.location.href.split('#')[0];
    return `${baseUrl}#/contract/${id}`;
  };

  const handleGenerateQR = async (trip: Trip) => {
    const url = getContractUrl(trip.id);
    try {
      const dataUrl = await QRCode.toDataURL(url, {
        width: 1024,
        margin: 2,
        color: {
          dark: '#134a22',
          light: '#ffffff'
        }
      });
      setQrDataUrl(dataUrl);
      setQrModalTrip(trip);
    } catch (err) {
      console.error(err);
      alert('Erro ao gerar QR Code');
    }
  };

  const downloadQR = () => {
    if (!qrModalTrip || !qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `QR_CODE_PATITOUR_${qrModalTrip.title.replace(/\s+/g, '_').toUpperCase()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDeleteTrip = async (trip: Trip) => {
    const confirmMessage = `ATENÇÃO!\n\nDeseja realmente EXCLUIR a viagem "${trip.title}"?\nEsta ação removerá a viagem permanentemente do sistema.`;
    
    if (window.confirm(confirmMessage)) {
      try {
        await mockService.deleteTrip(trip.id);
        setTrips(prev => prev.filter(t => t.id !== trip.id));
        alert('Viagem excluída com sucesso.');
      } catch (error) {
        console.error("Erro ao excluir viagem:", error);
        alert('Erro ao tentar excluir a viagem.');
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img src={LOGO_URL} alt="Logo" className="h-10" />
            <h1 className="font-bold text-gray-800 text-xl hidden md:block">Patitour Gestão</h1>
          </div>
          <div className="flex items-center gap-4">
            <Link 
              to="/admin/upload-asaas"
              className="border-2 border-[#134a22] text-[#134a22] px-6 py-2 rounded-full font-bold text-sm hover:bg-emerald-50 transition-all flex items-center gap-2"
            >
              CONCILIAR ASAAS
            </Link>
            <Link 
              to="/admin/new-trip"
              className="bg-[#134a22] text-white px-6 py-2 rounded-full font-bold text-sm hover:bg-[#0e371a] transition-all flex items-center gap-2"
            >
              + NOVA VIAGEM
            </Link>
            <button onClick={onLogout} className="text-gray-400 hover:text-red-500 font-bold text-xs uppercase">Sair</button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 md:p-8">
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="flex-1 bg-white rounded-2xl shadow-sm border border-gray-100 flex items-center px-4 overflow-hidden group focus-within:border-[#134a22] focus-within:ring-4 focus-within:ring-emerald-50 transition-all">
             <svg className="w-5 h-5 text-gray-300 group-focus-within:text-[#134a22] mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
             <input 
              placeholder="Buscar viagem, escola, aluno, pai ou CPF..."
              className="w-full py-4 outline-none text-gray-600 bg-transparent text-sm font-medium"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
             />
          </div>
          <select 
            className="bg-white px-6 py-3 rounded-2xl shadow-sm border border-gray-100 outline-none font-bold text-[#134a22] hover:border-[#134a22] transition-colors cursor-pointer"
            value={filterYear}
            onChange={(e) => setFilterYear(Number(e.target.value))}
          >
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedTrips.length === 0 ? (
            <div className="col-span-full py-20 text-center">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-300">
                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.172 9.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              </div>
              <p className="text-gray-400 font-bold uppercase text-xs tracking-widest">Nenhuma viagem encontrada</p>
            </div>
          ) : (
            sortedTrips.map(trip => {
              const tripDate = parseDate(trip.date);
              const isPast = tripDate < now;

              return (
                <div key={trip.id} className={`bg-white rounded-3xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-all group relative ${isPast ? 'opacity-75' : ''}`}>
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <span className="text-[10px] font-black text-[#134a22] bg-emerald-50 px-2 py-1 rounded uppercase tracking-tighter">
                        {trip.school}
                      </span>
                      <h3 className="text-lg font-bold text-gray-800 mt-2 group-hover:text-[#134a22] transition-colors line-clamp-2 leading-tight">{trip.title}</h3>
                      <p className="text-gray-400 text-sm font-medium mt-1 uppercase text-[10px] tracking-widest">{trip.destination}</p>
                    </div>
                    <div className="text-right ml-4">
                      <p className="text-xs font-black text-gray-300 uppercase tracking-tighter">{trip.date}</p>
                      <Link 
                        to={`/admin/edit-trip/${trip.id}`}
                        className="mt-2 text-[10px] font-black text-[#134a22] hover:text-[#0e371a] hover:underline uppercase block tracking-tighter"
                      >
                        EDITAR VIAGEM
                      </Link>
                      <button 
                        onClick={() => handleDeleteTrip(trip)}
                        className="mt-1 text-[10px] font-black text-red-400 hover:text-red-600 hover:underline uppercase block tracking-tighter w-full text-right"
                      >
                        EXCLUIR VIAGEM
                      </button>
                    </div>
                  </div>
                  
                  <div className="flex flex-col gap-2 pt-4 border-t border-gray-50">
                    <Link 
                      to={`/admin/manage/${trip.id}`}
                      className="w-full py-3 rounded-xl bg-emerald-50 text-center text-sm font-bold text-[#134a22] hover:bg-[#134a22] hover:text-white transition-all flex items-center justify-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
                      GERENCIAR ALUNOS
                    </Link>
                    
                    <div className="flex flex-col gap-2">
                      <div className="grid grid-cols-2 gap-2">
                        <button 
                          onClick={() => {
                            const url = getContractUrl(trip.id);
                            navigator.clipboard.writeText(url);
                            alert('Link do contrato copiado com sucesso! Você pode enviá-lo para os pais.');
                          }}
                          className="py-3 rounded-xl border border-gray-100 text-center text-[10px] font-black text-gray-300 hover:border-[#134a22] hover:text-[#134a22] transition-all uppercase flex items-center justify-center gap-1"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"/></svg>
                          COPIAR LINK
                        </button>
                        <button 
                          onClick={() => handleGenerateQR(trip)}
                          className="py-3 rounded-xl border border-gray-100 text-center text-[10px] font-black text-gray-300 hover:border-[#134a22] hover:text-[#134a22] transition-all uppercase flex items-center justify-center gap-1"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v-3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h2M4 8H2m18 12h2M4 20H2m2-4h2m13-8V7a2 2 0 00-2-2h-2M9 5H7a2 2 0 00-2 2v2m4 10H7a2 2 0 01-2-2v-2"/></svg>
                          GERAR QR CODE
                        </button>
                      </div>
                      <Link 
                        to={`/contract/${trip.id}`}
                        className="py-3 rounded-xl border border-[#134a22] text-center text-[10px] font-black text-[#134a22] hover:bg-[#134a22] hover:text-white transition-all uppercase flex items-center justify-center gap-1"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                        TESTAR AGORA
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </main>

      {qrModalTrip && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
           <div className="bg-white rounded-[2.5rem] p-8 w-full max-w-sm flex flex-col items-center animate-in zoom-in-95 duration-200 shadow-2xl">
              <div className="flex justify-between items-center w-full mb-6">
                <h3 className="text-lg font-black text-[#134a22] uppercase tracking-tight">QR CODE DA VIAGEM</h3>
                <button onClick={() => setQrModalTrip(null)} className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center hover:bg-gray-100">✕</button>
              </div>
              
              <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-inner mb-6">
                <img src={qrDataUrl} alt="QR Code" className="w-64 h-64 rounded-xl" />
              </div>

              <div className="text-center mb-8">
                <p className="font-black text-gray-800 uppercase text-sm leading-tight">{qrModalTrip.title}</p>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">{qrModalTrip.school}</p>
              </div>

              <button 
                onClick={downloadQR}
                className="w-full bg-[#134a22] text-white py-4 rounded-2xl font-black text-xs uppercase hover:bg-[#0e371a] shadow-lg shadow-emerald-900/20 transition-all flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                BAIXAR QR CODE (PNG)
              </button>
           </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
