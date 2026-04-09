import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { DollarSign, Loader2 } from 'lucide-react';

export default function LoginPage() {
  const { login, signUp, loginWithGoogle, currentUser, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  // State for form mode
  const [isSignUp, setIsSignUp] = useState(false);

  // Redireciona automaticamente se já autenticado
  useEffect(() => {
    if (!authLoading && currentUser) {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [currentUser, authLoading, navigate]);

  // Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const clearForm = () => {
    setName('');
    setEmail('');
    setPassword('');
    setError('');
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSignUp && !name) {
      setError('Preencha seu nome.');
      return;
    }
    if (!email || !password) {
      setError(isSignUp ? 'Preencha todos os campos para criar a conta.' : 'Preencha e-mail e senha.');
      return;
    }
    if (isSignUp && password.length < 6) {
        setError('A senha deve ter pelo menos 6 caracteres.');
        return;
    }

    setError('');
    setLoading(true);

    try {
      if (isSignUp) {
        await signUp(name, email, password);
      } else {
        await login(email, password);
      }
      navigate('/admin/dashboard');
    } catch (err) {
        console.error(err);
        if (isSignUp) {
            setError('Não foi possível criar a conta. Verifique o e-mail ou tente outra senha.');
        } else {
            setError('E-mail ou senha incorretos.');
        }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      await loginWithGoogle();
      navigate('/admin/dashboard');
    } catch (err: unknown) {
      console.error('Google sign-in error:', err);
      const code = (err as { code?: string })?.code ?? '';
       if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        // usuário fechou o popup — não precisa mostrar erro
      } else if (code === 'auth/popup-blocked') {
        setError('Popup bloqueado pelo navegador. Permita popups para este site e tente novamente.');
      } else if (code === 'auth/unauthorized-domain') {
        setError('Domínio não autorizado no Firebase. Adicione este domínio em Authentication → Authorized domains.');
      } else if (code === 'auth/operation-not-allowed') {
        setError('Login com Google não está habilitado. Ative em Firebase Console → Authentication → Sign-in method.');
      } else {
        setError(`Erro ao entrar com Google: ${code || (err as Error)?.message || 'erro desconhecido'}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleFormMode = () => {
    setIsSignUp(!isSignUp);
    clearForm();
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center shadow-lg mb-3">
            <DollarSign size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">ComissõesPro</h1>
          <p className="text-sm text-gray-500 mt-1">Gestão de Comissões de Marketplace</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-5">
          <h2 className="text-lg font-semibold text-gray-900">
            {isSignUp ? 'Criar nova conta' : 'Entrar na sua conta'}
          </h2>

          <form onSubmit={handleFormSubmit} className="space-y-4">
            {isSignUp && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome completo"
                  autoComplete="name"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                autoComplete="email"
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Senha</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
            </div>

            {error && (
              <p className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark disabled:bg-gray-300 text-white font-semibold py-2.5 rounded-xl transition-colors"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : null}
              {loading ? (isSignUp ? 'Criando conta…' : 'Entrando…') : (isSignUp ? 'Criar conta' : 'Entrar')}
            </button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-100" />
            </div>
            <div className="relative flex justify-center text-xs text-gray-400">
              <span className="bg-white px-2">ou continue com</span>
            </div>
          </div>

          <button
            onClick={handleGoogle}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 border border-gray-200 hover:border-gray-300 text-gray-700 font-medium py-2.5 rounded-xl transition-colors text-sm disabled:opacity-50"
          >
             <svg width="18" height="18" viewBox="0 0 18 18">
              <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"/>
              <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"/>
              <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"/>
              <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"/>
            </svg>
            Entrar com Google
          </button>

          <div className="text-center text-sm text-gray-600">
            {isSignUp ? 'Já tem uma conta?' : 'Não tem uma conta?'}{' '}
            <button onClick={toggleFormMode} className="font-semibold text-primary hover:underline">
              {isSignUp ? 'Faça login' : 'Crie uma agora'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
