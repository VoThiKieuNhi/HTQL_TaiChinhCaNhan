import { LuArrowLeftRight, LuChartNoAxesCombined, LuWallet, LuTarget, LuSparkles, LuTrendingUp, LuShieldCheck } from 'react-icons/lu';

export default function AuthHero({ registering }) {
  const features = [[LuArrowLeftRight, 'Theo dõi thu chi'], [LuTarget, registering ? 'Mục tiêu tiết kiệm' : 'Lập mục tiêu tài chính'], [LuWallet, registering ? 'Lập ngân sách' : 'Quản lý ngân sách'], [LuChartNoAxesCombined, 'Báo cáo trực quan']];
  return <>
    {registering && <nav className="auth-info-nav" aria-label="Thông tin hệ thống"><a href="#auth-about">Về chúng tôi</a><details><summary>Hỗ trợ</summary><p>Đăng ký bằng họ tên, email và mật khẩu từ 6 ký tự. Khôi phục mật khẩu chưa được hỗ trợ.</p></details><button type="button" disabled title="Thông tin liên hệ chưa được cung cấp">Liên hệ</button></nav>}
    <div className="auth-hero-copy" id="auth-about">{registering && <span className="auth-badge"><LuSparkles />Bắt đầu hành trình tài chính thông minh</span>}
      <h1>{registering ? 'Tạo tài khoản mới' : 'Tài Chính Cá Nhân'}</h1><h2>{registering ? 'Quản lý chi tiêu dễ dàng và hiệu quả' : 'Quản lý chi tiêu thông minh'}</h2>
      <p>{registering ? 'Lưu lại thu nhập, chi tiêu, ngân sách và mục tiêu tài chính của bạn trên một nền tảng trực quan, hiện đại và dễ sử dụng.' : 'Theo dõi thu chi, quản lý ngân sách, đạt được mục tiêu tài chính và xây dựng thói quen chi tiêu tốt hơn cho tương lai của bạn.'}</p>
    </div><div className="auth-features">{features.map(([Icon, label], index) => <div key={label}><span className={`auth-feature-icon feature-${index}`}><Icon /></span><span>{label}</span></div>)}</div>
    <div className="auth-illustration" role="img" aria-label="Minh họa ví tiền, điện thoại, đồng xu và biểu đồ tăng trưởng">
      <div className="auth-illustration-orbit" /><span className="auth-decor-star star-one">✦</span><span className="auth-decor-star star-two">✧</span>
      <div className="auth-phone"><div className="auth-phone-camera" /><div className="auth-phone-header"><LuWallet /><span>Tài chính của bạn</span></div><div className="auth-phone-balance"><span>Kế hoạch tiết kiệm</span><div className="auth-faux-line" /><div className="auth-faux-line short" /></div><div className="auth-phone-chart"><i /><i /><i /><i /><i /></div><div className="auth-phone-item"><span className="auth-phone-dot green" /><i /><b /></div><div className="auth-phone-item"><span className="auth-phone-dot pink" /><i /><b /></div><div className="auth-phone-item"><span className="auth-phone-dot blue" /><i /><b /></div></div>
      <div className="auth-growth-card"><span><LuTrendingUp />Mục tiêu tương lai</span><div className="auth-growth-bars"><i /><i /><i /><i /></div></div>
      <div className="auth-illustrated-wallet"><div className="auth-wallet-card card-back" /><div className="auth-wallet-card card-front" /><div className="auth-wallet-body"><LuWallet /><span className="auth-wallet-clasp"><i /></span></div></div>
      <span className="auth-coin coin-one">₫</span><span className="auth-coin coin-two">₫</span><span className="auth-coin coin-three">₫</span><div className="auth-security-tag"><LuShieldCheck /><span>Chủ động tài chính mỗi ngày</span></div>
    </div>
  </>;
}
