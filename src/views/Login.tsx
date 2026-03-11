import React, { useState } from 'react';
import { LOGO_URL } from '../constants.tsx';

interface LoginProps {
  onLogin: (success: boolean) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === '1306' || password === '0711') {
      onLogin(true);
    } else {
      setError('Senha incorreta');
    }
  };

  return (
    <div className="min-h-screen bg-[#134a22] flex items-center justify-center p-4">
      <div className="bg-white rounded-[2rem] p-8 w-full max-w-md shadow-2xl flex flex-col items-center">
        <img src={LOGO_URL} alt="Patitour" className="h-24 mb-8" />
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Painel de Gestão</h1>
        <p className="text-gray-400 mb-8">Digite sua senha para acessar</p>
        
        <form onSubmit={handleLogin} className="w-full space-y-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Senha de acesso"
            className="w-full px-6 py-4 rounded-2xl bg-gray-50 border border-gray-100 focus:border-[#134a22] outline-none transition-all text-center text-2xl tracking-[0.5em]"
          />
          {error && <p className="text-red-500 text-sm text-center font-medium">{error}</p>}
          <button
            type="submit"
            className="w-full bg-[#134a22] text-white font-bold py-4 rounded-2xl hover:bg-[#0e371a] transition-colors shadow-lg shadow-emerald-900/20"
          >
            ENTRAR
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
