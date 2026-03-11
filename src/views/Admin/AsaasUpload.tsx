import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { mockService } from '../../services/mockService';
import { LOGO_URL } from '../../constants.tsx';
import { Upload, FileText, CheckCircle, AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';

const AsaasUpload: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [result, setResult] = useState<{ success: number, ignored: number, notFound: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setResult(null);
      setError(null);
      setProgress({ current: 0, total: 0 });
    }
  };

  const normalizeHeader = (header: string) => {
    return header
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
  };

  const processData = async (data: any[]) => {
    try {
      // 1. Converter tudo para array de arrays (caso venha como objeto do PapaParse)
      let rows: any[][] = [];
      if (data.length > 0 && !Array.isArray(data[0])) {
        // Se for objeto, pegamos os valores
        rows = data.map(row => Object.values(row));
        // Se o PapaParse usou a primeira linha como header, precisamos recuperá-la
        const firstRowKeys = Object.keys(data[0]);
        rows.unshift(firstRowKeys);
      } else {
        rows = data;
      }

      // 2. Encontrar a linha de cabeçalho real
      let headerRowIndex = -1;
      const cpfKeywords = ['cpf', 'cnpj', 'documento'];
      const valorKeywords = ['valor'];
      const situacaoKeywords = ['situacao', 'status', 'estado'];
      const idKeywords = ['identificador', 'id', 'transacao'];
      const nomeKeywords = ['nome', 'pagador', 'cliente'];
      const descKeywords = ['descricao', 'obs', 'detalhes', 'complemento', 'item'];

      for (let i = 0; i < Math.min(rows.length, 20); i++) {
        const rowValues = rows[i].map(v => normalizeHeader(String(v || '')));
        const hasCpf = rowValues.some(v => cpfKeywords.some(k => v.includes(k)));
        const hasValor = rowValues.some(v => valorKeywords.some(k => v === k || v.includes(k)));
        const hasSituacao = rowValues.some(v => situacaoKeywords.some(k => v.includes(k)));
        
        if (hasCpf && hasValor && hasSituacao) {
          headerRowIndex = i;
          break;
        }
      }

      if (headerRowIndex === -1) {
        const foundCols = rows[0] ? rows[0].join(', ') : 'Nenhuma';
        setError(`Não encontrei as colunas necessárias (CPF, Valor e Situação). As colunas que li foram: ${foundCols}. Certifique-se de exportar o 'Relatório de Cobranças' no Asaas.`);
        setLoading(false);
        return;
      }

      // 3. Mapear os dados baseados no cabeçalho encontrado
      const headers = rows[headerRowIndex].map(v => normalizeHeader(String(v || '')));
      const findColumn = (keywords: string[], exactMatches: string[], exclude: string[] = []) => {
        const normalizedHeaders = headers.map(h => h.toLowerCase().trim());
        // 1. Busca por match exato primeiro
        for (const exact of exactMatches) {
          const idx = normalizedHeaders.indexOf(exact.toLowerCase());
          if (idx !== -1) return idx;
        }
        // 2. Busca por palavra-chave, excluindo termos proibidos
        return headers.findIndex(h => {
          const lowerH = h.toLowerCase();
          return keywords.some(k => lowerH.includes(k)) && !exclude.some(e => lowerH.includes(e));
        });
      };

      const idIdx = findColumn(['identificador', 'identificad', 'transacao'], ['identificador', 'id', 'transacao'], ['externo', 'cpf', 'cnpj', 'cliente', 'pagador', 'usuario']);
      const cpfIdx = findColumn(['cpf', 'cnpj', 'documento'], ['cpf', 'cnpj', 'cpf ou cnpj'], ['identificador', 'transacao']);
      const nomeIdx = findColumn(['nome', 'pagador', 'cliente'], ['nome', 'pagador', 'cliente'], ['viagem', 'produto']);
      const valorIdx = findColumn(['valor', 'quantia'], ['valor', 'valor pago', 'valor liquido'], ['original', 'taxa']);
      const situacaoIdx = findColumn(['situacao', 'status', 'estado'], ['situacao', 'status']);
      const parcelaIdx = findColumn(['parcela', 'numero do', 'numero'], ['numero do', 'parcela'], ['fatura', 'identificador']);
      const descIdx = headers.findIndex(h => {
        const lower = h.toLowerCase();
        return (lower.includes('descricao') || lower.includes('obs') || lower.includes('complemento')) && !lower.includes('fatura');
      });
      
      // Novas colunas solicitadas para leitura completa
      const formaPgtoIdx = findColumn(['forma de pagamento', 'forma de p'], ['forma de pagamento', 'forma de p']);
      const tipoCobrancaIdx = findColumn(['tipo de cobranca', 'tipo de col'], ['tipo de cobranca', 'tipo de col']);
      const dataPagamentoIdx = findColumn(['data de pagamento', 'data de pa'], ['data de pagamento', 'data de pa']);
      const numFaturaIdx = findColumn(['numero da fatura', 'fatura'], ['numero da fatura', 'fatura']);
      const dataConfirmacaoIdx = findColumn(['data de confirmacao', 'confirmacao'], ['data de confirmacao', 'confirmacao']);
      const numBoletoIdx = parcelaIdx;

      // PASSO 1: Identificação Robusta da Coluna de ID (Identificador)
      // Se houver duas colunas com nomes parecidos, escolhemos a que tem valores na primeira linha de dados
      let finalIdIdx = idIdx;
      const firstDataRow = rows[headerRowIndex + 1];
      if (firstDataRow) {
        const possibleIdIndices = headers.map((h, i) => {
          const lower = h.toLowerCase();
          if ((lower.includes('identificad') || lower.includes('id')) && !lower.includes('externo') && !lower.includes('cpf')) return i;
          return -1;
        }).filter(i => i !== -1);

        if (possibleIdIndices.length > 1) {
          // Escolhe a coluna que tem valor não vazio na primeira linha
          const withValue = possibleIdIndices.find(idx => String(firstDataRow[idx] || '').trim() !== '');
          if (withValue !== undefined) finalIdIdx = withValue;
        }
      }

      if (finalIdIdx === -1 || cpfIdx === -1 || valorIdx === -1 || situacaoIdx === -1) {
        const foundCols = headers.filter(h => h !== '').join(', ');
        setError(`Não encontrei as colunas necessárias (ID, CPF, Valor e Situação). Colunas lidas: ${foundCols}.`);
        setLoading(false);
        return;
      }

      const validStatuses = ['PAGO', 'PAGA', 'RECEBIDO', 'RECEBIDA', 'CONFIRMADO', 'CONFIRMADA'];
      
      const payments = rows.slice(headerRowIndex + 1)
        .map(row => {
          // PASSO 2: LER A LINHA INTEIRA EM TODOS OS CASOS
          const rowData = {
            id: String(row[finalIdIdx] || '').trim(),
            nome: String(row[nomeIdx] || '').trim(),
            cpf: String(row[cpfIdx] || '').replace(/\D/g, ''),
            formaPgto: String(row[formaPgtoIdx] || '').trim(),
            tipoCobranca: String(row[tipoCobrancaIdx] || '').trim(),
            dataPagamento: String(row[dataPagamentoIdx] || '').trim(),
            valorRaw: row[valorIdx],
            situacao: String(row[situacaoIdx] || '').toUpperCase().trim(),
            numBoleto: String(row[numBoletoIdx] || '').trim(),
            descricao: String(row[descIdx] || ''),
            numFatura: String(row[numFaturaIdx] || '').trim(),
            dataConfirmacao: String(row[dataConfirmacaoIdx] || '').trim()
          };

          // PASSO 3: CONFERIR LINHA A LINHA (Filtros de validação)
          const isPaid = validStatuses.includes(rowData.situacao);
          if (!isPaid) return null;

          if (!rowData.id || rowData.id === 'undefined' || !rowData.cpf || rowData.cpf.length < 11) {
            return null;
          }

          let amount = 0;
          if (typeof rowData.valorRaw === 'number') {
            amount = rowData.valorRaw;
          } else {
            const valorRawStr = String(rowData.valorRaw || '0').replace('R$', '').trim();
            if (valorRawStr.includes(',') && valorRawStr.includes('.')) {
              amount = parseFloat(valorRawStr.replace(/\./g, '').replace(',', '.'));
            } else if (valorRawStr.includes(',')) {
              amount = parseFloat(valorRawStr.replace(',', '.'));
            } else {
              amount = parseFloat(valorRawStr);
            }
          }

          if (isNaN(amount) || amount <= 0) return null;

          // PASSO 3: APÓS CONFIRMAÇÃO E VERIFICAÇÃO, INCLUIR OS DADOS
          return { 
            id: rowData.id, 
            payerCpf: rowData.cpf, 
            amount, 
            description: rowData.descricao, 
            payerName: rowData.nome,
            installment: rowData.numBoleto,
            // Metadados extras para o service
            meta: {
              formaPgto: rowData.formaPgto,
              tipoCobranca: rowData.tipoCobranca,
              dataPagamento: rowData.dataPagamento,
              numFatura: rowData.numFatura,
              dataConfirmacao: rowData.dataConfirmacao
            }
          };
        })
        .filter((p): p is any => p !== null);

      if (payments.length === 0) {
        setError("Encontrei o cabeçalho, mas nenhuma linha de pagamento com status 'PAGO' ou 'RECEBIDO'.");
        setLoading(false);
        return;
      }

      const summary = await mockService.processAsaasStatement(payments, (current, total) => {
        setProgress({ current, total });
      });
      setResult(summary);
    } catch (err) {
      console.error(err);
      setError("Erro crítico ao processar os dados. Verifique o console para detalhes.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = () => {
    if (!file) return;
    setLoading(true);
    setError(null);

    const fileExt = file.name.split('.').pop()?.toLowerCase();

    if (fileExt === 'csv') {
      Papa.parse(file, {
        header: false, // Lemos como array de arrays para buscar o header manualmente
        skipEmptyLines: true,
        complete: (results) => processData(results.data as any[][]),
        error: (err) => {
          setError("Erro ao ler o arquivo CSV.");
          setLoading(false);
        }
      });
    } else if (fileExt === 'xlsx' || fileExt === 'xls') {
      const reader = new FileReader();
      reader.onload = (e) => {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        processData(jsonData);
      };
      reader.onerror = () => {
        setError("Erro ao ler o arquivo Excel.");
        setLoading(false);
      };
      reader.readAsArrayBuffer(file);
    } else {
      setError("Formato de arquivo não suportado. Use .csv ou .xlsx");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/admin" className="p-2 hover:bg-gray-50 rounded-full transition-colors">
              <ArrowLeft className="w-5 h-5 text-gray-400" />
            </Link>
            <img src={LOGO_URL} alt="Logo" className="h-8" />
            <h1 className="font-bold text-gray-800 text-lg hidden md:block">Conciliação Asaas</h1>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 md:p-8">
        <div className="bg-white rounded-[2.5rem] p-8 md:p-12 shadow-sm border border-gray-100">
          <div className="max-w-2xl mx-auto text-center">
            <div className="w-20 h-20 bg-emerald-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <Upload className="w-10 h-10 text-[#134a22]" />
            </div>
            <h2 className="text-3xl font-black text-gray-800 uppercase tracking-tight mb-4">Upload de Extrato</h2>
            <p className="text-gray-500 font-medium mb-12">
              Selecione o arquivo CSV ou XLSX exportado do Asaas. 
              O sistema ignorará linhas de cabeçalho extras e evitará duplicidades.
            </p>

            {!result ? (
              <div className="space-y-6">
                <div className="relative group">
                  <input
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div className={`border-2 border-dashed rounded-[2rem] p-12 transition-all ${file ? 'border-[#134a22] bg-emerald-50/30' : 'border-gray-200 group-hover:border-[#134a22] group-hover:bg-gray-50'}`}>
                    <FileText className={`w-12 h-12 mx-auto mb-4 ${file ? 'text-[#134a22]' : 'text-gray-300'}`} />
                    <p className="text-sm font-bold text-gray-600 uppercase tracking-widest">
                      {file ? file.name : 'Clique ou arraste o arquivo CSV ou XLSX aqui'}
                    </p>
                  </div>
                </div>

                {error && (
                  <div className="bg-red-50 text-red-600 p-4 rounded-2xl flex items-center gap-3 text-sm font-bold animate-in fade-in slide-in-from-top-2">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    {error}
                  </div>
                )}

                <button
                  onClick={handleUpload}
                  disabled={!file || loading}
                  className={`w-full py-5 rounded-2xl font-black text-sm uppercase tracking-widest transition-all flex items-center justify-center gap-3 ${
                    !file || loading 
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                    : 'bg-[#134a22] text-white hover:bg-[#0e371a] shadow-xl shadow-emerald-900/20'
                  }`}
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      {progress.total > 0 
                        ? `PROCESSANDO (${Math.round((progress.current / progress.total) * 100)}%)` 
                        : 'PROCESSANDO...'}
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      INICIAR CONCILIAÇÃO
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="space-y-8 animate-in zoom-in-95 duration-300">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-emerald-50 p-6 rounded-3xl border border-emerald-100">
                    <p className="text-[10px] font-black text-[#134a22] uppercase tracking-widest mb-1">Processados</p>
                    <p className="text-4xl font-black text-[#134a22]">{result.success}</p>
                  </div>
                  <div className="bg-gray-50 p-6 rounded-3xl border border-gray-100">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Duplicados</p>
                    <p className="text-4xl font-black text-gray-400">{result.ignored}</p>
                  </div>
                  <div className="bg-amber-50 p-6 rounded-3xl border border-amber-100">
                    <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest mb-1">Não Encontrados</p>
                    <p className="text-4xl font-black text-amber-600">{result.notFound}</p>
                  </div>
                </div>

                <div className="bg-gray-50 p-6 rounded-3xl text-left">
                  <h4 className="font-bold text-gray-800 mb-2">Resumo da Operação:</h4>
                  <ul className="text-sm text-gray-600 space-y-2">
                    <li className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      {result.success} pagamentos foram identificados e somados aos saldos dos alunos.
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                      {result.ignored} pagamentos foram ignorados pois já haviam sido processados anteriormente.
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      {result.notFound} CPFs não foram localizados no sistema.
                    </li>
                  </ul>
                </div>

                <button
                  onClick={() => {
                    setFile(null);
                    setResult(null);
                  }}
                  className="w-full py-5 rounded-2xl bg-white border-2 border-gray-100 font-black text-sm uppercase tracking-widest text-gray-400 hover:border-[#134a22] hover:text-[#134a22] transition-all"
                >
                  FAZER NOVO UPLOAD
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default AsaasUpload;
