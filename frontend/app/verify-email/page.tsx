'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { AlertCircle, ArrowRight, CheckCircle, MailCheck } from 'lucide-react';
import { authAPI } from '@/utils/api';

type Status = 'verifying' | 'verified' | 'error';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';
  const [status, setStatus] = useState<Status>('verifying');
  const [message, setMessage] = useState('');
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    if (!token) {
      setStatus('error');
      setMessage('El enlace no incluye un token de verificación.');
      return;
    }

    authAPI
      .verifyEmail(token)
      .then((response) => {
        setStatus('verified');
        setMessage(response?.message || 'Correo verificado. Ya puedes iniciar sesión.');
      })
      .catch((error: any) => {
        setStatus('error');
        setMessage(error?.message || 'No se pudo verificar el correo.');
      });
  }, [token]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 text-center">
        <Image src="/saludclick.png" alt="SaludClick" width={180} height={58} priority className="h-12 w-auto mx-auto mb-6" />

        <div className="inline-flex p-3 rounded-full mb-4 bg-blue-100">
          {status === 'verifying' && <MailCheck className="w-6 h-6 text-blue-600" />}
          {status === 'verified' && <CheckCircle className="w-6 h-6 text-green-600" />}
          {status === 'error' && <AlertCircle className="w-6 h-6 text-red-600" />}
        </div>

        <h1 className="text-2xl font-bold text-gray-900">
          {status === 'verifying' && 'Verificando tu correo...'}
          {status === 'verified' && '¡Correo verificado!'}
          {status === 'error' && 'No pudimos verificar el correo'}
        </h1>

        <p className="text-gray-600 mt-2 text-sm">
          {status === 'verifying' ? 'Estamos confirmando tu enlace. No cierres esta página.' : message}
        </p>

        {status === 'error' && (
          <p className="mt-4 text-sm text-gray-500">
            Si el enlace venció, iniciá sesión con tu correo y solicita uno nuevo desde la pantalla de inicio de sesión.
          </p>
        )}

        {status !== 'verifying' && (
          <Link
            href="/login"
            className="mt-6 inline-flex items-center justify-center gap-2 w-full bg-gradient-to-r from-blue-500 to-cyan-500 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition-all"
          >
            Ir a iniciar sesión
            <ArrowRight className="w-5 h-5" />
          </Link>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50" />}>
      <VerifyEmailContent />
    </Suspense>
  );
}
