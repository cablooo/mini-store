import { DELIVERY_OPTIONS, PROMO_CODES, computeTotals, formatPrice, normalizePromo } from '@shared/pricing';
import type { DeliveryId } from '@shared/types';
import { ArrowLeft, Check, CreditCard, Lock, Tag } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { ProductImage } from '../components/ProductImage';
import { Button, Empty, Field, Price } from '../components/ui';
import { cardBrand, expiryValid, formatCardNumber, formatExpiry, luhnValid } from '../lib/card';
import { cx, fieldClass } from '../lib/cx';
import { errorMessage } from '../lib/errors';
import { useCart } from '../lib/useCart';

type Step = 0 | 1 | 2;
const STEPS = ['Details', 'Delivery', 'Payment'] as const;

const EMPTY_FORM = {
  name: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  postalCode: '',
  cardNumber: '',
  expiry: '',
  cvc: '',
  cardName: '',
};
type Form = typeof EMPTY_FORM;
type Errors = Partial<Record<keyof Form, string>>;

function validateDetails(f: Form): Errors {
  const e: Errors = {};
  if (f.name.trim().length < 2) e.name = 'Please enter your full name.';
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = 'Enter a valid email address.';
  if (f.phone.replace(/\D/g, '').length < 7) e.phone = 'Enter a phone number we can reach you on.';
  if (f.address.trim().length < 4) e.address = 'Enter your street address.';
  if (f.city.trim().length < 2) e.city = 'Enter your city.';
  if (f.postalCode.trim().length < 3) e.postalCode = 'Enter your postal code.';
  return e;
}

function validatePayment(f: Form): Errors {
  const e: Errors = {};
  if (!luhnValid(f.cardNumber)) e.cardNumber = 'That card number doesn’t look right.';
  if (!expiryValid(f.expiry)) e.expiry = 'Use MM/YY, in the future.';
  if (!/^\d{3,4}$/.test(f.cvc)) e.cvc = '3 or 4 digits.';
  if (f.cardName.trim().length < 2) e.cardName = 'Name as shown on the card.';
  return e;
}

export default function Checkout() {
  const cart = useCart();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>(0);
  const [form, setForm] = useState<Form>(EMPTY_FORM);
  const [errors, setErrors] = useState<Errors>({});
  const [delivery, setDelivery] = useState<DeliveryId>('standard');
  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState<string | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const totals = computeTotals(cart.items, delivery, promo);

  const bind = (key: keyof Form, format?: (v: string) => string) => ({
    value: form[key],
    error: errors[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = format ? format(e.target.value) : e.target.value;
      setForm((f) => ({ ...f, [key]: value }));
      if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
    },
  });

  function applyPromo() {
    const code = normalizePromo(promoInput);
    if (code) {
      setPromo(code);
      setPromoError(null);
    } else {
      setPromoError('That code isn’t valid.');
    }
  }

  function next(e: FormEvent) {
    e.preventDefault();
    if (step === 0) {
      const found = validateDetails(form);
      setErrors(found);
      if (Object.keys(found).length === 0) setStep(1);
    } else if (step === 1) {
      setStep(2);
    } else {
      void placeOrder();
    }
  }

  async function placeOrder() {
    const found = validatePayment(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const order = await api.placeOrder({
        items: cart.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        customer: { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() },
        shipping: { address: form.address.trim(), city: form.city.trim(), postalCode: form.postalCode.trim() },
        delivery,
        promoCode: promo ?? undefined,
        payment: { brand: cardBrand(form.cardNumber), last4: form.cardNumber.replace(/\D/g, '').slice(-4) },
      });
      cart.clear();
      sessionStorage.setItem('kiln.lastOrder', JSON.stringify(order));
      navigate(`/order/${order.number}`, { replace: true });
    } catch (err) {
      setSubmitError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-20">
        <Empty title="Your cart is empty.">
          <Link to="/" className="text-cobalt hover:underline">
            Browse the collection
          </Link>
        </Empty>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-5 pt-10 lg:px-8">
      <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm text-umber hover:text-ink">
        <ArrowLeft className="size-4" /> Continue shopping
      </Link>
      <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <h1 className="font-serif text-4xl leading-none font-[400] tracking-[-0.025em] md:text-5xl">Checkout</h1>

          <ol className="mt-8 flex items-center gap-3">
            {STEPS.map((label, i) => (
              <li key={label} className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={i > step}
                  onClick={() => setStep(i as Step)}
                  className={cx(
                    'flex items-center gap-2 text-sm transition',
                    i === step ? 'text-ink' : i < step ? 'text-celadon hover:text-ink' : 'text-umber/60',
                  )}
                >
                  <span
                    className={cx(
                      'grid size-7 place-items-center rounded-full border font-mono text-xs',
                      i === step && 'border-ink bg-ink text-paper',
                      i < step && 'border-celadon',
                      i > step && 'border-line',
                    )}
                  >
                    {i < step ? <Check className="size-3.5" /> : i + 1}
                  </span>
                  {label}
                </button>
                {i < STEPS.length - 1 && <span className="h-px w-8 bg-line" />}
              </li>
            ))}
          </ol>

          <form onSubmit={next} noValidate className="mt-10 space-y-8">
            {step === 0 && (
              <div className="animate-rise space-y-8">
                <fieldset className="grid gap-5 sm:grid-cols-2">
                  <legend className="mb-5 font-serif text-3xl font-[400] tracking-[-0.02em]">Contact</legend>
                  <Field label="Full name" autoComplete="name" className="sm:col-span-2" {...bind('name')} />
                  <Field label="Email" type="email" autoComplete="email" {...bind('email')} />
                  <Field label="Phone" type="tel" autoComplete="tel" placeholder="+966 5x xxx xxxx" {...bind('phone')} />
                </fieldset>
                <fieldset className="grid gap-5 sm:grid-cols-2">
                  <legend className="mb-5 font-serif text-3xl font-[400] tracking-[-0.02em]">Shipping address</legend>
                  <Field label="Street address" autoComplete="street-address" className="sm:col-span-2" {...bind('address')} />
                  <Field label="City" autoComplete="address-level2" {...bind('city')} />
                  <Field label="Postal code" autoComplete="postal-code" {...bind('postalCode')} />
                </fieldset>
              </div>
            )}

            {step === 1 && (
              <fieldset className="animate-rise space-y-3">
                <legend className="mb-5 font-serif text-3xl font-[400] tracking-[-0.02em]">Delivery</legend>
                {(Object.keys(DELIVERY_OPTIONS) as DeliveryId[]).map((id) => {
                  const opt = DELIVERY_OPTIONS[id];
                  const price = computeTotals(cart.items, id, promo).shipping;
                  return (
                    <label
                      key={id}
                      className={cx(
                        'flex cursor-pointer items-center gap-4 rounded-2xl border p-5 transition',
                        delivery === id ? 'border-ink bg-shell ring-1 ring-ink' : 'border-line bg-shell hover:border-umber',
                      )}
                    >
                      <input
                        type="radio"
                        name="delivery"
                        value={id}
                        checked={delivery === id}
                        onChange={() => setDelivery(id)}
                        className="size-4 accent-[var(--color-ink)]"
                      />
                      <span className="flex-1">
                        <span className="block font-medium">{opt.label}</span>
                        <span className="text-sm text-umber">{opt.eta}</span>
                      </span>
                      <span className="font-mono text-sm">{price === 0 ? 'Free' : formatPrice(price)}</span>
                    </label>
                  );
                })}
                <p className="pt-2 text-sm text-umber">
                  Shipping to {form.address}, {form.city} {form.postalCode}.{' '}
                  <button type="button" className="text-cobalt hover:underline" onClick={() => setStep(0)}>
                    Change
                  </button>
                </p>
              </fieldset>
            )}

            {step === 2 && (
              <fieldset className="animate-rise grid gap-5 sm:grid-cols-2">
                <legend className="mb-2 flex w-full items-center justify-between font-serif text-3xl font-[400] tracking-[-0.02em]">Payment</legend>
                <div className="flex items-start gap-3 rounded-xl border border-line bg-sand/60 p-4 text-sm text-ink sm:col-span-2">
                  <CreditCard className="mt-0.5 size-4 shrink-0" />
                  <p>
                    Payments are simulated — no card is charged and the number never leaves your browser.{' '}
                    <button
                      type="button"
                      className="underline underline-offset-2 hover:text-ink"
                      onClick={() =>
                        setForm((f) => ({ ...f, cardNumber: '4242 4242 4242 4242', expiry: '12/30', cvc: '123', cardName: f.name || 'Test Buyer' }))
                      }
                    >
                      Use a test card
                    </button>
                  </p>
                </div>
                <Field
                  label={`Card number${form.cardNumber ? ` · ${cardBrand(form.cardNumber)}` : ''}`}
                  inputMode="numeric"
                  autoComplete="cc-number"
                  placeholder="1234 5678 9012 3456"
                  className="sm:col-span-2"
                  {...bind('cardNumber', formatCardNumber)}
                />
                <Field label="Expiry" inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY" {...bind('expiry', formatExpiry)} />
                <Field
                  label="CVC"
                  inputMode="numeric"
                  autoComplete="cc-csc"
                  placeholder="123"
                  {...bind('cvc', (v) => v.replace(/\D/g, '').slice(0, 4))}
                />
                <Field label="Name on card" autoComplete="cc-name" className="sm:col-span-2" {...bind('cardName')} />
              </fieldset>
            )}

            {submitError && <p className="rounded-xl border border-oxide/30 bg-oxide/10 px-4 py-3 text-sm text-oxide">{submitError}</p>}

            <div className="flex items-center justify-between gap-4 border-t border-line pt-6">
              {step > 0 ? (
                <Button type="button" variant="ghost" onClick={() => setStep((s) => (s - 1) as Step)}>
                  Back
                </Button>
              ) : (
                <span />
              )}
              <Button type="submit" size="lg" loading={submitting}>
                {step === 2 ? (
                  <>
                    <Lock className="size-4" /> Pay {formatPrice(totals.total)}
                  </>
                ) : (
                  `Continue to ${STEPS[step + 1].toLowerCase()}`
                )}
              </Button>
            </div>
          </form>
        </div>

        {/* Summary */}
        <aside className="h-fit rounded-3xl border border-line bg-shell p-6 lg:sticky lg:top-24">
          <h2 className="label mb-5">Order summary</h2>
          <ul className="space-y-4">
            {cart.items.map((i) => (
              <li key={i.productId} className="flex items-center gap-4">
                <div className="relative shrink-0">
                  <ProductImage art={i.art} seed={i.slug} className="h-[70px] w-14 rounded-md" />
                  <span className="absolute -end-2 -top-2 grid size-5 place-items-center rounded-full bg-ink font-mono text-[11px] text-paper">
                    {i.quantity}
                  </span>
                </div>
                <span className="flex-1 truncate text-sm">{i.name}</span>
                <Price amount={i.price * i.quantity} className="text-sm" />
              </li>
            ))}
          </ul>

          <div className="mt-6 border-t border-line pt-5">
            {promo ? (
              <div className="flex items-center justify-between rounded-xl bg-celadon/10 px-4 py-3 text-sm text-celadon">
                <span className="inline-flex items-center gap-2">
                  <Tag className="size-4" /> <b className="font-mono">{promo}</b> — {PROMO_CODES[promo].description}
                </span>
                <button className="text-umber hover:text-ink" onClick={() => setPromo(null)}>
                  Remove
                </button>
              </div>
            ) : (
              <div>
                <div className="flex gap-2">
                  <input
                    value={promoInput}
                    onChange={(e) => {
                      setPromoInput(e.target.value);
                      setPromoError(null);
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), applyPromo())}
                    placeholder="Promo code"
                    aria-label="Promo code"
                    className={cx(fieldClass, 'font-mono uppercase placeholder:normal-case')}
                  />
                  <Button variant="outline" onClick={applyPromo} disabled={!promoInput.trim()}>
                    Apply
                  </Button>
                </div>
                {promoError && <p className="mt-2 text-sm text-oxide">{promoError}</p>}
              </div>
            )}
          </div>

          <dl className="mt-5 space-y-2.5 border-t border-line pt-5 text-sm">
            <div className="flex justify-between">
              <dt className="text-umber">Subtotal</dt>
              <dd>
                <Price amount={totals.subtotal} />
              </dd>
            </div>
            {totals.discount > 0 && (
              <div className="flex justify-between text-celadon">
                <dt>Discount</dt>
                <dd className="font-mono">−{formatPrice(totals.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-umber">Shipping · {DELIVERY_OPTIONS[delivery].label}</dt>
              <dd className="font-mono">{totals.shipping === 0 ? 'Free' : formatPrice(totals.shipping)}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-line pt-4">
              <dt className="font-serif text-2xl font-[400]">Total</dt>
              <dd>
                <Price amount={totals.total} className="text-xl" />
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
