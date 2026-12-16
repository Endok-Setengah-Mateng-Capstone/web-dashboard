import { useId, useState } from 'react'
import { copyText } from '../clipboard'
import { genPassword } from '../password'

interface Props { label: string; value: string; onChange(v: string): void }

// Password input with a generator; a generated password stays visible so it can be handed over.
export default function PasswordField({ label, value, onChange }: Props) {
  const id = useId()
  const [shown, setShown] = useState(false)
  const [note, setNote] = useState('')
  // Parent cleared the value (form submitted or reset): hide the next typed password again.
  if (!value && (shown || note)) {
    setShown(false)
    setNote('')
  }
  const generate = () => {
    onChange(genPassword())
    setShown(true)
    setNote('')
  }
  const copy = async () => setNote((await copyText(value)) ? 'Password disalin' : 'Gagal menyalin, catat password secara manual')
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <div className="mt-1.5 flex gap-2">
        <input
          id={id}
          className="field mt-0 num"
          type={shown ? 'text' : 'password'}
          required
          autoComplete="new-password"
          value={value}
          onChange={(e) => { onChange(e.target.value); setNote('') }}
        />
        <button type="button" className="btn shrink-0" onClick={generate}>Buat otomatis</button>
        {shown && <button type="button" className="btn shrink-0" onClick={copy}>Salin</button>}
      </div>
      {note && <p role="status" className="hint">{note}</p>}
    </div>
  )
}
