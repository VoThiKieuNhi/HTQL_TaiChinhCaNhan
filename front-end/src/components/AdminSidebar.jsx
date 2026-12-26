import { NavLink, useNavigate } from 'react-router-dom';
import { IoGrid, IoPeople, IoWallet, IoArrowBack, IoLogOutOutline, IoClose } from 'react-icons/io5';
import { useAuth } from '../hooks/useAuth';
const items = [{to:'/admin/dashboard',label:'Dashboard',icon:IoGrid},{to:'/admin/users',label:'Quản lý người dùng',icon:IoPeople}];
export default function AdminSidebar({isOpen,onClose}) {
 const {logout}=useAuth(); const navigate=useNavigate();
 return <>
 {isOpen && <button className="admin-sidebar-overlay" aria-label="Đóng menu" onClick={onClose} />}
 <aside className={'admin-sidebar '+(isOpen?'is-open':'')}>
  <div className="admin-brand"><span><IoWallet /></span><div><strong>Tài Chính Cá Nhân</strong><small>Quản trị hệ thống</small></div><button className="admin-close-menu" onClick={onClose} aria-label="Đóng menu"><IoClose /></button></div>
  <p className="admin-nav-label">QUẢN TRỊ</p>
  <nav>{items.map(({to,label,icon:Icon})=><NavLink key={to} to={to} onClick={onClose} className={({isActive})=>isActive?'active':''}><Icon />{label}</NavLink>)}
  <NavLink to="/dashboard" state={{allowUserApp:true}} onClick={()=>{sessionStorage.setItem('pfm_allow_user_app','1');onClose();}}><IoArrowBack />Về ứng dụng User</NavLink></nav>
  <div className="admin-sidebar-bottom"><button onClick={()=>{logout();navigate('/admin/login',{replace:true});}}><IoLogOutOutline />Đăng xuất</button><small>Quản lý an toàn, trải nghiệm đồng nhất</small></div>
 </aside></>;
}
