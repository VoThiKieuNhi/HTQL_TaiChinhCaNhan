import { IoWallet } from 'react-icons/io5';

export default function AuthCard({ title, subtitle, children }) {
  return <section className="auth-card"><header className="auth-card-heading"><span className="auth-wallet-logo"><IoWallet /></span><h2>{title}</h2><p>{subtitle}</p></header>{children}</section>;
}
