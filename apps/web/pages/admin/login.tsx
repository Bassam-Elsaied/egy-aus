import Head from 'next/head';
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/router';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { Sprout } from 'lucide-react';
import styles from '@/styles/admin.module.css';

export default function AdminLogin() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError('');
    try {
      const csrfResponse = await fetch('/api/v1/auth/csrf', { credentials: 'include' });
      const csrf = await csrfResponse.json();
      const response = await fetch('/api/v1/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf.csrfToken },
        body: JSON.stringify({ username: form.get('username'), password: form.get('password') }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'تعذر تسجيل الدخول.');
      await router.replace('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول.');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Head>
        <title>دخول لوحة الإدارة</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <main className={`${styles.shell} grid place-items-center`}>
        <form onSubmit={submit} className={`${styles.panel} grid w-full max-w-[410px] grid-cols-1 gap-5`}>
          <div className={styles.brand}>
            <span>
              <Sprout size={23} />
            </span>
            <div>
              <strong dir="ltr">EgyAus</strong>
              <h1 className="text-sm font-bold text-muted">دخول لوحة الإدارة</h1>
            </div>
          </div>
          <Field label="اسم المستخدم">
            <Input name="username" autoComplete="username" required />
          </Field>
          <Field label="كلمة السر">
            <Input name="password" type="password" autoComplete="current-password" required minLength={8} />
          </Field>
          {error ? (
            <p role="alert" className="font-bold text-[#7a2e24]">
              {error}
            </p>
          ) : null}
          <Button type="submit" disabled={pending}>
            {pending ? 'جاري الدخول…' : 'دخول'}
          </Button>
        </form>
      </main>
    </>
  );
}
