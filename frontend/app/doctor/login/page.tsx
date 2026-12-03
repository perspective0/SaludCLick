'use client';

import Link from 'next/link';

export default function DoctorLoginPage() {
  return (
    <div className="min-h-screen bg-light py-16">
      <div className="container-main max-w-xl">
        <h1 className="text-4xl font-bold mb-6">Portal Médico</h1>
        <p className="mb-6 text-gray-600">
          Inicia sesión como médico para gestionar tus citas y pacientes.
        </p>
        <div className="space-y-4">
          <Link href="/login" className="btn-primary w-full flex items-center justify-center">
            Iniciar sesión como médico
          </Link>
          <Link href="/register?type=doctor" className="btn-secondary w-full flex items-center justify-center">
            Registrarse como médico
          </Link>
        </div>
        <div className="mt-8">
          <Link href="/" className="text-primary underline">
            Volver al inicio
          </Link>
        </div>
      </div>
    </div>
  );
}
