'use client';

import Image from 'next/image';
import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, KeyRound } from 'lucide-react';
import { authAPI } from '@/utils/api';

export default function ResetPasswordPage() {
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setToken(params.get('token') || '');
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      setError('La contraseña debe tener al menos 8 caracteres e incluir una letra y un número.');
      return;
    }

    setLoading(true);
    try {
      await authAPI.resetPassword(token, password);
      setDone(true);
    } catch (requestError: any) {
      setError(requestError?.message || 'No se pudo restablecer la contraseña.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex">
            <Image
              src="/saludclick.png"
              alt="SaludClick"
              width={180}
              height={70}
              priority
              className="h-12 w-auto"
            />
          </Link>
        </div>

        <div className="mb-6 text-center">
          <div className="mb-4 inline-flex rounded-full bg-blue-100 p-3 text-blue-600">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Nueva contraseña</h1>
          <p className="mt-2 text-sm leading-6 text-gray-600">
            Elegí una contraseña nueva para tu cuenta. Por seguridad, cerraremos las sesiones abiertas.
          </p>
        </div>

        {done ? (
          <div className="rounded-xl bg-blue-50 p-4 text-sm text-blue-900">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
              <p>Contraseña actualizada. Ya podés iniciar sesión con tu nueva contraseña.</p>
            </div>
            <Link href="/login" className="mt-3 inline-block font-bold text-blue-700 hover:underline">
              Ir al login
            </Link>
          </div>
        ) : !token ? (
          <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
            El enlace está incompleto. Pedí uno nuevo desde{' '}
            <Link href="/forgot-password" className="font-bold underline">
              Recuperar contraseña
            </Link>
            .
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block text-sm font-semibold text-gray-700">
              Contraseña nueva
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
                className="mt-2 h-12 w-full rounded-xl border border-gray-200 px-4 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </label>

            <label className="block text-sm font-semibold text-gray-700">
              Repetir contraseña
              <input
                type="password"
                required
                minLength={8}
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                autoComplete="new-password"
                className="mt-2 h-12 w-full rounded-xl border border-gray-200 px-4 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </label>

            <p className="text-xs text-gray-500">
              Mínimo 8 caracteres, con al menos una letra y un número.
            </p>

            {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-gradient-to-r from-blue-500 to-cyan-500 px-4 py-3 font-semibold text-white transition hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Guardando...' : 'Guardar contraseña'}
            </button>
          </form>
        )}

        <Link
          href="/login"
          className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-blue-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver al login
        </Link>
      </div>
    </main>
  );
}
