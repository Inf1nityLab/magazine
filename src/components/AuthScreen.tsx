import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { loginUser, registerUser } from '../lib/api';
import type { UserProfile } from '../types/auth';

export type AuthMode = 'login' | 'register';

interface AuthScreenProps {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onAuthSuccess: (user: UserProfile) => void;
}

export default function AuthScreen({ mode, onModeChange, onAuthSuccess }: AuthScreenProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const switchMode = (nextMode: AuthMode) => {
    setError(null);
    setPassword('');
    setShowPassword(false);
    onModeChange(nextMode);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (mode === 'register') {
      if (trimmedName.length < 2) {
        setError('Введите имя (минимум 2 символа).');
        return;
      }
      const digits = trimmedPhone.replace(/\D/g, '');
      if (digits.length < 7 || digits.length > 16) {
        setError('Введите корректный номер телефона (от 7 до 16 цифр).');
        return;
      }
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setError('Введите корректный адрес электронной почты.');
      return;
    }

    if (password.length < 6) {
      setError('Пароль должен содержать не менее 6 символов.');
      return;
    }

    setSubmitting(true);
    try {
      const response =
        mode === 'register'
          ? await registerUser({
              name: trimmedName,
              phone: trimmedPhone,
              email: trimmedEmail,
              password,
            })
          : await loginUser({
              email: trimmedEmail,
              password,
            });
      onAuthSuccess(response.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось выполнить запрос.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:grid lg:grid-cols-12 items-stretch">
      {/* Architectural editorial visual column */}
      <aside className="relative hidden lg:flex lg:col-span-5 xl:col-span-6 flex-col justify-between overflow-hidden bg-slate-900">
        <div
          className="absolute inset-0 bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950"
          aria-hidden="true"
        />
        {!imageFailed && (
          <img
            src="/src/assets/images/auth_architectural_light_1796728819571.jpg"
            alt="Минималистичная светлая колоннада из травертина в дневном освещении"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-slate-950/30"
          aria-hidden="true"
        />

        <div className="relative z-10 p-10 xl:p-14">
          <span className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap">
            Атлас
          </span>
        </div>

        <div className="relative z-10 p-10 xl:p-14 max-w-xl">
          <h2 className="text-3xl font-semibold tracking-tight text-white leading-tight [text-wrap:balance]">
            Единое пространство вашего профиля
          </h2>
          <p className="mt-4 text-base text-slate-200 leading-relaxed">
            Зарегистрируйтесь с указанием имени, номера телефона и почты, чтобы сразу перейти на главную страницу аккаунта и управлять своими данными.
          </p>
        </div>
      </aside>

      {/* Form column */}
      <main className="lg:col-span-7 xl:col-span-6 flex flex-col justify-center px-4 py-10 sm:px-10 lg:px-16">
        <div className="w-full max-w-[460px] mx-auto">
          <div className="mb-8 lg:hidden">
            <span className="font-display text-xl font-bold tracking-tight text-slate-900">
              Атлас
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10">
            {/* Segmented Mode Switch */}
            <div
              className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-8"
              role="tablist"
              aria-label="Выбор режима авторизации"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => switchMode('login')}
                className={`min-h-[40px] px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Вход
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => switchMode('register')}
                className={`min-h-[40px] px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Регистрация
              </button>
            </div>

            <div className="mb-6">
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 [text-wrap:balance]">
                {mode === 'register' ? 'Создать аккаунт' : 'Вход в аккаунт'}
              </h1>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {mode === 'register'
                  ? 'Заполните данные ниже — после регистрации откроется ваша главная страница.'
                  : 'Введите email и пароль, указанные при регистрации.'}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {mode === 'register' && (
                <>
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Имя
                    </label>
                    <input
                      id="auth-name"
                      name="name"
                      type="text"
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Александр Смирнов"
                      className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="auth-phone"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Номер телефона
                    </label>
                    <input
                      id="auth-phone"
                      name="phone"
                      type="tel"
                      required
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+7 (999) 123-45-67"
                      className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 placeholder:font-sans placeholder:text-slate-400 transition-colors focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                    />
                  </div>
                </>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Email
                </label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="auth-password"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Пароль
                  </label>
                  {mode === 'register' && (
                    <span className="text-xs text-slate-500">Минимум 6 символов</span>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white pl-3.5 pr-11 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>
                      {mode === 'register' ? 'Регистрация...' : 'Выполняется вход...'}
                    </span>
                  </>
                ) : (
                  <>
                    <span>
                      {mode === 'register' ? 'Зарегистрироваться' : 'Войти'}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-6 border-t border-slate-100 text-center text-sm text-slate-600">
              {mode === 'register' ? (
                <span>
                  Уже есть аккаунт?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="font-medium text-blue-700 hover:text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded"
                  >
                    Войти по email
                  </button>
                </span>
              ) : (
                <span>
                  Нет аккаунта?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="font-medium text-blue-700 hover:text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded"
                  >
                    Зарегистрироваться
                  </button>
                </span>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
