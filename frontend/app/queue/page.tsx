'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock3, Megaphone, Play, RefreshCw } from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import PatientShell from '@/components/PatientShell';
import DoctorShell from '@/components/DoctorShell';
import SecretaryShell from '@/components/SecretaryShell';
import { appointmentAPI, secretaryAPI } from '@/utils/api';
import { formatDoctorName } from '@/utils/names';
import { useI18n } from '@/i18n';

type QueueItem = {
  id: string;
  queue_number?: number;
  queue_status: string;
  appointment_time: string;
  first_name: string;
  last_name: string;
  phone?: string;
  health_center_name?: string;
};

const statusLabels = {
  es: {
    waiting: 'En espera',
    called: 'Llamado',
    'in-consultation': 'En consulta',
    completed: 'Atendido',
    'no-show': 'No se presentó',
    not_checked_in: 'Sin llegada',
  },
  en: {
    waiting: 'Waiting',
    called: 'Called',
    'in-consultation': 'In consultation',
    completed: 'Seen',
    'no-show': 'No-show',
    not_checked_in: 'Not checked in',
  },
};

const copy = {
  es: {
    pageTitle: 'Seguimiento de turnos',
    pageSubtitle: 'Cola de atención del día',
    dateLabel: 'Fecha',
    dateAria: 'Fecha de la cola',
    refresh: 'Actualizar',
    selectDoctor: 'Seleccionar médico',
    yourTurnAlert: '¡Es tu turno!',
    yourTurnText: 'Dirígete al consultorio. El médico te está esperando.',
    consultationStarted: 'Tu atención ha comenzado',
    yourNumber: 'Tu turno',
    noActiveTurn: 'No tienes un turno activo para esta fecha.',
    callNext: 'Llamar siguiente',
    loadingQueue: 'Cargando cola...',
    noAppointments: 'No hay citas para esta fecha.',
    registerArrival: 'Registrar llegada',
    start: 'Iniciar',
    attend: 'Atender',
    noShow: 'No se presentó',
    patientTitle: 'Mi turno',
    patientSubtitle: 'Consulta tu posición y el estado de tu atención',
    doctorTitle: 'Turnos',
    doctorSubtitle: 'Gestiona la cola de atención del día',
    secretaryTitle: 'Seguimiento de turnos',
    secretarySubtitle: 'Gestiona la cola de atención del día',
    turnNow: '¡Es tu turno! Dirígete al consultorio.',
    calledNext: 'Se llamó al siguiente paciente.',
    callNextError: 'No se pudo llamar al siguiente paciente.',
    checkedIn: 'Paciente registrado en la cola.',
    checkInError: 'No se pudo registrar la llegada.',
    updated: 'Turno actualizado correctamente.',
    updateError: 'No se pudo actualizar el turno.',
    loadError: 'No se pudo cargar la cola.',
    doctorsError: 'No se pudieron cargar los médicos asignados.',
  },
  en: {
    pageTitle: 'Queue tracking',
    pageSubtitle: 'Today’s care queue',
    dateLabel: 'Date',
    dateAria: 'Queue date',
    refresh: 'Refresh',
    selectDoctor: 'Select doctor',
    yourTurnAlert: 'It’s your turn!',
    yourTurnText: 'Head to the office. The doctor is waiting for you.',
    consultationStarted: 'Your visit has started',
    yourNumber: 'Your turn',
    noActiveTurn: 'You have no active turn for this date.',
    callNext: 'Call next',
    loadingQueue: 'Loading queue...',
    noAppointments: 'No appointments for this date.',
    registerArrival: 'Register arrival',
    start: 'Start',
    attend: 'See patient',
    noShow: 'No-show',
    patientTitle: 'My turn',
    patientSubtitle: 'Check your place and the status of your visit',
    doctorTitle: 'Queue',
    doctorSubtitle: 'Manage today’s care queue',
    secretaryTitle: 'Queue tracking',
    secretarySubtitle: 'Manage today’s care queue',
    turnNow: 'It’s your turn! Head to the office.',
    calledNext: 'The next patient was called.',
    callNextError: 'Could not call the next patient.',
    checkedIn: 'Patient registered in the queue.',
    checkInError: 'Could not register the arrival.',
    updated: 'Turn updated successfully.',
    updateError: 'Could not update the turn.',
    loadError: 'Could not load the queue.',
    doctorsError: 'Could not load the assigned doctors.',
  },
};

function isoToday() {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60 * 1000).toISOString().slice(0, 10);
}

function doctorDisplayName(firstName?: string, lastName?: string) {
  return formatDoctorName(firstName, lastName);
}

function QueuePage() {
  const { locale } = useI18n();
  const text = copy[locale];
  const labels: Record<string, string> = statusLabels[locale];
  const [user, setUser] = useState<any>(null);
  const [date, setDate] = useState(isoToday());
  const [doctorId, setDoctorId] = useState('');
  const [doctors, setDoctors] = useState<any[]>([]);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [myQueue, setMyQueue] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const previousQueueStatus = useRef<string | null>(null);

  const isPatient = user?.role === 'patient';
  const canManage = ['doctor', 'secretary', 'admin'].includes(user?.role);

  useEffect(() => {
    try {
      setUser(JSON.parse(localStorage.getItem('user') || 'null'));
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    if (user?.role !== 'secretary') return;
    secretaryAPI.assignedDoctors().then((response) => {
      const assigned = response.data || [];
      setDoctors(assigned);
      setDoctorId(localStorage.getItem('secretarySelectedDoctorId') || assigned[0]?.id || '');
    }).catch(() => setError(text.doctorsError));
  }, [user?.role, text.doctorsError]);

  const load = async (silent = false) => {
    if (!user) return;
    if (!silent) setLoading(true);
    setError('');
    try {
      if (isPatient) {
        const response = await appointmentAPI.myQueue(date);
        const nextQueue = response.data || null;
        const nextStatus = nextQueue?.queue_status || null;
        if (nextStatus && nextStatus !== previousQueueStatus.current && nextStatus === 'called') {
          setMessage(text.turnNow);
        }
        previousQueueStatus.current = nextStatus;
        setMyQueue(nextQueue);
      } else {
        const selectedDoctorId = user.role === 'doctor' ? user.id : doctorId;
        if (!selectedDoctorId) return;
        const response = await appointmentAPI.queue({ date, doctorId: selectedDoctorId });
        setQueue(response.data || []);
      }
    } catch (loadError: any) {
      setError(loadError?.message || text.loadError);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    previousQueueStatus.current = null;
    load();
    const refreshTimer = window.setInterval(() => load(true), 5000);
    return () => window.clearInterval(refreshTimer);
  }, [user, date, doctorId]);

  const waitingCount = useMemo(() => queue.filter((item) => item.queue_status === 'waiting').length, [queue]);

  const callNext = async () => {
    setMessage('');
    try {
      await appointmentAPI.callNext({ date, doctorId: user.role === 'doctor' ? user.id : doctorId });
      setMessage(text.calledNext);
      await load();
    } catch (callError: any) {
      setError(callError?.message || text.callNextError);
    }
  };

  const checkIn = async (id: string) => {
    try {
      await appointmentAPI.checkIn(id);
      setMessage(text.checkedIn);
      await load();
    } catch (checkInError: any) {
      setError(checkInError?.message || text.checkInError);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      await appointmentAPI.updateQueueStatus(id, status);
      setMessage(text.updated);
      await load();
    } catch (statusError: any) {
      setError(statusError?.message || text.updateError);
    }
  };

  const page = (
    <main className="min-h-screen bg-[#f6f8fb] px-4 py-8 text-gray-950 md:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">{text.pageTitle}</h1>
            <p className="mt-1 text-gray-500">{text.pageSubtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex h-11 items-center gap-2 rounded-xl border border-blue-200 bg-white px-3 text-sm shadow-sm transition-colors focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100"><CalendarDays className="h-5 w-5 shrink-0 text-blue-600" /><span className="sr-only">{text.dateLabel}</span><input aria-label={text.dateAria} type="date" value={date} onChange={(event) => setDate(event.target.value)} className="min-w-[145px] cursor-pointer bg-transparent font-semibold text-gray-800 outline-none [color-scheme:light]" /></label>
            <button type="button" onClick={() => load()} className="rounded-xl border border-gray-200 bg-white p-3 text-gray-700 hover:bg-gray-50" title={text.refresh}><RefreshCw className="h-5 w-5" /></button>
          </div>
        </div>

        {canManage && user?.role === 'secretary' && <select value={doctorId} onChange={(event) => setDoctorId(event.target.value)} className="mb-5 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm"><option value="">{text.selectDoctor}</option>{doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.first_name} {doctor.last_name}</option>)}</select>}
        {error && <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        {message && <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div>}

        {isPatient ? (
          <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
            {myQueue ? <>
              {myQueue.queue_status === 'called' && <div className="mb-6 animate-pulse rounded-2xl border-2 border-emerald-400 bg-emerald-50 px-5 py-4 text-emerald-800 shadow-lg shadow-emerald-100"><div className="flex items-center justify-center gap-2 text-lg font-black"><Megaphone className="h-6 w-6 animate-bounce" /> {text.yourTurnAlert}</div><p className="mt-1 text-sm font-semibold">{text.yourTurnText}</p></div>}
              {myQueue.queue_status === 'in-consultation' && <div className="mb-6 animate-pulse rounded-2xl border-2 border-blue-400 bg-blue-50 px-5 py-4 text-blue-800"><p className="text-lg font-black">{text.consultationStarted}</p></div>}
              <p className="text-sm font-semibold uppercase text-gray-500">{text.yourNumber}</p><p className={`my-3 text-6xl font-black text-blue-600 ${myQueue.queue_status === 'called' ? 'animate-bounce' : ''}`}>#{myQueue.queue_number}</p><p className="font-semibold">{labels[myQueue.queue_status] || myQueue.queue_status}</p><p className="mt-2 text-sm text-gray-500">{doctorDisplayName(myQueue.doctor_first_name, myQueue.doctor_last_name)}</p>
            </> : <p className="text-gray-500">{text.noActiveTurn}</p>}
          </div>
        ) : (
          <>
            <div className="mb-5 grid gap-4 sm:grid-cols-3"><div className="rounded-2xl bg-white p-5 shadow-sm"><p className="text-sm text-gray-500">{labels.waiting}</p><p className="mt-1 text-3xl font-bold text-amber-600">{waitingCount}</p></div><div className="rounded-2xl bg-white p-5 shadow-sm"><p className="text-sm text-gray-500">{labels['in-consultation']}</p><p className="mt-1 text-3xl font-bold text-blue-600">{queue.filter((item) => item.queue_status === 'in-consultation').length}</p></div><button type="button" onClick={callNext} disabled={!doctorId && user?.role !== 'doctor'} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 p-5 font-bold text-white hover:bg-blue-700 disabled:opacity-50"><Megaphone className="h-5 w-5" /> {text.callNext}</button></div>
            <div className="space-y-3">{loading ? <div className="rounded-2xl bg-white p-8 text-center text-gray-500">{text.loadingQueue}</div> : queue.length === 0 ? <div className="rounded-2xl bg-white p-8 text-center text-gray-500">{text.noAppointments}</div> : queue.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm"><div className="flex items-center gap-4"><div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-xl font-black text-blue-700">{item.queue_number ? `#${item.queue_number}` : '—'}</div><div><p className="font-bold">{item.first_name} {item.last_name}</p><p className="text-sm text-gray-500"><Clock3 className="mr-1 inline h-4 w-4" />{String(item.appointment_time).slice(0, 5)} · {labels[item.queue_status] || labels.not_checked_in}</p></div></div><div className="flex gap-2">{(!item.queue_status || item.queue_status === 'not_checked_in') && <button type="button" onClick={() => checkIn(item.id)} className="rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-white">{text.registerArrival}</button>}{item.queue_status === 'called' && <button type="button" onClick={() => updateStatus(item.id, 'in-consultation')} className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white"><Play className="h-4 w-4" /> {text.start}</button>}{item.queue_status === 'in-consultation' && <button type="button" onClick={() => updateStatus(item.id, 'completed')} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white"><CheckCircle2 className="h-4 w-4" /> {text.attend}</button>}{item.queue_status === 'waiting' && <button type="button" onClick={() => updateStatus(item.id, 'no-show')} className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-600">{text.noShow}</button>}</div></div>)}</div>
          </>
        )}
      </div>
    </main>
  );

  if (isPatient) {
    return (
      <PatientShell
        title={text.patientTitle}
        subtitle={text.patientSubtitle}
      >
        {page}
      </PatientShell>
    );
  }

  if (user?.role === 'doctor') {
    return <DoctorShell title={text.doctorTitle} subtitle={text.doctorSubtitle}>{page}</DoctorShell>;
  }

  if (user?.role === 'secretary') {
    return <SecretaryShell title={text.secretaryTitle} subtitle={text.secretarySubtitle}>{page}</SecretaryShell>;
  }

  return page;
}

export default function QueueRoute() {
  return <ProtectedRoute requiredRole={['patient', 'doctor', 'secretary', 'admin']}><QueuePage /></ProtectedRoute>;
}
