import { Eye, EyeOff, KeyRound } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/field';
import { useToast } from '@/components/ui/toast';
import { adminFetch } from '@/lib/admin';

function PasswordField({ name, label }: { name: string; label: string }) {
  const [visible, setVisible] = useState(false);
  const current = name === 'currentPassword';
  return (
    <div className="grid gap-1.5 text-sm font-semibold text-forest">
      <label htmlFor={name}>{label}</label>
      <div className="relative">
        <Input
          id={name}
          name={name}
          dir="ltr"
          type={visible ? 'text' : 'password'}
          autoComplete={current ? 'current-password' : 'new-password'}
          className="w-full pr-12 text-base"
          required
          minLength={current ? 8 : 12}
          maxLength={current ? 200 : 72}
        />
        <button
          type="button"
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-full text-muted hover:text-forest"
          aria-label={`${visible ? 'إخفاء' : 'إظهار'} ${label}`}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}

export function PasswordDialog({ username, onClose }: { username: string; onClose: () => void }) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const fields = new FormData(event.currentTarget);
    const currentPassword = fields.get('currentPassword');
    const newPassword = String(fields.get('newPassword') ?? '');
    if (!newPassword.trim() || Array.from(newPassword).length < 12) return setError('اكتب كلمة مرور من 12 حرف على الأقل.');
    if (new TextEncoder().encode(newPassword).length > 72) return setError('كلمة المرور طويلة جدًا. الحد الأقصى 72 بايت.');
    if (newPassword === currentPassword) return setError('اختار كلمة مرور مختلفة عن كلمة المرور الحالية.');
    if (newPassword !== fields.get('confirmPassword')) return setError('تأكيد كلمة المرور مش مطابق.');

    setSaving(true);
    setError('');
    try {
      await adminFetch('/api/v1/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      toast.push('اتغيّرت كلمة المرور واتقفلت الجلسات التانية.');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تغيير كلمة المرور.');
      setSaving(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => { if (!open && !saving) onClose(); }}
      title="تغيير كلمة المرور"
      description="استخدم 12 حرف على الأقل. بعد التغيير هتفضل مسجّل هنا، وهتخرج من باقي الأجهزة."
    >
      <form method="post" onSubmit={submit} onChange={() => setError('')}>
        <input type="hidden" name="username" autoComplete="username" value={username} />
        <fieldset disabled={saving} className="grid min-w-0 gap-4">
          <PasswordField name="currentPassword" label="كلمة المرور الحالية" />
          <PasswordField name="newPassword" label="كلمة المرور الجديدة" />
          <PasswordField name="confirmPassword" label="تأكيد كلمة المرور الجديدة" />
          {error && <p role="alert" className="text-sm font-bold text-[#7a2e24]">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={saving}>
              <KeyRound size={16} />
              {saving ? 'جارٍ التغيير…' : 'تغيير كلمة المرور'}
            </Button>
            <Button type="button" variant="ghost" onClick={onClose}>إلغاء</Button>
          </div>
        </fieldset>
      </form>
    </Dialog>
  );
}
