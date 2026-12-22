import { useCallback, useEffect, useMemo, useState } from 'react';
import { Inbox, Loader2, Pencil, Plus, RefreshCw, Save, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { CheckboxField, FormField, inputClass } from '../../components/FormField';
import { Modal } from '../../components/Modal';
import { EmptyState, ErrorState, LoadingState, StatusBanner } from '../../components/States';
import { useToast } from '../../context/ToastContext';
import { api, errorMessage, type AdminResourceItem } from '../../lib/api';
import { cx, isValidHttpUrl, parseLines, splitCommaList } from '../../lib/format';
import type { ResourceConfig, ResourceFieldConfig } from './ResourceConfigs';

type FormState = Record<string, string | boolean>;
type FormErrors = Record<string, string>;

function buildInitialForm(config: ResourceConfig, item: AdminResourceItem | null, nextSortOrder: number): FormState {
  const record = item ? (item as unknown as Record<string, unknown>) : null;
  const form: FormState = {};

  for (const field of config.fields) {
    const value = record ? record[field.key] : undefined;
    if (field.type === 'checkbox') {
      form[field.key] = Boolean(value);
    } else if (field.type === 'list' || field.type === 'lines') {
      const list = Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [];
      form[field.key] = field.type === 'list' ? list.join(', ') : list.join('\n');
    } else if (field.type === 'number') {
      form[field.key] = typeof value === 'number' ? String(value) : '';
    } else {
      form[field.key] = typeof value === 'string' ? value : '';
    }
  }

  if (!item) form.sortOrder = String(nextSortOrder);
  return form;
}

function validateForm(config: ResourceConfig, form: FormState): FormErrors {
  const errors: FormErrors = {};

  for (const field of config.fields) {
    if (field.type === 'checkbox') continue;
    const value = form[field.key];
    const text = typeof value === 'string' ? value.trim() : '';

    if (field.required && text.length === 0) {
      errors[field.key] = `${field.label} is required.`;
      continue;
    }
    if (!text) continue;

    if (field.type === 'number') {
      const num = Number(text);
      if (!Number.isFinite(num) || !Number.isInteger(num)) {
        errors[field.key] = `${field.label} must be a whole number.`;
      } else if (field.min !== undefined && num < field.min) {
        errors[field.key] = `${field.label} must be at least ${field.min}.`;
      } else if (field.max !== undefined && num > field.max) {
        errors[field.key] = `${field.label} must be at most ${field.max}.`;
      }
    } else if (field.url && !isValidHttpUrl(text)) {
      errors[field.key] = `${field.label} must be a valid URL starting with http:// or https://.`;
    }
  }

  return errors;
}

function buildPayload(config: ResourceConfig, form: FormState): Record<string, unknown> {
  const payload: Record<string, unknown> = {};

  for (const field of config.fields) {
    const value = form[field.key];
    switch (field.type) {
      case 'checkbox':
        payload[field.key] = Boolean(value);
        break;
      case 'list':
        payload[field.key] = splitCommaList(String(value ?? ''));
        break;
      case 'lines':
        payload[field.key] = parseLines(String(value ?? ''));
        break;
      case 'number': {
        const text = String(value ?? '').trim();
        payload[field.key] = text === '' ? null : Number(text);
        break;
      }
      default:
        payload[field.key] = String(value ?? '').trim();
    }
  }

  return payload;
}

const sortValue = (item: AdminResourceItem): number => {
  const value = (item as unknown as Record<string, unknown>).sortOrder;
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
};

interface ResourceManagerProps {
  config: ResourceConfig;
  token: string;
  onChanged: () => void;
}

export function ResourceManager({ config, token, onChanged }: ResourceManagerProps) {
  const toast = useToast();

  const [items, setItems] = useState<AdminResourceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminResourceItem | null>(null);
  const [form, setForm] = useState<FormState>({});
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<AdminResourceItem | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(
    async (mode: 'initial' | 'refresh') => {
      if (mode === 'initial') setLoading(true);
      else setRefreshing(true);
      try {
        const { items: list } = await api.listResource<AdminResourceItem>(token, config.key);
        setItems(list);
        setError(null);
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, config.key],
  );

  useEffect(() => {
    void load('initial');
  }, [load]);

  const sorted = useMemo(
    () =>
      [...items].sort((a, b) => sortValue(a) - sortValue(b)),
    [items],
  );

  const openCreate = () => {
    const nextOrder = items.reduce((max, item) => Math.max(max, sortValue(item)), 0) + 1;
    setEditing(null);
    setForm(buildInitialForm(config, null, nextOrder));
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (item: AdminResourceItem) => {
    setEditing(item);
    setForm(buildInitialForm(config, item, 0));
    setFormErrors({});
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditing(null);
  };

  const setField = (key: string, value: string | boolean) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFormErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const handleSave = async () => {
    const errors = validateForm(config, form);
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload = buildPayload(config, form);
    setSaving(true);
    try {
      if (editing) {
        const { item } = await api.updateResource<AdminResourceItem>(token, config.key, editing.id, payload);
        setItems((current) => current.map((existing) => (existing.id === item.id ? item : existing)));
        toast.success(`${config.singular[0]?.toUpperCase() ?? ''}${config.singular.slice(1)} updated.`);
      } else {
        const { item } = await api.createResource<AdminResourceItem>(token, config.key, payload);
        setItems((current) => [...current, item]);
        toast.success(`${config.singular[0]?.toUpperCase() ?? ''}${config.singular.slice(1)} created.`);
      }
      setModalOpen(false);
      setEditing(null);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.deleteResource(token, config.key, deleting.id);
      setItems((current) => current.filter((item) => item.id !== deleting.id));
      toast.success(`${config.singular[0]?.toUpperCase() ?? ''}${config.singular.slice(1)} deleted.`);
      setDeleting(null);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setDeleteBusy(false);
    }
  };

  const renderField = (field: ResourceFieldConfig) => {
    const id = `${config.key}-${field.key}`;
    const value = form[field.key];
    const fieldError = formErrors[field.key];

    if (field.type === 'checkbox') {
      return (
        <div key={field.key} className="sm:col-span-2">
          <CheckboxField
            id={id}
            label={field.label}
            checked={Boolean(value)}
            onChange={(checked) => setField(field.key, checked)}
            hint={field.hint}
            disabled={saving}
          />
        </div>
      );
    }

    const text = String(value ?? '');
    const isWide = field.fullWidth || field.type === 'textarea' || field.type === 'lines';

    return (
      <FormField
        key={field.key}
        id={id}
        label={field.label}
        error={fieldError}
        hint={field.hint}
        required={field.required}
        className={isWide ? 'sm:col-span-2' : undefined}
      >
        {field.type === 'textarea' || field.type === 'lines' ? (
          <textarea
            id={id}
            rows={field.type === 'lines' ? 4 : 3}
            value={text}
            placeholder={field.placeholder}
            maxLength={field.maxLength}
            onChange={(event) => setField(field.key, event.target.value)}
            className={inputClass(Boolean(fieldError))}
            aria-invalid={fieldError ? true : undefined}
            disabled={saving}
          />
        ) : (
          <input
            id={id}
            type="text"
            inputMode={field.type === 'number' ? 'numeric' : undefined}
            value={text}
            placeholder={field.placeholder}
            maxLength={field.maxLength}
            onChange={(event) => setField(field.key, event.target.value)}
            className={inputClass(Boolean(fieldError))}
            aria-invalid={fieldError ? true : undefined}
            disabled={saving}
          />
        )}
      </FormField>
    );
  };

  const deletingInfo = deleting ? config.describe(deleting) : null;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{config.plural}</h2>
          <p className="mt-1 text-sm text-slate-400">{config.description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip-neutral">{items.length} total</span>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => void load('refresh')}
            disabled={loading || refreshing}
          >
            <RefreshCw className={cx('h-3.5 w-3.5', refreshing && 'animate-spin')} aria-hidden="true" />
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
          <button type="button" className="btn-primary btn-sm" onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add {config.singular}
          </button>
        </div>
      </div>

      {error && items.length > 0 && (
        <StatusBanner tone="error" title="Could not refresh from the database" className="mt-4">
          {error}
        </StatusBanner>
      )}

      {loading ? (
        <LoadingState label={`Loading ${config.plural.toLowerCase()}…`} />
      ) : error && items.length === 0 ? (
        <ErrorState
          title={`Could not load ${config.plural.toLowerCase()}`}
          message={error}
          onRetry={() => void load('initial')}
        />
      ) : sorted.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            icon={<Inbox className="h-6 w-6" aria-hidden="true" />}
            title={`No ${config.plural.toLowerCase()} saved yet`}
            description={config.description}
            action={
              <button type="button" className="btn-primary" onClick={openCreate}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add {config.singular}
              </button>
            }
          />
        </div>
      ) : (
        <ul className="mt-5 space-y-3">
          {sorted.map((item, index) => {
            const info = config.describe(item);
            return (
              <li
                key={item.id}
                className="glass-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-slate-500">#{index + 1}</span>
                    <h3 className="text-base font-semibold text-slate-100">{info.title}</h3>
                    {info.badge && <span className="chip-neutral">{info.badge}</span>}
                  </div>
                  {info.subtitle && <p className="mt-1 line-clamp-2 text-sm text-slate-400">{info.subtitle}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => openEdit(item)}
                    aria-label={`Edit ${info.title}`}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn-danger btn-sm"
                    onClick={() => setDeleting(item)}
                    aria-label={`Delete ${info.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        open={modalOpen}
        title={editing ? `Edit ${config.singular}` : `Add ${config.singular}`}
        description={
          editing
            ? 'Changes are saved to the Supabase database when you submit.'
            : `Create a new ${config.singular} in the Supabase database.`
        }
        onClose={closeModal}
        size="xl"
        busy={saving}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={closeModal} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form={`${config.key}-form`} className="btn-primary" disabled={saving}>
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              {saving ? 'Saving…' : editing ? 'Save changes' : `Add ${config.singular}`}
            </button>
          </>
        }
      >
        <form
          id={`${config.key}-form`}
          noValidate
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            void handleSave();
          }}
        >
          {config.fields.map(renderField)}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete ${config.singular}?`}
        message={
          <>
            This permanently deletes{' '}
            <span className="font-semibold text-slate-100">
              {deletingInfo?.title ?? `this ${config.singular}`}
            </span>{' '}
            from the Supabase database. This action cannot be undone.
          </>
        }
        busy={deleteBusy}
        onCancel={() => {
          if (!deleteBusy) setDeleting(null);
        }}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
