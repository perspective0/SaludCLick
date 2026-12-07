'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CalendarCheck, MapPin, Stethoscope } from 'lucide-react';

interface DoctorCardProps {
  id: string;
  name: string;
  specialty: string;
  healthCenter: string;
  healthCenters?: Array<{ id: string; name: string; city?: string | null; address?: string | null }>;
  image?: string;
  rating: number | string | null;
  consultationPrice: number | string | null;
  yearsExperience: number | string | null;
  recommendedByLocation?: boolean;
  distanceKm?: number | null;
  en?: boolean;
}

export default function DoctorCard({
  id,
  name,
  specialty,
  healthCenter,
  healthCenters = [],
  image,
  rating,
  consultationPrice,
  yearsExperience,
  recommendedByLocation = false,
  distanceKm = null,
  en = false,
}: DoctorCardProps) {
  const normalizedRating = Number(rating);
  const displayRating = Number.isFinite(normalizedRating) && normalizedRating > 0 ? normalizedRating.toFixed(1) : (en ? 'No ratings yet' : 'Sin valoraciones');
  const normalizedPrice = Number(consultationPrice);
  const displayPrice = Number.isFinite(normalizedPrice) ? normalizedPrice : 0;
  const normalizedExperience = Number(yearsExperience);
  const displayExperience = Number.isFinite(normalizedExperience) ? normalizedExperience : 0;
  const displayHealthCenter = healthCenters.length
    ? healthCenters
        .map((center) => `${center.name || (en ? 'Assigned center' : 'Centro asignado')}${center.city ? ` - ${center.city}` : ''}`)
        .join(', ')
    : healthCenter;

  const bookingPath = `/booking?doctorId=${id}`;
  const loginPath = `/login?redirect=${encodeURIComponent(bookingPath)}`;
  const registerPath = `/register?type=patient&redirect=${encodeURIComponent(bookingPath)}`;
  const [primaryBookingPath, setPrimaryBookingPath] = useState(loginPath);

  useEffect(() => {
    if (localStorage.getItem('user')) {
      setPrimaryBookingPath(bookingPath);
    }
  }, [bookingPath]);

  return (
    <article className="group flex flex-col rounded-[18px] border border-[#DBE7F4] bg-white p-4 shadow-[0_8px_24px_rgba(0,74,172,0.06)] transition-all duration-300 hover:-translate-y-1 hover:border-[#5EC4FF]/70 hover:shadow-[0_16px_40px_rgba(0,74,172,0.12)] dark:border-[#16385A] dark:bg-[#0A2138]">
      <div className="relative mb-4 h-44 w-full overflow-hidden rounded-[14px] bg-gradient-to-br from-[#E8F2FF] to-[#DCEBFF] dark:from-[#0D2C47] dark:to-[#0A2138]">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={name} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Stethoscope className="h-12 w-12 text-[#004AAC] dark:text-[#5EC4FF]" />
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-[#004AAC] shadow-sm backdrop-blur dark:bg-[#0A2138]/90 dark:text-[#5EC4FF]">
          {specialty}
        </span>
        {recommendedByLocation && (
          <span className="absolute bottom-3 left-3 rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white shadow-sm">
            {distanceKm !== null ? (en ? `About ${distanceKm} km away` : `A ${distanceKm} km aprox.`) : (en ? 'Near you' : 'Cerca de ti')}
          </span>
        )}
      </div>

      <h3 className="text-[16.5px] font-bold text-[#0A2138] dark:text-white">{name}</h3>
      <p className="mt-1 flex items-center gap-1.5 text-xs text-[#5B6F86] dark:text-[#A4B8CD]">
        <MapPin className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">{displayHealthCenter || (en ? 'No center assigned' : 'Centro no asignado')}</span>
      </p>

      <div className="my-4 flex items-center justify-between rounded-xl bg-[#F5FAFF] px-3 py-2.5 text-sm dark:bg-[#0D2C47]">
        <span className="font-semibold text-amber-500">★ {displayRating}</span>
        <span className="text-[#5B6F86] dark:text-[#A4B8CD]">{displayExperience} {en ? 'yrs' : 'años'}</span>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3">
        <span className="text-lg font-bold text-[#004AAC] dark:text-[#5EC4FF]">
          ${displayPrice}
        </span>
        <Link
          href={primaryBookingPath}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#004AAC] px-4 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#003A88] dark:bg-[#5EC4FF] dark:text-[#05213F] dark:hover:bg-[#8ED6FF]"
        >
          <CalendarCheck className="h-4 w-4" />
          {en ? 'Book' : 'Agendar'}
        </Link>
      </div>
      <Link
        href={registerPath}
        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#DBE7F4] px-3 py-2 text-sm font-semibold text-[#5B6F86] transition hover:border-[#004AAC] hover:text-[#004AAC] dark:border-[#16385A] dark:text-[#A4B8CD] dark:hover:border-[#5EC4FF] dark:hover:text-[#5EC4FF]"
      >
        {en ? 'Create an account to book' : 'Crear cuenta para reservar'}
      </Link>
    </article>
  );
}