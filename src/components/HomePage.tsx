import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Loader2, LogOut } from 'lucide-react';
import { changeUserPassword, updateUserProfile } from '../lib/api';
import type { UserProfile } from '../types/auth';

type HomeSection = 'overview' | 'profile' | 'security';

interface HomePageProps {
  user: UserProfile;
  onUserUpdated: (user: UserProfile) => void;
  onLogout: () => Promise<void>;
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function HomePage({ user, onUserUpdated, onLogout }: HomePageProps) {
  const [section, setSection] = useState<HomeSection>('overview');
  const [loggingOut, setLoggingOut] = useState(false);

  // Profile edit form state
  const [editName, setEditName] = useState(user.name);
  const [editPhone, setEditPhone] = useState(user.phone);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSaved, setProfileSaved] = useState<string | null>(null);

  // Password change form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSaved, setPasswordSaved] = useState<string | null>(null);

  const openSection = (next: HomeSection) => {
    setSection(next);
    setProfileError(null);
    setProfileSaved(null);
    setPasswordError(null);
    setPasswordSaved(null);
    if (next === 'profile') {
      setEditName(user.name);
      setEditPhone(user.phone);
    }
  };

  const handleLogoutClick = async () => {
    setLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setLoggingOut(false);
    }
  };

  const handleProfileSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSaved(null);

    const trimmedName = editName.trim();
    const trimmedPhone = editPhone.trim();

    if (trimmedName.length < 2) {
      setProfileError('Имя должно содержать минимум 2 символа.');
      return;
    }
    const digits = trimmedPhone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 16) {
      setProfileError('Введите корректный номер телефона (от 7 до 16 цифр).');
      return;
    }

    setProfileSaving(true);
    try {
      const updated = await updateUserProfile({
        name: trimmedName,
        phone: trimmedPhone,
      });
      onUserUpdated(updated);
      setProfileSaved('Данные профиля сохранены.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Не удалось обновить профиль.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSaved(null);

    if (newPassword.length < 6) {
      setPasswordError('Новый пароль должен содержать минимум 6 символов.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Новые пароли не совпадают.');
      return;
    }

    setPasswordSaving(true);
    try {
      const updated = await changeUserPassword({
        currentPassword,
        newPassword,
      });
      onUserUpdated(updated);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSaved('Пароль успешно изменён.');
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Не удалось изменить пароль.');
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => openSection('overview')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded"
          >
            Атлас
          </button>

          <nav className="flex items-center gap-6 overflow-x-auto" aria-label="Разделы кабинета">
            <button
              type="button"
              onClick={() => openSection('overview')}
              className={`min-h-[40px] text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                section === 'overview'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Главная
            </button>
            <button
              type="button"
              onClick={() => openSection('profile')}
              className={`min-h-[40px] text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                section === 'profile'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Профиль
            </button>
            <button
              type="button"
              onClick={() => openSection('security')}
              className={`min-h-[40px] text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                section === 'security'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Безопасность
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              disabled={loggingOut}
              onClick={handleLogoutClick}
              className="min-h-[40px] inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>{loggingOut ? 'Выход...' : 'Выйти'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1200px] mx-auto px-6 py-10 space-y-8">
        {/* Welcome Header */}
        <section>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 [text-wrap:balance]">
            Добро пожаловать, {user.name}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600">
            <span>Аккаунт активен</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{user.id}</span>
            <span aria-hidden="true">·</span>
            <span>Регистрация {formatDate(user.createdAt)}</span>
          </div>
        </section>

        {section === 'overview' && (
          <>
            {/* Primary Registered Info Showcase */}
            <section
              aria-labelledby="profile-details-heading"
              className="bg-white border border-slate-200 rounded-xl overflow-hidden"
            >
              <div className="px-6 py-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 id="profile-details-heading" className="text-lg font-semibold text-slate-900">
                    Регистрационные данные
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-600">
                    Все сведения, указанные для вашего аккаунта
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openSection('profile')}
                  className="min-h-[40px] rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                >
                  Редактировать
                </button>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 border-collapse">
                <div className="p-6 sm:border-b sm:border-r border-slate-200">
                  <dt className="text-xs font-medium text-slate-500">Имя</dt>
                  <dd className="mt-1.5 text-base font-semibold text-slate-900 break-words">
                    {user.name}
                  </dd>
                </div>

                <div className="p-6 sm:border-b border-slate-200">
                  <dt className="text-xs font-medium text-slate-500">Номер телефона</dt>
                  <dd className="mt-1.5 text-base font-semibold font-mono tabular-nums text-slate-900 break-words">
                    {user.phone}
                  </dd>
                </div>

                <div className="p-6 sm:border-r border-slate-200">
                  <dt className="text-xs font-medium text-slate-500">Email</dt>
                  <dd className="mt-1.5 text-base font-semibold text-slate-900 break-all">
                    {user.email}
                  </dd>
                </div>

                <div className="p-6">
                  <dt className="text-xs font-medium text-slate-500">Дата и время регистрации</dt>
                  <dd className="mt-1.5 text-base font-semibold font-mono tabular-nums text-slate-900">
                    {formatDateTime(user.createdAt)}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Activity & Account Summary */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
              <section
                aria-labelledby="activity-heading"
                className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                <div className="px-6 py-4 border-b border-slate-200">
                  <h2 id="activity-heading" className="text-base font-semibold text-slate-900">
                    История действий
                  </h2>
                </div>

                {user.events.length === 0 ? (
                  <div className="p-6 text-sm text-slate-600">
                    События аккаунта пока отсутствуют.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70">
                          <th className="py-2.5 px-6 text-xs font-medium text-slate-500">Событие</th>
                          <th className="py-2.5 px-6 text-xs font-medium text-slate-500 text-right">
                            Дата и время
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {user.events.map((event) => (
                          <tr key={event.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3 px-6 text-sm text-slate-900">{event.label}</td>
                            <td className="py-3 px-6 text-sm font-mono tabular-nums text-slate-600 text-right whitespace-nowrap">
                              {formatDateTime(event.timestamp)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section
                aria-labelledby="summary-heading"
                className="lg:col-span-1 bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                <div className="px-6 py-4 border-b border-slate-200">
                  <h2 id="summary-heading" className="text-base font-semibold text-slate-900">
                    Сведения о сессии
                  </h2>
                </div>
                <dl className="divide-y divide-slate-200 text-sm">
                  <div className="px-6 py-3.5 flex items-center justify-between gap-4">
                    <dt className="text-slate-600">Идентификатор</dt>
                    <dd className="font-mono tabular-nums font-medium text-slate-900">{user.id}</dd>
                  </div>
                  <div className="px-6 py-3.5 flex items-center justify-between gap-4">
                    <dt className="text-slate-600">Последний вход</dt>
                    <dd className="font-mono tabular-nums font-medium text-slate-900">
                      {formatDateTime(user.lastLoginAt)}
                    </dd>
                  </div>
                  <div className="px-6 py-3.5 flex items-center justify-between gap-4">
                    <dt className="text-slate-600">Способ входа</dt>
                    <dd className="font-medium text-slate-900">Email и пароль</dd>
                  </div>
                </dl>
                <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/60">
                  <button
                    type="button"
                    onClick={() => openSection('security')}
                    className="text-sm font-medium text-blue-700 hover:text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded"
                  >
                    Изменить пароль
                  </button>
                </div>
              </section>
            </div>
          </>
        )}

        {section === 'profile' && (
          <section
            aria-labelledby="edit-profile-heading"
            className="max-w-2xl bg-white border border-slate-200 rounded-xl overflow-hidden"
          >
            <div className="px-6 py-5 border-b border-slate-200">
              <h2 id="edit-profile-heading" className="text-lg font-semibold text-slate-900">
                Редактирование профиля
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                Обновите отображаемое имя или контактный номер телефона
              </p>
            </div>

            <form onSubmit={handleProfileSubmit} noValidate className="p-6 space-y-5">
              {profileError && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                  <span>{profileError}</span>
                </div>
              )}

              {profileSaved && (
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
                >
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>{profileSaved}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Имя
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-phone"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Номер телефона
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  required
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-email"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Email
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={user.email}
                  disabled
                  className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500 cursor-not-allowed"
                />
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={profileSaving}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                >
                  {profileSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  <span>{profileSaving ? 'Сохранение...' : 'Сохранить изменения'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openSection('overview')}
                  className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                >
                  На главную
                </button>
              </div>
            </form>
          </section>
        )}

        {section === 'security' && (
          <section
            aria-labelledby="security-heading"
            className="max-w-2xl bg-white border border-slate-200 rounded-xl overflow-hidden"
          >
            <div className="px-6 py-5 border-b border-slate-200">
              <h2 id="security-heading" className="text-lg font-semibold text-slate-900">
                Смена пароля
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                Для входа по-прежнему используется email {user.email}
              </p>
            </div>

            <form onSubmit={handlePasswordSubmit} noValidate className="p-6 space-y-5">
              {passwordError && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                  <span>{passwordError}</span>
                </div>
              )}

              {passwordSaved && (
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
                >
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>{passwordSaved}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="current-password"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Текущий пароль
                </label>
                <input
                  id="current-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>

              <div>
                <label
                  htmlFor="new-password"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Новый пароль
                </label>
                <input
                  id="new-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Повторите новый пароль
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={passwordSaving}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                >
                  {passwordSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  <span>{passwordSaving ? 'Обновление...' : 'Обновить пароль'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openSection('overview')}
                  className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                >
                  На главную
                </button>
              </div>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}
