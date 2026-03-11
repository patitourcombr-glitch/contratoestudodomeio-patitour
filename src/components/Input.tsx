import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  mask?: 'cpf' | 'date' | 'phone' | 'time' | 'rg' | 'currency';
  error?: boolean;
  allowSymbols?: boolean;
}

export const Input: React.FC<InputProps> = ({ label, mask, className, onChange, error, allowSymbols, ...props }) => {
  const applyMask = (value: string) => {
    if (!mask) {
      // Exceção: Se for do tipo e-mail, permite símbolos necessários, mas remove acentos
      if (props.type === 'email') {
        return value.replace(/[^a-zA-Z0-9\s@._-]/g, '');
      }
      // Se allowSymbols for true (usado no admin), permite caracteres especiais
      if (allowSymbols) {
        return value;
      }
      // Regra restrita: Apenas letras (sem acento), números e espaços
      return value.replace(/[^a-zA-Z0-9\s]/g, '');
    }
    
    // Para campos com máscara (CPF, Data, etc), remove tudo que não for dígito antes de aplicar
    let v = value.replace(/\D/g, '');
    
    switch (mask) {
      case 'cpf':
        v = v.replace(/(\d{3})(\d)/, '$1.$2');
        v = v.replace(/(\d{3})(\d)/, '$1.$2');
        v = v.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
        return v.substring(0, 14);
      case 'date':
        v = v.replace(/(\d{2})(\d)/, '$1/$2');
        v = v.replace(/(\d{2})(\d)/, '$1/$2');
        return v.substring(0, 10);
      case 'phone':
        v = v.replace(/(\d{2})(\d)/, '($1) $2');
        v = v.replace(/(\d{5})(\d)/, '$1-$2');
        return v.substring(0, 15);
      case 'time':
        v = v.replace(/(\d{2})(\d)/, '$1:$2');
        return v.substring(0, 5);
      case 'currency':
        const num = parseFloat(v) / 100;
        return isNaN(num) ? '' : num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
      default:
        return v;
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.target.value = applyMask(e.target.value);
    if (onChange) onChange(e);
  };

  return (
    <div className="flex flex-col w-full gap-2">
      {label && <label className={`text-[10px] font-black uppercase tracking-[0.15em] ml-1 transition-colors ${error ? 'text-red-500' : 'text-gray-400'}`}>{label}</label>}
      <input
        {...props}
        onChange={handleChange}
        className={`w-full px-5 py-4 rounded-2xl border bg-gray-50/70 focus:bg-white outline-none transition-all duration-300 text-gray-700 font-medium ${
          error 
            ? 'border-red-500 ring-4 ring-red-50' 
            : 'border-gray-100 focus:border-[#134a22] focus:ring-4 focus:ring-emerald-50'
        } ${className}`}
      />
      {error && <span className="text-[9px] text-red-500 font-bold uppercase ml-1">Campo obrigatório ou inválido</span>}
    </div>
  );
};
