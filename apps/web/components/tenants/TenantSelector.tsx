'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import {
  deactivateTenant,
  getTenantContext,
  getTenants,
  type CreatedTenant,
  type TenantContext,
  type TenantOption,
} from '../../services/tenants.service';
import { ConfirmProviderAction } from '../providers/ConfirmProviderAction';
import { Button } from '../ui/Button';
import { FeedbackMessages, useFeedback } from '../ui/Feedback';
import panelHeadingStyles from '../ui/PanelHeading.module.css';
import tenantCardStyles from './TenantCards.module.css';

type OwnerCreationForm = {
  ownerName: string;
  ownerEmail: string;
  ownerPassword: string;
  confirmOwnerPassword: string;
};

const emptyOwnerForm: OwnerCreationForm = {
  ownerName: '',
  ownerEmail: '',
  ownerPassword: '',
  confirmOwnerPassword: '',
};

function PasswordVisibilityButton({
  visible,
  onClick,
  field,
}: {
  visible: boolean;
  onClick: () => void;
  field: string;
}) {
  const label = `${visible ? 'Ocultar' : 'Mostrar'} ${field}`;
  return (
    <button
      aria-label={label}
      className="absolute inset-y-0 right-0 grid w-11 place-items-center text-teal transition hover:text-violet"
      onClick={onClick}
      title={label}
      type="button"
    >
      <svg
        aria-hidden="true"
        fill="none"
        height="20"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        viewBox="0 0 24 24"
        width="20"
      >
        {visible ? (
          <>
            <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
            <circle cx="12" cy="12" r="2.5" />
          </>
        ) : (
          <>
            <path d="m3 3 18 18" />
            <path d="M10.6 6.2A10.8 10.8 0 0 1 12 6c6.5 0 10 6 10 6a18 18 0 0 1-3 3.8" />
            <path d="M6.2 6.2C3.6 8 2 12 2 12s3.5 6 10 6c1.3 0 2.5-.2 3.5-.6" />
            <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
          </>
        )}
      </svg>
    </button>
  );
}

export function TenantSelector({
  revision,
  createdTenant,
}: {
  revision?: string;
  createdTenant?: CreatedTenant | null;
}) {
  const { user, selectTenant } = useAuth();
  const feedback = useFeedback();
  const [tenants, setTenants] = useState<TenantOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isChanging, setIsChanging] = useState(false);
  const [changingTenantId, setChangingTenantId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [deactivating, setDeactivating] = useState<TenantOption | null>(null);
  const [companyContext, setCompanyContext] = useState<TenantContext>();
  const [ownerError, setOwnerError] = useState('');
  const [ownerDialogTenant, setOwnerDialogTenant] =
    useState<TenantOption | null>(null);
  const [ownerForm, setOwnerForm] = useState<OwnerCreationForm>(emptyOwnerForm);
  const [showOwnerPassword, setShowOwnerPassword] = useState(false);
  const [showOwnerPasswordConfirmation, setShowOwnerPasswordConfirmation] =
    useState(false);
  const ownerDialog = useRef<HTMLDialogElement>(null);
  const isPlatform = user?.scope === 'platform';

  useEffect(() => {
    const dialog = ownerDialog.current;
    if (ownerDialogTenant && dialog && !dialog.open) dialog.showModal();
    else if (!ownerDialogTenant && dialog?.open) dialog.close();
  }, [ownerDialogTenant]);

  useEffect(() => {
    if (
      user?.scope !== 'tenant' ||
      !user.tenant?.id ||
      !user.permissions.includes('empresa_contexto.ver')
    )
      return;
    let active = true;
    getTenantContext()
      .then((context) => {
        if (active) {
          setCompanyContext(context);
          setOwnerError('');
        }
      })
      .catch((error: unknown) => {
        if (active)
          setOwnerError(
            error instanceof Error
              ? error.message
              : 'No fue posible cargar el propietario.',
          );
      });
    return () => {
      active = false;
    };
  }, [user?.scope, user?.tenant?.id, user?.permissions]);

  useEffect(() => {
    if (!isPlatform || !user?.isDeveloper) return;
    let active = true;
    getTenants()
      .then((items) => {
        if (!active) return;
        setTenants(items.filter((item) => item.status === 'activo'));
        setLoadError('');
      })
      .catch((error: unknown) => {
        if (active)
          setLoadError(
            error instanceof Error
              ? error.message
              : 'No fue posible cargar las empresas.',
          );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isPlatform, user?.id, user?.isDeveloper, revision, attempt]);

  async function changeCompany(tenantId: string | null) {
    if (isChanging || (tenantId !== null && !tenantId)) return;
    setIsChanging(true);
    setChangingTenantId(tenantId);
    setActionError('');
    setNotice('');
    try {
      await selectTenant(tenantId);
      setNotice(
        tenantId
          ? 'Te uniste a la empresa correctamente.'
          : 'Saliste de la empresa. Estás en tu sesión de Desarrollador.',
      );
      if (!tenantId) setIsLoading(true);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'No fue posible cambiar de empresa. Inténtalo de nuevo.';
      if (
        /debes salir de la empresa actual antes de ingresar a otra/i.test(
          message,
        )
      ) {
        setActionError('');
        feedback.guide(
          'Tu sesión sigue vinculada a una empresa activa en otro navegador. Para unirte a otra, primero sal de la empresa actual desde ese navegador y luego vuelve a intentarlo. Esta sesión no cambió de empresa.',
          'Ya tienes una empresa activa',
          'warning',
        );
      } else {
        setActionError(message);
      }
    } finally {
      setIsChanging(false);
      setChangingTenantId(null);
    }
  }

  function openOwnerDialog(tenant: TenantOption) {
    setOwnerForm(emptyOwnerForm);
    setShowOwnerPassword(false);
    setShowOwnerPasswordConfirmation(false);
    setOwnerDialogTenant(tenant);
  }

  function closeOwnerDialog() {
    setOwnerDialogTenant(null);
    setOwnerForm(emptyOwnerForm);
  }

  if (!user) return null;

  if (
    user.scope === 'tenant' &&
    user.tenant &&
    (user.isDeveloper ||
      user.role.trim().toLocaleLowerCase('es') === 'administrador')
  ) {
    const company = tenants.find((tenant) => tenant.id === user.tenant?.id);
    const created = createdTenant?.id === user.tenant.id ? createdTenant : null;
    const context =
      companyContext?.id === user.tenant.id ? companyContext : undefined;
    const owner = context?.owner ?? created?.administrator;
    return (
      <>
        <FeedbackMessages feedback={feedback} />
        <section
          className={tenantCardStyles.activeCard}
          aria-label="Empresa activa"
        >
          <div className={tenantCardStyles.activeIdentity}>
            <span
              className={tenantCardStyles.activeMonogram}
              aria-hidden="true"
            >
              {user.tenant.name.trim().charAt(0).toLocaleUpperCase('es-CO')}
            </span>
            <div className="min-w-0">
              <div className={tenantCardStyles.activeTitle}>
                <h2 className={tenantCardStyles.activeName}>
                  {user.tenant.name}
                </h2>
                <span className={tenantCardStyles.activeStatus}>
                  Empresa activa
                </span>
                <span className={tenantCardStyles.activeRole}>{user.role}</span>
              </div>
              <p className={tenantCardStyles.activeDescription}>
                Tienes acceso como {user.role}.
                {user.isDeveloper &&
                  ' Puedes salir cuando quieras para elegir otra empresa.'}
              </p>
              {notice && (
                <p role="status" className="mt-2 text-sm text-muted">
                  {notice}
                </p>
              )}
              {actionError && (
                <p role="alert" className="mt-2 text-sm text-red-700">
                  {actionError}
                </p>
              )}
            </div>
          </div>
          <div className={tenantCardStyles.activeActions}>
            <Link href="/dashboard" className={tenantCardStyles.dashboardLink}>
              Ir al Panel principal <span aria-hidden="true">→</span>
            </Link>
            {user.isDeveloper && (
              <Button
                type="button"
                variant="secondary"
                disabled={isChanging}
                onClick={() => void changeCompany(null)}
              >
                {isChanging ? 'Saliendo…' : 'Salir de la empresa'}
              </Button>
            )}
          </div>
        </section>
        <section
          className={tenantCardStyles.ownerCard}
          aria-label="Información del propietario"
        >
          <h2 className={tenantCardStyles.ownerTitle}>
            Información del propietario
          </h2>
          <dl className={tenantCardStyles.ownerDetails}>
            <div>
              <dt>Nombre del propietario</dt>
              <dd>
                {owner
                  ? [owner.name, 'lastName' in owner ? owner.lastName : null]
                      .filter(Boolean)
                      .join(' ')
                      .trim() || 'No disponible'
                  : 'No disponible'}
              </dd>
            </div>
            <div>
              <dt>Correo del propietario</dt>
              <dd>{owner?.email || 'No disponible'}</dd>
            </div>
            <div>
              <dt>NIT de la empresa</dt>
              <dd>
                {context?.nit ??
                  created?.nit ??
                  company?.nit ??
                  'No disponible'}
              </dd>
            </div>
          </dl>
          {ownerError && <p role="alert">{ownerError}</p>}
          {context &&
            !created &&
            (!context.owner?.name || !context.owner?.email) && (
              <p className="mt-4 text-sm text-muted">
                Comunícate con el desarrollador para que agregue la información
                del propietario.
              </p>
            )}
        </section>
      </>
    );
  }

  if (!user.isDeveloper) return null;

  return (
    <section className="module-panel" aria-label="Mi empresa">
      <FeedbackMessages feedback={feedback} />
      <div className={`module-panel__heading ${panelHeadingStyles.heading}`}>
        <h2 className="text-xl font-bold">Mi empresa</h2>
        <p className="mt-1 text-sm text-muted">
          Consulta o selecciona la empresa en la que vas a trabajar.
        </p>
      </div>
      <div className="module-panel__content">
        {notice ? (
          <p className="mt-3 text-sm text-muted" role="status">
            {notice}
          </p>
        ) : null}
        {actionError ? (
          <p
            className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800"
            role="alert"
          >
            {actionError}
          </p>
        ) : null}
        <div className="mt-4 grid gap-4">
          {isLoading ? (
            <p role="status" className="text-sm text-muted">
              Cargando empresas…
            </p>
          ) : loadError ? (
            <div>
              <p role="alert" className="mb-3 text-sm text-red-800">
                {loadError}
              </p>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setIsLoading(true);
                  setAttempt((current) => current + 1);
                }}
              >
                Reintentar
              </Button>
            </div>
          ) : tenants.length === 0 ? (
            <p className="rounded-xl bg-beige p-4 text-sm text-muted">
              No hay empresas disponibles. Crea una empresa para poder
              seleccionarla.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {tenants.map((tenant) => (
                <article
                  key={tenant.id}
                  aria-label={`Empresa ${tenant.name}`}
                  className={tenantCardStyles.card}
                >
                  <div className={tenantCardStyles.identity}>
                    <span
                      className={tenantCardStyles.monogram}
                      aria-hidden="true"
                    >
                      {tenant.name.trim().charAt(0).toLocaleUpperCase('es-CO')}
                    </span>
                    <div className="min-w-0">
                      <h3 className={tenantCardStyles.name}>{tenant.name}</h3>
                      <span className={tenantCardStyles.status}>Activa</span>
                    </div>
                  </div>
                  <dl className={tenantCardStyles.details}>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                      NIT
                    </dt>
                    <dd className="mt-1 break-all text-sm font-semibold">
                      {tenant.nit}
                    </dd>
                    <div className="mt-4 grid gap-2 rounded-xl border border-sky-blue bg-white/70 p-3">
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                          Nombre del propietario
                        </dt>
                        <dd className="mt-1 break-words text-sm font-semibold">
                          {tenant.owner
                            ? [tenant.owner.name, tenant.owner.lastName]
                                .filter(Boolean)
                                .join(' ')
                                .trim() || 'No disponible'
                            : 'No disponible'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                          Correo del propietario
                        </dt>
                        <dd className="mt-1 break-all text-sm font-semibold">
                          {tenant.owner?.email || 'No disponible'}
                        </dd>
                      </div>
                      {user.permissions.includes('empresas.editar') &&
                        (!tenant.owner?.name || !tenant.owner?.email) && (
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => openOwnerDialog(tenant)}
                          >
                            Agregar propietario
                          </Button>
                        )}
                    </div>
                  </dl>
                  <div className={tenantCardStyles.actions}>
                    {user.permissions.includes('empresas.desactivar') && (
                      <Button
                        type="button"
                        variant="ghost"
                        disabled={isChanging}
                        aria-label={`Desactivar ${tenant.name}`}
                        onClick={() => setDeactivating(tenant)}
                      >
                        Desactivar
                      </Button>
                    )}
                    <Button
                      type="button"
                      disabled={isChanging}
                      aria-label={`Unirme a ${tenant.name}`}
                      onClick={() => void changeCompany(tenant.id)}
                    >
                      {changingTenantId === tenant.id
                        ? 'Uniéndome…'
                        : 'Unirme a la empresa'}
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
        {deactivating && (
          <ConfirmProviderAction
            title="Desactivar empresa"
            description={`¿Desactivar ${deactivating.name}? Sus usuarios no podrán acceder a la empresa y no podrá seleccionarse. No hay una opción de reactivación disponible en la aplicación.`}
            confirmationText="DESACTIVAR"
            action={() => deactivateTenant(deactivating.id)}
            onClose={() => setDeactivating(null)}
            onSaved={() => {
              setNotice('La empresa se desactivó correctamente.');
              setDeactivating(null);
              setIsLoading(true);
              setAttempt((value) => value + 1);
            }}
          />
        )}
        <dialog
          ref={ownerDialog}
          aria-labelledby="owner-dialog-title"
          aria-modal="true"
          className="m-auto max-h-[calc(100dvh-2rem)] w-11/12 max-w-3xl overflow-y-auto rounded-2xl border border-sky-blue bg-white p-0 text-navy shadow-2xl backdrop:bg-navy/60"
          onCancel={(event) => {
            event.preventDefault();
            closeOwnerDialog();
          }}
        >
          <div
            className={`flex items-start justify-between gap-4 border-b border-sky-blue p-5 sm:p-6 ${panelHeadingStyles.heading}`}
          >
            <div>
              <p className="text-sm font-semibold uppercase tracking-[.16em] text-muted">
                Administración de plataforma
              </p>
              <h2 className="mt-1 text-2xl font-bold" id="owner-dialog-title">
                Agregar propietario
              </h2>
              <p className="mt-1 text-sm text-muted">
                Completa la información de acceso del propietario para{' '}
                {ownerDialogTenant?.name}.
              </p>
            </div>
            <Button
              aria-label="Cerrar formulario"
              className="px-3 text-xl leading-none"
              onClick={closeOwnerDialog}
              type="button"
              variant="ghost"
            >
              ×
            </Button>
          </div>
          <form
            className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6"
            noValidate
            onSubmit={(event) => event.preventDefault()}
          >
            <label className="grid gap-2 text-sm font-semibold">
              Nombre del propietario
              <input
                autoComplete="name"
                className="w-full rounded-xl border border-sky-blue bg-white px-3 py-2 font-normal outline-none focus:border-teal focus:ring-2 focus:ring-sky-blue"
                maxLength={120}
                minLength={2}
                name="ownerName"
                placeholder="Ej. Ana García"
                required
                value={ownerForm.ownerName}
                onChange={(event) =>
                  setOwnerForm((current) => ({
                    ...current,
                    ownerName: event.target.value,
                  }))
                }
              />
            </label>
            <label className="grid gap-2 text-sm font-semibold">
              Correo del propietario
              <input
                autoComplete="email"
                className="w-full rounded-xl border border-sky-blue bg-white px-3 py-2 font-normal outline-none focus:border-teal focus:ring-2 focus:ring-sky-blue"
                maxLength={150}
                name="ownerEmail"
                placeholder="Ej. ana@ejemplo.com"
                required
                type="email"
                value={ownerForm.ownerEmail}
                onChange={(event) =>
                  setOwnerForm((current) => ({
                    ...current,
                    ownerEmail: event.target.value,
                  }))
                }
              />
            </label>
            <label className="grid gap-2 text-sm font-semibold">
              Contraseña inicial del propietario
              <span className="relative block">
                <input
                  autoComplete="new-password"
                  className="w-full rounded-xl border border-sky-blue bg-white px-3 py-2 pr-12 font-normal outline-none focus:border-teal focus:ring-2 focus:ring-sky-blue"
                  maxLength={128}
                  minLength={8}
                  name="ownerPassword"
                  placeholder="8 a 128 caracteres, con mayúscula, número y símbolo"
                  required
                  type={showOwnerPassword ? 'text' : 'password'}
                  value={ownerForm.ownerPassword}
                  onChange={(event) =>
                    setOwnerForm((current) => ({
                      ...current,
                      ownerPassword: event.target.value,
                    }))
                  }
                />
                <PasswordVisibilityButton
                  field="contraseña del propietario"
                  onClick={() => setShowOwnerPassword((visible) => !visible)}
                  visible={showOwnerPassword}
                />
              </span>
            </label>
            <label className="grid gap-2 text-sm font-semibold">
              Confirmar contraseña del propietario
              <span className="relative block">
                <input
                  autoComplete="new-password"
                  className="w-full rounded-xl border border-sky-blue bg-white px-3 py-2 pr-12 font-normal outline-none focus:border-teal focus:ring-2 focus:ring-sky-blue"
                  maxLength={128}
                  minLength={8}
                  name="confirmOwnerPassword"
                  placeholder="Repite la contraseña"
                  required
                  type={showOwnerPasswordConfirmation ? 'text' : 'password'}
                  value={ownerForm.confirmOwnerPassword}
                  onChange={(event) =>
                    setOwnerForm((current) => ({
                      ...current,
                      confirmOwnerPassword: event.target.value,
                    }))
                  }
                />
                <PasswordVisibilityButton
                  field="confirmación de contraseña"
                  onClick={() =>
                    setShowOwnerPasswordConfirmation((visible) => !visible)
                  }
                  visible={showOwnerPasswordConfirmation}
                />
              </span>
            </label>
            <div className="flex flex-wrap justify-end gap-3 border-t border-sky-blue pt-4 sm:col-span-2">
              <Button
                type="button"
                variant="secondary"
                onClick={closeOwnerDialog}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                disabled
                title="La creación del propietario aún no está disponible desde el servicio actual."
              >
                Guardar propietario
              </Button>
            </div>
          </form>
        </dialog>
      </div>
    </section>
  );
}
