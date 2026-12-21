'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpLeft, ShoppingBag, X } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { cairo } from '@/lib/fonts';
import type { Order, Product, SiteContent } from '@/lib/types';
import { money } from '@/lib/utils';
import { SiteImage } from '@/components/ui/site-image';
import { Field, Input, Textarea } from '@/components/ui/field';
import ui from '@/styles/store.module.css';
import { OrderControl } from './order-control';
import { selectedItems, useCart } from './cart-provider';

function whatsappLink(phone: string, order: Order) {
  const digits = phone.replace(/[^\d]/g, '');
  const lines = [
    `طلب ${order.number}`,
    `الاسم: ${order.customerName}`,
    `الهاتف: ${order.phone}`,
    `العنوان: ${order.address}`,
    order.notes ? `ملاحظات: ${order.notes}` : '',
    '',
    ...order.items.map((item) => `${item.name} × ${item.quantity} — ${money(item.lineTotal)}`),
    '',
    `الإجمالي: ${money(order.total)}`,
  ].filter(Boolean);
  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function CartDrawer({ content, products }: { content: SiteContent; products: Product[] }) {
  const cart = useCart();
  const reduce = useReducedMotion();
  const items = selectedItems(products, cart.cart);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<Order | null>(null);
  const [formError, setFormError] = useState('');
  const idempotencyKey = useMemo(() => (typeof crypto !== 'undefined' ? crypto.randomUUID() : String(Date.now())), [saved]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const nextErrors: Record<string, string> = {};
    const customerName = String(data.get('customerName') || '').trim();
    const phone = String(data.get('phone') || '').trim();
    const address = String(data.get('address') || '').trim();
    if (customerName.length < 2) nextErrors.customerName = 'اكتب الاسم.';
    if (!/^\+?[0-9 ()-]{6,28}$/.test(phone)) nextErrors.phone = 'اكتب رقم هاتف صحيح.';
    if (address.length < 6) nextErrors.address = 'اكتب عنوان التوصيل.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSaving(true);
    setFormError('');
    try {
      const response = await fetch('/api/v1/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          phone,
          address,
          notes: String(data.get('notes') || '').trim(),
          idempotencyKey,
          items: items.map((product) => ({ productId: product.id, quantity: cart.cart[product.id] })),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'تعذر حفظ الطلب.');
      setSaved(result);
      cart.clear();
      window.open(whatsappLink(result.whatsapp || content.whatsapp, result), '_blank', 'noopener');
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'تعذر حفظ الطلب.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog.Root open={cart.open} onOpenChange={cart.setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-canopy/50 backdrop-blur-sm" />
        <Dialog.Content className={`${cairo.className} fixed inset-y-0 left-0 z-50 w-[min(490px,100%)] bg-[#faf9f5] text-canopy shadow-2xl`}>
          <Dialog.Description className="sr-only">{content.copy.checkoutHint}</Dialog.Description>
          <AnimatePresence>
            <motion.div
              initial={reduce ? false : { x: -24, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              className="flex h-full flex-col"
            >
              <div className="flex items-center justify-between bg-canopy px-5 py-4 text-white sm:px-7">
                <Dialog.Title className="flex items-center gap-3 text-xl font-bold">
                  <ShoppingBag size={22} aria-hidden /> {content.copy.cartTitle}
                </Dialog.Title>
                <Dialog.Close
                  className="grid size-11 cursor-pointer place-items-center rounded-full border border-white/30 hover:text-sunrise"
                  aria-label={content.copy.cartClose}
                >
                  <X className="size-5" />
                </Dialog.Close>
              </div>
              <div className="flex-1 overflow-auto px-5 py-6 sm:px-7">
                {saved && !items.length ? (
                  <div className="grid gap-3">
                    <p className={ui.label}>
                      {content.copy.orderSaved} {saved.number}
                    </p>
                    <p>{content.copy.checkoutHint}</p>
                    <a
                      className={ui.primary}
                      href={whatsappLink(saved.whatsapp || content.whatsapp, saved)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {content.copy.reopenWhatsapp}
                    </a>
                  </div>
                ) : items.length ? (
                  <div className="grid gap-4">
                    {items.map((product) => (
                      <div key={product.id} className="flex flex-wrap items-center gap-3 border-b border-canopy/15 pb-4">
                        <SiteImage
                          src={product.img}
                          width={76}
                          height={76}
                          alt=""
                          className="size-16 bg-[#eaeaea] object-contain p-1 sm:size-20"
                        />
                        <div className="min-w-28 flex-1">
                          <strong>{product.name}</strong>
                          <p className="mt-1 text-sm text-canopy/75">{money(product.price * cart.cart[product.id])}</p>
                        </div>
                        <OrderControl product={product} copy={content.copy} />
                      </div>
                    ))}
                    <form
                      className="grid gap-4 [&_label]:text-canopy [&_input]:rounded-lg [&_textarea]:min-h-20 [&_textarea]:rounded-lg"
                      onSubmit={submit}
                    >
                      <h3 className="mt-3 text-2xl font-bold">{content.copy.checkoutTitle}</h3>
                      <Field label={content.copy.customerName} error={errors.customerName}>
                        <Input name="customerName" autoComplete="name" required />
                      </Field>
                      <Field label={content.copy.customerPhone} error={errors.phone}>
                        <Input name="phone" type="tel" autoComplete="tel" required />
                      </Field>
                      <Field label={content.copy.customerAddress} error={errors.address}>
                        <Textarea name="address" autoComplete="street-address" required />
                      </Field>
                      <Field label={content.copy.customerNotes}>
                        <Textarea name="notes" />
                      </Field>
                      <p className="text-sm text-muted">{content.copy.checkoutHint}</p>
                      {formError ? <p className="text-sm font-bold text-[#7a2e24]">{formError}</p> : null}
                      <button type="submit" className={ui.primary} disabled={saving}>
                        {saving ? 'جارٍ حفظ الطلب…' : content.copy.checkoutSubmit}
                        <ArrowUpLeft aria-hidden size={18} />
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className="grid h-full content-center justify-items-center gap-5 text-center">
                    <ShoppingBag size={44} strokeWidth={1.3} aria-hidden />
                    <p className="text-lg">{content.copy.cartEmpty}</p>
                    <Dialog.Close asChild>
                      <a className={ui.primary} href="/#shop">
                        {content.heroButton}
                      </a>
                    </Dialog.Close>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-t border-canopy/20 px-5 py-5 font-bold sm:px-7">
                {content.copy.cartTotal}
                <span>{money(cart.total)}</span>
              </div>
            </motion.div>
          </AnimatePresence>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
