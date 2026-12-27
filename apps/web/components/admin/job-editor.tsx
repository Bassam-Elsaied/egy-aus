import * as Dialog from '@radix-ui/react-dialog';
import { Briefcase, Pencil, Save, X } from 'lucide-react';
import { FormEvent, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/field';
import { Switch } from '@/components/ui/switch';
import { cairo } from '@/lib/fonts';
import { employmentLabels, suggestedDepartments } from '@/lib/jobs';
import type { EmploymentType, Job } from '@/lib/types';
import styles from '@/styles/products.module.css';

type Props = {
  job?: Job;
  departments: string[];
  saving: boolean;
  error: string;
  dirty: boolean;
  onDirty: () => void;
  onClose: () => void;
  onSave: (job: Omit<Job, 'id' | 'createdAt'> & { id?: string }) => void;
};

const types = Object.keys(employmentLabels) as EmploymentType[];

export function JobEditor({ job, departments, saving, error, dirty, onDirty, onClose, onSave }: Props) {
  const [published, setPublished] = useState(job?.published !== false);
  const [discard, setDiscard] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const departmentOptions = [...new Set([...suggestedDepartments, ...departments])];

  function requestClose() {
    if (saving) return;
    if (dirty) setDiscard(true);
    else onClose();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || discard) return;
    const values = new FormData(event.currentTarget);
    const text = (key: string) => String(values.get(key) ?? '').trim();
    onSave({
      id: job?.id,
      title: text('title'),
      department: text('department'),
      location: text('location'),
      employmentType: text('employmentType') as EmploymentType,
      description: text('description'),
      requirements: text('requirements'),
      published,
    });
  }

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) requestClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content
          className={`${styles.editor} ${cairo.className}`}
          dir="rtl"
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            if (document.activeElement instanceof HTMLElement) opener.current = document.activeElement;
            form.current?.querySelector<HTMLInputElement>('input[name="title"]')?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            opener.current?.focus({ preventScroll: true });
          }}
        >
          <header>
            <Dialog.Title className="flex items-center gap-3 text-xl font-extrabold">
              {job ? <Pencil size={20} /> : <Briefcase size={22} />}
              {job ? 'تعديل الوظيفة' : 'إضافة وظيفة'}
            </Dialog.Title>
            <Dialog.Close className={styles.close} disabled={saving} aria-label="إغلاق">
              <X size={19} />
            </Dialog.Close>
          </header>
          <form ref={form} onSubmit={submit} onChange={() => onDirty()}>
            <div className={styles.scroll}>
              <fieldset className="grid gap-4" disabled={saving}>
                <Field label="المسمى الوظيفي">
                  <Input name="title" defaultValue={job?.title} required minLength={2} maxLength={160} />
                </Field>
                <datalist id="job-departments">
                  {departmentOptions.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
                <div className="grid grid-cols-3 gap-3 max-md:grid-cols-1">
                  <Field label="المجال">
                    <Input
                      name="department"
                      list="job-departments"
                      defaultValue={job?.department}
                      required
                      minLength={2}
                      maxLength={100}
                    />
                  </Field>
                  <Field label="المكان">
                    <Input name="location" defaultValue={job?.location || 'مصر'} required minLength={2} maxLength={120} />
                  </Field>
                  <Field label="نوع الدوام">
                    <select
                      name="employmentType"
                      defaultValue={job?.employmentType || 'FULL_TIME'}
                      className="min-h-11 rounded-2xl border border-line bg-white px-3 py-2.5 font-medium text-ink"
                    >
                      {types.map((type) => (
                        <option key={type} value={type}>
                          {employmentLabels[type]}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
                <Field label="تفاصيل الوظيفة">
                  <Textarea
                    name="description"
                    defaultValue={job?.description}
                    required
                    minLength={10}
                    maxLength={8000}
                    rows={8}
                    className="min-h-40"
                  />
                </Field>
                <Field label="المتطلبات (اختياري)">
                  <Textarea name="requirements" defaultValue={job?.requirements} maxLength={4000} rows={5} />
                </Field>
                <Switch
                  label="ظاهرة في صفحة التوظيف"
                  checked={published}
                  onCheckedChange={(checked) => {
                    setPublished(checked);
                    onDirty();
                  }}
                />
              </fieldset>
            </div>
            <footer>
              {error && (
                <p role="alert" className="w-full text-sm font-bold text-[#7a2e24]">
                  {error}
                </p>
              )}
              <Button type="submit" disabled={saving}>
                <Save size={16} /> {saving ? 'جاري الحفظ…' : 'حفظ'}
              </Button>
              <Button type="button" variant="secondary" disabled={saving} onClick={requestClose}>
                إلغاء
              </Button>
            </footer>
          </form>
          <ConfirmDialog
            open={discard}
            title="تجاهل التعديلات؟"
            description="لو قفلت دلوقتي، هتفقد التعديلات اللي ما اتحفظتش."
            confirmLabel="تجاهل التعديلات"
            onConfirm={onClose}
            onOpenChange={setDiscard}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
