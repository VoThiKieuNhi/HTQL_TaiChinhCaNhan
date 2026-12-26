import { useId, useState } from 'react';
import { LuEye, LuEyeOff, LuLockKeyhole } from 'react-icons/lu';

export default function AuthInput({ label, icon: Icon = LuLockKeyhole, type = 'text', ...props }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const password = type === 'password';
  return <label className="auth-field" htmlFor={id}><span>{label}</span><span className="auth-input-wrap"><Icon aria-hidden="true" /><input id={id} {...props} type={password && visible ? 'text' : type} />{password && <button type="button" aria-label={`${visible ? 'Ẩn' : 'Hiện'} ${label.toLowerCase()}`} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? <LuEyeOff /> : <LuEye />}</button>}</span></label>;
}
