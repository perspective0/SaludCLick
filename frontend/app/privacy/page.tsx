import Link from 'next/link';
import { Shield, Lock, Eye, FileText, Bell, Cookie, Mail, Phone } from 'lucide-react';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import { CONTACT_CITY, CONTACT_EMAIL, CONTACT_PHONE } from '@/lib/contact';

export default function PrivacyPage() {
  const lastUpdated = '6 de Octubre de 2026';

  return (
    <div className="min-h-screen bg-[#F5FAFF] text-[#0A2138] dark:bg-[#051829] dark:text-[#EAF4FF]">
      <PublicNavbar />

      <main>
        <section className="relative overflow-hidden border-b border-[#DBE7F4] bg-white dark:border-[#16385A] dark:bg-[#03101D]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_30rem_at_12%_8%,rgba(94,196,255,0.2),transparent_62%)]"
          />
          <div className="relative mx-auto w-full max-w-[1000px] px-6 py-16 lg:py-20">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#DBE7F4] bg-[#E8F2FF] px-3 py-1 text-xs font-bold uppercase tracking-[0.09em] text-[#004AAC] dark:border-[#16385A] dark:bg-[#0D2C47] dark:text-[#5EC4FF]">
              <Shield className="h-3.5 w-3.5" />
              Legal
            </p>
            <h1 className="mt-5 max-w-[22ch] text-[clamp(2rem,4vw,3.1rem)] font-semibold leading-[1.1] tracking-tight text-[#0A2138] dark:text-white">
              Política de Privacidad
            </h1>
            <p className="mt-4 text-sm font-medium text-[#5B6F86] dark:text-[#A4B8CD]">
              Última actualización: {lastUpdated}
            </p>
          </div>
        </section>

        <section className="bg-[#F5FAFF] py-16 dark:bg-[#051829]">
          <div className="mx-auto w-full max-w-[1000px] px-6">
            <div className="space-y-8 rounded-[20px] border border-[#DBE7F4] bg-white p-5 shadow-[0_16px_40px_rgba(0,74,172,0.08)] dark:border-[#16385A] dark:bg-[#0A2138] sm:p-8 md:p-12">
          {/* Introducción */}
          <section>
            <div className="flex items-start gap-3 mb-4">
              <FileText className="hidden h-6 w-6 shrink-0 text-[#004AAC] dark:text-[#5EC4FF] sm:mt-1 sm:block" />
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-[#0A2138] mb-3 dark:text-white">1. Introducción</h2>
                <p className="text-[#5B6F86] leading-relaxed dark:text-[#A4B8CD]">
                  En <strong>SaludClick</strong>, valoramos y respetamos profundamente tu privacidad. Esta Política de Privacidad describe cómo recopilamos, utilizamos, almacenamos y protegemos tu información personal cuando utilizas nuestra plataforma de agendamiento de citas médicas.
                </p>
                <p className="text-[#5B6F86] leading-relaxed dark:text-[#A4B8CD] mt-2">
                  Al utilizar nuestros servicios, aceptas las prácticas descritas en esta política. Si no estás de acuerdo con alguno de los términos aquí establecidos, te recomendamos no utilizar nuestra plataforma.
                </p>
              </div>
            </div>
          </section>

          {/* Información que recopilamos */}
          <section>
            <div className="flex items-start gap-3 mb-4">
              <Eye className="hidden h-6 w-6 shrink-0 text-[#004AAC] dark:text-[#5EC4FF] sm:mt-1 sm:block" />
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-[#0A2138] mb-3 dark:text-white">2. Información que Recopilamos</h2>
                
                <h3 className="text-lg font-semibold text-[#0A2138] mb-2 dark:text-[#EAF4FF]">2.1 Información de Registro</h3>
                <ul className="list-disc list-inside space-y-1 text-[#5B6F86] mb-4 dark:text-[#A4B8CD]">
                  <li>Nombre completo y apellidos</li>
                  <li>Dirección de correo electrónico</li>
                  <li>Número de teléfono celular</li>
                  <li>Fecha de nacimiento</li>
                  <li>Número de identificación (DNI/CE/Pasaporte)</li>
                  <li>Dirección de residencia</li>
                  <li>Contraseña encriptada</li>
                </ul>

                <h3 className="text-lg font-semibold text-[#0A2138] mb-2 dark:text-[#EAF4FF]">2.2 Información Médica</h3>
                <ul className="list-disc list-inside space-y-1 text-[#5B6F86] mb-4 dark:text-[#A4B8CD]">
                  <li>Historial de citas médicas agendadas</li>
                  <li>Médicos y especialidades consultadas</li>
                  <li>Centros de salud visitados</li>
                  <li>Notas y razones de consulta proporcionadas voluntariamente</li>
                  <li>Alergias y condiciones médicas reportadas</li>
                  <li>Medicamentos actuales registrados</li>
                </ul>

                <h3 className="text-lg font-semibold text-[#0A2138] mb-2 dark:text-[#EAF4FF]">2.3 Datos de Uso de la Plataforma</h3>
                <ul className="list-disc list-inside space-y-1 text-[#5B6F86] mb-4 dark:text-[#A4B8CD]">
                  <li>Dirección IP y ubicación geográfica aproximada</li>
                  <li>Tipo de dispositivo y sistema operativo</li>
                  <li>Navegador web utilizado</li>
                  <li>Páginas visitadas dentro de la plataforma</li>
                  <li>Tiempo de sesión y actividad en la plataforma</li>
                  <li>Interacciones con funciones específicas</li>
                </ul>

                <h3 className="text-lg font-semibold text-[#0A2138] mb-2 dark:text-[#EAF4FF]">2.4 Información para Médicos</h3>
                <ul className="list-disc list-inside space-y-1 text-[#5B6F86] dark:text-[#A4B8CD]">
                  <li>Número de colegiatura y certificaciones profesionales</li>
                  <li>Especialidades médicas y experiencia laboral</li>
                  <li>Horarios de atención y disponibilidad</li>
                  <li>Centro de salud o consultorio afiliado</li>
                  <li>Tarifas de consulta y métodos de pago</li>
                </ul>
              </div>
            </div>
          </section>

          {/* Uso de la información */}
          <section>
            <div className="flex items-start gap-3 mb-4">
              <FileText className="hidden h-6 w-6 shrink-0 text-[#004AAC] dark:text-[#5EC4FF] sm:mt-1 sm:block" />
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-[#0A2138] mb-3 dark:text-white">3. Cómo Utilizamos tu Información</h2>
                <p className="text-[#5B6F86] leading-relaxed dark:text-[#A4B8CD] mb-3">
                  La información recopilada se utiliza exclusivamente para los siguientes fines:
                </p>
                <ul className="list-disc list-inside space-y-2 text-[#5B6F86] dark:text-[#A4B8CD]">
                  <li><strong>Gestión de citas médicas:</strong> Facilitar el agendamiento, modificación y cancelación de citas con profesionales de la salud.</li>
                  <li><strong>Comunicación:</strong> Enviar confirmaciones de citas, recordatorios automáticos por correo electrónico o SMS, y notificaciones importantes sobre el servicio.</li>
                  <li><strong>Verificación de identidad:</strong> Confirmar la identidad de pacientes y médicos para garantizar la seguridad de la plataforma.</li>
                  <li><strong>Mejora del servicio:</strong> Analizar patrones de uso para optimizar la experiencia del usuario y desarrollar nuevas funcionalidades.</li>
                  <li><strong>Cumplimiento legal:</strong> Cumplir con obligaciones legales y regulatorias aplicables al sector salud.</li>
                  <li><strong>Seguridad:</strong> Prevenir fraudes, actividades no autorizadas y garantizar la integridad de los datos médicos.</li>
                </ul>
              </div>
            </div>
          </section>

          {/* Protección de datos */}
          <section>
            <div className="flex items-start gap-3 mb-4">
              <Lock className="hidden h-6 w-6 shrink-0 text-[#004AAC] dark:text-[#5EC4FF] sm:mt-1 sm:block" />
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-[#0A2138] mb-3 dark:text-white">4. Protección y Seguridad de tus Datos</h2>
                <p className="text-[#5B6F86] leading-relaxed dark:text-[#A4B8CD] mb-3">
                  En SaludClick implementamos medidas de seguridad técnicas y organizativas de nivel empresarial:
                </p>
                <ul className="list-disc list-inside space-y-2 text-[#5B6F86] dark:text-[#A4B8CD]">
                  <li><strong>Encriptación de extremo a extremo:</strong> Utilizamos protocolos SSL/TLS 256-bit para todas las comunicaciones.</li>
                  <li><strong>Almacenamiento seguro:</strong> Los datos se almacenan en servidores certificados con cumplimiento HIPAA y GDPR.</li>
                  <li><strong>Acceso restringido:</strong> Solo personal autorizado puede acceder a información sensible bajo estrictos controles.</li>
                  <li><strong>Autenticación de dos factores (2FA):</strong> Disponible para todas las cuentas como capa adicional de seguridad.</li>
                  <li><strong>Auditorías periódicas:</strong> Realizamos evaluaciones de seguridad regulares y pruebas de penetración.</li>
                  <li><strong>Respaldo y recuperación:</strong> Sistemas de backup automáticos para prevenir pérdida de datos.</li>
                  <li><strong>Anonimización:</strong> Datos utilizados para análisis estadísticos son previamente anonimizados.</li>
                </ul>
              </div>
            </div>
          </section>

          {/* Compartir información */}
          <section>
            <div className="flex items-start gap-3 mb-4">
              <Eye className="hidden h-6 w-6 shrink-0 text-[#004AAC] dark:text-[#5EC4FF] sm:mt-1 sm:block" />
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-[#0A2138] mb-3 dark:text-white">5. Compartición de Información con Terceros</h2>
                <p className="text-[#5B6F86] leading-relaxed dark:text-[#A4B8CD] mb-3">
                  <strong>No vendemos ni comercializamos tus datos personales bajo ninguna circunstancia.</strong> La información solo se comparte en los siguientes casos:
                </p>
                <ul className="list-disc list-inside space-y-2 text-[#5B6F86] dark:text-[#A4B8CD]">
                  <li><strong>Con el médico o centro de salud:</strong> Al agendar una cita, compartimos la información necesaria con el profesional de salud correspondiente.</li>
                  <li><strong>Proveedores de servicios:</strong> Compartimos datos mínimos necesarios con servicios de envío de correos electrónicos, SMS y almacenamiento en la nube, todos bajo acuerdos de confidencialidad.</li>
                  <li><strong>Obligaciones legales:</strong> Cuando sea requerido por ley, orden judicial o autoridad competente.</li>
                  <li><strong>Consentimiento explícito:</strong> En cualquier otro caso, solicitaremos tu autorización previa y explícita.</li>
                </ul>
              </div>
            </div>
          </section>

          {/* Cookies */}
          <section>
            <div className="flex items-start gap-3 mb-4">
              <Cookie className="hidden h-6 w-6 shrink-0 text-[#004AAC] dark:text-[#5EC4FF] sm:mt-1 sm:block" />
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-[#0A2138] mb-3 dark:text-white">6. Uso de Cookies y Tecnologías Similares</h2>
                <p className="text-[#5B6F86] leading-relaxed dark:text-[#A4B8CD] mb-3">
                  SaludClick utiliza cookies y tecnologías similares de acuerdo con la Ley No. 172-13 de la República Dominicana. Las cookies no esenciales requieren una elección afirmativa del usuario. Si necesitas cambiar tu elección, puedes borrar los datos del sitio desde la configuración de tu navegador o contactarnos.
                </p>
                <ul className="list-disc list-inside space-y-2 text-[#5B6F86] dark:text-[#A4B8CD]">
                  <li><strong>Cookies esenciales:</strong> Mantienen la sesión autenticada y ayudan a proteger la plataforma mediante controles de seguridad. No pueden desactivarse mientras utilizas esas funciones.</li>
                  <li><strong>Preferencias locales:</strong> El idioma, el tema visual y otras preferencias iniciadas por el usuario pueden guardarse en el almacenamiento local del navegador.</li>
                  <li><strong>Cookies analíticas:</strong> Actualmente no utilizamos Google Analytics, píxeles publicitarios ni cookies de terceros para rastrear tu actividad. Si incorporamos una herramienta de analítica, solicitaremos consentimiento antes de activarla.</li>
                </ul>
                <p className="text-[#5B6F86] leading-relaxed dark:text-[#A4B8CD] mt-3">
                  Puedes aceptar, rechazar o configurar las cookies opcionales desde el aviso de cookies. También puedes eliminarlas desde la configuración de tu navegador; deshabilitar las esenciales puede impedir el inicio de sesión o afectar funciones de seguridad.
                </p>
              </div>
            </div>
          </section>

          {/* Derechos del usuario */}
          <section>
            <div className="flex items-start gap-3 mb-4">
              <Bell className="hidden h-6 w-6 shrink-0 text-[#004AAC] dark:text-[#5EC4FF] sm:mt-1 sm:block" />
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-[#0A2138] mb-3 dark:text-white">7. Tus Derechos como Usuario</h2>
                <p className="text-[#5B6F86] leading-relaxed dark:text-[#A4B8CD] mb-3">
                  De acuerdo con las leyes de protección de datos aplicables, tienes los siguientes derechos:
                </p>
                <ul className="list-disc list-inside space-y-2 text-[#5B6F86] dark:text-[#A4B8CD]">
                  <li><strong>Derecho de acceso:</strong> Solicitar una copia de todos los datos personales que tenemos sobre ti.</li>
                  <li><strong>Derecho de rectificación:</strong> Corregir información inexacta o incompleta en tu perfil.</li>
                  <li><strong>Derecho de supresión:</strong> Solicitar la eliminación de tus datos personales (&quot;derecho al olvido&quot;).</li>
                  <li><strong>Derecho de oposición:</strong> Oponerte al procesamiento de tus datos para fines específicos.</li>
                  <li><strong>Derecho de portabilidad:</strong> Recibir tus datos en un formato estructurado y transferirlos a otro servicio.</li>
                  <li><strong>Derecho de limitación:</strong> Restringir el procesamiento de tus datos en ciertas circunstancias.</li>
                  <li><strong>Derecho a retirar consentimiento:</strong> Puedes retirar tu consentimiento en cualquier momento sin afectar la legalidad del procesamiento previo.</li>
                </ul>
                <p className="text-[#5B6F86] leading-relaxed dark:text-[#A4B8CD] mt-3">
                  Para ejercer cualquiera de estos derechos, contáctanos a través de los medios indicados en la sección de contacto. Responderemos a tu solicitud en un plazo máximo de 30 días calendario.
                </p>
              </div>
            </div>
          </section>

          {/* Retención de datos */}
          <section>
            <div className="flex items-start gap-3 mb-4">
              <FileText className="hidden h-6 w-6 shrink-0 text-[#004AAC] dark:text-[#5EC4FF] sm:mt-1 sm:block" />
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-[#0A2138] mb-3 dark:text-white">8. Retención de Datos</h2>
                <p className="text-[#5B6F86] leading-relaxed dark:text-[#A4B8CD] mb-3">
                  Conservamos tu información personal solo durante el tiempo necesario para cumplir con los fines descritos:
                </p>
                <ul className="list-disc list-inside space-y-2 text-[#5B6F86] dark:text-[#A4B8CD]">
                  <li><strong>Cuentas activas:</strong> Mientras mantengas tu cuenta activa en la plataforma.</li>
                  <li><strong>Historial médico:</strong> Hasta 10 años después de tu última cita, según regulaciones sanitarias.</li>
                  <li><strong>Datos de uso:</strong> Hasta 24 meses para fines analíticos y de mejora del servicio.</li>
                  <li><strong>Datos de facturación:</strong> Según lo requerido por las leyes tributarias (generalmente 5-7 años).</li>
                </ul>
              </div>
            </div>
          </section>

          {/* Menores de edad */}
          <section>
            <div className="flex items-start gap-3 mb-4">
              <Shield className="hidden h-6 w-6 shrink-0 text-[#004AAC] dark:text-[#5EC4FF] sm:mt-1 sm:block" />
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-[#0A2138] mb-3 dark:text-white">9. Privacidad de Menores de Edad</h2>
                <p className="text-[#5B6F86] leading-relaxed dark:text-[#A4B8CD]">
                  SaludClick no está diseñado para menores de 18 años. No recopilamos intencionalmente información de menores. Si eres padre/madre o tutor y descubres que tu hijo nos ha proporcionado datos personales sin tu consentimiento, contáctanos inmediatamente para eliminar dicha información. Los menores de edad deben usar la plataforma bajo supervisión y consentimiento de sus padres o tutores legales.
                </p>
              </div>
            </div>
          </section>

          {/* Cambios a la política */}
          <section>
            <div className="flex items-start gap-3 mb-4">
              <Bell className="hidden h-6 w-6 shrink-0 text-[#004AAC] dark:text-[#5EC4FF] sm:mt-1 sm:block" />
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-[#0A2138] mb-3 dark:text-white">10. Cambios a esta Política de Privacidad</h2>
                <p className="text-[#5B6F86] leading-relaxed dark:text-[#A4B8CD] mb-3">
                  Nos reservamos el derecho de actualizar esta política periódicamente para reflejar cambios en nuestras prácticas o por razones legales. Te notificaremos sobre cambios significativos mediante:
                </p>
                <ul className="list-disc list-inside space-y-2 text-[#5B6F86] dark:text-[#A4B8CD]">
                  <li>Un aviso destacado en nuestra plataforma con 30 días de anticipación.</li>
                  <li>Notificación por correo electrónico a la dirección registrada en tu cuenta.</li>
                  <li>Actualización de la fecha de &quot;Última actualización&quot; al inicio de este documento.</li>
                </ul>
                <p className="text-[#5B6F86] leading-relaxed dark:text-[#A4B8CD] mt-3">
                  El uso continuado de la plataforma después de la entrada en vigor de los cambios constituye tu aceptación de la política actualizada.
                </p>
              </div>
            </div>
          </section>

          {/* Contacto */}
          <section>
            <div className="flex items-start gap-3 mb-4">
              <Mail className="hidden h-6 w-6 shrink-0 text-[#004AAC] dark:text-[#5EC4FF] sm:mt-1 sm:block" />
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-[#0A2138] mb-3 dark:text-white">11. Contacto y Consultas</h2>
                <p className="text-[#5B6F86] leading-relaxed dark:text-[#A4B8CD] mb-4">
                  Si tienes preguntas, inquietudes o deseas ejercer tus derechos sobre tus datos personales, no dudes en contactarnos:
                </p>
                <div className="space-y-3 rounded-xl border border-[#DBE7F4] bg-[#E8F2FF] p-6 dark:border-[#16385A] dark:bg-[#0D2C47]">
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-[#004AAC] dark:text-[#5EC4FF]" />
                    <span className="text-[#0A2138] dark:text-[#EAF4FF]">
                      <strong>Email:</strong>{' '}
                      <a href={`mailto:${CONTACT_EMAIL}`} className="text-[#004AAC] hover:underline dark:text-[#5EC4FF]">
                        {CONTACT_EMAIL}
                      </a>
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="w-5 h-5 text-[#004AAC] dark:text-[#5EC4FF]" />
                    <span className="text-[#0A2138] dark:text-[#EAF4FF]">
                      <strong>Teléfono:</strong> {CONTACT_PHONE}
                    </span>
                  </div>
                  <div className="flex items-start gap-3">
                    <FileText className="w-5 h-5 text-[#004AAC] dark:text-[#5EC4FF] mt-1" />
                    <span className="text-[#0A2138] dark:text-[#EAF4FF]">
                      <strong>Dirección:</strong> {CONTACT_CITY}.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Base legal */}
          <section>
            <div className="flex items-start gap-3 mb-4">
              <Shield className="hidden h-6 w-6 shrink-0 text-[#004AAC] dark:text-[#5EC4FF] sm:mt-1 sm:block" />
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-[#0A2138] mb-3 dark:text-white">12. Base Legal del Tratamiento</h2>
                <p className="text-[#5B6F86] leading-relaxed dark:text-[#A4B8CD]">
                  El tratamiento de tus datos personales se fundamenta en las siguientes bases legales:
                </p>
                <ul className="list-disc list-inside space-y-2 text-[#5B6F86] dark:text-[#A4B8CD] mt-3">
                  <li><strong>Consentimiento explícito:</strong> Que otorgas al registrarte y aceptar esta política.</li>
                  <li><strong>Ejecución de contrato:</strong> Para proporcionarte los servicios de agendamiento de citas médicas.</li>
                  <li><strong>Obligación legal:</strong> Cumplimiento de normativas sanitarias y de protección de datos.</li>
                  <li><strong>Interés legítimo:</strong> Para mejorar nuestros servicios y prevenir fraudes.</li>
                </ul>
              </div>
            </div>
          </section>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/terms"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#DBE7F4] px-5 text-sm font-semibold text-[#0A2138] transition hover:border-[#004AAC] hover:text-[#004AAC] dark:border-[#16385A] dark:text-[#EAF4FF] dark:hover:border-[#5EC4FF] dark:hover:text-[#5EC4FF]"
              >
                <FileText className="h-4 w-4" />
                Ver términos y condiciones
              </Link>
              <Link
                href="/register"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#004AAC] px-5 text-sm font-semibold text-white transition hover:bg-[#003A88] dark:bg-[#5EC4FF] dark:text-[#05213F] dark:hover:bg-[#8ED6FF]"
              >
                <Shield className="h-4 w-4" />
                Crear cuenta segura
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
