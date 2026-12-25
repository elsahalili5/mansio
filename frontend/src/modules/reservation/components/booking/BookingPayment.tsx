import { useState } from 'react'
import { ArrowLeft, Lock } from 'lucide-react'
import {
  Elements,
  CardNumberElement,
  CardExpiryElement,
  CardCvcElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js'
import { Button } from '#/components/Button'
import { stripePromise } from '#/lib/stripe'

interface Props {
  clientSecret: string
  total: number
  onBack: () => void
  onPay: (paymentIntentId: string) => void
  isPaying: boolean
}

const stripeStyle = {
  style: {
    base: {
      fontSize: '15px',
      color: '#2C1A0E',
      '::placeholder': { color: '#9B8A7A' },
    },
    invalid: { color: '#dc2626' },
  },
}

const Field = ({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) => (
  <div>
    <label className="block text-xs tracking-widest uppercase text-mansio-mocha mb-2">
      {label}
    </label>
    <div className="border border-mansio-ink/20 rounded-md px-4 py-3.5 bg-white focus-within:border-mansio-espresso transition-colors">
      {children}
    </div>
  </div>
)

function PaymentForm({ clientSecret, total, onBack, onPay, isPaying }: Props) {
  const stripe = useStripe()
  const elements = useElements()
  const [error, setError] = useState<string | null>(null)
  const [isConfirming, setIsConfirming] = useState(false)

  const handleSubmit = async () => {
    if (!stripe || !elements) return
    setIsConfirming(true)
    setError(null)
    const { error, paymentIntent } = await stripe.confirmCardPayment(
      clientSecret,
      {
        payment_method: { card: elements.getElement(CardNumberElement)! },
      },
    )
    if (error) {
      setError(error.message ?? 'Payment failed.')
      setIsConfirming(false)
      return
    }
    onPay(paymentIntent!.id)
  }

  const busy = isConfirming || isPaying

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4">
        <Field label="Card Number">
          <CardNumberElement options={stripeStyle} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Expiry Date">
            <CardExpiryElement options={stripeStyle} />
          </Field>
          <Field label="CVC">
            <CardCvcElement options={stripeStyle} />
          </Field>
        </div>
      </div>

      {error && <p className="text-red-500 text-xs">{error}</p>}

      <div className="flex gap-3">
        <Button
          variant="outline"
          startIcon={<ArrowLeft size={14} />}
          onClick={onBack}
          disabled={busy}
        >
          Back
        </Button>
        <button
          disabled={busy || !stripe}
          onClick={handleSubmit}
          className="flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium rounded-full bg-mansio-espresso text-mansio-cream hover:opacity-80 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
        >
          <Lock size={13} />
          {busy ? 'Processing...' : `Pay €${total.toFixed(2)}`}
        </button>
      </div>
    </div>
  )
}

export function BookingPayment(props: Props) {
  return (
    <Elements stripe={stripePromise}>
      <PaymentForm {...props} />
    </Elements>
  )
}
